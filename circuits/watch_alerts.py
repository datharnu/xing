"""Poll Xing and relay eligible alerts through a gas-only crier keystore."""

import argparse
from datetime import datetime, timedelta
from decimal import Decimal
import fcntl
import os
from pathlib import Path
import sqlite3
import subprocess
import time
from zoneinfo import ZoneInfo

from deploy import address


LIVE_HERALD = "0x240de4c112a23e206c41a2b805f12d9ae4b85599"
LIVE_CRIER = "0x295e4685ca82a320c493bd06e0a3457dc4859f98"
JUDGING_TIMEZONE = ZoneInfo("Africa/Lagos")
APPROVAL_END = datetime(2026, 12, 18, tzinfo=JUDGING_TIMEZONE)
DAILY_ALERT_CAP = 10
ALERT_GAS_LIMIT = 230_000
MAX_FEE_PER_GAS = 40_000_001
MAX_CRIER_BALANCE = 20_000_000_000_000_000


def reserve_alert(ledger, now):
    if now >= APPROVAL_END:
        raise SystemExit("Unattended approval expired.")
    with ledger:
        reservation = ledger.execute(
            """INSERT INTO daily_attempts (day, attempts) VALUES (?, 1)
               ON CONFLICT(day) DO UPDATE SET attempts = attempts + 1
               WHERE attempts < ?""",
            (now.date().isoformat(), DAILY_ALERT_CAP),
        )
        return reservation.rowcount == 1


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
    parser.add_argument("--request-id", action="append", type=int, help="Limit the run to this request ID (repeatable)")
    parser.add_argument("--interval", type=int, default=12)
    parser.add_argument("--estimate-gas", action="store_true", help="Quote gas costs without broadcasting")
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--broadcast", action="store_true")
    args = parser.parse_args()
    if args.start_id < 1 or args.interval < 1:
        parser.error("Start ID and interval must be positive")
    if args.request_id and min(args.request_id) < args.start_id:
        parser.error("Request IDs must be at or above --start-id")
    if args.estimate_gas and args.broadcast:
        parser.error("--estimate-gas requires read-only mode")
    unattended = args.watch and args.broadcast
    if unattended:
        if (args.herald, args.crier) != (LIVE_HERALD, LIVE_CRIER):
            parser.error("Unattended approval applies only to the live Xing herald and crier")
        if args.start_id < 2:
            parser.error("Unattended polling starts at request ID 2 or later")
        if datetime.now(JUDGING_TIMEZONE) >= APPROVAL_END:
            parser.error("Unattended approval expired")
        if not args.password_file or Path(args.password_file).stat().st_mode & 0o077:
            parser.error("Unattended mode requires a local password file with private permissions")
    rpc = ["--rpc-url", args.rpc]
    if cast("chain-id", *rpc) != "196":
        parser.error("Expected X Layer chain 196")
    configured = cast("call", args.herald, "crier()(address)", *rpc)
    if address(configured) != args.crier:
        parser.error("The herald's configured crier differs from --crier")
    credentials = []
    if args.broadcast:
        if not args.keystore:
            parser.error("Broadcast requires the dedicated crier keystore")
        credentials = ["--account", args.keystore]
        if args.password_file:
            credentials += ["--password-file", args.password_file]
        if address(cast("wallet", "address", *credentials)) != args.crier:
            parser.error("The local keystore differs from the herald's crier")
    account = cast("call", args.herald, "account()(address)", *rpc)
    if unattended:
        ledger_dir = Path(os.environ.get("XING_RELAY_STATE_DIR", Path.home() / ".local" / "state" / "xing"))
        ledger_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        relay_lock = (ledger_dir / "crier.lock").open("a")
        try:
            fcntl.flock(relay_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("An unattended Xing relay is already running.") from None
        ledger = sqlite3.connect(ledger_dir / "crier-daily.sqlite3")
        with ledger:
            ledger.execute("CREATE TABLE IF NOT EXISTS daily_attempts (day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)")
        last_day = (APPROVAL_END - timedelta(days=1)).strftime("%b %d")
        print(f"Unattended relay started. Daily cap: {DAILY_ALERT_CAP} attempts. "
              f"Approval ends {last_day}, Lagos time.", flush=True)
    while True:
        if unattended and datetime.now(JUDGING_TIMEZONE) >= APPROVAL_END:
            return
        head = int(cast("call", account, "nextRequestId()(uint256)", *rpc).split()[0])
        if args.estimate_gas:
            gas_price = int(cast("gas-price", *rpc))
            balance = int(cast("balance", args.crier, *rpc))
            total = 0
            print(f"Crier balance: {Decimal(balance).scaleb(-18):f} OKB", flush=True)
        request_ids = sorted(set(args.request_id)) if args.request_id else range(args.start_id, head + 1)
        for request_id in request_ids:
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
            if args.estimate_gas:
                gas = int(cast("estimate", *post))
                cost = gas * gas_price
                total += cost
                print(f"  {gas} gas, about {Decimal(cost).scaleb(-18):f} OKB", flush=True)
            if args.broadcast:
                limits = []
                if unattended:
                    gas = int(cast("estimate", *post))
                    gas_price = int(cast("gas-price", *rpc))
                    balance = int(cast("balance", args.crier, *rpc))
                    worst_case = ALERT_GAS_LIMIT * MAX_FEE_PER_GAS
                    if gas > ALERT_GAS_LIMIT or gas_price > MAX_FEE_PER_GAS:
                        print("Alert exceeds the gas cap. Manual approval required.", flush=True)
                        continue
                    if not worst_case <= balance <= MAX_CRIER_BALANCE:
                        print("Crier balance is outside the unattended limits.", flush=True)
                        break
                    if not reserve_alert(ledger, datetime.now(JUDGING_TIMEZONE)):
                        print("Daily alert cap reached.", flush=True)
                        break
                    print(f"Estimated gas: {gas}; max fee: {Decimal(worst_case).scaleb(-18):f} OKB.", flush=True)
                    limits = ["--gas-limit", str(ALERT_GAS_LIMIT), "--gas-price", str(MAX_FEE_PER_GAS),
                              "--priority-gas-price", "1", "--chain", "196"]
                try:
                    subprocess.run(["cast", "send", *post, *credentials, *limits], check=True)
                except subprocess.CalledProcessError:
                    print("Broadcast failed. Reconcile the crier nonce and inbox before restarting.", flush=True)
                    if unattended:
                        return
                    raise SystemExit(1) from None
        if args.estimate_gas:
            print(f"Estimated total at {gas_price} wei per gas: {Decimal(total).scaleb(-18):f} OKB", flush=True)
        if not args.watch:
            return
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
