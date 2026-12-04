# TapeOut Accelerate submission

## Access links

- [Start the public demo](https://xing-psi-blond.vercel.app/app?demo=1) to replay the Trust Ladder reset, trace a payment, and verify TapeSend alerts without connecting a wallet.
- [View the read-only dashboard](https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) to inspect the demo account balance, payment requests, and spending rules.
- [DeWEB replay on TapeKit](https://2-2-478.tapekit.org/) · [GitHub repository](https://github.com/datharnu/xing)

DeWEB name: `tape://2.2.478.tape/`

Demo video · **TODO:** add the finished recording link.

## Product or service

**Agents shouldn’t get a wallet. They should earn a credit line.** Agent asks, account decides, settlement is verified, everything replays. Xing screens requests through a fixed set of nine TapeOut circuits. It pays automatically under owner-defined policy, holds for the review queue, or blocks. The agent cannot transfer Xing funds directly, and loss is bounded by owner limits, mandates and hard caps.

## Four primitives

- **Capability Separation.** The agent submits requests and the account retains control of funds. [Contract authority](../src/XingAccount.sol#L187-L241) · [Request replay](https://xing-psi-blond.vercel.app/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf)
- **Match Verifier.** The transfer must match the recipient and amount recorded in the request. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#match-verifier-byte) · [Settlement replay](https://xing-psi-blond.vercel.app/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)
- **Trust Ladder.** Saved payees can earn or lose trust on chain. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#trust-ladder) · [Trust reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)
- **Panic Latch.** Consecutive hard blocks inside the risk window can freeze the account. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#panic-latch) · [Replay showing latch state](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Freeze test](ASSURANCE.md)

## Target users and how to reach them

Xing is for people and small teams whose AI agents handle money:

- **A solo founder** whose assistant pays SaaS subscriptions and API bills.
- **A small operations or procurement team** with an agent paying invoices.
- **A developer building agents** who wants spending controls without writing them.

Agent platforms can offer the same request-and-receipt flow to customers who need spending rules they can check.

**How we plan to reach them.** We plan to publish the MCP server and SDK with a one-line install for agent builders, and to share the wallet-free live demo in X Layer and TapeOut developer communities. Anyone can open the demo, replay a recorded payment and see why it paid, waited or was blocked, without connecting a wallet.

## Revenue model (proposed)

The demo charges no Xing fees. The proposed model has three revenue sources:

1. **A small fee per screened request.** Taken from the account's prepaid balance each time the circuits screen a request. It grows with payment volume, not with seats, and part of it can go to the designers of the circuits used. This is the foundation of the model, not the main income on its own.
2. **A monthly team tier.** For several agents under one account, mandate management, audit history, and CSV and JSON exports. Teams pay for it because they need a record of what each agent was allowed to do and why.
3. **Agent platforms.** Platforms that run agents for their customers integrate Xing's request-and-receipt flow, so they can offer verifiable spending limits without building them.

Prices are proposed and untested. The current demo collects no Xing fees. The [commercial assumptions](commercial.md#proposed-pricing-example) show the monthly and annual fee calculation with unpriced inputs.

## Why users would pay and keep using it

- **Reduce avoidable payment losses.** A misdirected or inflated payment may cost more than a year of Xing fees, depending on pricing and payment size. [Worked example](commercial.md#proposed-pricing-example)
- **The account gets more useful over time.** Payee history, trust tiers and mandates build up in the account, so owners can approve more routine payments automatically and review only unusual ones.
- **There is a record you can check.** Finance and audit teams can inspect the on-chain receipts and replay recorded circuit decisions at their original blocks.

## TapeOut features used and why

| Feature | What Xing uses it for |
| --- | --- |
| Circuits | Encode spending limits, payee trust, freezes and transfer matching. |
| Processor | Runs the published circuits on X Layer during screening and settlement. |
| TapeSend | Delivers pending, blocked and settled alerts. |
| DeWEB | Stores the read-only replay page on X Layer. |
| TapeKit | Opens the deployed replay page without a wallet. |

The recorded inputs, outputs and latch state let anyone repeat the checks at the original block, including the stateful Trust Ladder and Panic Latch. All **255 circuit evaluations across nine DeWEB scenarios** matched. The replay edition is **7,350 bytes in one chunk**. [Replay evidence](../deweb/README.md)

TapeSend delivery is verified on chain; the official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests. All **eight verified alerts** matched their stored inbox digests. [TapeSend evidence](tapesend.md) · [Xing inbox](https://xing-psi-blond.vercel.app/inbox)

**FabX and TapeCode** · Neither is listed in the integration evidence. **TODO:** confirm whether either was evaluated.

## Mainnet processor and circuit IDs

X Layer processor: `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a`

1. Payee Book
2. Spend Window
3. Duplicate Guard
4. Mandate Check
5. Match Verifier
6. Anomaly Guard
7. Velocity Guard
8. Trust Ladder
9. Panic Latch

[Deployment manifest](../deployments/xlayer.json)

## What was built during the event

The [first commit](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248) is dated 3 December 2026. The repo records payment contracts, nine TapeOut circuits, agent tools, a hosted TapeSend relay and DeWEB replay. [Dated build log](../README.md#what-was-built-when)

## Evidence and limits

The mainnet demo uses small balances and has no third-party audit. The agent has request authority only. Owner authorization gates manual settlement and withdrawal, and auto-pay follows the contract’s recorded rules. [Contract proof and threat model](../README.md#what-makes-xing-different) Recorded scenarios show manual approval, mandate auto-pay and over-cap fallback, and a trust reset after an anomalous request. Request #10 settled 0.01 USDT0 to a distinct recipient. The hosted console replayed the trust reset on a physical phone and matched all eight circuit evaluations. [Settlement evidence](separate-recipient.md) · [Phone screenshot](evidence/phone-replay.jpg)

## Supporting material

[Verification](VERIFY.md) · [Assurance](ASSURANCE.md) · [Business model](BUSINESS.md) · [Simulated benchmark](BENCHMARK.md) · [Package release checklist](PUBLISH.md) · [Deliberate exclusions](../README.md#what-xing-deliberately-does-not-do)

## Before sending the form

- Verify the public access links in a private browser window and replay the trust reset without a wallet.
- Add the finished demo video URL and confirm its runtime is under three minutes.
- Submit through the [official Google Form](https://forms.gle/EoDNbxQ65dev1wFd9) by **7 December 2026 at 23:59 UTC**.
