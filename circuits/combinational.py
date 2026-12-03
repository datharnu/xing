"""Original flat NAND netlists for Xing, encoded as TAP-02 records."""

class Circuit:
    def __init__(self, width):
        self.width = width
        self.gates = []

    def nand(self, a, b):
        signal = 2 + self.width + len(self.gates)
        self.gates.append((a, b))
        return signal

    def invert(self, a):
        return self.nand(a, a)

    def both(self, a, b):
        return self.invert(self.nand(a, b))

    def either(self, a, b):
        return self.nand(self.invert(a), self.invert(b))

    def xor(self, a, b):
        common = self.nand(a, b)
        return self.nand(self.nand(a, common), self.nand(b, common))

    def outputs(self, block, manual):
        # The final two signals are the outputs, BLOCK first.
        inverse_block = self.invert(block)
        inverse_manual = self.invert(manual)
        self.invert(inverse_block)
        self.invert(inverse_manual)
        return self

    def encode(self):
        return b"".join(
            b"\x00" + a.to_bytes(3, "big") + b.to_bytes(3, "big")
            for a, b in self.gates
        )


def build():
    payee = Circuit(3)
    blocked, saved, cooling = 2, 3, 4
    manual = payee.both(payee.invert(blocked), payee.either(payee.invert(saved), cooling))

    spend = Circuit(3)
    over = spend.either(2, 3)
    over_auto_only = spend.both(spend.invert(over), 4)

    duplicate = Circuit(2)
    duplicate_block = duplicate.both(2, duplicate.invert(3))

    mandate = Circuit(4)
    eligible = mandate.both(mandate.both(2, 3), mandate.both(4, mandate.invert(5)))

    # Compare one byte from each tuple. Full-width verification requires
    # every slice to match. Gas measurements will determine the final width.
    match = Circuit(16)
    differs = 0
    for bit in range(8):
        differs = match.either(differs, match.xor(2 + bit, 10 + bit))

    return {
        "payee-book": payee.outputs(blocked, manual),
        "spend-window": spend.outputs(over, over_auto_only),
        "duplicate-guard": duplicate.outputs(duplicate_block, 0),
        "mandate-check": mandate.outputs(0, mandate.invert(eligible)),
        "match-verifier-byte": match.outputs(differs, 0),
    }


def evaluate(netlist, width, packed):
    """Evaluate the encoded bytes independently of the builder's gate list."""
    if len(netlist) < 14 or len(netlist) % 7:
        raise ValueError("Expected complete NAND records and two output gates")
    signals = [0, 1] + [(packed >> bit) & 1 for bit in range(width)]
    for offset in range(0, len(netlist), 7):
        if netlist[offset] != 0:
            raise ValueError("Expected a NAND record")
        a = int.from_bytes(netlist[offset + 1:offset + 4], "big")
        b = int.from_bytes(netlist[offset + 4:offset + 7], "big")
        if max(a, b) >= len(signals):
            raise ValueError("NAND references a future signal")
        signals.append(1 - (signals[a] & signals[b]))
    return signals[-2] | (signals[-1] << 1)
