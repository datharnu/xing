"""Build a self-contained DeWEB replay page from the mainnet journal."""

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RPC = "https://rpc.xlayer.tech"
EXTERNAL = re.compile(r"https?:|wss?:|//[\w.-]+|url\s*\(|@import", re.IGNORECASE)


def build(candidate=False):
    journal = json.loads((ROOT.parent / "deployments/xlayer-demo.json").read_text())["steps"]
    evidence = {
        name: {"hash": item["receipt"]["transactionHash"], "block": item["receipt"]["blockNumber"],
               "account": journal["verifiedDemo"]["account"]}
        for name, item in journal.items()
        if name.startswith(("request:", "settle:"))
    }
    rendered = (ROOT / "replay.template.html").read_text()
    if candidate:
        evidence.update(json.loads((ROOT / "candidate-transactions.json").read_text()))
        for item in evidence.values():
            item.setdefault("account", journal["verifiedDemo"]["account"])
        rendered = rendered.replace("<h1>", "<p>Extended mainnet replay</p><h1>", 1)
    rendered = rendered.replace("@RPC@", RPC).replace("@EVIDENCE@", json.dumps(evidence))
    core = (ROOT / "replay-core.mjs").read_text().split("\nexport {", 1)[0]
    rendered = rendered.replace("@REPLAY_CORE@", core)
    if rendered.count(RPC) != 1 or EXTERNAL.search(rendered.replace(RPC, "", 1)):
        raise ValueError("Unexpected external reference in DeWEB HTML")
    return rendered


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--candidate", action="store_true", help="Include later X Layer receipts in an unpublished preview")
    options = parser.parse_args()
    options.output.parent.mkdir(parents=True, exist_ok=True)
    options.output.write_text(build(options.candidate), encoding="utf-8")
