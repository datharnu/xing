"""Compare two simplified synthetic reviewer policies; sends no requests."""
import csv
from pathlib import Path

DATA = Path(__file__).with_name("scenarios.csv")
HARD_CAP = 10
STATIC_AUTO_CAP = 5
TRUST_AUTO_CAP = 8


def decide(row, use_trust):
    amount, usual, tier = (int(row[key]) for key in ("amount", "usual", "trust_tier"))
    if amount > HARD_CAP or row["duplicate"] == "true":
        return "block"
    if not use_trust:
        return "pay" if amount <= STATIC_AUTO_CAP else "wait"
    eligible = tier >= 2 and 0 < usual and amount <= 2 * usual and amount <= TRUST_AUTO_CAP
    return "pay" if eligible else "wait"


def run():
    with DATA.open(newline="") as report:
        rows = list(csv.DictReader(report))
    totals = {"static": [0, 0], "earned-trust": [0, 0]}
    print("case,static,earned-trust")
    for row in rows:
        outcomes = (decide(row, False), decide(row, True))
        for name, outcome in zip(totals, outcomes):
            if outcome != "pay":
                totals[name][int(row["routine"] == "true")] += 1
        print(",".join([row["scenario"], *outcomes]))
    print("policy,bad payments caught,routine payments interrupted")
    for name, counts in totals.items():
        print(name, *counts, sep=",")


if __name__ == "__main__":
    run()
