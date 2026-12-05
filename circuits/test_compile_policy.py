from unittest import TestCase

from compile_policy import build, verify
from stateful import build_stateful


class CompilerTests(TestCase):
    def test_all_supported_profiles_prove_all_vectors(self):
        for review in (False, True):
            for block in (False, True):
                with self.subTest(review=review, block=block):
                    self.assertEqual(len(verify(build(review, block), review, block)), 8)

    def test_listing_rejects_proof_for_different_policy(self):
        with self.assertRaisesRegex(ValueError, "Policy proof failed"):
            verify(build_stateful()["anomaly-guard"].encode(), True, False)

    def test_listing_rejects_invalid_gate(self):
        netlist = build(False, True)
        with self.assertRaises(ValueError):
            verify(b"\xff" + netlist[1:], False, True)
