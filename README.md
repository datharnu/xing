<a id="top"></a>

<p align="center">
  <img src="docs/evidence/xing-logo-256.png" width="88" height="88" alt="Xing logo" />
</p>

<h1 align="center">Xing</h1>

**English** · [简体中文](README.zh.md)

<p align="center">
  <strong>Let AI agents request payments without giving them your money.</strong><br>
  The agent only asks. Your account decides whether to pay, hold for your approval, or block.<br>
  Every recorded decision is replayable on X Layer, including the rules that remember.
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link"><strong>▶ Watch the demo (2:19)</strong></a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/app?demo=1"><strong>Try the live demo</strong></a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/attack">Try to scam it</a>
  &nbsp; · &nbsp;
  <a href="#judging-criteria">Judging criteria</a>
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link"><img src="docs/evidence/video-cover.jpg" width="880" alt="Watch the Xing demo (2 minutes 19 seconds)" /></a>
</p>

<p align="center">
  <sub>X LAYER MAINNET / TAPEOUT / USDT0 · No wallet needed to inspect the public proof</sub>
</p>

> **In one example**, two payments to a familiar vendor go through. The next invoice is larger than usual, so Xing drops the vendor’s trust tier from 2 to 0 and holds the payment for the owner. No funds move. [Replay it →](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

---

### Judging criteria

| Criterion | How Xing meets it | Evidence |
| --- | --- | --- |
| User Value & Commercial Potential | Small teams that pay vendors in stablecoins can automate qualifying bills and review exceptions, with team pricing still proposed. | [Business case](docs/BUSINESS.md) |
| Innovation | Stateful rules can revoke a payee’s earned trust, and replay shows the exact change that sent a payment to review. | [Trust reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) |
| Ecosystem Integration | TapeOut runs the payment checks, TapeSend records status alerts, and DeWEB serves a wallet-free replay through TapeKit. | [TapeOut integration](#built-on-tapeout) |
| Product Readiness & UX | The public walkthrough shows real X Layer requests, a browser-approved settlement, and how to verify the resulting alerts. | [Public walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) |
| Demo video | The 2:19 video explains the risks of agent payments, shows Xing screening and replaying payment decisions, identifies target customers and proposed pricing, and demonstrates how Xing uses TapeOut, TapeSend, and DeWEB on TapeKit. | [Watch the demo](https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link) |

A rule that remembers is only checkable if you know what it remembered. Xing records the inputs and outputs of executed circuit checks, plus the before-and-after state of stateful checks. You can replay those checks at the original block. In the recorded demo, a larger-than-usual request dropped the recipient’s trust tier from **2 to 0**. The request waited for the owner, and no USDT0 moved. All **466 evaluations across 19 published DeWEB scenarios** matched the console, including the recorded latch values. [See the trust tier before and after](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Verify the DeWEB replay](deweb/README.md#gateway-coverage)

Owners can check why a payment waited, including when the decision depended on trust earned over earlier payments or a freeze triggered by consecutive blocks. [Payment controls and replay](#four-controls-that-shape-a-payment) · [Static limits and pre-sign checkers](docs/BUSINESS.md#competition)

### 30-second overview

- **Problem.** An AI agent can request the wrong invoice payment. An owner needs to see which rule allowed, held, or blocked it. [Problem evidence](#why-this-problem-is-real)
- **What Xing does.** An agent has a request-only key. Xing uses nine TapeOut circuits across screening and settlement, and the account pays, holds, or blocks requests under the owner’s rules. [Account permissions and tests](docs/ASSURANCE.md#invariants-and-threat-model)
- **What you can replay.** The published replay shows the original circuit inputs and outputs, including prior and next state for the Trust Ladder and Panic Latch. [DeWEB verification](deweb/README.md#gateway-coverage)
- **AI invoice review.** OpenRouter matched one synthetic invoice to its saved vendor and flagged a second recipient. In a separate MCP run on an X Layer fork, Xing held the mismatched request with zero token transfer. [Model responses and fork evidence](demos/invoice-review.md)
- **TapeOut usage.** The processor runs the circuits, TapeSend records alerts, and DeWEB on TapeKit provides wallet-free replay. [Integration and proof](#built-on-tapeout)

**Xing Bench** · The Xing team authored 84 synthetic cases and ran them on an X Layer fork against a static-limit baseline. Xing held or blocked **43 of 52** unsafe-labeled requests versus **17 of 52** for the baseline. Xing paid the other **nine**, including four trust-farming cases, three requests at or just below the automatic-payment threshold, and two in-range unauthorized-payment scenarios modeled on BEC. [Method and reproduction command](docs/BENCHMARK.md#contract-backed-comparison) · [Per-case results](benchmark/results-v2.json)

Xing held **16 of 16** honest requests to first-time payees and **8 of 16** to established payees. In a separate eight-payee run with clean, repeated payments, the hold rate went from **8 of 8** on each of the first two requests to **0 of 8** on each of the next two, after owners settled the first two payments and payees earned tier 2. These are fixture results. [Trust history and cohort results](docs/BENCHMARK.md#clean-payment-series)

Run `npm run bench` from the repository root to rerun the comparison and verify it against the recorded results. [Comparison chart](https://xing-psi-blond.vercel.app/attack#benchmark) · [Prerequisites](docs/BENCHMARK.md#reproduce-the-run)

### Screening profile comparison

All four profiles ran on the same 84 team-authored v2 cases on an X Layer fork. An unsafe request counts as caught when Xing holds or blocks it.

| Profile | Unsafe caught | Honest auto-paid | Honest held | Honest blocked |
| --- | ---: | ---: | ---: | ---: |
| Deployed guard | 43 / 52 | 8 / 32 | 24 / 32 | 0 / 32 |
| Block missing baseline | 43 / 52 | 8 / 32 | 16 / 32 | 8 / 32 |
| Review routine payments | 52 / 52 | 0 / 32 | 32 / 32 | 0 / 32 |
| Review routine payments and block missing baseline | 52 / 52 | 0 / 32 | 24 / 32 | 8 / 32 |

No current profile wins on all four measures. Routine review caught all nine requests the deployed guard missed and sent all eight of its honest automatic payments to owner review. [Profile methodology](docs/BENCHMARK.md#stricter-anomaly-guard-profiles) · [Per-case results](benchmark/results-policies.json)

On 20 new team-authored cases written before tuning, caps of 125%, 150%, and 175% of the usual amount caught **9, 8, and 7 of 10** unsafe requests, respectively, up from **6 of 10** for the reference. They added **4, 3, and 2** honest holds. All three still paid a fake hosting invoice that shared the legitimate invoice’s screening inputs. [New cases, misses, and review costs](docs/BENCHMARK.md#middle-profiles-on-20-new-cases)

A separate fork-only invoice approval experiment distinguished that hosting pair. On 12 held-out cases it caught 8 of 9 unsafe requests, up from 4 of 9, and added one honest hold. The remaining miss carried a matching approval from the compromised approval source in the fixture. [Invoice approval and Trust Ladder observations](docs/BENCHMARK.md#invoice-approval-on-a-fork)

Xing’s payment contracts, nine TapeOut circuits, agent tools, TapeSend relay and DeWEB replay were built during the X Layer TapeOut Accelerate event. [First commit, 3 December 2026](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248)

**Mobile and languages** · The website is available in English and Simplified Chinese. On a physical phone, the console replayed all eight evaluations for the held invoice. [English walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) · [中文演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [Phone evidence](docs/evidence/phone-replay.jpg)

<details>
<summary><strong>Contents</strong></summary>

- [A familiar payee sends a larger invoice](#a-familiar-payee-sends-a-larger-invoice)
  - [Why this problem is real](#why-this-problem-is-real)
- [Xing gives agents a request key](#xing-gives-agents-a-request-key)
- [Who it’s for and how it earns](#who-its-for-and-how-it-earns)
- [From payment request to receipt](#from-payment-request-to-receipt)
  - [Glossary](#glossary)
- [What each key can do](#what-each-key-can-do)
- [Why the account works this way](#why-the-account-works-this-way)
- [Four controls that shape a payment](#four-controls-that-shape-a-payment)
- [Verify a result on X Layer](#verify-a-result-on-x-layer)
- [Built on TapeOut](#built-on-tapeout)
- [What you can try today](#what-you-can-try-today)
- [What Xing leaves out by design](#what-xing-leaves-out-by-design)
- [Current limits](#current-limits)
- [Run Xing locally](#run-xing-locally)
- [MCP tools](#mcp-tools)
- [Find the code and evidence](#find-the-code-and-evidence)

</details>

## A familiar payee sends a larger invoice

An agent handles recurring bills for a small team. Two payments to the same recipient go through. The next invoice is larger than usual. The owner wants routine bills paid automatically and a chance to check this one before money moves.

In Xing's recorded demo, the larger request dropped the recipient's trust tier from **2 to 0** and waited for the owner. No funds moved for that request. [Replay the trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Mainnet transaction](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

Compare two mainnet payment paths. **Request #5** passed a live mandate and paid **0.04 USDT0** in the same transaction as screening. **Request #11** held **0.01 USDT0** until the owner approved in a browser wallet, and TapeSend recorded both alerts. [Same-transaction receipt](https://xing-psi-blond.vercel.app/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Owner approval and alerts](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts) · [Permission invariant and rollback test](docs/ASSURANCE.md)

### Why this problem is real

- **Business email compromise (BEC)** can use a convincing message to get someone to approve a fraudulent payment. Complaints to the FBI’s Internet Crime Complaint Center recorded **$3.05 billion** in BEC losses in 2025, up from **$2.77 billion** in 2024. [FBI 2025 IC3 Annual Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=26)
- **Payment fraud is widespread among surveyed organizations.** In the Association for Financial Professionals’ 2026 survey of 465 corporate professionals, **76%** of organizations reported attempted or actual payments fraud in 2025, and **74%** reported being affected by BEC. [2026 AFP Payments Fraud and Control Survey](https://www.financialprofessionals.org/training-resources/resources/survey-research-economic-data/Details/payments-fraud) · [Key findings](https://www.truist.com/content/dam/truist-bank/us/en/documents/info/cci/2026-afp-payments-fraud-control-survey-report-key-highlights.pdf#page=6)
- **AI already features in fraud reports.** The FBI’s 2025 report recorded **22,364 complaints** involving AI and **$893 million** in reported losses. The count depends on complainants recognizing and reporting AI involvement. [FBI 2025 IC3 Annual Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=39)
- **Payment agents add a new risk.** Researchers showed that prompt injection could manipulate an experimental shopping agent built on Google’s Agent Payments Protocol. Deutsche Bank and Ant Digital Technologies recommend that institutions be able to review how agents use their payment permissions and revoke those permissions. [January 2026 preprint](https://arxiv.org/abs/2601.22569) · [Agentic Payments in Wholesale Finance](https://corporates.db.com/files/documents/publications/2026/Agentic-payments-in-wholesale-finance.pdf#page=13)

One outside tester connected a wallet and explored the dashboard. They found it straightforward, asked for more first-time guidance, said they would consider real payments after building confidence in security and reliability, and listed what would make them pay. This was a single early test with no payment commitment. [Verbatim answers](docs/customer-log.md#6-december-2026--outside-tester-feedback)

<a id="changed-after-user-testing"></a>

### User testing and onboarding changes

- **Onboarding changes committed 6 December 2026 at 04:35 WAT.** The first-payment walkthrough now points users to Funds, Payee book, and Agent. The workspace explains deposits, payee settings, screening, and the effects of approving or rejecting. The guidance is available in English and Simplified Chinese. [Onboarding changes](https://github.com/datharnu/xing/commit/5b0406b443592082fbd60248d1359f80dc2c9c17)
- **Feedback log committed 6 December 2026 at 04:36 WAT.** The tester asked for clearer guidance on what each action does for a first-time user. The log gives the date of the feedback and leaves the time unspecified. [Verbatim answers](docs/customer-log.md#6-december-2026--outside-tester-feedback) · [Feedback log commit](https://github.com/datharnu/xing/commit/6b21d61658add0fd36eaf07c18377daa7b298896)

## Xing gives agents a request key

The agent submits a recipient and amount with a request-only key. It pays transaction gas in OKB. The recorded demo agent held zero USDT0, and its key has no direct transfer authority over the Xing account. The account can settle qualifying payments under the owner’s rules. [Agent permissions and recorded evidence](docs/ASSURANCE.md)

Xing uses nine TapeOut circuits on X Layer to screen requests and verify settlement. The account records its decision and pays automatically, holds the request for the owner, or blocks it. The Match Verifier checks that settlement matches the recorded recipient and amount. Recorded circuit evaluations replay from the chain, including stateful before and after values. [Account implementation](src/XingAccount.sol) · [Verification guide](docs/VERIFY.md)

[Open the public demo](https://xing-psi-blond.vercel.app/app?demo=1) · [Replay on DeWEB](https://2-2-478.tapekit.org/)

## Who it's for and how it earns

### Who it's for

Xing’s first prospective buyers are small operations and procurement teams already paying vendors in stablecoins. The proposed individual plan serves solo founders. Agent platforms could distribute the request-and-receipt flow through the SDK or MCP server. [Who pays and early demand](docs/BUSINESS.md)

### Revenue model (proposed)

The proposed prices are **free for individuals**, **$29/month for teams**, and **0.005 USDT0 per recorded team screening** from a prepaid fee balance, split **70% Xing / 30% eligible circuit designers**. At 1,000 screenings, the illustrative bill is $34/month assuming 1 USDT0 equals $1. Prices are untested, and the public demo is free. Shared approvals and customer billing remain roadmap work. [Proposed pricing and unit economics](docs/BUSINESS.md#proposed-pricing)

**Verified on X Layer mainnet.** In a team-run test on 6 December 2026, the separate prepaid fee module charged **0.005 USDT0** for screening request #12 and refunded **0.005 USDT0** of unused credit to the owner on opt-out. The request stayed pending. The team-funded test generated no customer revenue. [Debit receipt](https://www.oklink.com/x-layer/tx/0x5c65120942d707b86926eaa2f84809545ea2f6040e3e7655032699d2cebd69ed) · [Refund receipt](https://www.oklink.com/x-layer/tx/0x20eddb8bdfddc2281c5cce9601cdae4ff2f0115cc2fb454a41d3fdc1617b66fe) · [Test record](docs/screening-fee.md#mainnet-test-record)

### Why users pay and keep using it

- **Reduce avoidable payment losses.** The value of preventing misdirected or inflated payments depends on invoice size and how often owners catch exceptions. [Worked example](docs/worked-example.md)
- **The account gets more useful over time.** Payee history, trust tiers and mandates build up in the account, so owners can approve more routine payments automatically and review only unusual ones.
- **There is a record you can check.** Finance and audit teams can inspect the on-chain receipts and replay recorded circuit decisions at their original blocks.

### Alternatives, demand, and distribution

[Competition comparison](docs/BUSINESS.md#competition) · [Early demand](docs/BUSINESS.md#demand-evidence) · [Distribution plan](docs/BUSINESS.md#go-to-market)

## From payment request to receipt

```mermaid
flowchart TD
    agent["Agent requests a payment"] --> account["Xing account screens with TapeOut"]
    account -->|Qualifies| pay["Pay and record receipt"]
    account -->|Needs approval| hold["Hold for owner review"]
    account -->|Fails a blocking rule| block["Block payment"]
    hold -->|Owner approves| pay
    pay -.-> alert["TapeSend status alert"]
    hold -.-> alert
    block -.-> alert
```

The account holds USDT0 and applies the rules. A request can qualify for automatic payment when it clears screening, the payee is saved, and a live mandate or earned trust permits the amount. The account also checks that it has enough funds. The owner can approve or reject a pending request. On settlement, the Match Verifier checks the transfer against the recorded recipient and amount. [Account request and settlement code](src/XingAccount.sol)

The account records circuit inputs and prior latch state in `Decision` events and validated next state in `LatchState` events. The web console uses those records to inspect and replay decisions. A separate relay posts status alerts through TapeSend. [Replay verification](docs/tapeout-verification.md) · [TapeSend delivery](docs/tapesend.md)

<a id="glossary"></a>

<details>
<summary><strong>Glossary</strong></summary>

- **Trust tier** is the on-chain level earned by a saved recipient through clean payments. It can fall when the recipient’s activity changes.
- **Mandate** is an owner-approved spending permission for a recipient, with limits and an expiry.
- **Crier key** signs alert submissions and pays their gas.
- **Herald** is the contract that checks the alert against Xing’s recorded request state before posting it through TapeSend.
- **Base unit** is the smallest indivisible amount of a token. USDT0 uses six decimal places, so one base unit is 0.000001 USDT0.

</details>

<a id="what-each-key-can-do"></a>

<details>
<summary><strong>What each key can do</strong></summary>

| Actor | What it can do | What the evidence establishes |
| --- | --- | --- |
| Agent key | Submit a recipient and amount to the account. | The account accepts requests from its configured agent. A request can trigger automatic payment only through the account's eligibility checks. [Request code](src/XingAccount.sol#L191-L237) |
| Owner key | Set spending rules, approve or reject pending requests, and withdraw account funds. | The contract checks owner authority on these calls. [Account code](src/XingAccount.sol) · [Permission invariant](docs/VERIFY.md) |
| Xing account | Hold USDT0, evaluate rules through TapeOut, and execute qualifying settlements. | The registry pins the published circuit hashes, and the account checks settlement against the recorded payment. [Registry and account code](src/) · [Circuit publication](deployments/xlayer.json) |
| Crier key | Submit an alert through the restricted herald. | The herald restricts the caller and checks the payload against the recorded request before posting to TapeSend. [Herald code](src/XingCrierHerald.sol) · [Delivery evidence](docs/tapesend.md) |

The [SDK and MCP tools](docs/agent-integration.md) submit requests and read receipts. The [web console](web/) supports owner actions and public inspection. [DeWEB](deweb/) packages the wallet-free replay for TapeKit.

</details>

<details>
<summary><strong>Mainnet addresses and decision records</strong></summary>

X Layer mainnet, chain **196**.

- [Circuit registry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) · `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`
- [Xing factory](https://www.oklink.com/x-layer/address/0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88) · `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`
- [Demo account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) · `0xc4caddfec442d6de398e54edebd43c22cef02a5b`

The original [mainnet demo journal](deployments/xlayer-demo.json) contains six requests and three separate manual settlements. One settlement ran automatically inside its request transaction. Of the 255 replayed evaluations, 208 were Match Verifier evaluations across four settlements. The `Decision` event carries the inputs and prior latch state. `LatchState` carries the validated next state. [Verification notes](docs/tapeout-verification.md)

</details>

<a id="what-was-built-when"></a>

## Why the account works this way

1. **Keep payment authority in the account.** The agent submits requests. The account holds USDT0 and the owner controls spending permissions, manual approval, and withdrawals. This split was implemented on 3 December 2026. [Request and settlement commit](https://github.com/datharnu/xing/commit/a268a0f)
2. **Pin the checks and record state changes.** Xing started with circuit specs and a rehearsal on 3 December 2026, then added stateful screening and replay the same day. Recording the inputs and latch values lets a reader repeat the checks at the original block. [First commit](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248) · [Stateful screening and replay commit](https://github.com/datharnu/xing/commit/896de6d)
3. **Deliver alerts separately from payments.** The payment outcome is recorded by the account. A separate relay sends status alerts from those records. The hosted relay was added on 3 December 2026, and the alert and DeWEB replay verification was recorded on 4 December. [Relay commit](https://github.com/datharnu/xing/commit/7d044c1) · [Verification commit](https://github.com/datharnu/xing/commit/5dc842a)

<a id="what-makes-xing-different"></a>

## Four controls that shape a payment

- **Capability Separation.** The agent key can request a payment, and the account contract controls whether funds move. [Contract permissions](src/XingAccount.sol#L187-L241) · [Agent request replay](https://xing-psi-blond.vercel.app/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf)
- **Match Verifier.** Settlement must match the recipient and amount recorded in the request. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#match-verifier-byte) · [Settlement replay](https://xing-psi-blond.vercel.app/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)
- **Trust Ladder.** Saved payees earn and lose trust on chain, and the replay shows the tier before and after a change. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#trust-ladder) · [Trust reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)
- **Panic Latch.** Consecutive blocks within the risk window can freeze the account. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#panic-latch) · [Recorded latch state](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Local freeze test](docs/VERIFY.md)

<a id="verify-a-result-on-x-layer"></a>

<details>
<summary><strong>Verify a result on X Layer</strong></summary>

| Claim | Transaction, page, or command | What it proves |
| --- | --- | --- |
| The agent key has no direct transfer authority over Xing funds | `forge test --offline --match-contract XingAgentInvariant` · [Permission code](src/XingAccount.sol#L187-L241) | The agent can submit a request. Manual settlement and withdrawal require owner authority. |
| A held request can be settled by the owner | [Request](https://www.oklink.com/x-layer/tx/0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) · [Settlement replay](https://xing-psi-blond.vercel.app/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc) | The request waited for review. A separate transaction settled the recorded recipient and amount. |
| A mandate can qualify a request for automatic payment | [Automatic payment](https://www.oklink.com/x-layer/tx/0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Over-cap request](https://www.oklink.com/x-layer/tx/0x2faf61b6513f8e10d8697be474b5bf66cd50586b182a7edd1e356cd430a30d23) | The qualifying request paid automatically. A later request above the mandate cap waited for review. |
| A change in payee behavior can remove earned trust | [Trust reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) | The tier fell from **2 to 0** and the request stayed pending. |
| A hard cap can stop a payment | [Request #8](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [Blocked alert](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee) | A request one USDT0 base unit over the single-payment cap was blocked. The alert was recorded separately. |
| Published evaluations match the console | [DeWEB replay](https://2-2-478.tapekit.org/) · `node deweb/verify-published.mjs` | All **466 evaluations across 19 published scenarios** matched, including recorded latch values. The DeWEB readback matched the **9,794-byte** build byte for byte. [Readback evidence](deweb/README.md) |
| TapeSend deliveries can be verified | [Xing inbox](https://xing-psi-blond.vercel.app/inbox) · [Digest evidence](docs/tapesend.md#inbox-digest-readback) | **Eight alerts** matched the digests stored in the inbox. |

The published DeWEB page covers requests #1–#12, the separate settlements for #1–#3, #10, and #11, and the second account's request #1 and settlement (request #5 settled inside its request transaction). Receipts also replay in the [web console](https://xing-psi-blond.vercel.app/app?demo=1). [Scenario scope](deweb/README.md) · [Mainnet request hashes](docs/submission.md) · [Verification commands](docs/VERIFY.md)

</details>

## Built on TapeOut

### TapeOut features used and why

| Feature | What Xing uses it for |
| --- | --- |
| Circuits | Encode spending limits, repeat invoices, payee risk, trust, freezes, and transfer matching. |
| Processor | Runs the published circuits on X Layer during screening and settlement. |
| TapeSend | Delivers pending, blocked, and settled alerts to the owner’s inbox. |
| DeWEB | Publishes the recorded replay page on X Layer. |
| TapeKit | Opens the DeWEB replay in a browser without a wallet. |

Circuits make the checks independently replayable at the original block, including rules that remember state, such as the Trust Ladder and Panic Latch. [Verification notes](docs/tapeout-verification.md)

Xing’s public inbox verifies TapeSend deliveries directly against the X Layer hub, including pending, blocked, and settled examples. Eight delivered alerts matched their stored digests. [Verify the settled alert](https://xing-psi-blond.vercel.app/inbox#settled-alert) · [Digest and client compatibility evidence](docs/tapesend.md#inbox-digest-readback)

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

## What you can try today

- **Follow a payment.** The public console shows the request, the reason it paid, waited, or was blocked, and the receipt if it settled. In a team-run test, request #10 paid a recipient distinct from the demo owner and agent. [Public demo](https://xing-psi-blond.vercel.app/app?demo=1) · [Separate-recipient proof](docs/separate-recipient.md)
- **Replay without a wallet.** The on-chain DeWEB build is 9,794 bytes. Its 19 scenarios cover 466 circuit evaluations, including latch state. The console also replays later receipts. [DeWEB replay](https://2-2-478.tapekit.org/) · [Phone evidence](docs/evidence/phone-replay.jpg)
- **Try the policy catalog.** Xing’s bounded compiler generates four TAP-02 circuit profiles for the Anomaly Guard. It checks all eight inputs per profile against the intended behavior and the deployed guard, then records the netlist hash and results. The public catalog lets you simulate the compiled profiles and download their certificates. [Public catalog](https://xing-psi-blond.vercel.app/policies) · [Compiler and fork rehearsal](docs/pilot-readiness.md#replay-a-compiled-policy)
- **Verify an alert.** Xing's inbox shows pending, blocked, and settled examples and checks their digests against the on-chain TapeSend inbox. [Open the inbox](https://xing-psi-blond.vercel.app/inbox) · [Delivery evidence](docs/tapesend.md)
- **Run the defensive invoice demo.** The read-only OpenRouter review flags a synthetic payee mismatch. The separate published MCP run verifies that Xing held the request with zero recipient credit and replays all 68 decisions across the control and exception. [Run commands](demos/invoice-review.md) · [MCP and TapeOut evidence](demos/payment-control.evidence.json)
- **Check the automatic phone alerts.** The demo owner confirmed that Telegram delivered both messages for request #11. The public TapeSend links verify the pending and settled records. [Phone alerts and settlement evidence](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts)
- **Install the SDK and MCP server.** Use `npm install xing-sdk@0.1.0 xing-mcp@0.1.0` with Node.js 20 or later. Launch the wallet-free MCP server in a stdio client with `npx --yes xing-mcp@0.1.0`. [Quickstart](docs/agent-integration.md#60-second-quickstart) · [Tested tools](docs/PUBLISH.md#verified-public-install)

[Read-only dashboard](https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) · [Invoice challenge](https://xing-psi-blond.vercel.app/attack) · [简体中文](https://xing-psi-blond.vercel.app/zh-CN) · [Public status](https://xing-psi-blond.vercel.app/status)

<a id="what-xing-deliberately-does-not-do"></a>

## What Xing leaves out by design

- **Third-party listings, purchases, and live policy activation.** The catalog is read-only and shows Xing’s own compiler outputs. Mainnet accounts use nine pinned circuits. Activating a candidate would require a compatible registry and explicit owner selection. [Catalog and deployment scope](docs/pilot-readiness.md#replay-a-compiled-policy)
- **Agent transfer permissions.** The request-only key keeps transfer authority with the account rules and the owner. [Permission checks](src/XingAccount.sol#L187-L241)
- **Customer billing and multi-owner approval.** Production billing, designer payouts and multi-owner approval remain future work. [Proposed prices](docs/BUSINESS.md)

<a id="threat-model-and-limitations"></a>
<a id="current-limits"></a>

<details>
<summary><strong>Current limits</strong></summary>

- **Assurance.** Xing has no third-party audit. The published circuit netlists were tested and exhaustively proven against the checked-in reference functions over their finite input and latch-prestate domains. [Proof scope and threat model](docs/ASSURANCE.md)
- **Deployed account version.** The mainnet demo account matches the runtime built from `896de6d` byte for byte. The live registry matches both pinned builds. The rotation-enabled account from `0081fea` was deployed on a fork, where an owner-approved payment replay matched all 60 recorded decisions. A separate rotation-enabled factory (`0x25FD…1CBf`) and account (`0x75Cb…E55c`) were also deployed on X Layer mainnet against the same registry, where one `0.01 USDT0` request and settlement replayed 60/60 processor evaluations; the original demo account remains primary evidence. [Runtime hashes](docs/VERIFY.md#live-bytecode-and-pinned-source) · [Rotation-enabled mainnet receipts](docs/VERIFY.md#rotation-enabled-mainnet-deployment-and-replay) · [Fork replay](docs/VERIFY.md#current-source-fork-replay)
- **Demo scale.** Mainnet evidence uses small test balances. The written feedback covers one dashboard test and includes no commitment to use Xing for payments or to pay for the product. [Written feedback](docs/customer-log.md#6-december-2026--outside-tester-feedback) · [Separate mainnet receipts](docs/VERIFY.md#second-account-mainnet-receipts)
- **TapeSend and ecosystem scope.** Xing’s inbox verifies the Hub’s digests. A tested diagnostic patch for the official client’s Hub pin mismatch is available in this repo. Restoring message display requires upstream implementation review. The evaluated external circuit has one output bit, while Xing’s slots require two. [TapeSend workaround and patch](docs/tapesend.md#official-client-compatibility-report) · [FabX, TapeCode, and external circuit assessment](docs/ecosystem-fit.md)
- **Browser signing.** The browser flow passed creation, funding, wallet switching, approval, and transfer verification on a disposable X Layer fork with a test wallet adapter. On mainnet, the owner confirmed approving request #11 in the browser wallet. Its receipt shows 0.01 USDT0 reaching the intended recipient. [Browser rehearsal](docs/pilot-readiness.md#browser-rehearsal) · [Request #11 evidence](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts)
- **Operational risks.** A compromised agent can submit requests and trigger payments that qualify under the owner’s limits, mandates, and hard caps. A compromised crier can affect alert delivery, and an RPC failure can interrupt live reads or replay. [Threat model](docs/ASSURANCE.md) · [Agent recovery](docs/pilot-readiness.md#replace-a-request-only-key) · [Relay limits](docs/tapesend.md)

[Compare static spend limits, session keys, pre-sign checkers and Request Finance](docs/BUSINESS.md#competition) · [Assurance](docs/ASSURANCE.md) · [Verification](docs/VERIFY.md) · [Full limits](LIMITS.md) · [Judge checklist](JUDGES.md)

</details>

<a id="run-locally"></a>
<a id="run-xing-locally"></a>

<details>
<summary><strong>Run Xing locally</strong></summary>

Use Git and Node.js 22 for the console. Install Python 3 and Foundry for the checks. Confirm that `forge --version` reports the Foundry CLI.

1. **Clone the repository.**

   ```sh
   git clone https://github.com/datharnu/xing.git
   cd xing
   ```

2. **Start the console.** From the repository root, install from the web lockfile and run the development server.

   ```sh
   npm --prefix web ci
   npm --prefix web run dev
   ```

   Open the local URL printed by Next.js and add `/app?demo=1` to view recorded requests without connecting a wallet. Open `/inbox` for TapeSend alerts or `/certificates` for circuit hashes. Live reads and replay need a reachable X Layer RPC. Set `XLAYER_RPC_URL` on the server to use a different endpoint. [Hosting settings](docs/hosting.md)

3. **Check the contracts and circuit truth tables.** In a second terminal, run these commands from the repository root. Foundry runs the local contract tests with test doubles, and the Python commands check the circuit outputs and state transitions.

   ```sh
   forge test --offline
   python3 -B -m unittest discover -s circuits -v
   python3 -B circuits/prove.py
   ```

   Foundry needs a cached Solidity compiler for offline runs. On a fresh setup, run `forge test` with network access to fetch the compiler. See the [assurance notes](docs/ASSURANCE.md) for expected coverage and the [fork rehearsal](docs/separate-recipient.md) for testing against the deployed processor on a local Anvil fork.

4. **Try the agent tools.** Install the SDK and MCP server from npm, then start the MCP server with its default demo configuration and call `xing_status` for request `1`. [Install instructions](docs/agent-integration.md#60-second-quickstart) · [Read-only MCP setup](docs/agent-integration.md#mcp)

</details>

<a id="mcp-tools"></a>

<details>
<summary><strong>MCP tools</strong></summary>

The installed server defaults to the public demo account in read-only mode. [MCP setup](docs/agent-integration.md#mcp)

| Tool | What it does | Needs a key |
| --- | --- | --- |
| `xing_status` | Reads the current state of a request. | No |
| `xing_preflight` | Simulates a payment request without broadcasting. | No |
| `xing_receipt` | Verifies a settlement receipt or returns a terminal status. The request block is optional. Searches are limited to 12,000 blocks from the current head. Supply a settlement transaction hash for direct verification. | No |
| `xing_request` | Submits a payment request that may qualify for automatic payment. | Yes, the registered request-only agent key |

#### Preflight outcomes

- `blocked` — the simulated request was blocked by the account rules.
- `pending` — the simulated request is waiting for owner review.
- `settled` — the simulated request paid automatically.
- `expired` — the simulated request is past its review deadline.
- `unlisted_payee` — the payee book reports no configured entry, and the RPC could not confirm the simulated decision.
- `outcome_unavailable` — the payee has a configured entry, but the RPC could not confirm the simulated decision.

Preflight broadcasts no transaction. Neither fallback confirms that the request would be paid, held, or blocked.

</details>

## Find the code and evidence

- [`src/`](src/) holds the account, factory, registry, and TapeSend herald contracts. [`test/`](test/) covers permissions, settlement, stateful rules, and alert delivery.
- [`circuits/`](circuits/) defines the circuit logic and includes the proof and fork rehearsal scripts.
- [`web/`](web/) contains the console, inbox, and decision JSON API. [`agent/`](agent/) contains the SDK and MCP server.
- [`deweb/`](deweb/) contains the replay build and published-byte verifier. [`deployments/`](deployments/) holds addresses, circuit certificates, and recorded transaction journals.
- [`docs/`](docs/) contains the [submission](docs/submission.md), [verification guide](docs/VERIFY.md), and [assurance notes](docs/ASSURANCE.md).

[Back to top](#top)
