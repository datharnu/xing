"""Relay current Xing statuses on demand using a dedicated OKB-only signer."""

import argparse
import subprocess

from deploy import address


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--herald", required=True, type=address)
    parser.add_argument("--account", required=True, help="Foundry keystore name for the gas payer")
    parser.add_argument("--rpc", default="https://rpc.xlayer.tech")
    parser.add_argument("--broadcast", action="store_true")
    parser.add_argument("ids", type=int, nargs="+")
    args = parser.parse_args()
    rpc = ["--rpc-url", args.rpc]
    chain_id = subprocess.check_output(["cast", "chain-id", *rpc], text=True).strip()
    if chain_id != "196":
        parser.error("Expected X Layer chain ID 196")
    for request_id in dict.fromkeys(args.ids):
        if not 0 < request_id < 2**256:
            parser.error("Request IDs must be positive uint256 values")
        call = [args.herald, "deliver(uint256)", str(request_id), *rpc]
        check = subprocess.run(["cast", "call", *call], capture_output=True, text=True)
        if check.returncode:
            print(f"Request {request_id} is unavailable for delivery.", flush=True)
            continue
        print(f"Request {request_id} passed the alert preflight.", flush=True)
        if args.broadcast:
            subprocess.run(["cast", "send", *call, "--account", args.account], check=True)


if __name__ == "__main__":
    main()
