"""Compile bounded invoice policies to slot 5 TAP-02 and verify every input."""

import argparse
import json
from pathlib import Path
import subprocess

from combinational import Circuit, evaluate
from stateful import build_stateful

CATALOG = Path(__file__).resolve().parents[1] / "deployments" / "xing-policies.json"


def expected(pins, review_routine, block_unknown):
    baseline = bool(pins & 1)
    if (baseline and pins & 4) or (not baseline and block_unknown):
        return 1
    return 2 if not baseline or pins & 2 or review_routine else 0


def build_circuit(review_routine, block_unknown):
    circuit = Circuit(3)
    baseline, above_two, above_five = 2, 3, 4
    unknown = circuit.invert(baseline)
    block = circuit.either(circuit.both(baseline, above_five), unknown if block_unknown else 0)
    review = 1 if review_routine else circuit.either(unknown, above_two)
    return circuit.outputs(block, circuit.both(circuit.invert(block), review))


def build(review_routine, block_unknown):
    return build_circuit(review_routine, block_unknown).encode()


def verify(netlist, review_routine, block_unknown):
    pinned = build_stateful()["anomaly-guard"].encode()
    severity = {0: 0, 2: 1, 1: 2}
    rows = []
    for pins in range(8):
        actual = evaluate(netlist, 3, pins)
        baseline = evaluate(pinned, 3, pins)
        if actual != expected(pins, review_routine, block_unknown) or severity[actual] < severity[baseline]:
            raise ValueError(f"Policy proof failed for input {pins:03b}")
        rows.append({"pins": pins, "pinned": baseline, "candidate": actual})
    return rows


def compile_policy(review_routine, block_unknown):
    netlist = build(review_routine, block_unknown)
    vectors = verify(netlist, review_routine, block_unknown)
    encoded = "0x" + netlist.hex()
    digest = subprocess.check_output(["cast", "keccak", encoded], text=True).strip()
    return {
        "slot": 5, "inputBits": 3, "stateBits": 0,
        "reviewRoutine": review_routine, "blockUnknown": block_unknown,
        "netlist": encoded, "netlistHash": digest, "vectors": vectors,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review-routine", action="store_true")
    parser.add_argument("--block-unknown", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--catalog", action="store_true", help="Generate the four supported policy certificates")
    mode.add_argument("--check-catalog", action="store_true", help="Verify the checked-in certificates match the compiler")
    args = parser.parse_args()
    if args.catalog or args.check_catalog:
        profiles = [compile_policy(review, block) for review in (False, True) for block in (False, True)]
        reference = json.loads(CATALOG.with_name("xlayer-certificates.json").read_text())["circuits"][5]
        pinned = "0x" + build_stateful()["anomaly-guard"].encode().hex()
        pinned_hash = subprocess.check_output(["cast", "keccak", pinned], text=True).strip()
        if pinned_hash != reference["netlistHash"]:
            raise ValueError("Reference netlist does not match the deployed certificate")
        artifact = {"version": 1, "pinnedNetlistHash": pinned_hash, "profiles": profiles}
        if args.catalog:
            CATALOG.write_text(json.dumps(artifact, indent=2) + "\n")
        elif json.loads(CATALOG.read_text()) != artifact:
            raise ValueError("Checked-in policy catalog does not match the compiler")
        print("Verified four profiles, 32 truth-table vectors, and the pinned reference hash.")
    else:
        print(json.dumps(compile_policy(args.review_routine, args.block_unknown), indent=2))


if __name__ == "__main__":
    main()
