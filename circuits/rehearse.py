"""Publish Xing's initial circuits on a disposable X Layer Anvil fork."""

import json
import os
import secrets
import subprocess
import time

from combinational import build, evaluate


FACTORY = "0x1f09DAeFA827f02CBb40967cc91b259763760761"
FORK = "http://127.0.0.1:18545"
BEM = "0x60e62Efa9405d6873C5deaBD4E6CC91c25363952"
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
        if log["address"].lower() == address.lower() and log["topics"][0] == topic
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

    circuits = build()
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
    print(f"Minted {nand_count} NAND transistors (reported fee: {mint_fee} base units)", flush=True)

    for name, circuit in circuits.items():
        netlist = circuit.encode()
        encoded = "0x" + netlist.hex()
        receipt = send_with_fee(
            sender, processor, "tapeout(bytes,uint32,uint32)",
            (encoded, circuit.width, 2), publication_fee,
        )
        topics = event(receipt, processor, "TapedOut(uint256,address,uint32,uint32)")
        circuit_id = int(topics[1], 16)
        actual = call(processor, "netlist(uint256)(bytes)", circuit_id)
        if actual.lower() != encoded:
            raise RuntimeError(f"{name}: published bytes differ")
        samples = range(1 << circuit.width)
        if circuit.width == 16:
            samples = (0, 1, 0x0101, 0x8000, 0x0080, 0x8080, 0x00ff, 0xffff)
        for packed in samples:
            inputs = "0x" + packed.to_bytes((circuit.width + 7) // 8, "little").hex()
            output = call(processor, "eval(uint256,bytes)(bytes)", circuit_id, inputs)
            if output != f"0x{evaluate(netlist, circuit.width, packed):02x}":
                raise RuntimeError(f"{name}: eval mismatch for {inputs}")
        digest = subprocess.check_output(["cast", "keccak", encoded], text=True).strip()
        print(f"{name}: circuit {circuit_id}, {len(samples)} eval checks, keccak256 {digest}",
              flush=True)


def main():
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
