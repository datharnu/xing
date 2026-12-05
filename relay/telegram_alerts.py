"""Forward verified Xing TapeSend alerts to one opted-in private Telegram chat."""

import argparse
import fcntl
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
from threading import Thread
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

HERALD = "0x240de4c112a23e206c41a2b805f12d9ae4b85599"
ENDPOINT = "0x0000000000000000000000c45902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed"
CONFIRMATIONS = 12
WINDOW = 50
SIGNATURE = "AlertDelivered(uint256,uint8,bytes32,uint256)"


def read_json(url, data=None):
    request = Request(url, headers={"Content-Type": "application/json"},
                      data=None if data is None else json.dumps(data).encode())
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def rpc(url, method, *params):
    reply = read_json(url, {"jsonrpc": "2.0", "id": 1, "method": method, "params": params})
    if "result" not in reply:
        raise RuntimeError("X Layer did not return a result.")
    return reply["result"]


def format_alert(proof, origin, tx):
    if not re.fullmatch(r"0x[\da-fA-F]{64}", tx):
        raise ValueError("Invalid alert transaction hash.")
    if not isinstance(proof.get("id"), str) or not proof["id"].isascii() or not proof["id"].isdecimal():
        raise ValueError("Invalid verified request ID.")
    status = proof.get("status")
    if status not in ("Pending review", "Blocked", "Settled"):
        raise ValueError("Unrecognized verified alert status.")
    return f"Xing · {status} · request #{proof['id']}\n{origin}/inbox?tx={tx}"


def telegram(token, chat, message):
    try:
        reply = read_json(f"https://api.telegram.org/bot{token}/sendMessage", {
            "chat_id": chat, "text": message, "link_preview_options": {"is_disabled": True},
        })
    except (URLError, TimeoutError, ValueError):
        raise RuntimeError("Telegram delivery failed. Check the bot and chat configuration.") from None
    if reply.get("ok") is not True:
        raise RuntimeError("Telegram did not confirm delivery.")


def scan(db, rpc_url, origin, topic, start, send):
    tip = int(rpc(rpc_url, "eth_blockNumber"), 16) - CONFIRMATIONS
    row = db.execute("SELECT next_block FROM cursor WHERE id = 1").fetchone()
    first = row[0] if row else start
    if first > tip:
        return tip

    last = min(tip, first + WINDOW - 1)
    logs = rpc(rpc_url, "eth_getLogs", {
        "address": HERALD, "topics": [topic, None, None, ENDPOINT],
        "fromBlock": hex(first), "toBlock": hex(last),
    })
    for log in logs:
        tx = log["transactionHash"]
        if log.get("removed") or not re.fullmatch(r"0x[\da-fA-F]{64}", tx):
            raise RuntimeError("Invalid alert log.")
        if db.execute("SELECT 1 FROM delivered WHERE tx = ?", (tx,)).fetchone():
            continue
        proof = read_json(f"{origin}/api/alerts/{tx}")
        send(format_alert(proof, origin, tx))
        with db:
            db.execute("INSERT INTO delivered VALUES (?)", (tx,))
    with db:
        db.execute("INSERT INTO cursor VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET next_block = excluded.next_block", (last + 1,))
    print(f"Verified TapeSend through block {last}.", flush=True)
    return last


def listen_for_health(port, get_health):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path != "/health":
                self.send_error(404)
                return
            body = json.dumps(get_health()).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_):
            pass

    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin", required=True, help="HTTPS origin running the Xing alert verification endpoint")
    parser.add_argument("--from-block", required=True, type=int)
    parser.add_argument("--state", required=True, type=Path)
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--health-port", type=int, help="Serve process status on /health during --watch")
    parser.add_argument("--send", action="store_true", help="Deliver to the configured private chat")
    args = parser.parse_args()
    if args.health_port is not None and (not args.watch or not 1 <= args.health_port <= 65535):
        parser.error("--health-port requires --watch and a valid port.")
    local_preview = not args.send and re.fullmatch(r"http://127\.0\.0\.1:\d{1,5}", args.origin)
    if args.from_block < 0 or (not local_preview and not re.fullmatch(r"https://[A-Za-z0-9.-]+", args.origin)):
        parser.error("Provide a nonnegative block and HTTPS origin. Dry runs also accept a loopback preview.")
    token = os.environ.get("XING_TELEGRAM_BOT_TOKEN", "")
    chat = os.environ.get("XING_TELEGRAM_CHAT_ID", "")
    if args.send and (not re.fullmatch(r"\d+:[A-Za-z0-9_-]+", token) or not re.fullmatch(r"[1-9]\d*", chat)):
        parser.error("Configure the bot token and an opted-in private chat ID.")
    rpc_url = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
    topic = subprocess.check_output(["cast", "keccak", SIGNATURE], text=True).strip()
    if int(rpc(rpc_url, "eth_chainId"), 16) != 196:
        parser.error("Expected X Layer mainnet.")
    os.umask(0o077)
    args.state.parent.mkdir(parents=True, exist_ok=True)
    with args.state.with_suffix(args.state.suffix + ".lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            parser.error("Another worker is using this state file.")
        # Keep preview cursors separate so a later live run can still send the alerts.
        database = args.state if args.send else args.state.with_suffix(args.state.suffix + ".preview")
        with sqlite3.connect(database) as db:
            db.execute("CREATE TABLE IF NOT EXISTS cursor (id INTEGER PRIMARY KEY, next_block INTEGER NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS delivered (tx TEXT PRIMARY KEY)")
            db.execute("CREATE TABLE IF NOT EXISTS subscription (id INTEGER PRIMARY KEY, origin TEXT NOT NULL, chat TEXT NOT NULL)")
            bound_chat = chat if args.send else ""
            db.execute("INSERT OR IGNORE INTO subscription VALUES (1, ?, ?)", (args.origin, bound_chat))
            if db.execute("SELECT origin, chat FROM subscription WHERE id = 1").fetchone() != (args.origin, bound_chat):
                parser.error("The state belongs to another subscription. Use a new state file.")
            db.commit()
            send = (lambda message: telegram(token, chat, message)) if args.send else print
            health = {"mode": "delivery" if args.send else "preview", "lastSuccessfulPoll": None, "lastBlock": None}
            server = listen_for_health(args.health_port, lambda: health) if args.health_port else None
            try:
                while True:
                    try:
                        last = scan(db, rpc_url, args.origin, topic, args.from_block, send)
                        health = {**health, "lastSuccessfulPoll": int(time.time()), "lastBlock": last}
                    except (URLError, RuntimeError, ValueError, TimeoutError):
                        print("Alert scan did not complete. The cursor is unchanged for the unfinished block range.", flush=True)
                        if not args.watch:
                            return 1
                    if not args.watch:
                        return 0
                    time.sleep(12)
            finally:
                if server:
                    server.shutdown()
                    server.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
