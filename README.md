# Xing

Xing is a proposed payment account for AI agents on X Layer. The agent submits requests. The owner or the account's bounded auto-pay policy authorizes settlement to the exact recipient and amount stored with the request.

This repository currently contains the circuit specification, TapeOut verification notes, and nine original combinational and stateful netlists. Local truth-table tests pass. The Foundry baseline implements request screening and exact settlement against nine circuit interfaces. The X Layer fork rehearsal published all nine circuits, settled 5 USDT0 through the deployed token implementation, and replayed 60 account decisions. Mainnet deployment and the app are pending. The Foundry suite uses test doubles for the token and TapeOut processor.

```sh
forge test
python3 -B -m unittest discover -s circuits -v
python3 -B circuits/rehearse.py
```

The rehearsal requires Foundry's Anvil and Cast plus access to the X Layer RPC. It creates a disposable local fork and uses Anvil's unlocked test account.

- [Circuit specification](docs/circuit-spec.md)
- [TapeOut verification](docs/tapeout-verification.md)

To extend the fork rehearsal through account deployment, an agent request, an unauthorized settlement check, owner settlement, and receipt validation:

```sh
XING_SETTLEMENT_REHEARSAL=1 python3 -B circuits/rehearse.py
```

This mode uses the deployed TapeOut processor implementation on the fork and a local test ERC-20. It prints measured request and settlement gas after a matching receipt.

To exercise the X Layer USDT0 contract and the factory's initial deposit on the
fork, set `XLAYER_FORK_USDT0_HOLDER` to a public address with at least 5 USDT0
at the fork block. The script impersonates that address only inside Anvil.

```sh
XLAYER_FORK_USDT0_HOLDER=0xYOUR_PUBLIC_ADDRESS \
XING_SETTLEMENT_REHEARSAL=1 python3 -B circuits/rehearse.py
```
