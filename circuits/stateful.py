"""Xing's anomaly and state transition circuits in flat TAP-02 format."""

from combinational import Circuit


class StatefulCircuit(Circuit):
    def __init__(self, width, state_width):
        super().__init__(width + state_width)
        self.input_width = width
        self.state_width = state_width
        self.next_state = []

    def encode(self):
        if len(self.next_state) != self.state_width:
            raise ValueError("Incomplete next state")
        # The builder reserves the first gates for old-state LATCH signals.
        return b"".join(b"\x01" + signal.to_bytes(3, "big") for signal in self.next_state) + super().encode()


def build_stateful():
    anomaly = StatefulCircuit(3, 0)
    baseline, above_two, above_five = 2, 3, 4
    block = anomaly.both(baseline, above_five)
    manual = anomaly.both(anomaly.invert(block), anomaly.either(anomaly.invert(baseline), above_two))
    anomaly.outputs(block, manual)

    velocity = StatefulCircuit(1, 2)
    reset, old_lo, old_hi = 2, 3, 4
    lo = velocity.both(old_lo, velocity.invert(reset))
    hi = velocity.both(old_hi, velocity.invert(reset))
    saturated = velocity.both(lo, hi)
    velocity.next_state = [velocity.either(saturated, velocity.invert(lo)), velocity.either(lo, hi)]
    velocity.outputs(saturated, 0)

    trust = StatefulCircuit(2, 2)
    reset, clean, lo, hi = 2, 3, 4, 5
    increment = trust.both(clean, trust.invert(trust.both(lo, hi)))
    keep = trust.invert(reset)
    trust.next_state = [
        trust.both(keep, trust.xor(lo, increment)),
        trust.both(keep, trust.either(hi, trust.both(lo, increment))),
    ]
    trust.outputs(0, 0)

    panic = StatefulCircuit(3, 1)
    blocked, outside, reset, previous = 2, 3, 4, 5
    next_block = panic.both(blocked, panic.invert(reset))
    panic.next_state = [next_block]
    panic.outputs(panic.both(next_block, panic.both(previous, panic.invert(outside))), 0)

    return {
        "anomaly-guard": anomaly,
        "velocity-guard": velocity,
        "trust-ladder": trust,
        "panic-latch": panic,
    }


def step(netlist, input_width, state_width, inputs, state):
    """Read encoded TAP-02 records, then sample all LATCH data signals."""
    signals = [0, 1] + [(inputs >> bit) & 1 for bit in range(input_width)]
    pending = []
    offset = 0
    while offset < len(netlist):
        opcode = netlist[offset]
        width = 7 if opcode == 0 else 4
        if opcode not in (0, 1) or offset + width > len(netlist):
            raise ValueError("Invalid record")
        a = int.from_bytes(netlist[offset + 1:offset + 4], "big")
        if opcode == 1:
            signals.append((state >> len(pending)) & 1)
            pending.append(a)
        else:
            b = int.from_bytes(netlist[offset + 4:offset + 7], "big")
            if max(a, b) >= len(signals):
                raise ValueError("NAND references a future signal")
            signals.append(1 - (signals[a] & signals[b]))
        offset += width
    if len(pending) != state_width or any(signal >= len(signals) for signal in pending):
        raise ValueError("Invalid latch references")
    new_state = sum(signals[signal] << bit for bit, signal in enumerate(pending))
    return new_state, signals[-2] | (signals[-1] << 1)
