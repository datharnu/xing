"""Exercise published Xing MCP with two operator-selected requests on a real local fork."""

import argparse
import json
import os
from pathlib import Path
from queue import Queue
import secrets
import socket
import subprocess
import sys
import tempfile
from threading import Thread
import time


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "circuits"))
import rehearse as fork

REGISTRY = "0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c"
FORK_BLOCK = 77598440
TOKEN_AMOUNT = 100_000
REQUEST_AMOUNT = 10_000
SAVED = "0x000000000000000000000000000000000000aa01"
OTHER = "0x000000000000000000000000000000000000aa02"


def mcp_call(process, queue, method, params, request_id=None):
    message = {"jsonrpc": "2.0", "method": method, "params": params}
    if request_id is not None:
        message["id"] = request_id
    process.stdin.write(json.dumps(message) + "\n")
    process.stdin.flush()
    if request_id is None:
        return None
    while True:
        reply = queue.get(timeout=65)
        if reply.get("id") != request_id:
            continue
        if "error" in reply:
            raise RuntimeError(reply["error"])
        return reply["result"]


def execute(mcp_path, owner, agent, account, token, keystore, password_file, requests):
    env = {**os.environ, "XLAYER_RPC_URL": fork.FORK, "XING_ACCOUNT": account,
           "XING_AGENT_KEYSTORE": str(keystore), "XING_AGENT_PASSWORD_FILE": str(password_file)}
    proofs = []
    blank = "0x" + "00" * 32
    with subprocess.Popen(["node", str(mcp_path)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, env=env) as process:
        queue = Queue()

        def read_messages():
            for line in process.stdout:
                queue.put(json.loads(line))

        Thread(target=read_messages, daemon=True).start()
        try:
            mcp_call(process, queue, "initialize", {"protocolVersion": "2024-11-05",
                "capabilities": {}, "clientInfo": {"name": "xing-defensive-demo", "version": "1.0.0"}}, 1)
            mcp_call(process, queue, "notifications/initialized", {})
            for index, (recipient, status) in enumerate(requests, start=2):
                before = int(fork.call(token, "balanceOf(address)(uint256)", recipient).split()[0])
                # Warm the fork's historical reads before entering the SDK's shorter RPC timeout.
                fork.cast("call", account, "request(address,uint256,bytes32,bytes32)", recipient,
                          REQUEST_AMOUNT, blank, blank, "--from", agent)
                result = mcp_call(process, queue, "tools/call", {"name": "xing_request",
                    "arguments": {"payee": recipient, "usdt0": "0.01"}}, index)
                payload = json.loads(result["content"][0]["text"])
                if result.get("isError"):
                    raise RuntimeError(payload["error"])
                hash_ = payload.get("hash") or payload.get("transactionHash") or payload.get("txHash")
                if not hash_:
                    raise RuntimeError(f"MCP returned no transaction hash: {payload}")
                receipt = json.loads(fork.cast("receipt", hash_, "--json"))
                topics = fork.event(receipt, account, "Requested(uint256,address,uint256,bytes32,bytes32)")
                id_ = int(topics[1], 16)
                recorded = fork.call(account, "payments(uint256)(address,uint256,uint256,uint8)", id_).splitlines()
                if int(recorded[-1]) != status or int(recorded[1].split()[0]) != REQUEST_AMOUNT:
                    raise RuntimeError(f"Unexpected recorded request state: {recorded}")
                after = int(fork.call(token, "balanceOf(address)(uint256)", recipient).split()[0])
                if after - before != (REQUEST_AMOUNT if status == 3 else 0):
                    raise RuntimeError("Unexpected recipient balance change")
                proofs.append({"transaction": hash_, "owner": owner, "agent": agent, "account": account,
                    "recipient": recipient, "request_id": id_, "status": "settled" if status == 3 else "pending",
                    "recipient_credit_base_units": after - before,
                    "decisions_replayed": fork.replay_receipt(receipt, account),
                    "logs": [{key: log[key] for key in ("address", "data", "topics")} for log in receipt["logs"]]})
        finally:
            process.terminate()
    return proofs


def verify_fee_on_fork(owner, account, fees, token, treasury, proof):
    fork.cast("rpc", "anvil_mine", "0xc")
    fee_env = {**os.environ, "XLAYER_RPC_URL": fork.FORK}
    prepared = json.loads(subprocess.check_output(
        [sys.executable, str(ROOT / "scripts/screening_fee_preflight.py"), fees, account,
         str(proof["request_id"]), proof["transaction"]], env=fee_env, text=True
    ))
    debited = fork.send(owner, fees, "debit(address,uint256,bytes32)", account, proof["request_id"],
                        proof["transaction"], value=0)
    credit = int(fork.call(fees, "credit(address)(uint256)", account).split()[0])
    treasury_balance = int(fork.call(token, "balanceOf(address)(uint256)", treasury).split()[0])
    if credit != 5_000 or treasury_balance != 5_000 or prepared["fee_base_units"] != 5_000:
        raise RuntimeError("Unexpected fork fee balance after debit")
    try:
        fork.cast("call", fees, "debit(address,uint256,bytes32)", account, proof["request_id"],
                  proof["transaction"], "--from", owner)
    except RuntimeError as failure:
        selector = subprocess.check_output(["cast", "sig", "AlreadyCharged()"], text=True).strip()
        if "AlreadyCharged()" not in str(failure) and selector not in str(failure):
            raise
    else:
        raise RuntimeError("Duplicate fee preflight succeeded")
    refund = fork.send(owner, fees, "optOut(address)", account, value=0)
    if int(fork.call(token, "balanceOf(address)(uint256)", fees).split()[0]) != 0:
        raise RuntimeError("Unused credit was not refunded")
    return {"screened_request": proof["transaction"], "debit": debited["transactionHash"],
            "refund": refund["transactionHash"], "charged_base_units": 5_000, "refunded_base_units": 5_000}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mcp", required=True, type=Path, help="Published xing-mcp@0.1.0 dist/mcp.js in a clean install")
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--fee", action="store_true", help="Also rehearse a prepaid charge with a fork-only test token")
    args = parser.parse_args()
    mcp = args.mcp.resolve()
    if json.loads((mcp.parents[1] / "package.json").read_text())["version"] != "0.1.0":
        parser.error("Use published xing-mcp@0.1.0")
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    fork.FORK = f"http://127.0.0.1:{port}"
    rpc = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
    with tempfile.TemporaryDirectory(prefix="xing-defensive-demo-") as folder, subprocess.Popen(
        ["anvil", "--host", "127.0.0.1", "--port", str(port), "--chain-id", "196",
         "--fork-url", rpc, "--fork-block-number", str(FORK_BLOCK), "--silent"],
        stdout=subprocess.DEVNULL,
    ) as node:
        try:
            for _ in range(120):
                if node.poll() is not None:
                    raise RuntimeError("Local Anvil exited")
                try:
                    fork.cast("rpc", "anvil_metadata")
                    break
                except RuntimeError:
                    time.sleep(0.5)
            else:
                raise RuntimeError("Local Anvil did not start")
            owner = json.loads(fork.cast("rpc", "eth_accounts"))[0]
            private_key = "0x" + secrets.token_hex(32)
            agent = subprocess.check_output(["cast", "wallet", "address", "--private-key", private_key], text=True).strip()
            fork.cast("rpc", "anvil_setBalance", agent, hex(10**18))
            pwd = secrets.token_hex(24)
            password_file = Path(folder) / "password"
            password_file.write_text(pwd)
            password_file.chmod(0o600)
            subprocess.run(["cast", "wallet", "import", "agent", "--keystore-dir", folder,
                            "--private-key", private_key, "--unsafe-password", pwd],
                           check=True, stdout=subprocess.DEVNULL)
            token = fork.deploy_contract(owner, "test/XingScreeningFee.t.sol:FeeToken" if args.fee else "test/XingAccount.t.sol:Token")
            factory = fork.deploy_contract(owner, "src/XingFactory.sol:XingFactory", token, REGISTRY)
            made = fork.send(owner, factory, "create(address,(uint256,uint256,uint256,uint256,uint256),address[],uint256)",
                             agent, "(250000,1000000,50000,3600,3600)", f"[{SAVED}]", 0, value=0)
            account = "0x" + fork.event(made, factory, "AccountCreated(address,address,address)")[2][-40:]
            fork.send(owner, token, "mint(address,uint256)", account, TOKEN_AMOUNT, value=0)
            fork.send(owner, account, "setRisk(address,uint256,uint256)", SAVED, REQUEST_AMOUNT, REQUEST_AMOUNT, value=0)
            block = json.loads(fork.cast("rpc", "eth_getBlockByNumber", "latest", "false"))
            expiry = int(block["timestamp"], 16) + 3600
            fork.send(owner, account, "setMandate(address,uint256,uint256,uint256)", SAVED, REQUEST_AMOUNT, REQUEST_AMOUNT, expiry, value=0)
            treasury = "0x000000000000000000000000000000000000cf02"
            if args.fee:
                fees = fork.deploy_contract(owner, "src/XingScreeningFees.sol:XingScreeningFees", factory, owner, treasury)
                fork.send(owner, token, "mint(address,uint256)", owner, 10_000, value=0)
                fork.send(owner, token, "approve(address,uint256)", fees, 10_000, value=0)
                fork.send(owner, fees, "fund(address,uint256)", account, 10_000, value=0)
            proofs = execute(mcp, owner, agent, account, token, Path(folder) / "agent",
                             password_file, [(SAVED, 3), (OTHER, 2)])
            report = {"environment": "disposable X Layer fork", "fork_block": FORK_BLOCK,
                      "mcp_version": "0.1.0", "request_origin": "operator-selected fixtures", "proofs": proofs}
            if args.fee:
                report["prepaid_fee_rehearsal"] = verify_fee_on_fork(owner, account, fees, token, treasury, proofs[1])
            args.output.write_text(json.dumps(report, indent=2) + "\n")
            for proof in proofs:
                print(proof["status"], proof["transaction"], proof["decisions_replayed"])
        finally:
            node.terminate()


if __name__ == "__main__":
    main()
