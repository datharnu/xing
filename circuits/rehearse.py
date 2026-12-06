"""Publish Xing's initial circuits on a disposable X Layer Anvil fork."""

import argparse
import json
import os
import secrets
import shutil
import subprocess
import time
from pathlib import Path

from combinational import build, evaluate
from compile_policy import build_circuit, verify
from stateful import build_stateful, step


ROOT = Path(__file__).resolve().parents[1]
FACTORY = "0x1f09DAeFA827f02CBb40967cc91b259763760761"
FORK = "http://127.0.0.1:18545"
BEM = "0x60e62Efa9405d6873C5deaBD4E6CC91c25363952"
USDT0 = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736"
PROTOCOL_WALLET = "0x571d447f4f24688eC35Ccf07f1D6993655F6aF15"


def cast(*args):
    result = subprocess.run(
        ["cast", *map(str, args), "--rpc-url", FORK],
        capture_output=True, text=True,
    )
    if result.returncode:
        details = "\n".join(
            output.strip() for output in (result.stderr, result.stdout) if output.strip()
        )
        raise RuntimeError(f"cast {args[0]} failed for {args[1:3]}: {details or 'no output'}")
    return result.stdout.strip()


def call(address, signature, *args):
    return cast("call", address, signature, *args)


def send(sender, address, signature, *args, value):
    cast("call", address, signature, *args, "--from", sender, "--value", value)
    raw = cast(
        "send", address, signature, *args, "--from", sender,
        "--unlocked", "--value", value, "--json",
    )
    receipt = json.loads(raw)
    if int(str(receipt["status"]), 0) != 1:
        raise RuntimeError(f"Fork transaction reverted: {receipt['transactionHash']}")
    return receipt


def number(address, signature):
    return int(call(address, signature).split()[0])


def event(receipt, address, signature):
    topic = subprocess.check_output(["cast", "keccak", signature], text=True).strip()
    matches = [
        log["topics"] for log in receipt["logs"]
        if log["address"].lower() == address.lower() and log["topics"] and log["topics"][0] == topic
    ]
    if len(matches) != 1:
        raise RuntimeError(f"Expected one {signature} event")
    return matches[0]


def fund_bem_on_fork(sender, amount):
    holder = os.environ.get("XLAYER_FORK_BEM_HOLDER", PROTOCOL_WALLET)
    balance = int(call(BEM, "balanceOf(address)(uint256)", holder).split()[0])
    if balance < amount:
        raise RuntimeError(
            f"Fork BEM holder {holder} has {balance} base units, need {amount}. "
            "Set XLAYER_FORK_BEM_HOLDER to a public address holding enough BEM."
        )
    cast("rpc", "anvil_impersonateAccount", holder)
    cast("rpc", "anvil_setBalance", holder, hex(10**18))
    send(holder, BEM, "transfer(address,uint256)(bool)", sender, amount, value=0)
    funded = int(call(BEM, "balanceOf(address)(uint256)", sender).split()[0])
    if funded < amount:
        raise RuntimeError("Fork BEM transfer did not fund the rehearsal sender")


def send_with_fee(sender, address, signature, args, fee):
    value = 0
    try:
        cast("call", address, signature, *args, "--from", sender, "--value", 0)
    except RuntimeError as zero_value_error:
        details = str(zero_value_error).lower()
        allowance = f"erc20insufficientallowance({address.lower()}, 0, {fee}"
        if fee and allowance in details:
            fund_bem_on_fork(sender, fee)
            send(sender, BEM, "approve(address,uint256)(bool)", address, fee, value=0)
            print(f"Approved {address} to spend {fee} BEM base units on the fork", flush=True)
        elif fee:
            value = fee
        else:
            raise
        try:
            cast("call", address, signature, *args, "--from", sender, "--value", value)
        except RuntimeError as retry_error:
            raise RuntimeError(
                f"Fee simulation failed for {signature}.\n"
                f"Zero value: {zero_value_error}\nRetry: {retry_error}"
            ) from None

    receipt = send(sender, address, signature, *args, value=value)
    print(f"{signature}: {value} wei attached", flush=True)
    return receipt


def rehearse():
    sender = "0x" + secrets.token_hex(20)
    if cast("code", sender) != "0x":
        raise RuntimeError("Expected the fork sender to have no deployed code")
    cast("rpc", "anvil_impersonateAccount", sender)
    cast("rpc", "anvil_setBalance", sender, hex(10**18))

    circuits = {**build(), **build_stateful()}
    review_policy = os.environ.get("XING_REVIEW_POLICY_REHEARSAL") == "1"
    if review_policy:
        baseline = circuits["anomaly-guard"]
        candidate = build_circuit(review_routine=True, block_unknown=False)
        verify(candidate.encode(), review_routine=True, block_unknown=False)
        circuits["anomaly-guard"] = candidate
        circuits["baseline-anomaly-guard"] = baseline
    create_signature = "createCPU(string,string,string,uint256,uint256)"
    create_args = ("Xing", "XING", "Request-only agent payment screening", 10000, 0)
    creation_fee = number(FACTORY, "deployFee()(uint256)")
    deployment = send_with_fee(sender, FACTORY, create_signature, create_args, creation_fee)
    topics = event(deployment, FACTORY, "CPUCreated(address,address,address,string,uint256,uint256)")
    processor, transistors = ("0x" + topic[-40:] for topic in topics[1:3])
    print(f"Fork processor {processor}, transistors {transistors}", flush=True)

    nand_count = sum(len(circuit.gates) for circuit in circuits.values())
    mint_fee = number(transistors, "protocolFee()(uint256)")
    publication_fee = number(processor, "TAPEOUT_FEE()(uint256)")
    send_with_fee(sender, transistors, "mint(uint256,uint256)", (0, nand_count), mint_fee)
    latch_count = sum(getattr(circuit, "state_width", 0) for circuit in circuits.values())
    send_with_fee(sender, transistors, "mint(uint256,uint256)", (1, latch_count), mint_fee)
    print(f"Minted {latch_count} LATCH transistors", flush=True)
    print(f"Minted {nand_count} NAND transistors (reported fee: {mint_fee} base units)", flush=True)

    entries = []
    for name, circuit in circuits.items():
        netlist = circuit.encode()
        encoded = "0x" + netlist.hex()
        width = getattr(circuit, "input_width", circuit.width)
        state_width = getattr(circuit, "state_width", 0)
        receipt = send_with_fee(
            sender, processor, "tapeout(bytes,uint32,uint32)",
            (encoded, width, 2), publication_fee,
        )
        topics = event(receipt, processor, "TapedOut(uint256,address,uint32,uint32)")
        circuit_id = int(topics[1], 16)
        actual = call(processor, "netlist(uint256)(bytes)", circuit_id)
        if actual.lower() != encoded:
            raise RuntimeError(f"{name}: published bytes differ")
        samples = range(1 << width)
        if width == 16:
            samples = (0, 1, 0x0101, 0x8000, 0x0080, 0x8080, 0x00ff, 0xffff)
        for packed in samples:
            inputs = "0x" + packed.to_bytes((width + 7) // 8, "little").hex()
            for old in range(1 << state_width):
                if state_width:
                    next_state, verdict = step(netlist, width, state_width, packed, old)
                    output = call(processor, "step(uint256,bytes,bytes)(bytes,bytes)",
                                  circuit_id, f"0x{old:02x}", inputs).split()
                    expected = [f"0x{next_state:02x}", f"0x{verdict:02x}"]
                else:
                    output = call(processor, "eval(uint256,bytes)(bytes)", circuit_id, inputs).split()
                    expected = [f"0x{evaluate(netlist, width, packed):02x}"]
                if output != expected:
                    raise RuntimeError(f"{name}: processor mismatch for {inputs}, pre-state {old}")
        digest = subprocess.check_output(["cast", "keccak", encoded], text=True).strip()
        print(f"{name}: circuit {circuit_id}, {len(samples) * (1 << state_width)} processor checks, "
              f"keccak256 {digest}", flush=True)
        entries.append(f"({processor},{circuit_id},{digest},{sender})")
    if os.environ.get("XING_SETTLEMENT_REHEARSAL") == "1":
        if review_policy:
            baseline_entries = entries[:9]
            baseline_entries[5] = entries[9]
            baseline_count = rehearse_settlement(sender, baseline_entries, "baseline")
            candidate_count = rehearse_settlement(sender, entries[:9], "review")
            print(f"Owner selected both factory profiles. Replayed {baseline_count + candidate_count} decisions across both outcomes.", flush=True)
        else:
            rehearse_settlement(sender, entries)


def foundry_forge():
    override = os.environ.get("XING_FORGE")
    cast_path = shutil.which("cast")
    sibling = Path(cast_path).with_name("forge") if cast_path else None
    candidate = override or (str(sibling) if sibling and sibling.is_file() else shutil.which("forge"))
    if candidate:
        result = subprocess.run([candidate, "--version"], text=True, capture_output=True)
        if result.returncode == 0 and result.stdout.startswith("forge Version:"):
            return candidate
    raise RuntimeError("Foundry forge was not found. Set XING_FORGE to its executable path.")


def deploy_contract(sender, name, *constructor_args):
    command = [
        foundry_forge(), "create", name, "--rpc-url", FORK, "--from", sender,
        "--unlocked", "--broadcast", "--offline", "--json",
    ]
    if constructor_args:
        command.extend(("--constructor-args", *constructor_args))
    result = subprocess.run(command, cwd=ROOT, text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError(f"Could not deploy {name}: {result.stderr or result.stdout}")
    return json.loads(result.stdout)["deployedTo"]


def replay_receipt(receipt, account):
    signatures = {
        name: subprocess.check_output(["cast", "keccak", signature], text=True).strip()
        for name, signature in {
            "decision": "Decision(uint256,uint8,address,uint256,bytes,bytes,bytes,bool)",
            "latch": "LatchState(uint256,uint8,address,bytes)",
        }.items()
    }
    logs = [log for log in receipt["logs"] if log["address"].lower() == account.lower()]
    states = {
        tuple(log["topics"][1:3]): _event_bytes(log, 0)
        for log in logs if log["topics"][0] == signatures["latch"]
    }
    count = 0
    block = int(str(receipt["blockNumber"]), 0)
    for log in logs:
        if log["topics"][0] != signatures["decision"]:
            continue
        data = bytes.fromhex(log["data"][2:])
        if int.from_bytes(data[160:192], "big") != 1:
            raise RuntimeError("Cannot replay a processor failure as a successful decision")
        processor = "0x" + data[12:32].hex()
        circuit_id = int.from_bytes(data[32:64], "big")
        inputs, output, pre_state = (_event_bytes(log, index) for index in (2, 3, 4))
        if pre_state != "0x":
            actual = call(processor, "step(uint256,bytes,bytes)(bytes,bytes)",
                          circuit_id, pre_state, inputs, "--block", block).split()
            expected = [states[tuple(log["topics"][1:3])], output]
        else:
            actual = call(processor, "eval(uint256,bytes)(bytes)",
                          circuit_id, inputs, "--block", block).split()
            expected = [output]
        if actual != expected:
            raise RuntimeError(f"Receipt replay mismatch for circuit {circuit_id}")
        count += 1
    return count


def _event_bytes(log, index):
    data = bytes.fromhex(log["data"][2:])
    position = int.from_bytes(data[index * 32:(index + 1) * 32], "big")
    length = int.from_bytes(data[position:position + 32], "big")
    return "0x" + data[position + 32:position + 32 + length].hex()


def rehearse_settlement(owner, entries, profile=None, registry_address=None):
    agent = "0x" + secrets.token_hex(20)
    recipient = "0x" + secrets.token_hex(20)
    cast("rpc", "anvil_impersonateAccount", agent)
    cast("rpc", "anvil_setBalance", agent, hex(10**18))
    registry = registry_address or deploy_contract(
        owner, "src/CircuitRegistry.sol:CircuitRegistry", "[" + ",".join(entries) + "]",
    )
    amount = 5_000_000
    holder = os.environ.get("XLAYER_FORK_USDT0_HOLDER")
    token = USDT0 if holder else deploy_contract(owner, "test/XingAccount.t.sol:Token")
    if holder:
        if number(token, "decimals()(uint8)") != 6:
            raise RuntimeError("Expected six USDT0 decimals")
        balance = int(call(token, "balanceOf(address)(uint256)", holder).split()[0])
        if balance < amount:
            raise RuntimeError(f"Fork USDT0 holder needs {amount} base units, has {balance}")
        cast("rpc", "anvil_impersonateAccount", holder)
        cast("rpc", "anvil_setBalance", holder, hex(10**18))
        send(holder, token, "transfer(address,uint256)", owner, amount, value=0)

    factory = deploy_contract(owner, "src/XingFactory.sol:XingFactory", token, registry)
    if holder:
        send(owner, token, "approve(address,uint256)", factory, amount, value=0)
    created = send(owner, factory, "create(address,(uint256,uint256,uint256,uint256,uint256),address[],uint256)",
                   agent, "(100000000,100000000,50000000,3600,3600)", "[]",
                   amount if holder else 0, value=0)
    topics = event(created, factory, "AccountCreated(address,address,address)")
    account = "0x" + topics[2][-40:]
    if not holder:
        send(owner, token, "mint(address,uint256)", account, amount, value=0)
    if int(call(token, "balanceOf(address)(uint256)", account).split()[0]) != amount:
        raise RuntimeError("The Xing account did not receive exactly the demo deposit")
    if profile:
        selected = call(registry, "get(uint8)((address,uint256,bytes32,address))", 5)
        expected_hash = entries[5].split(",")[2]
        if expected_hash.lower() not in selected.lower():
            raise RuntimeError("The selected factory did not pin the intended policy")
        print(f"Owner created {account} through the {profile} factory {factory}, policy {expected_hash}.", flush=True)
        send(owner, account, "setPayee(address,uint8)", recipient, 2, value=0)
        send(owner, account, "setRisk(address,uint256,uint256)", recipient, amount, amount, value=0)
        latest = json.loads(cast("rpc", "eth_getBlockByNumber", "latest", "false"))
        expiry = int(latest["timestamp"], 16) + 3600
        send(owner, account, "setMandate(address,uint256,uint256,uint256)", recipient, amount, amount, expiry, value=0)
    blank = "0x" + "00" * 32
    requested = send(agent, account, "request(address,uint256,bytes32,bytes32)",
                     recipient, amount, blank, blank, value=0)
    topics = event(requested, account, "Requested(uint256,address,uint256,bytes32,bytes32)")
    request_id = int(topics[1], 16)
    if profile:
        topic = subprocess.check_output(
            ["cast", "keccak", "Decision(uint256,uint8,address,uint256,bytes,bytes,bytes,bool)"],
            text=True,
        ).strip()
        decisions = [log for log in requested["logs"] if len(log["topics"]) > 2
                     and log["topics"][0] == topic and int(log["topics"][2], 16) == 5]
        expected = "0x00" if profile == "baseline" else "0x02"
        if len(decisions) != 1 or _event_bytes(decisions[0], 2) != "0x01" or _event_bytes(decisions[0], 3) != expected:
            raise RuntimeError(f"{profile}: unexpected routine-mandate decision")
        balance = int(call(token, "balanceOf(address)(uint256)", recipient).split()[0])
        if balance != (amount if profile == "baseline" else 0):
            raise RuntimeError(f"{profile}: unexpected recipient balance immediately after screening")
        print(f"{profile} request {requested['transactionHash']}: Anomaly Guard {expected}, recipient credited {balance} units.", flush=True)
    settled = requested
    if profile != "baseline":
        try:
            cast("call", account, "settle(uint256)", request_id, "--from", agent)
        except RuntimeError as error:
            unauthorized = subprocess.check_output(["cast", "sig", "Unauthorized()"], text=True).strip()
            if unauthorized not in str(error):
                raise
        else:
            raise RuntimeError("The agent was able to settle the request")
        settled = send(owner, account, "settle(uint256)", request_id, value=0)
    if profile:
        settled_topic = event(settled, account, "Settled(uint256,bool)")
        settled_log = next(log for log in settled["logs"] if log["topics"] == settled_topic
                           and log["address"].lower() == account.lower())
        if int(settled_log["data"], 16) != (profile == "baseline"):
            raise RuntimeError(f"{profile}: unexpected settlement authorization path")
    topics = event(settled, account, "Receipt(uint256,address,uint256)")
    if int(topics[1], 16) != request_id or topics[2][-40:].lower() != recipient[2:]:
        raise RuntimeError("Receipt does not identify the stored request and recipient")
    if int(call(token, "balanceOf(address)(uint256)", recipient).split()[0]) != amount:
        raise RuntimeError("Recipient did not receive the stored amount")
    replayed = replay_receipt(requested, account)
    if settled is not requested:
        replayed += replay_receipt(settled, account)
    if replayed != 60:
        raise RuntimeError(f"Expected 60 request and settlement decisions, replayed {replayed}")
    print(f"Replayed {replayed} decisions at the recorded fork blocks", flush=True)
    asset = "USDT0" if holder else "a test token"
    print(f"Fork settlement passed with {asset}: request {request_id}, "
          f"request gas {int(str(requested['gasUsed']), 0)}, "
          f"settlement {settled['transactionHash']}, "
          f"settlement gas {int(str(settled['gasUsed']), 0)}", flush=True)
    return replayed


def rehearse_pinned_registry():
    registry = json.loads((ROOT / "deployments/xlayer.json").read_text())["steps"]["registry"]["address"]
    owner = "0x" + secrets.token_hex(20)
    cast("rpc", "anvil_impersonateAccount", owner)
    cast("rpc", "anvil_setBalance", owner, hex(10**18))
    rehearse_settlement(owner, [], registry_address=registry)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pinned-registry", action="store_true",
                        help="Deploy current Xing source against the existing registry on the fork and replay a settlement.")
    args = parser.parse_args()
    rpc = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
    command = ["anvil", "--fork-url", rpc, "--chain-id", "196", "--port", "18545", "--silent"]
    fork_block = os.environ.get("XLAYER_FORK_BLOCK")
    if fork_block:
        command.extend(["--fork-block-number", str(int(fork_block))])
    with subprocess.Popen(command) as anvil:
        try:
            for _ in range(60):
                if anvil.poll() is not None:
                    raise RuntimeError("Anvil could not start the X Layer fork")
                probe = subprocess.run(
                    ["cast", "chain-id", "--rpc-url", FORK],
                    capture_output=True, text=True,
                )
                if probe.returncode == 0:
                    if probe.stdout.strip() != "196" or anvil.poll() is not None:
                        raise RuntimeError("Expected the local X Layer fork")
                    if args.pinned_registry:
                        rehearse_pinned_registry()
                    else:
                        rehearse()
                    return
                time.sleep(0.5)
            raise RuntimeError("Timed out waiting for the X Layer fork")
        finally:
            anvil.terminate()
            anvil.wait(timeout=10)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as error:
        raise SystemExit(str(error)) from None
