# Xing

Xing is a proposed payment account for AI agents on X Layer. The agent submits requests. The owner or the account's bounded auto-pay policy authorizes settlement to the exact recipient and amount stored with the request.

This repository currently contains the circuit specification, TapeOut verification notes, and nine original combinational and stateful netlists. Local truth-table tests pass. The Foundry baseline implements request screening and exact settlement against nine circuit interfaces. The X Layer fork rehearsal published all nine circuits, settled 5 USDT0 through the deployed token implementation, and replayed 60 account decisions. The Xing processor, nine circuits, registry, and factory are deployed on X Layer mainnet. The local web console is implemented. Hosted access and the live demo-account scenarios are pending. The Foundry suite uses test doubles for the token and TapeOut processor.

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

## X Layer deployment readiness

```sh
python3 -B circuits/deploy.py --owner 0xYOUR_PUBLIC_ADDRESS
```

Read-only mode checks chain ID, token precision, owner balances, publication
fees from the fork, and the local netlist hashes. Publication fees exclude gas.

The separate broadcast mode uses a local Foundry keystore, publishes the nine
circuits, verifies their stored bytes, and deploys the registry and factory.
It saves confirmed receipts and addresses to `deployments/xlayer.json`. Keep
that manifest between attempts. If a command times out after submitting a
transaction, reconcile the transaction on-chain before retrying. The completed mainnet deployment is recorded in [the deployment manifest](deployments/xlayer.json).

## Web console

From the repository root:

```sh
cd web
npm install
npm run dev
```

Open the local URL printed by Next.js. Use an injected X Layer wallet to
create an account or sign a request, approval, or rejection. The decision
log can be opened without a wallet with `?tx=0x…`. Public account views
accept `?account=0x…`. The server proxies read-only calls to X Layer.
Set `XLAYER_RPC_URL` in the server environment if using another provider.

## Mainnet demo account

The deployment owner uses its existing `xing-owner` keystore. Create a
separate encrypted local request-only signer, then create the demo account:

```sh
cast wallet new xing-agent
python3 -B circuits/demo.py setup
```

Setup deposits 5 USDT0 into the owner-controlled account and gives the agent
up to 0.001 native OKB for request gas. The agent receives no USDT0. Run the
live scenarios after setup:

```sh
python3 -B circuits/demo.py scenarios
```

Payments return to the owner wallet, which doubles as the demo recipient.
The scenario runner waits for the next velocity window when needed and
records public receipts and replay results in `deployments/xlayer-demo.json`.
If a signed call times out, reconcile the on-chain transaction before retrying.
