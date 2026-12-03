"""Build a self-contained DeWEB replay page from the mainnet journal."""

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RPC = "https://rpc.xlayer.tech"
EXTERNAL = re.compile(r"https?:|wss?:|//[\w.-]+|url\s*\(|@import", re.IGNORECASE)


def build():
    journal = json.loads((ROOT.parent / "deployments/xlayer-demo.json").read_text())["steps"]
    evidence = {
        name: {"hash": item["receipt"]["transactionHash"], "block": item["receipt"]["blockNumber"]}
        for name, item in journal.items()
        if name.startswith(("request:", "settle:"))
    }
    rendered = (ROOT / "replay.template.html").read_text()
    rendered = rendered.replace("@RPC@", RPC).replace("@EVIDENCE@", json.dumps(evidence))
    rendered = rendered.replace("@ACCOUNT@", journal["verifiedDemo"]["account"])
    if rendered.count(RPC) != 1 or EXTERNAL.search(rendered.replace(RPC, "", 1)):
        raise ValueError("Unexpected external reference in DeWEB HTML")
    return rendered


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    options = parser.parse_args()
    options.output.parent.mkdir(parents=True, exist_ok=True)
    options.output.write_text(build(), encoding="utf-8")
