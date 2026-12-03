"""Create the Xing mainnet demo account or run its recorded payment scenarios."""

import argparse
import fcntl
import json
import os
import re
import subprocess
import time

import rehearse as chain
from deploy import Deployment, address, balance


DEPOSIT = 5_000_000
AGENT_GAS_WEI = 1_000_000_000_000_000
LIMITS = "(250000,2000000,200000,3600,3600)"
WINDOW_SECONDS = 600
REQUEST = "request(address,uint256,bytes32,bytes32)"
ZERO_ADDRESS = "0x" + "00" * 20
EXTERNAL_AMOUNT = 10_000
ZERO_HASH = "0x" + "00" * 32


def registered(factory, owner):
    return address_or_zero(chain.call(factory, "accounts(address)(address)", owner))


def address_or_zero(value):
    value = value.strip().lower()
    return ZERO_ADDRESS if value == ZERO_ADDRESS else address(value)


def token_allowance(owner, factory):
    return int(chain.call(chain.USDT0, "allowance(address,address)(uint256)", owner, factory).split()[0])


def local_signer(keystore):
    output = subprocess.check_output(["cast", "wallet", "address", "--account", keystore], text=True)
    candidates = re.findall(r"\b0x[0-9a-fA-F]{40}\b", output)
    if len(candidates) != 1:
        raise RuntimeError("Could not confirm the public address of the keystore")
    return address(candidates[0])


def verify_account(account, owner, agent):
    for field, expected in (("owner", owner), ("agent", agent), ("token", chain.USDT0.lower())):
        actual = address(chain.call(account, f"{field}()(address)"))
        if actual != expected:
            raise RuntimeError(f"Registered Xing account has an unexpected {field}")


def setup(journal, factory, agent_address):
    owner = journal.owner
    account = registered(factory, owner)
    if account != ZERO_ADDRESS:
        verify_account(account, owner, agent_address)
    else:
        if balance(chain.USDT0, owner) < DEPOSIT:
            raise RuntimeError("Owner needs at least 5 USDT0 to seed the demo account")
        allowance = token_allowance(owner, factory)
        if allowance != DEPOSIT:
            if allowance:
                journal.send("clearDepositAllowance", chain.USDT0, "approve(address,uint256)", (factory, 0))
            journal.send("approveDeposit", chain.USDT0, "approve(address,uint256)", (factory, DEPOSIT))

        receipt = journal.send(
            "createDemoAccount", factory,
            "create(address,(uint256,uint256,uint256,uint256,uint256),address[],uint256)",
            (agent_address, LIMITS, "[]", DEPOSIT),
        )
        topics = chain.event(receipt, factory, "AccountCreated(address,address,address)")
        account = address("0x" + topics[2][-40:])
        verify_account(account, owner, agent_address)
        if balance(chain.USDT0, account) != DEPOSIT or registered(factory, owner) != account:
            raise RuntimeError("The account or deposit does not match the creation receipt")

    gas_balance = int(chain.cast("balance", agent_address).split()[0])
    if gas_balance < AGENT_GAS_WEI and "fundAgentGas" not in journal.state["steps"]:
        journal.send("fundAgentGas", agent_address, value=AGENT_GAS_WEI - gas_balance)
    journal.remember("demoAccount", {"address": account, "agent": agent_address, "depositBaseUnits": DEPOSIT})
    print(f"Demo account: {account}. Agent: {agent_address}. Journal: {journal.path}", flush=True)
    return account


def number_at(account, signature, *args):
    return int(chain.call(account, signature, *args).split()[0])


def status_at(account, request_id):
    fields = chain.call(account, "payments(uint256)(address,uint256,uint256,uint8)", request_id).splitlines()
    return int(fields[3].split()[0])


def timestamp(block="latest"):
    tag = hex(block) if isinstance(block, int) else block
    result = json.loads(chain.cast("rpc", "eth_getBlockByNumber", tag, "false"))
    if not isinstance(result, dict) or "timestamp" not in result:
        raise RuntimeError(f"RPC did not return a timestamp for block {tag}")
    return int(result["timestamp"], 16)


def scenario(journal, account, agent_address, agent_keystore):
    owner = journal.owner
    steps = journal.state["steps"]
    signer = (agent_address, agent_keystore)
    verify_account(account, owner, agent_address)
    if chain.call(account, "frozen()(bool)") != "false":
        raise RuntimeError("The account is frozen")
    if balance(chain.USDT0, agent_address) != 0:
        raise RuntimeError("Use a demo agent with zero USDT0")

    recorded = sum(key.startswith("request:") for key in steps)
    if number_at(account, "nextRequestId()(uint256)") != recorded:
        raise RuntimeError("Account has requests outside the demo journal. Reconcile before continuing.")

    def receipt_check(receipt, request_id, amount):
        topics = chain.event(receipt, account, "Receipt(uint256,address,uint256)")
        if int(topics[1], 16) != request_id or address("0x" + topics[2][-40:]) != owner:
            raise RuntimeError("Receipt recipient or request does not match")
        signature = subprocess.check_output(["cast", "keccak", "Receipt(uint256,address,uint256)"], text=True).strip()
        logs = [log for log in receipt["logs"] if log["address"].lower() == account
                and log["topics"] and log["topics"][0] == signature]
        if int(logs[0]["data"], 16) != amount:
            raise RuntimeError("Receipt amount does not match")

    def request(key, amount, expected):
        label = f"request:{key}"
        reference = "0x" + f"{amount:064x}"
        receipt = journal.send(label, account, REQUEST, (owner, amount, reference, ZERO_HASH), signer=signer)
        topics = chain.event(receipt, account, "Requested(uint256,address,uint256,bytes32,bytes32)")
        request_id = int(topics[1], 16)
        actual = status_at(account, request_id)
        if actual != expected and not (expected == 2 and f"settle:{key}" in steps and actual == 3):
            raise RuntimeError(f"Unexpected status for {key}: expected {expected}, got {actual}")
        if expected == 3:
            receipt_check(receipt, request_id, amount)
        return request_id

    def settle(key, request_id, amount):
        receipt = journal.send(f"settle:{key}", account, "settle(uint256)", (request_id,))
        receipt_check(receipt, request_id, amount)
        if status_at(account, request_id) != 3:
            raise RuntimeError("Expected the request to be settled")

    unknown = request("unknown", 50_000, 2)
    settle("unknown", unknown, 50_000)
    journal.send("savePayee", account, "setPayee(address,uint8)", (owner, 2))
    journal.send("setPayeeRisk", account, "setRisk(address,uint256,uint256)", (owner, 70_000, 200_000))
    first = request("trust-first", 60_000, 2)
    settle("trust-first", first, 60_000)
    second = request("trust-second", 70_000, 2)
    settle("trust-second", second, 70_000)
    if "request:anomaly" not in steps:
        if number_at(account, "trustTier(address)(uint8)", owner) != 2:
            raise RuntimeError("Expected tier 2 after two clean payments")
        block = int(str(steps["request:trust-second"]["receipt"]["blockNumber"]), 0)
        last_window = timestamp(block) // WINDOW_SECONDS
        now = timestamp()
        if now // WINDOW_SECONDS <= last_window:
            wait_until = (last_window + 1) * WINDOW_SECONDS
            print(f"Waiting about {wait_until - now} seconds for the next velocity window.", flush=True)
            while timestamp() < wait_until:
                time.sleep(5)
    request("anomaly", 160_000, 2)
    anomaly_block = int(str(steps["request:anomaly"]["receipt"]["blockNumber"]), 0)
    if number_at(account, "trustTier(address)(uint8)", owner, "--block", anomaly_block) != 0:
        raise RuntimeError("Expected the anomaly to reset trust to tier 0")

    if "setDemoMandate" not in steps:
        journal.send("setDemoMandate", account, "setMandate(address,uint256,uint256,uint256)",
                     (owner, 80_000, 200_000, timestamp() + 3600))
    request("mandate-auto", 40_000, 3)
    request("mandate-over-cap", 110_000, 2)

    replayed = 0
    for key, item in steps.items():
        if not key.startswith(("request:", "settle:")):
            continue
        count = chain.replay_receipt(item["receipt"], account)
        replayed += count
        print(f"Replayed {count} decisions for {key}", flush=True)
    if replayed < 52:
        raise RuntimeError("Expected recorded screening and settlement decisions")
    journal.remember("verifiedDemo", {"account": account, "recipient": owner, "replayedDecisions": replayed})
    print(f"Verified live payment scenarios and replayed {replayed} decisions. Journal: {journal.path}", flush=True)


def external_request(journal, account, agent, agent_keystore, recipient):
    if recipient in (journal.owner, agent, account):
        raise RuntimeError("Choose a recipient distinct from the owner, agent, and Xing account")
    if "verifiedDemo" not in journal.state["steps"]:
        raise RuntimeError("Complete the original demo scenarios first")
    if chain.call(account, "frozen()(bool)") != "false":
        raise RuntimeError("The demo account is frozen")

    receipt = journal.send(
        "externalRecipientRequest", account, REQUEST, (recipient, EXTERNAL_AMOUNT, ZERO_HASH, ZERO_HASH),
        signer=(agent, agent_keystore),
    )
    topics = chain.event(receipt, account, "Requested(uint256,address,uint256,bytes32,bytes32)")
    request_id = int(topics[1], 16)
    if address("0x" + topics[2][-40:]) != recipient:
        raise RuntimeError("Recorded request belongs to a different recipient")
    if status_at(account, request_id) != 2:
        raise RuntimeError(f"Request {request_id} is not pending")
    print(f"Request {request_id} is pending for 0.01 USDT0 to {recipient}.", flush=True)
    print(f"Open /app?account={account}&workspace=1, connect the owner, then Requests → #{request_id} → Approve and settle.")


def verify_external(journal, account, settlement_hash):
    original = journal.state["steps"].get("externalRecipientRequest")
    if not original:
        raise RuntimeError("Run the separate-recipient request first")
    requested = chain.event(original["receipt"], account, "Requested(uint256,address,uint256,bytes32,bytes32)")
    request_id = int(requested[1], 16)
    recipient = address("0x" + requested[2][-40:])
    receipt = json.loads(chain.cast("rpc", "eth_getTransactionReceipt", settlement_hash))
    if (
        not isinstance(receipt, dict) or int(receipt["status"], 0) != 1
        or address(receipt["from"]) != journal.owner or address(receipt["to"]) != account
    ):
        raise RuntimeError("Expected a successful owner transaction to the Xing account")
    paid = chain.event(receipt, account, "Receipt(uint256,address,uint256)")
    transfer = chain.event(receipt, chain.USDT0, "Transfer(address,address,uint256)")
    if (
        int(paid[1], 16) != request_id or address("0x" + paid[2][-40:]) != recipient
        or address("0x" + transfer[1][-40:]) != account or address("0x" + transfer[2][-40:]) != recipient
    ):
        raise RuntimeError("Receipt does not match the requested payment")
    transfer_event = [log for log in receipt["logs"] if log["address"].lower() == chain.USDT0.lower()
                      and log["topics"] == transfer][0]
    if int(transfer_event["data"], 16) != EXTERNAL_AMOUNT:
        raise RuntimeError("USDT0 transfer amount does not match")
    replayed = chain.replay_receipt(original["receipt"], account) + chain.replay_receipt(receipt, account)
    journal.remember("externalRecipientSettlement", {
        "receipt": receipt, "requestId": request_id, "recipient": recipient,
        "amountBaseUnits": EXTERNAL_AMOUNT, "replayedEvaluations": replayed,
    })
    print(f"Verified {settlement_hash}: 0.01 USDT0 paid to {recipient}. Replayed {replayed} evaluations.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=("setup", "scenarios", "recipient-request", "recipient-verify"))
    parser.add_argument("--recipient", type=address)
    parser.add_argument("--settlement")
    parser.add_argument("--owner-account", default="xing-owner")
    parser.add_argument("--agent-account", default="xing-agent")
    args = parser.parse_args()

    chain.FORK = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
    if chain.cast("chain-id") != "196":
        raise RuntimeError("Expected X Layer mainnet chain ID 196")
    launch = json.loads((chain.ROOT / "deployments/xlayer.json").read_text())
    owner = address(launch["owner"])
    factory = address(launch["steps"]["verifiedDeployment"]["factory"])
    path = chain.ROOT / "deployments/xlayer-demo.json"
    if args.step == "recipient-verify":
        if not args.settlement or not re.fullmatch(r"0x[0-9a-fA-F]{64}", args.settlement):
            parser.error("recipient-verify requires --settlement with a transaction hash")
        account = registered(factory, owner)
        if account == ZERO_ADDRESS:
            raise RuntimeError("Run demo setup first")
        with path.with_suffix(".lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            verify_external(Deployment(owner, args.owner_account, path), account, args.settlement)
        return
    if args.step == "recipient-request" and not args.recipient:
        parser.error("recipient-request requires --recipient")
    if args.step != "recipient-request" and local_signer(args.owner_account) != owner:
        raise RuntimeError("Owner keystore does not match the deployment owner")
    agent = local_signer(args.agent_account)
    if agent == owner or chain.cast("code", agent) != "0x":
        raise RuntimeError("Use a separate agent EOA")
    with path.with_suffix(".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        journal = Deployment(owner, args.owner_account, path)
        if args.step == "setup":
            setup(journal, factory, agent)
        else:
            account = registered(factory, owner)
            if account == ZERO_ADDRESS:
                raise RuntimeError("Run demo setup first")
            if args.step == "recipient-request":
                verify_account(account, owner, agent)
                external_request(journal, account, agent, args.agent_account, args.recipient)
            else:
                scenario(journal, account, agent, args.agent_account)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, subprocess.CalledProcessError, BlockingIOError) as error:
        raise SystemExit(str(error)) from None
