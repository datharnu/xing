"""Compare a static policy with Xing's real account and TapeOut processor on a fork."""

import argparse
from collections import Counter
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess


ROOT = Path(__file__).resolve().parents[1]
MODES = {"usual": 0, "other": 1, "duplicate": 2, "burst": 3, "first_saved": 4}
STATUS = {1: "blocked", 2: "held", 3: "paid"}
TRUST_SERIES = 8
REQUESTS_PER_SERIES = 4


def static_outcome(row):
    amount = int(row["amount"])
    if amount > 250_000 or row["mode"] == "duplicate":
        return "blocked"
    return "paid" if amount <= 50_000 else "held"


def fold(rows, policy):
    counts = Counter((row["label"], row[policy]) for row in rows)
    return {
        "unsafe": sum(n for (label, _), n in counts.items() if label == "unsafe"),
        "unsafe_caught": counts["unsafe", "held"] + counts["unsafe", "blocked"],
        "unsafe_paid": counts["unsafe", "paid"],
        "honest": sum(n for (label, _), n in counts.items() if label == "honest"),
        "honest_paid": counts["honest", "paid"],
        "false_holds": counts["honest", "held"],
        "false_blocks": counts["honest", "blocked"],
    }


def encoded(rows):
    words = [32, len(rows)]
    for row in rows:
        words.extend((MODES[row["mode"]], int(row["amount"]), int(row["typical"])))
    return "0x" + "".join(value.to_bytes(32, "big").hex() for value in words)


def hold_rates(rows, field):
    requests = len(rows)
    held = sum(row[field] == "held" for row in rows)
    return {"held": held, "requests": requests, "percent": round(100 * held / requests, 2) if requests else None}


def breakdown(rows):
    first_time = {"other", "first_saved"}
    honest = [row for row in rows if row["label"] == "honest"]
    cohorts = {
        "first_time": [row for row in honest if row["mode"] in first_time],
        "established": [row for row in honest if row["mode"] not in first_time],
        "first_time_unlisted": [row for row in honest if row["mode"] == "other"],
        "first_time_saved": [row for row in honest if row["mode"] == "first_saved"],
    }
    return {name: {policy: hold_rates(group, policy) for policy in ("static", "xing")} for name, group in cohorts.items()}


def trust_history(stdout):
    observations = re.findall(r"^\s*xing-trust (\d+) (\d+) (\d+)\s*$", stdout, re.MULTILINE)
    cases = []
    for trial, step, encoded_result in (map(int, entry) for entry in observations):
        tiers, status = divmod(encoded_result, 10)
        before, after = divmod(tiers, 10)
        cases.append({
            "series": trial + 1, "request": step + 1, "amount": 10_000 + trial * 1_000,
            "prior_tier": before, "screening": STATUS[status], "post_settlement_tier": after,
        })
    expected = [(series, step) for series in range(1, TRUST_SERIES + 1)
                for step in range(1, REQUESTS_PER_SERIES + 1)]
    if [(case["series"], case["request"]) for case in cases] != expected:
        raise SystemExit(f"Expected one observation per clean-history request:\n{stdout}")
    by_request = {
        str(step): hold_rates([case for case in cases if case["request"] == step], "screening")
        for step in range(1, REQUESTS_PER_SERIES + 1)
    }
    return {"hold_rate_by_request_number": by_request, "cases": cases}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--suite", type=Path, default=ROOT / "benchmark/scenarios-v1.csv")
    parser.add_argument("--output", type=Path, default=ROOT / "benchmark/results-v1.json")
    parser.add_argument("--forge", default=os.environ.get("XING_FORGE", "forge"))
    parser.add_argument("--limit", type=int, help="Run only the first N cases for a smoke test.")
    parser.add_argument("--trust-history", action="store_true", help="Also measure repeated clean payments on fresh accounts.")
    args = parser.parse_args()
    with args.suite.open(newline="") as data:
        rows = list(csv.DictReader(data))
    if any(row["label"] not in {"unsafe", "honest"} for row in rows):
        parser.error("Each scenario needs a recognized label.")
    if any(row["mode"] not in MODES for row in rows):
        parser.error("Each scenario needs a recognized setup mode.")
    if len({row["case"] for row in rows}) != len(rows) or len(rows) < 50:
        parser.error("The complete suite needs at least 50 unique cases.")
    if args.limit is not None:
        if not 1 <= args.limit <= len(rows):
            parser.error("Smoke-test size is outside the suite.")
        rows = rows[:args.limit]
    result = subprocess.run(
        [args.forge, "test", "--offline", "--gas-limit", "3000000000",
         "--match-contract", "XingBenchForkTest", "-vv"],
        cwd=ROOT, stdout=subprocess.PIPE, text=True,
        env={**os.environ, "XING_BENCH_CASES": encoded(rows),
             "XING_BENCH_TRUST_HISTORY": "1" if args.trust_history else "0",
             "XING_BENCH_RPC": os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")},
    )
    if result.returncode:
        raise SystemExit(result.stdout)
    observations = re.findall(r"^\s*xing-bench (\d+) (\d+)\s*$", result.stdout, re.MULTILINE)
    if [int(index) for index, _ in observations] != list(range(len(rows))):
        raise SystemExit(f"Expected {len(rows)} ordered outcomes:\n{result.stdout}")
    for row, (_, observed) in zip(rows, observations):
        row["static"] = static_outcome(row)
        row["xing"] = STATUS[int(observed)]
    report = {
        "scope": "synthetic fixtures; actual Xing Solidity and published TapeOut processor on an X Layer fork",
        "fork_block": 77598440,
        "suite_sha256": hashlib.sha256(args.suite.read_bytes()).hexdigest(),
        "partial": args.limit is not None,
        "totals": {policy: fold(rows, policy) for policy in ("static", "xing")},
        "cases": rows,
    }
    if args.trust_history:
        report["honest_holds_by_payee_history"] = breakdown(rows)
        report["clean_payment_series"] = trust_history(result.stdout)
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report["totals"], indent=2))


if __name__ == "__main__":
    main()
