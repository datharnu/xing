"""Compare the deployed Anomaly Guard with all stricter compiler profiles on an X Layer fork."""

import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

from run import ROOT, STATUS, encoded, fold, static_outcome

sys.path.insert(0, str(ROOT / "circuits"))
from compile_policy import build_circuit, compile_policy


def profile_input(profiles):
    entries = []
    for item in profiles:
        review, block = item["reviewRoutine"], item["blockUnknown"]
        nand_count = len(build_circuit(review, block).gates)
        verdicts = ",".join(str(row["candidate"]) for row in item["vectors"])
        entries.append(f"({item['netlist']},{nand_count},[{verdicts}],{str(review).lower()})")
    return subprocess.check_output(
        ["cast", "abi-encode", "f((bytes,uint256,uint8[8],bool)[])", "[" + ",".join(entries) + "]"],
        text=True,
    ).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--forge", default=os.environ.get("XING_FORGE", "forge"))
    parser.add_argument("--output", type=Path, default=ROOT / "benchmark/results-policies.json")
    parser.add_argument("--limit", type=int, help="Run only the first N cases per profile for a smoke test.")
    args = parser.parse_args()
    suite = ROOT / "benchmark/scenarios-v2.csv"
    with suite.open(newline="") as data:
        rows = list(csv.DictReader(data))
    if args.limit is not None:
        if not 1 <= args.limit <= len(rows):
            parser.error("Smoke-test size is outside the suite.")
        rows = rows[:args.limit]
    choices = (("block-unknown", False, True), ("review-routine", True, False), ("review-routine-block-unknown", True, True))
    compiled = [compile_policy(review, block) for _, review, block in choices]
    result = subprocess.run(
        [args.forge, "test", "--offline", "--gas-limit", "15000000000",
         "--match-contract", "XingBenchForkTest", "-vv"], cwd=ROOT, text=True, stdout=subprocess.PIPE,
        env={**os.environ, "XING_BENCH_PROFILES": "1", "XING_BENCH_TRUST_HISTORY": "0",
             "XING_BENCH_PROFILE_INPUTS": profile_input(compiled), "XING_BENCH_CASES": encoded(rows),
             "XING_BENCH_RPC": os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")},
    )
    if result.returncode:
        raise SystemExit(result.stdout)
    reference = re.findall(r"^\s*xing-bench (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    observed = re.findall(r"^\s*xing-profile (\d+) (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    published = re.findall(r"^\s*xing-profile-circuit (\d+) (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    orders = [(int(p), int(i)) for p, i, _ in observed]
    if (orders != [(p, i) for p in range(1, 4) for i in range(len(rows))]
            or [int(i) for i, _ in reference] != list(range(len(rows)))
            or [int(i) for i, _, _ in published] != [1, 2, 3]):
        raise SystemExit(f"Incomplete benchmark observations:\n{result.stdout}")
    reference_status = [STATUS[int(status)] for _, status in reference]
    original = json.loads((ROOT / "benchmark/results-v2.json").read_text())
    if reference_status != [case["xing"] for case in original["cases"][:len(rows)]]:
        raise SystemExit("Canonical profile did not reproduce the recorded v2 results")
    policy_cases = {
        "deployed-guard": [{**row, "xing": status, "static": static_outcome(row)}
                           for row, status in zip(rows, reference_status)],
    }
    metadata = {"deployed-guard": {"circuitId": 6, "forkOnly": False}}
    for index, ((label, _, _), item, (_, circuit_id, digest)) in enumerate(zip(choices, compiled, published), 1):
        if int(digest) != int(item["netlistHash"], 16):
            raise SystemExit(f"{label}: published circuit does not match compiler output")
        metadata[label] = {"circuitId": int(circuit_id), "forkOnly": True, **item}
        statuses = [STATUS[int(status)] for p, _, status in observed if int(p) == index]
        policy_cases[label] = [{**row, "xing": status} for row, status in zip(rows, statuses)]
    reference_misses = {row["case"] for row in policy_cases["deployed-guard"]
                        if row["label"] == "unsafe" and row["xing"] == "paid"}
    policies = {
        label: {**metadata[label], "totals": fold(cases, "xing"),
                "originalMissesHeldOrBlocked": [row["case"] for row in cases
                                              if row["case"] in reference_misses and row["xing"] != "paid"],
                "cases": cases}
        for label, cases in policy_cases.items()
    }
    report = {
        "scope": "Team-authored synthetic v2 fixtures; current Xing source and actual TapeOut processor on a disposable X Layer fork",
        "forkBlock": 77598440, "suiteSha256": hashlib.sha256(suite.read_bytes()).hexdigest(),
        "partial": args.limit is not None, "profiles": policies,
    }
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({label: data["totals"] for label, data in policies.items()}, indent=2))


if __name__ == "__main__":
    main()
