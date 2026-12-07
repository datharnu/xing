"""Apply a compiled routine-review profile to recorded mainnet requests independently."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "circuits"))
from combinational import evaluate
from compile_policy import build, verify


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    netlist = build(review_routine=True, block_unknown=False)
    verify(netlist, review_routine=True, block_unknown=False)
    recorded = json.loads(subprocess.check_output(
        ["node", str(ROOT / "scripts/recorded-requests.mjs")], text=True))
    for item in recorded:
        guard = evaluate(netlist, 3, item["input"])
        # Routine review only adds a hold. Existing hard blocks still take precedence.
        original = item["recorded_verdict"]
        item["simulated_guard"] = guard
        item["simulated_verdict"] = "held" if original == "paid" and guard == 2 else original
        item["changed"] = item["simulated_verdict"] != original
    report = {"scope": "Simulated independent request verdicts at recorded state. No state or balance changes carried forward.",
              "profile": "review-routine", "cases": recorded}
    result = json.dumps(report, indent=2) + "\n"
    if args.output:
        args.output.write_text(result)
    print(result, end="")


if __name__ == "__main__":
    main()
