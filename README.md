**Problem** · An AI agent needs to request routine expenses while an owner keeps control of payment funds.<br>
**Solution** · Agent asks, account decides, settlement is verified, everything replays.<br>
**TapeOut usage** · Stateful circuits screen and verify payments, TapeSend delivers alerts, and DeWEB plus TapeKit publish wallet-free replay.<br>
**Links** · [Public demo](https://xing-psi-blond.vercel.app/app?demo=1) · [Read-only dashboard](https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) · [DeWEB replay](https://2-2-478.tapekit.org/) · [Repo](https://github.com/datharnu/xing)<br>
**Video** · TODO: add the finished demo link.

### Judging criteria

| Criterion | Where to check |
| --- | --- |
| User Value & Commercial Potential | [Who pays, proposed economics and demand evidence](docs/BUSINESS.md) |
| Innovation | [Capability Separation, Match Verifier, Trust Ladder, and Panic Latch](#what-makes-xing-different) |
| Ecosystem Integration | [TapeOut features and replay](#tapeout-features-used-and-why) · [TapeSend receipts](docs/tapesend.md) |
| Product Readiness & UX | [Public walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) · [Read-only dashboard](https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) |
| Demo Video | TODO: add the finished video link |

<a id="top"></a>

<h1 align="center">Xing</h1>

**Agents shouldn’t get a wallet. They should earn a credit line.**

---

Built during the X Layer TapeOut Accelerate event; first commit 3 December 2026. [First commit](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248)

Xing’s payment contracts, nine TapeOut circuits, agent tools, TapeSend relay and DeWEB replay were built during the event.

<details>
<summary><strong>Contents</strong></summary>

- [A familiar payee sends a larger invoice](#a-familiar-payee-sends-a-larger-invoice)
- [Xing gives agents a request key](#xing-gives-agents-a-request-key)
- [Who it’s for and how it earns](#who-its-for-and-how-it-earns)
- [From payment request to receipt](#from-payment-request-to-receipt)
- [What makes Xing different](#what-makes-xing-different)
- [Watch the evidence](#watch-the-evidence)
- [Built on TapeOut](#built-on-tapeout)
- [What each key can do](#what-each-key-can-do)
- [What was built when](#what-was-built-when)
- [Threat model and limitations](#threat-model-and-limitations)
- [Run locally](#run-locally)
- [What works today](#what-works-today)
- [What Xing deliberately does not do](#what-xing-deliberately-does-not-do)

</details>

## A familiar payee sends a larger invoice

An agent handles recurring bills for a small team. Two payments to the same recipient go through. The next invoice is larger than usual. The owner wants routine bills paid automatically and a chance to check this one before money moves.

In Xing's recorded demo, the larger request dropped the recipient's trust tier from **2 to 0** and waited for the owner. No funds moved for that request. [Replay the trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Mainnet transaction](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

## Xing gives agents a request key

The agent submits a recipient and amount with a request-only key. It pays transaction gas in OKB. The recorded demo agent held zero USDT0, and its key has no authority to transfer funds from the Xing account. [Agent permissions and recorded evidence](docs/ASSURANCE.md)

Xing uses nine TapeOut circuits on X Layer to screen requests and verify settlement. The account records its decision and pays automatically, holds the request for the owner, or blocks it. The Match Verifier checks that settlement matches the recorded recipient and amount. Recorded circuit evaluations replay from the chain, including stateful before and after values. [Account implementation](src/XingAccount.sol) · [Verification guide](docs/VERIFY.md)

[Open the public demo](https://xing-psi-blond.vercel.app/app?demo=1) · [Replay on DeWEB](https://2-2-478.tapekit.org/)

## Who it's for and how it earns

### Who it's for

Xing is for people and small teams whose AI agents handle money:

- **A solo founder** whose assistant pays SaaS subscriptions and API bills.
- **A small operations or procurement team** with an agent paying invoices.
- **A developer building agents** who wants spending controls without writing them.

Agent platforms can offer the same request-and-receipt flow to customers who need spending rules they can check.

**How we plan to reach them.** We plan to publish the MCP server and SDK with a one-line install for agent builders, and to share the wallet-free live demo in X Layer and TapeOut developer communities. Anyone can open the demo, replay a recorded payment and see why it paid, waited or was blocked, without connecting a wallet.

### Revenue model (proposed)

The demo collects no Xing fees. The proposed model has three revenue sources:

1. **A small fee per screened request.** Taken from the account's prepaid balance each time the circuits screen a request. It grows with payment volume, not with seats, and part of it can go to the designers of the circuits used. This is the foundation of the model, not the main income on its own.
2. **A monthly team tier.** For several agents under one account, mandate management, audit history, and CSV and JSON exports. Teams pay for it because they need a record of what each agent was allowed to do and why.
3. **Agent platforms.** Platforms that run agents for their customers integrate Xing's request-and-receipt flow, so they can offer verifiable spending limits without building them.

Prices are proposed and untested. The current demo collects no Xing fees. The [commercial assumptions](docs/commercial.md#proposed-pricing-example) show the monthly and annual fee calculation with unpriced inputs.

### Why users pay and keep using it

- **Reduce avoidable payment losses.** A misdirected or inflated payment may cost more than a year of Xing fees, depending on pricing and payment size. [Worked example](docs/commercial.md#proposed-pricing-example)
- **The account gets more useful over time.** Payee history, trust tiers and mandates build up in the account, so owners can approve more routine payments automatically and review only unusual ones.
- **There is a record you can check.** Finance and audit teams can inspect the on-chain receipts and replay recorded circuit decisions at their original blocks.

### Alternatives, demand, and distribution

[Competition comparison](docs/commercial.md#competition) · [Demand evidence TODOs](docs/commercial.md#demand-evidence) · [Distribution plan](docs/commercial.md#go-to-market)

**Install from a clone** · After packing the SDK and MCP server, run `npm install /tmp/xing-sdk-0.1.0.tgz /tmp/xing-mcp-0.1.0.tgz`. [60-second quickstart](docs/agent-integration.md#60-second-quickstart) · [Publish checklist](docs/PUBLISH.md)

## From payment request to receipt

```text
Agent submits recipient and amount → Xing account applies TapeOut rules
  ├─ Qualifies for automatic payment → verify settlement → paid
  ├─ Needs owner review              → wait for approval → verify settlement if approved
  └─ Hits a blocking rule            → blocked
TapeSend relay can alert the owner about paid, waiting, or blocked requests.
```

The account holds USDT0 and applies the rules. A request can qualify for automatic payment when it clears screening, the payee is saved, and a live mandate or earned trust permits the amount. The account also checks that it has enough funds. The owner can approve or reject a pending request. On settlement, the Match Verifier checks the transfer against the recorded recipient and amount. [Account request and settlement code](src/XingAccount.sol)

The account records circuit inputs and prior latch state in `Decision` events and validated next state in `LatchState` events. The web console uses those records to inspect and replay decisions. A separate relay posts status alerts through TapeSend. [Replay verification](docs/tapeout-verification.md) · [TapeSend delivery](docs/tapesend.md)

### Glossary

- **Trust tier** is the on-chain level earned by a saved recipient through clean payments. It can fall when the recipient’s activity changes.
- **Mandate** is an owner-approved spending permission for a recipient, with limits and an expiry.
- **Crier key** signs alert submissions and pays their gas.
- **Herald** is the contract that checks the alert against Xing’s recorded request state before posting it through TapeSend.
- **Base unit** is the smallest indivisible amount of a token. USDT0 uses six decimal places, so one base unit is 0.000001 USDT0.

## What makes Xing different

- **Trust Ladder.** Successful routine payments earn trust on chain, and unusual activity can remove it. In the recorded trust reset, a larger-than-usual invoice took the recipient from tier **2 to 0**, and that request stayed unpaid pending approval. [Replay the trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)
- **Panic Latch.** The circuit remembers recent blocked activity and can freeze payment attempts. This behavior is covered by the [account test](test/XingAccount.t.sol) and the [freeze path](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L370-L381).
- **Match Verifier.** Settlement reads the stored recipient and amount, measures token balance changes, and compares the requested and executed bytes. A mismatch reverts the transfer. [Settlement implementation](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L278-L307) · [Separate-recipient proof](docs/separate-recipient.md)
- **Capability Separation.** The agent held zero USDT0 in the recorded demo. It can call [`request`](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L191-L198), which may trigger a payment under [the contract’s auto-pay rules](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L224-L237). [`onlyOwner`](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L106-L109) protects [manual settlement](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L239-L241) and [withdrawal](https://github.com/datharnu/xing/blob/5f2e771dcbfdfd6c22d02ee322aa9dd15bfb56af/src/XingAccount.sol#L187-L189). The agent key has no direct transfer authority over the funds held by Xing. [Agent permission invariant](test/XingAccount.t.sol) · [Request replay](https://xing-psi-blond.vercel.app/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf)

```text
Agent key → request → contract rules → eligible auto-pay from Xing
Owner key → manual settlement or withdrawal → Xing
```

## Watch the evidence

The [Xing console](https://xing-psi-blond.vercel.app) presents the recorded mainnet transactions and explains why each request paid, waited, or was blocked.

**Start with an unfamiliar payee.** Xing held the request for review. The owner then settled **0.05 USDT0**. This is the manual path. [Request](https://www.oklink.com/x-layer/tx/0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) · [Settlement](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)

**Give a familiar payee a spending limit.** Xing paid **0.04 USDT0** under an owner-approved mandate, a spending permission with a cap and expiry. A later **0.11 USDT0** request crossed the **0.08 USDT0** cap and waited for review. [Automatic payment](https://www.oklink.com/x-layer/tx/0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Over-cap request](https://www.oklink.com/x-layer/tx/0x2faf61b6513f8e10d8697be474b5bf66cd50586b182a7edd1e356cd430a30d23)

**See a hard limit stop a payment.** Request #8 exceeded the single-payment limit by one USDT0 base unit. Xing blocked it and moved no USDT0. Railway delivered the blocked alert as a separate transaction. [Blocked request](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [Blocked alert](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee)

**Replay the decisions yourself.** The [DeWEB edition](https://2-2-478.tapekit.org/) is a read-only HTML page published on X Layer. It reads each recorded transaction and repeats the recorded circuit evaluations at the original block. All **255 circuit evaluations across nine DeWEB scenarios** matched the main console, including the before-and-after values of rules that remember state. The nine DeWEB scenarios cover requests #1–#6 and the separate settlements for #1–#3, with #5 settling inside its request transaction; later recorded requests, including #9 and #10, replay in the web console. The published file is **7,350 bytes in one chunk**, and the chain readback matched the build. [DeWEB readback and replay evidence](deweb/README.md)

## Built on TapeOut

### TapeOut features used and why

| Feature | What Xing uses it for |
| --- | --- |
| Circuits | Encodes spending limits, repeat invoices, payee risk, trust, freezes, and transfer matching. |
| Processor | Runs the published circuits on X Layer during screening and settlement. |
| TapeSend | Delivers pending, blocked, and settled alerts to the owner’s inbox. |
| DeWEB | Publishes the recorded replay page on X Layer. |
| TapeKit | Opens the DeWEB replay in a browser without a wallet. |

Circuits make the checks independently replayable at the original block, including rules that remember state, such as the Trust Ladder and Panic Latch. [Verification notes](docs/tapeout-verification.md)

TapeSend delivery is verified on chain; the official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests. [Xing inbox](https://xing-psi-blond.vercel.app/inbox) · [TapeSend evidence](docs/tapesend.md)

**FabX and TapeCode** · Neither is listed in Xing’s deployment or integration evidence. **TODO:** confirm whether either was evaluated.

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

## What each key can do

| Actor | What it can do | What the evidence establishes |
| --- | --- | --- |
| Agent key | Submit a recipient and amount to the account. | The account accepts requests from its configured agent. A request can trigger automatic payment only through the account's eligibility checks. [Request code](src/XingAccount.sol#L191-L237) |
| Owner key | Set spending rules, approve or reject pending requests, and withdraw account funds. | The contract checks owner authority on these calls. [Account code](src/XingAccount.sol) · [Permission invariant](docs/VERIFY.md) |
| Xing account | Hold USDT0, evaluate rules through TapeOut, and execute qualifying settlements. | The registry pins the published circuit hashes, and the account checks settlement against the recorded payment. [Registry and account code](src/) · [Circuit publication](deployments/xlayer.json) |
| Crier key | Submit an alert through the restricted herald. | The herald restricts the caller and checks the payload against the recorded request before posting to TapeSend. [Herald code](src/XingCrierHerald.sol) · [Delivery evidence](docs/tapesend.md) |

The [SDK and MCP tools](docs/agent-integration.md) submit requests and read receipts. The [web console](web/) supports owner actions and public inspection. [DeWEB](deweb/) packages the wallet-free replay for TapeKit.

<details>
<summary><strong>Mainnet addresses and decision records</strong></summary>

X Layer mainnet, chain **196**.

- [Circuit registry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) · `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`
- [Xing factory](https://www.oklink.com/x-layer/address/0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88) · `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`
- [Demo account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) · `0xc4caddfec442d6de398e54edebd43c22cef02a5b`

The original [mainnet demo journal](deployments/xlayer-demo.json) contains six requests and three separate manual settlements. One settlement ran automatically inside its request transaction. Of the 255 replayed evaluations, 208 were Match Verifier evaluations across four settlements. The `Decision` event carries the inputs and prior latch state. `LatchState` carries the validated next state. [Verification notes](docs/tapeout-verification.md)

</details>

## What was built when

| Date | Git milestone |
| --- | --- |
| 3 Dec 2026 | [First commit: circuit specs and rehearsal](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248) |
| 3 Dec 2026 | [Request and settlement contracts](https://github.com/datharnu/xing/commit/a268a0f) and [stateful screening and replay](https://github.com/datharnu/xing/commit/896de6d) |
| 3 Dec 2026 | [Mainnet deployment](https://github.com/datharnu/xing/commit/acad21e), [payment scenarios](https://github.com/datharnu/xing/commit/14c2b38), and [agent tools](https://github.com/datharnu/xing/commit/16f4051) |
| 3–4 Dec 2026 | [Hosted TapeSend relay](https://github.com/datharnu/xing/commit/7d044c1) and [alert and DeWEB replay verification](https://github.com/datharnu/xing/commit/5dc842a) |

## Threat model and limitations

- A compromised agent can submit requests, spend its own gas, and trigger payments already allowed by the contract. Spending rules, expiry, freezes and stored-recipient settlement constrain that authority. Keep the owner key separate.
- A compromised crier can affect alert delivery and spend its gas. The restricted herald checks the destination, request status and message before posting. TapeSend messages are public. [Relay limits](docs/tapesend.md)
- A missing or faulty RPC can stop live reads or replay. Judges can still open the recorded proofs and their explorer links. [Public demo](https://xing-psi-blond.vercel.app/app?demo=1)
- No third-party audit. Mainnet evidence uses small demo balances. The official TapeSend client has the display gap described above. The manual settlement receipts verify the transfers. **TODO:** capture and verify browser-wallet approval.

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

- **Payments and replay are live on mainnet with small demo balances.** Request #10 paid **0.01 USDT0** to a recipient distinct from the owner and agent. The balance changes matched the transfer, and the recorded evaluations matched on replay across the request and settlement. [Separate-recipient proof](docs/separate-recipient.md). The owner signed a **0.01 USDT0** deposit through the web UI. [Deposit receipt](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a)
- **Pending, blocked, and settled alerts landed.** All eight verified alerts matched the owner's stored inbox digests. Railway delivered the pending and blocked examples with the laptop relay stopped. The fallback viewer shows one example of each status and verifies its Hub digest. After a gas top-up, Railway delivered the pending alert for request #9 and the settled alert for request #10. [Pending alert](https://www.oklink.com/x-layer/tx/0x8efe30bce567b8d2f679608863372cfaeb411ce170f1cc9cc41c922e034fb98b) · [Settled alert](https://www.oklink.com/x-layer/tx/0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85) · [Fallback inbox](https://xing-psi-blond.vercel.app/inbox) · [Receipts and limits](docs/tapesend.md)
- **You can inspect the demo without connecting a wallet.** On a physical phone, the hosted console replayed the trust reset and matched all eight circuit evaluations. [Phone screenshot](docs/evidence/phone-replay.jpg) All nine published scenarios passed in the TapeKit gateway. [Live demo](https://xing-psi-blond.vercel.app/app?demo=1) · [DeWEB evidence](deweb/README.md)
- **The contracts have no third-party audit.** Local tests, fork rehearsals, and recorded mainnet receipts provide the current evidence. [Verification notes](docs/tapeout-verification.md)

## What Xing deliberately does not do

- **Open circuit marketplace.** A fixed set of nine pinned circuits makes behavior easier to test, prove and reason about.
- **Rule compiler.** Owners configure parameters on deployed checks. Generating new circuits is outside the scope of this product.
- **Unrestricted agent execution.** The agent requests payments. Direct transfer permissions would remove the boundary Xing is built to enforce.
- **Live fees or multi-owner teams.** These need a separate design, owner consent, and evidence. [Proposed business model](docs/BUSINESS.md)
- **Official TapeSend client display.** The compatibility change is outside Xing’s control. The public Xing inbox verifies stored digests. [TapeSend evidence](docs/tapesend.md)

[Compare static spend limits, session keys, pre-sign checkers and Fusebox](docs/commercial.md#competition) · [Assurance](docs/ASSURANCE.md) · [Verification](docs/VERIFY.md) · [Simulated benchmark](docs/BENCHMARK.md)

[Back to top](#top)
