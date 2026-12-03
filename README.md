# Xing

**The wallet where the agent holds nothing.** AI agents request payments on X Layer. A Xing account uses nine TapeOut circuits to screen each request, then pays the stored recipient and amount only after owner approval or bounded auto-pay.

**Live on X Layer mainnet · chain 196 · USDT0.** The demo agent received 0.001 OKB for gas and held zero USDT0.

- **Web console:** [Open Xing](https://xing-psi-blond.vercel.app) or [go straight to the live demo](https://xing-psi-blond.vercel.app/app?demo=1). The demo requires no wallet.
- **DeWEB:** [DeWEB edition on TapeKit](https://2-2-478.tapekit.org/). The X Layer page replays recorded decisions directly on TapeOut, including latch pre-state. A clean browser replay matched all eight trust-reset evaluations.
- **First proof:** [Replay the trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19). Two clean payments earned tier 2. The anomalous request dropped the recipient to tier 0 and stayed pending.

## Mainnet deployment

- [TapeOut processor](https://www.oklink.com/x-layer/address/0x5817b9cd1c6bff45934f4c184734be5d95e20e5a) · `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a`
- [Circuit registry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) · `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`
- [Xing factory](https://www.oklink.com/x-layer/address/0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88) · `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`
- [Demo account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) · `0xc4caddfec442d6de398e54edebd43c22cef02a5b`

Xing created a dedicated processor instance through the TapeOut factory to publish the nine original circuit netlists under one address. TapeOut's deployed processor implementation evaluates the circuits. The Xing registry pins each published netlist hash.

| ID | Circuit | How Xing uses it |
| --- | --- | --- |
| 1 | Payee Book | Screens known, cooling, and blocked recipients |
| 2 | Spend Window | Screens per-payment, daily, and auto-pay limits |
| 3 | Duplicate Guard | Checks recently admitted recipient/amount pairs |
| 4 | Mandate Check | Evaluates whether a live mandate covers auto-pay |
| 5 | Match Verifier | Checks every byte of the stored recipient and amount during settlement |
| 6 | Anomaly Guard | Flags invoices above the payee's typical amount |
| 7 | Velocity Guard | Steps the request counter latch |
| 8 | Trust Ladder | Steps each payee's tier on settlement, anomaly, or rejection |
| 9 | Panic Latch | Steps the consecutive-block latch and can freeze the account |

[Publication receipts and pinned hashes](deployments/xlayer.json) · [Circuit rules and bit layouts](docs/circuit-spec.md)

## Who it is for

Xing is for individuals and small teams running agents that handle subscriptions, bills, purchases, or API spend. Agent platforms can integrate the same request and receipt flow for customers who want verifiable spending limits. The planned distribution is through agent integrations, MCP, and the public demo.

**Revenue model.** Xing plans a small fee per screened request and a team tier for multiple agents, mandate management, and audit history. The current mainnet demo collects no Xing fees. Payee history and earned trust let owners delegate more routine payments as evidence accumulates.

## What the mainnet demo proves

- **Unknown payee:** the [request needed review](https://www.oklink.com/x-layer/tx/0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) and the owner [settled 0.05 USDT0](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc).
- **Trust:** two clean settlements earned tier 2. The [0.16 USDT0 anomaly](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) reset it to tier 0 and required review.
- **Mandate:** Xing [auto-paid 0.04 USDT0](https://www.oklink.com/x-layer/tx/0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d). The [0.11 USDT0 request](https://www.oklink.com/x-layer/tx/0x2faf61b6513f8e10d8697be474b5bf66cd50586b182a7edd1e356cd430a30d23) exceeded its 0.08 USDT0 cap and required review.
- **Wallet signing:** the owner signed a [0.01 USDT0 deposit](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a) through the Web UI. The recorded settlements above used the terminal signer.

Six request transactions and three manual settlement transactions emitted **255 replayed circuit evaluations**, including 208 byte-slice Match Verifier checks across four successful settlements. One settlement ran automatically within its request transaction. Replay uses the recorded block, processor, circuit ID, and input bytes. Stateful decisions also record the latch pre-state in `Decision` and the validated next state in `LatchState`. The Web UI independently matched all eight evaluations for the anomaly transaction.

[Mainnet receipts and replay results](deployments/xlayer-demo.json) · [Verification notes](docs/tapeout-verification.md)

## Run Xing locally

Use Node.js 22 and Foundry for the web console and contract tests.

```sh
cd web
npm install
npm run dev
```

Open the URL shown by Next.js, then **Open app → Open live demo**. Read-only links support `/app?demo=1`, `/app?tx=0x…`, and `/app?account=0x…`. The server uses the public X Layer RPC by default. Set the server-side `XLAYER_RPC_URL` to use another provider. [Hosting and phone checks](docs/hosting.md)

From the repo root, run the Foundry suite and exhaustive local netlist tests:

```sh
forge test
python3 -B -m unittest discover -s circuits -v
```

The Foundry suite uses test doubles for the token and processor. The fork rehearsal uses the deployed TapeOut processor implementation and can exercise the real X Layer USDT0 contract using a public holder address with at least 5 USDT0. Anvil impersonates the holder only within the disposable fork.

```sh
XLAYER_FORK_USDT0_HOLDER=0xYOUR_PUBLIC_HOLDER_ADDRESS \
XING_SETTLEMENT_REHEARSAL=1 python3 -B circuits/rehearse.py
```

Use `python3 -B circuits/deploy.py --owner 0xYOUR_PUBLIC_ADDRESS` for a read-only deployment funding check. [Source contracts](src/) · [Circuit tools](circuits/) · [Console](web/)

## Agent tools and public evidence

- The [TypeScript SDK and MCP setup](docs/agent-integration.md) cover request submission, status, preflight, and receipts.
- Open `/attack` for wallet-free replay of three recorded mainnet requests that stayed unpaid. Open `/certificates` to compare the nine tested netlist hashes with the registry and processor.
- The decision view exports CSV. The public read-only endpoint at `/api/decisions/<txHash>` returns the decoded on-chain decisions and receipts as JSON.
- Run `python3 -B circuits/prove.py` from the repository root to regenerate the exhaustive test certificates. [Certificate manifest](deployments/xlayer-certificates.json).
- [Separate-recipient rehearsal](docs/separate-recipient.md) · [Submission draft](docs/submission.md).

## Current limits

- **No third-party audit.** Mainnet demo balances are small.
- The recorded demo payments returned to the owner's separate wallet outside the Xing account.
- The request-only agent needs native OKB for transaction gas. The agent has no access to the account's USDT0 balance or owner methods.
- The hosted demo and trust-reset replay were verified at 375 px without a connected wallet.
- The circuit certificates record exhaustive test coverage.
- Six TapeSend alerts covering pending, blocked, and settled requests matched their stored X Layer inbox digests. Railway delivered the pending and blocked examples with the Mac relay stopped. At the last balance check the crier was below the relay's minimum balance for another send. [TapeSend receipts and limits](docs/tapesend.md) · [Fallback inbox proof](https://xing-psi-blond.vercel.app/inbox).
- The live DeWEB replay file is 7,350 bytes in one chunk. Its chain readback matched the build SHA-256, and the published code matched all 255 evaluations across nine scenarios against the hosted console API. All nine scenarios also passed directly in the gateway browser. [DeWEB receipts and readback](deweb/README.md).

## Planned

- Verify official TapeSend display once the client recognizes the live X Layer Hub implementation.
- Recover the original pre-signing opener fee disclosure and activation fee read, if saved. Historical chain reads, both openings, and the zero-value activation are recorded.
- Record the demo video, verify a settlement to a recipient distinct from the owner wallet, and check the hosted demo on a physical phone. [Demo script](docs/demo-script.md).
