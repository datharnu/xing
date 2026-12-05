"""Validate a recorded slot-zero decision and prepare unsigned fee calldata."""

import argparse
import json
import os
import re
import subprocess
from urllib.request import Request, urlopen


CAST = os.environ.get("CAST_BIN", "cast")
RPC = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
DECISION = "Decision(uint256,uint8,address,uint256,bytes,bytes,bytes,bool)"


def rpc(method, params):
    data = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    with urlopen(Request(RPC, data=data, headers={"Content-Type": "application/json"}), timeout=15) as response:
        value = json.load(response)
    if "result" not in value:
        raise RuntimeError(f"RPC did not return a result for {method}")
    return value["result"]


def cast(*args):
    return subprocess.check_output([CAST, *map(str, args)], text=True).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fees")
    parser.add_argument("account")
    parser.add_argument("request_id", type=int)
    parser.add_argument("screening_hash")
    args = parser.parse_args()
    for address in (args.fees, args.account):
        if not re.fullmatch(r"0x[0-9a-fA-F]{40}", address):
            parser.error("Invalid address")
    if not re.fullmatch(r"0x[0-9a-fA-F]{64}", args.screening_hash) or args.request_id < 1:
        parser.error("Expected a transaction hash and a positive request ID")
    receipt = rpc("eth_getTransactionReceipt", [args.screening_hash])
    if receipt is None or receipt["status"] != "0x1":
        raise SystemExit("No successful screening receipt.")
    if int(rpc("eth_blockNumber", []), 16) - int(receipt["blockNumber"], 16) < 12:
        raise SystemExit("The receipt needs twelve following blocks before metering.")
    expected = [cast("keccak", DECISION).lower(), f"0x{args.request_id:064x}", "0x" + "0" * 64]
    matches = [log for log in receipt["logs"] if log["address"].lower() == args.account.lower()
               and [topic.lower() for topic in log["topics"]] == expected and not log.get("removed", False)]
    if len(matches) != 1 or int(matches[0]["data"][322:386], 16) != 1:
        raise SystemExit("Receipt lacks one valid slot-zero decision for this account and request.")
    meter = cast("call", "--rpc-url", RPC, args.fees, "meter()(address)")
    data = cast("calldata", "debit(address,uint256,bytes32)", args.account, args.request_id, args.screening_hash)
    cast("call", "--rpc-url", RPC, "--from", meter, args.fees, data)
    print(json.dumps({"fee_contract": args.fees, "account": args.account, "request_id": args.request_id,
                      "verified_screening": args.screening_hash, "meter": meter,
                      "calldata": data, "fee_base_units": 5000}))


if __name__ == "__main__":
    main()
