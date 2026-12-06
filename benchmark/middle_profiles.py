"""Compare narrower earned-trust spending caps on the fixed v3 X Layer fork suite."""

import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

from run import ROOT, STATUS, encoded, fold


SUITE = ROOT / "benchmark/scenarios-v3.csv"
SUITE_SHA256 = "2f2db3d64fb624e105dac0d4655627ac25184a07733a532f8a5edbc325335853"
CAPS = (125, 150, 175)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--forge", default=os.environ.get("XING_FORGE", "forge"))
    parser.add_argument("--output", type=Path, default=ROOT / "benchmark/results-v3.json")
    args = parser.parse_args()
    if hashlib.sha256(SUITE.read_bytes()).hexdigest() != SUITE_SHA256:
        raise SystemExit("v3 fixtures differ from the suite saved before tuning")
    with SUITE.open(newline="") as data:
        rows = list(csv.DictReader(data))
    cap_input = "0x" + "".join(value.to_bytes(32, "big").hex() for value in (32, len(CAPS), *CAPS))
    result = subprocess.run(
        [args.forge, "test", "--offline", "--gas-limit", "15000000000",
         "--match-contract", "XingBenchForkTest", "-vv"], cwd=ROOT, text=True, stdout=subprocess.PIPE,
        env={**os.environ, "XING_BENCH_PROFILES": "0", "XING_BENCH_TRUST_HISTORY": "0",
             "XING_BENCH_TRUST_CAPS": "1", "XING_BENCH_TRUST_CAP_INPUTS": cap_input,
             "XING_BENCH_CASES": encoded(rows),
             "XING_BENCH_RPC": os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")},
    )
    if result.returncode:
        raise SystemExit(result.stdout)
    reference = re.findall(r"^\s*xing-bench (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    candidates = re.findall(r"^\s*xing-profile (\d+) (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    if ([int(index) for index, _ in reference] != list(range(len(rows)))
            or [(int(p), int(index)) for p, index, _ in candidates]
            != [(p, i) for p in range(1, len(CAPS) + 1) for i in range(len(rows))]):
        raise SystemExit(f"Incomplete benchmark observations:\n{result.stdout}")

    outcomes = [[STATUS[int(status)] for _, status in reference]]
    outcomes.extend([STATUS[int(status)] for p, _, status in candidates if int(p) == index]
                    for index in range(1, len(CAPS) + 1))
    profiles = {}
    for cap, statuses in zip((None, *CAPS), outcomes):
        cases = [{**row, "xing": status} for row, status in zip(rows, statuses)]
        profiles["reference" if cap is None else f"trust-cap-{cap}"] = {
            "trust_cap_percent": cap,
            "totals": fold(cases, "xing"),
            "unsafe_paid": [case["case"] for case in cases if case["label"] == "unsafe" and case["xing"] == "paid"],
            "honest_paid_to_held": [case["case"] for case, before in zip(cases, outcomes[0])
                                   if case["label"] == "honest" and before == "paid" and case["xing"] == "held"],
            "cases": cases,
        }
    report = {
        "scope": "Team-authored synthetic v3 fixtures with test tokens, Xing Solidity and the published TapeOut processor",
        "fork_block": 77598440,
        "suite_sha256": SUITE_SHA256,
        "reference_trust_cap_base_units": 100_000,
        "profiles": profiles,
    }
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({label: profile["totals"] for label, profile in profiles.items()}, indent=2))


if __name__ == "__main__":
    main()
