"""Run the published processor and an experimental invoice approval guard on an X Layer fork."""

import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

from reproduce import foundry_forge
from run import ROOT, STATUS, encoded, fold

sys.path.insert(0, str(ROOT / "circuits"))
from combinational import Circuit, evaluate
from compile_policy import expected

SUITE = ROOT / "benchmark/invoice-depth-cases.csv"
SUITE_HASH = "31e54a2798122a9e03e2d29d3335366c39b0045e70b88d379333a63e16644f68"


def approval_matches(row):
    # Synthetic AP ledger. An approved record must match every field and be unused.
    request = (row["case"], row["mode"] != "other", int(row["amount"]))
    source = row["approval"]
    if source == "missing":
        return False
    reference, recipient, amount = request
    approved = (reference, not recipient if source == "other-payee" else recipient,
                amount + (source == "other-amount"))
    return source != "already-used" and request == approved


def compile_guard():
    circuit = Circuit(4)
    baseline, above_two, above_five, approval = range(2, 6)
    block = circuit.both(baseline, above_five)
    review = circuit.either(circuit.invert(baseline), circuit.either(above_two, circuit.invert(approval)))
    netlist = circuit.outputs(block, circuit.both(circuit.invert(block), review)).encode()
    proof = []
    for pins in range(16):
        prior = expected(pins & 7, False, False)
        wanted = prior if prior or pins & 8 else 2
        result = evaluate(netlist, 4, pins)
        if result != wanted:
            raise ValueError(f"Truth table mismatch for {pins:04b}")
        proof.append({"pins": pins, "baseline": prior, "candidate": result})
    return netlist, proof


def observations(stdout, size):
    baseline = re.findall(r"^\s*xing-bench (\d+) (\d+)\s*$", stdout, re.MULTILINE)
    candidate = re.findall(r"^\s*xing-profile 1 (\d+) (\d+)\s*$", stdout, re.MULTILINE)
    tiers = re.findall(r"^\s*xing-tier (\d+) (\d+) (\d+)\s*$", stdout, re.MULTILINE)
    if any([int(i) for i, _ in run] != list(range(size)) for run in (baseline, candidate)):
        raise SystemExit("Incomplete benchmark verdicts\n" + stdout)
    if [(int(p), int(i)) for p, i, _ in tiers] != [(p, i) for p in range(2) for i in range(size)]:
        raise SystemExit("Incomplete Trust Ladder observations\n" + stdout)
    return baseline, candidate, [divmod(int(tier), 10) for _, _, tier in tiers]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "benchmark/invoice-depth-results.json")
    args = parser.parse_args()
    if hashlib.sha256(SUITE.read_bytes()).hexdigest() != SUITE_HASH:
        raise SystemExit("Fixture hash differs from the pre-tuning suite.")
    with SUITE.open(newline="") as file:
        cases = list(csv.DictReader(file))
    approved = [approval_matches(row) for row in cases]
    netlist, proof = compile_guard()
    verdicts = "[" + ",".join(str(row["candidate"]) for row in proof) + "]"
    profile = subprocess.check_output(
        ["cast", "abi-encode", "f(bytes,uint256,uint8[])", "0x" + netlist.hex(), str(len(netlist)//7), verdicts],
        text=True).strip()
    bits = "0x" + "".join(int(x).to_bytes(32, "big").hex() for x in (32, len(approved), *approved))
    run = subprocess.run(
        [foundry_forge(), "test", "--offline", "--match-test", "testInvoiceApprovalComparisonOnFork", "-vv"],
        cwd=ROOT, capture_output=True, text=True,
        env={**os.environ, "XING_BENCH_INVOICE_DEPTH": "1", "XING_BENCH_CASES": encoded(cases),
             "XING_BENCH_APPROVALS": bits, "XING_BENCH_INVOICE_PROFILE": profile,
             "XING_BENCH_RPC": os.environ.get("XLAYER_RPC_URL", "https://xlayer.drpc.org")})
    if run.returncode:
        raise SystemExit(run.stdout + run.stderr)
    before, after, tiers = observations(run.stdout, len(cases))
    for index, row in enumerate(cases):
        row.update(verified_fixture_approval=approved[index], baseline=STATUS[int(before[index][1])],
                   candidate=STATUS[int(after[index][1])], baseline_tier=tiers[index],
                   candidate_tier=tiers[index + len(cases)])
    suites = {}
    for split in ("calibration", "held-out"):
        rows = [row for row in cases if row["split"] == split]
        suites[split] = {
            **{policy: fold(rows, policy) for policy in ("baseline", "candidate")},
            "honest_paid_to_held": [row["case"] for row in rows if row["label"] == "honest"
                                    and row["baseline"] == "paid" and row["candidate"] == "held"],
            "remaining_unsafe_paid": [row["case"] for row in rows if row["label"] == "unsafe"
                                      and row["candidate"] == "paid"],
        }
    report = {"scope": "X Layer fork, synthetic AP ledger, test-only verified-input adapter",
              "fork_block": 77598440, "suite_sha256": SUITE_HASH, "truth_table": proof,
              "splits": suites, "cases": cases}
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(suites, indent=2))


if __name__ == "__main__":
    main()
