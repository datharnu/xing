import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
import time
from unittest import TestCase
from unittest.mock import patch

from telegram_alerts import TEST_ALERT, format_alert, scan, send_web_test


class TelegramAlertTests(TestCase):
    hash = "0x" + "a" * 64
    origin = "https://example.invalid"

    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("CREATE TABLE cursor (id INTEGER PRIMARY KEY, next_block INTEGER)")
        self.db.execute("CREATE TABLE delivered (tx TEXT PRIMARY KEY)")

    def test_formats_only_request_status_and_proof_link(self):
        message = format_alert({"id": "10", "status": "Settled", "body": "Private details"}, self.origin, self.hash)
        self.assertEqual(message, f"Xing · Settled · request #10\n{self.origin}/inbox?tx={self.hash}")

    @patch("telegram_alerts.read_json")
    @patch("telegram_alerts.subprocess.run")
    def test_web_test_requires_owner_and_deduplicates_delivery(self, verify, read):
        notifications = []
        read.return_value = {"id": "10", "status": "Settled"}
        payload = {"timestamp": int(time.time()), "signature": "0x" + "a" * 130}
        with TemporaryDirectory() as folder:
            database = Path(folder) / "test.sqlite3"
            with sqlite3.connect(database) as db:
                db.execute("CREATE TABLE web_test (id INTEGER PRIMARY KEY, sent_at INTEGER NOT NULL)")
            def submit():
                return send_web_test(database, self.origin, "owner-address", payload, notifications.append)

            verify.return_value.returncode = 1
            self.assertEqual(submit(), 403)
            verify.return_value.returncode = 0
            self.assertEqual(submit(), 200)
            self.assertEqual(submit(), 429)
        self.assertEqual(notifications, [
            f"[Live delivery test · recorded alert]\nXing · Settled · request #10\n{self.origin}/inbox?tx={TEST_ALERT}",
        ])

    @patch("telegram_alerts.read_json")
    @patch("telegram_alerts.rpc")
    def test_retries_failed_delivery_and_skips_recorded_transaction(self, rpc, read):
        rpc.side_effect = lambda _, method, *params: "0x1000" if method == "eth_blockNumber" else [
            {"transactionHash": self.hash},
        ]
        read.return_value = {"id": "10", "status": "Settled"}

        def fail(_message):
            raise RuntimeError("Failed delivery")

        with self.assertRaises(RuntimeError):
            scan(self.db, "", self.origin, "", 1, fail)
        self.assertIsNone(self.db.execute("SELECT next_block FROM cursor").fetchone())

        notifications = []
        scan(self.db, "", self.origin, "", 1, notifications.append)
        scan(self.db, "", self.origin, "", 1, notifications.append)
        self.assertEqual(len(notifications), 1)
        self.assertEqual(self.db.execute("SELECT next_block FROM cursor").fetchone(), (101,))
