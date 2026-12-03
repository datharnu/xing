# Xing

Xing is a proposed payment account for AI agents on X Layer. The agent submits requests. The owner or the account's bounded auto-pay policy authorizes settlement to the exact recipient and amount stored with the request.

This repository currently contains the circuit specification, TapeOut verification notes, and five original combinational netlists. Local truth-table tests pass. Xing contracts, circuit publication on mainnet, and the app are pending.

```sh
python3 -B -m unittest discover -s circuits -v
python3 -B circuits/rehearse.py
```

The rehearsal requires Foundry's Anvil and Cast plus access to the X Layer RPC. It creates a disposable local fork and uses Anvil's unlocked test account.

- [Circuit specification](docs/circuit-spec.md)
- [TapeOut verification](docs/tapeout-verification.md)
