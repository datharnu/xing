import unittest

from combinational import build, evaluate


class TruthTables(unittest.TestCase):
    def test_every_input(self):
        # Indexed by the packed input, with pin zero in the lowest bit.
        expected = {
            "payee-book": (2, 1, 0, 1, 2, 1, 2, 1),
            "spend-window": (0, 1, 1, 1, 2, 1, 1, 1),
            "duplicate-guard": (0, 1, 0, 0),
            "mandate-check": (2,) * 7 + (0,) + (2,) * 8,
        }
        for name, circuit in build().items():
            netlist = circuit.encode()
            for packed in range(1 << circuit.width):
                if name == "match-verifier-byte":
                    result = int((packed & 255) != (packed >> 8))
                else:
                    result = expected[name][packed]
                self.assertEqual(evaluate(netlist, circuit.width, packed), result, (name, packed))


if __name__ == "__main__":
    unittest.main()
