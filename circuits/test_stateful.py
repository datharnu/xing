import unittest

from stateful import build_stateful, step


def expected(name, pins, state):
    if name == "anomaly-guard":
        if pins & 1 == 0:
            return 0, 2
        if pins & 4:
            return 0, 1
        return 0, 2 if pins & 2 else 0
    if name == "velocity-guard":
        count = 0 if pins & 1 else state
        return min(3, count + 1), int(count == 3)
    if name == "trust-ladder":
        return (0 if pins & 1 else min(3, state + int(bool(pins & 2)))), 0
    blocked = bool(pins & 1) and not (pins & 4)
    return int(blocked), int(blocked and state == 1 and not (pins & 2))


class StatefulTruthTables(unittest.TestCase):
    def test_every_input_and_prestate(self):
        for name, circuit in build_stateful().items():
            for pins in range(1 << circuit.input_width):
                for state in range(1 << circuit.state_width):
                    with self.subTest(circuit=name, pins=pins, state=state):
                        actual = step(circuit.encode(), circuit.input_width, circuit.state_width, pins, state)
                        self.assertEqual(actual, expected(name, pins, state))
