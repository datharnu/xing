"""Poll Xing and relay eligible alerts through a gas-only crier keystore."""

import argparse
import subprocess
import time

from deploy import address


def cast(*args):
    return subprocess.check_output(["cast", *args], text=True).strip()


def prepare(raw):
    data = bytes.fromhex(raw.removeprefix("0x"))
    if len(data) < 96:
        raise ValueError("Malformed herald preview")
    offset = int.from_bytes(data[64:96], "big")
    size = int.from_bytes(data[offset:offset + 32], "big")
    if offset != 96 or not 4 <= size <= 16_000 or len(data) < offset + 32 + size:
        raise ValueError("Malformed herald payload")
    payload = data[offset + 32:offset + 32 + size]
    if not payload.startswith(bytes.fromhex("54530200")):
        raise ValueError("Expected a public TapeSend payload")
    return tuple("0x" + value.hex() for value in (data[:32], data[32:64], payload))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--herald", required=True, type=address)
    parser.add_argument("--crier", required=True, type=address)
    parser.add_argument("--keystore")
    parser.add_argument("--password-file")
    parser.add_argument("--rpc", default="https://rpc.xlayer.tech")
    parser.add_argument("--start-id", required=True, type=int)
    parser.add_argument("--interval", type=int, default=12)
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--broadcast", action="store_true")
    args = parser.parse_args()
    if args.start_id < 1 or args.interval < 1:
        parser.error("Start ID and interval must be positive")
    rpc = ["--rpc-url", args.rpc]
    if cast("chain-id", *rpc) != "196":
        parser.error("Expected X Layer chain 196")
    configured = cast("call", args.herald, "crier()(address)", *rpc)
    if address(configured) != args.crier:
        parser.error("The herald's configured crier differs from --crier")
    credentials = []
    if args.broadcast:
        if not args.keystore or not args.password_file:
            parser.error("Broadcast requires the dedicated crier keystore and its password file")
        credentials = ["--account", args.keystore, "--password-file", args.password_file]
        if address(cast("wallet", "address", *credentials)) != args.crier:
            parser.error("The local keystore differs from the herald's crier")
    account = cast("call", args.herald, "account()(address)", *rpc)
    while True:
        head = int(cast("call", account, "nextRequestId()(uint256)", *rpc).split()[0])
        for request_id in range(args.start_id, head + 1):
            preview = subprocess.run(
                ["cast", "call", args.herald, "prepare(uint256)", str(request_id), *rpc],
                capture_output=True, text=True,
            )
            if preview.returncode:
                if "execution reverted" in preview.stderr:
                    continue
                raise RuntimeError(f"Unable to read alert preview for request {request_id}. Check RPC before retrying.")
            post = [args.herald, "post(bytes32,bytes32,bytes)", *prepare(preview.stdout.strip()),
                    "--from", args.crier, *rpc]
            cast("call", *post)
            print(f"Request {request_id} passed preflight.", flush=True)
            if args.broadcast:
                try:
                    subprocess.run(["cast", "send", *post, *credentials], check=True)
                except subprocess.CalledProcessError:
                    raise SystemExit("Broadcast failed. Reconcile the crier nonce and inbox before restarting.") from None
        if not args.watch:
            return
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
