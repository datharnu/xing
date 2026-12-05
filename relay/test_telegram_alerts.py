import sqlite3
from unittest import TestCase
from unittest.mock import patch

from telegram_alerts import format_alert, scan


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
