<a id="top"></a>

<h1 align="center">Xing</h1>

<p align="center">
  <strong>Give your agent a way to ask for money.</strong><br>
  The agent holds no payment funds and has no key that can transfer them.<br>
  Xing pays exactly the recipient and amount it recorded.
</p>

<p align="center">
  <a href="https://xing-psi-blond.vercel.app/app?demo=1"><strong>Start the public demo ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b">View the read-only dashboard ↗</a>
  &nbsp; · &nbsp;
  <a href="https://2-2-478.tapekit.org/">Replay on DeWEB ↗</a>
  &nbsp; · &nbsp;
  <a href="#run-locally">Run it locally</a>
  &nbsp; · &nbsp;
  <a href="#what-works-today">What works today</a>
</p>

<p align="center">
  <strong>Demo video</strong> · Planned<br>
  <sub>X LAYER MAINNET &nbsp; / &nbsp; TAPEOUT &nbsp; / &nbsp; USDT0<br>
  You can watch the recorded payments and replay their decisions without a wallet.</sub>
</p>

---

Two small payments went through. Then the agent asked to pay the same recipient **0.16 USDT0**, more than its usual amount. Xing dropped the recipient's trust tier from **2 to 0** and left the request waiting for the owner. The payment stayed in the account. [Replay the trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Mainnet transaction](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

Built during the X Layer TapeOut Accelerate event; first commit 3 December 2026. [First commit](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248)

Xing’s payment contracts, nine TapeOut circuits, agent tools, TapeSend relay and DeWEB replay were built during the event. The web console adapted Covenant’s navigation, overview grid, payment ledger and Account settings layouts. [Overview and ledger port](https://github.com/datharnu/xing/commit/9211c26) · [Settings layout port](https://github.com/datharnu/xing/commit/18ee891)

<details>
<summary><strong>Contents</strong></summary>

- [Why Xing exists](#why-xing-exists)
- [Who it’s for and how it earns](#who-its-for-and-how-it-earns)
- [Follow a payment](#follow-a-payment)
- [Watch the evidence](#watch-the-evidence)
- [Built on TapeOut](#built-on-tapeout)
- [How it fits together](#how-it-fits-together)
- [Run locally](#run-locally)
- [What works today](#what-works-today)
- [Planned](#planned)

</details>

## Why Xing exists

Imagine an agent handling recurring subscriptions for a small team. Most invoices look familiar. Then a new recipient appears, or a familiar invoice comes in higher than usual. The owner needs a way to let routine payments through and see what changed when a request needs review.

Xing gives the agent a request-only key. The agent pays for transaction gas in OKB. USDT0 stays in the Xing account until the owner approves a request or the account's rules qualify it for automatic payment. The account checks that the recipient and amount paid are the ones recorded in the request.

## Who it's for and how it earns

### Who it's for

Xing is for people and small teams whose AI agents handle money:

- **A solo founder** whose assistant pays SaaS subscriptions and API bills.
- **A small operations or procurement team** with an agent paying invoices.
- **A developer building agents** who wants spending controls without writing them.

Agent platforms can offer the same request-and-receipt flow to customers who need spending rules they can check.

**How we plan to reach them.** We plan to publish the MCP server and SDK with a one-line install for agent builders, and to share the wallet-free live demo in X Layer and TapeOut developer communities. Anyone can open the demo, replay a recorded payment and see why it paid, waited or was blocked, without connecting a wallet.

### Revenue model (planned)

Xing is free for individuals. Revenue is planned from three places:

1. **A small fee per screened request.** Taken from the account's prepaid balance each time the circuits screen a request. It grows with payment volume, not with seats, and part of it can go to the designers of the circuits used. This is the foundation of the model, not the main income on its own.
2. **A monthly team tier.** For several agents under one account, mandate management, audit history, and CSV and JSON exports. Teams pay for it because they need a record of what each agent was allowed to do and why.
3. **Agent platforms.** Platforms that run agents for their customers integrate Xing's request-and-receipt flow, so they can offer verifiable spending limits without building them.

Prices are proposed and untested. The current demo collects no Xing fees.

### Why users pay and keep using it

- **One bad payment costs more than the fees.** A misdirected or inflated payment can cost more than a year of Xing fees, and Xing is built to catch it.
- **The account gets more useful over time.** Payee history, trust tiers and mandates build up in the account, so owners can approve more routine payments automatically and review only unusual ones. Leaving means starting that history again.
- **There is a record you can check.** Every request, decision and settlement is public on X Layer and can be replayed, which gives finance and audit teams a trail they can verify without trusting Xing.

## Follow a payment

1. **The agent asks.** It submits the recipient and amount. In the recorded demo, the agent had **0.001 OKB** for gas and held **zero USDT0**.
2. **Xing checks the request.** The account checks who is being paid, how much, whether the request looks like a duplicate, and whether the owner has already authorized payments within a limit. TapeOut evaluates those rules on X Layer. Xing records the decisions.
3. **The account pays, waits, or blocks.** An eligible request can settle automatically. A pending request waits for the owner. A blocked request stays unpaid.
4. **The owner can follow what happened.** Xing can relay a public TapeSend alert for a pending, blocked, or settled request. An alert carries the request ID, status, amount, and a short payee label. The console can replay the decisions from the original transaction. [TapeSend evidence and relay limits](docs/tapesend.md)

## Watch the evidence

The [Xing console](https://xing-psi-blond.vercel.app) presents the recorded mainnet transactions and explains why each request paid, waited, or was blocked.

**Start with an unfamiliar payee.** Xing held the request for review. The owner then settled **0.05 USDT0**. This is the manual path. [Request](https://www.oklink.com/x-layer/tx/0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) · [Settlement](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)

**Give a familiar payee a spending limit.** Xing paid **0.04 USDT0** under an owner-approved mandate, a spending permission with a cap and expiry. A later **0.11 USDT0** request crossed the **0.08 USDT0** cap and waited for review. [Automatic payment](https://www.oklink.com/x-layer/tx/0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Over-cap request](https://www.oklink.com/x-layer/tx/0x2faf61b6513f8e10d8697be474b5bf66cd50586b182a7edd1e356cd430a30d23)

**See a hard limit stop a payment.** Request #8 exceeded the single-payment limit by one USDT0 base unit. Xing blocked it and moved no USDT0. Railway delivered the blocked alert as a separate transaction. [Blocked request](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [Blocked alert](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee)

**Replay the decisions yourself.** The [DeWEB edition](https://2-2-478.tapekit.org/) is a read-only HTML page published on X Layer. It reads each recorded transaction and repeats the recorded circuit evaluations at the original block. All **255 evaluations across nine scenarios** matched the main console, including the before-and-after values of rules that remember state. The nine DeWEB scenarios cover requests #1–#6 and the separate settlements for #1–#3, with #5 settling inside its request transaction; later recorded requests, including #9 and #10, replay in the web console. The published file is **7,350 bytes in one chunk**, and the chain readback matched the build. [DeWEB readback and replay evidence](deweb/README.md)

## Built on TapeOut

- **Circuits and processor** apply Xing's spending rules on X Layer and let anyone repeat the recorded evaluations.
- **TapeSend** carries pending, blocked, and settled alerts. TapeSend delivery is verified on chain; the official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests. [Settled #1 alert transaction](https://www.oklink.com/x-layer/tx/0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9) · [Xing inbox](https://xing-psi-blond.vercel.app/inbox)
- **DeWEB** stores Xing's read-only replay page on X Layer.
- **TapeKit** opens that page in a browser so anyone can replay the demo without a wallet. [Open the TapeKit replay](https://2-2-478.tapekit.org/)

<a id="mainnet-deployment"></a>

### Processor and circuit IDs

All nine circuits run on processor `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a` on X Layer mainnet (chain **196**). [Processor on the explorer](https://www.oklink.com/x-layer/address/0x5817b9cd1c6bff45934f4c184734be5d95e20e5a)

| ID | Circuit | What it checks |
| ---: | --- | --- |
| 1 | Payee Book | Whether the recipient is known, cooling off, or blocked |
| 2 | Spend Window | Payment, daily, and automatic spending limits |
| 3 | Duplicate Guard | Recently requested recipient and amount pairs |
| 4 | Mandate Check | Whether an owner's spending permission covers the request |
| 5 | Match Verifier | Whether settlement used the recorded recipient and amount |
| 6 | Anomaly Guard | Whether the amount exceeds the payee's usual range |
| 7 | Velocity Guard | How many requests arrived in the current window |
| 8 | Trust Ladder | How clean payments, anomalies, and rejections change payee trust |
| 9 | Panic Latch | Whether consecutive blocks should freeze the account |

## How it fits together

- [**Xing contracts**](src/) hold funds, enforce owner and agent permissions, and record request and settlement decisions.
- [**TapeOut circuits**](circuits/) evaluate the nine spending checks. Xing published their logic to a dedicated processor and pins the published hashes in its registry. [Circuit rules and bit layouts](docs/circuit-spec.md) · [Publication receipts](deployments/xlayer.json) · [Test certificates](deployments/xlayer-certificates.json)
- [**Web console**](web/) lets the owner manage the account and lets anyone inspect recorded decisions. It exports CSV and exposes read-only decision JSON. [Hosting notes](docs/hosting.md)
- [**Agent tools**](docs/agent-integration.md) provide a TypeScript SDK and MCP tools for submitting requests and reading their status and receipts.
- [**TapeSend relay**](docs/tapesend.md) uses a separate crier key to post alerts through the restricted herald. The owner retains control of the sender circuit.
- [**DeWEB build**](deweb/) packages the wallet-free replay page for TapeKit.

<details>
<summary><strong>Mainnet addresses and decision records</strong></summary>

X Layer mainnet, chain **196**.

- [Circuit registry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) · `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`
- [Xing factory](https://www.oklink.com/x-layer/address/0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88) · `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`
- [Demo account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) · `0xc4caddfec442d6de398e54edebd43c22cef02a5b`

The original [mainnet demo journal](deployments/xlayer-demo.json) contains six requests and three separate manual settlements. One settlement ran automatically inside its request transaction. Of the 255 replayed evaluations, 208 were Match Verifier evaluations across four settlements. The `Decision` event carries the inputs and prior latch state. `LatchState` carries the validated next state. [Verification notes](docs/tapeout-verification.md)

</details>

## Run locally

Use Node.js 22 for the web console and Foundry for the contract tests.

```sh
cd web
npm install
npm run dev
```

Open the local URL and choose **Open app → Open live demo**. Use `/app?tx=0x…` for a specific transaction, `/app?account=0x…` for an account, or `/api/decisions/<txHash>` for JSON. Open `/attack` to replay three recorded requests that stayed unpaid, or `/certificates` to compare the tested circuit hashes with the published ones. Set `XLAYER_RPC_URL` on the server to use an alternative X Layer RPC.

From the repository root:

```sh
forge test
python3 -B -m unittest discover -s circuits -v
python3 -B circuits/prove.py
```

The local Foundry suite uses test doubles. The optional fork rehearsal uses the deployed TapeOut processor and can exercise real X Layer USDT0 inside a disposable Anvil fork. Replace the placeholder with a public address holding at least 5 USDT0. Anvil impersonates that address only inside the fork.

```sh
XLAYER_FORK_USDT0_HOLDER=0xYOUR_PUBLIC_HOLDER_ADDRESS \
XING_SETTLEMENT_REHEARSAL=1 python3 -B circuits/rehearse.py
```

For a read-only deployment funding check, run `python3 -B circuits/deploy.py --owner 0xYOUR_PUBLIC_ADDRESS` with the public owner address. [Agent setup](docs/agent-integration.md) · [Separate-recipient rehearsal](docs/separate-recipient.md)

## What works today

- **Payments and replay are live on mainnet with small demo balances.** Request #10 paid **0.01 USDT0** to a recipient distinct from the owner and agent. The balance changes matched the transfer, and the recorded evaluations matched on replay across the request and settlement. [Separate-recipient proof](docs/separate-recipient.md). The owner signed a **0.01 USDT0** deposit through the web UI. The recorded manual settlements used a terminal signer. [Deposit receipt](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a)
- **Pending, blocked, and settled alerts landed.** All eight verified alerts matched the owner's stored inbox digests. Railway delivered the pending and blocked examples with the laptop relay stopped. The fallback viewer shows the first alert and the live count. After a gas top-up, Railway delivered the pending alert for request #9 and the settled alert for request #10. [Pending alert](https://www.oklink.com/x-layer/tx/0x8efe30bce567b8d2f679608863372cfaeb411ce170f1cc9cc41c922e034fb98b) · [Settled alert](https://www.oklink.com/x-layer/tx/0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85) · [Fallback inbox](https://xing-psi-blond.vercel.app/inbox) · [Receipts and limits](docs/tapesend.md)
- **You can inspect the demo without connecting a wallet.** On a physical phone, the hosted console replayed the trust reset and matched all eight circuit evaluations. [Phone screenshot](docs/evidence/phone-replay.jpg) All nine published scenarios passed in the TapeKit gateway. [Live demo](https://xing-psi-blond.vercel.app/app?demo=1) · [DeWEB evidence](deweb/README.md)
- **The contracts have no third-party audit.** Local tests, fork rehearsals, and recorded mainnet receipts provide the current evidence. [Verification notes](docs/tapeout-verification.md)

## Planned

- Verify official TapeSend inbox display once the client recognizes the live X Layer Hub implementation. [TapeSend notes](docs/tapesend.md)
- Record the demo video. [Demo script](docs/demo-script.md) · [Submission draft](docs/submission.md)

[Back to top](#top)
