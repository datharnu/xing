# TapeOut Accelerate submission

## Access links

- [Watch the 2:19 demo video](https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link). It covers the payment problem, the working product, target users and proposed pricing, and the TapeOut integrations.
- [Start the public demo](https://xing-psi-blond.vercel.app/app?demo=1) to replay the Trust Ladder reset, trace a payment, and verify TapeSend alerts without connecting a wallet.
- [Compare automatic settlement and owner review](https://xing-psi-blond.vercel.app/app?demo=1#payment). In #5, a live mandate allowed screening and settlement of 0.04 USDT0 in one transaction. In #11, the account held 0.01 USDT0 until the owner approved in a browser wallet. [Replay #5](https://xing-psi-blond.vercel.app/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Request #11 receipt and phone alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts)
- [View the read-only dashboard](https://xing-psi-blond.vercel.app/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) to inspect the demo account balance, payment requests, and spending rules.
- [English walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) · [简体中文演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [Physical phone replay](evidence/phone-replay.jpg)
- [Public status](https://xing-psi-blond.vercel.app/status) shows processor and registry checks, recorded TapeSend delivery, and outside usage when a cohort is configured.
- [Circuit policy catalog](https://xing-psi-blond.vercel.app/policies) lets you simulate compiled profiles and download their proof reports.
- [DeWEB replay on TapeKit](https://2-2-478.tapekit.org/) · [GitHub repository](https://github.com/datharnu/xing)

DeWEB name · `tape://2.2.478.tape/`

## Assurance at a glance

- **Request-only agent.** The authorization invariant passed 256 runs and 128,000 calls. The agent could submit requests under the account rules. Owner-only settlement, withdrawal, and configuration remained unavailable to that key. [Test and threat model](ASSURANCE.md)
- **Settlement rollback.** The Match Verifier rollback test passed on the original contract. In a disposable copy, removing the revert on a failed verifier decision made the same test fail with “next call did not revert as expected.” [Mutation evidence](ASSURANCE.md#what-was-proven)
- **Recorded proof.** The published DeWEB edition matched 255 evaluations across nine scenarios. It includes requests #1–#6 and the separate settlements for #1–#3. The web console includes later examples such as #11, whose two TapeSend digests matched the on-chain inbox. [DeWEB scope](../deweb/README.md) · [Pending alert #11](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled alert #11](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)

## Invoice exception demo and benchmark

The recorded OpenRouter review flagged a synthetic invoice whose recipient differed from the saved vendor. Separately, the published Xing MCP tool submitted the control and exception to an X Layer fork. The control settled, and the exception stayed pending with zero recipient credit. All 68 recorded TapeOut decisions replayed. [Run the demo](../demos/invoice-review.md) · [Model responses](../demos/openrouter-review.evidence.json)

In the separate 84-case team-authored synthetic benchmark, Xing held or blocked 43 of 52 unsafe-labeled requests and paid nine. The static-limit baseline held or blocked 17 of 52. Xing held 16 of 16 honest first-time requests and 8 of 16 established-payee requests. In a separate controlled series, eight payees moved from 8 of 8 holds to 0 of 8 after two clean owner-approved payments. [Method and misses](BENCHMARK.md#contract-backed-comparison) · [Per-case outcomes](../benchmark/results-v2.json)

## Install and try the agent tools

Run `npm install xing-sdk@0.1.0 xing-mcp@0.1.0` with Node.js 20 or later. A stdio MCP client can launch the wallet-free demo with `npx --yes xing-mcp@0.1.0`. The clean public install listed all four tools, read request #1 and verified its settlement receipt. The preflight reported an unlisted payee with an inconclusive simulated decision. A request without a signer was refused. [Quickstart](agent-integration.md#60-second-quickstart) · [Tested outcomes](PUBLISH.md#verified-public-install) · [Official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.datharnu%2Fxing)

## Product or service

**Agents shouldn’t get a wallet. They should earn a credit line.** Agent asks, account decides, settlement is verified, everything replays. Xing screens requests through a fixed set of nine TapeOut circuits. It pays automatically under owner-defined policy, holds for the review queue, or blocks. The agent cannot transfer Xing funds directly, and loss is bounded by owner limits, mandates and hard caps.

## Four primitives

- **Capability Separation.** The agent submits requests and the account retains control of funds. [Contract authority](../src/XingAccount.sol#L187-L241) · [Request replay](https://xing-psi-blond.vercel.app/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf)
- **Match Verifier.** The transfer must match the recipient and amount recorded in the request. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#match-verifier-byte) · [Settlement replay](https://xing-psi-blond.vercel.app/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)
- **Trust Ladder.** Saved payees can earn or lose trust on chain. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#trust-ladder) · [Trust reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)
- **Panic Latch.** Consecutive hard blocks inside the risk window can freeze the account. [Circuit certificate](https://xing-psi-blond.vercel.app/certificates#panic-latch) · [Replay showing latch state](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [Freeze test](ASSURANCE.md)

## Target users and how to reach them

We’re starting with operations and procurement teams already paying vendors in stablecoins. We contacted approximately five companies, and one expressed interest in trying Xing after launch. Pilot participation and willingness to pay remain unverified. Agent builders can try the wallet-free demo and install the SDK and MCP server from npm. [Early demand](BUSINESS.md#early-demand) · [Builder quickstart](agent-integration.md#60-second-quickstart) · [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0)

## Revenue model (proposed)

We propose a free individual tier, a $29 monthly team subscription for shared review and audit exports, and a team usage fee of 0.005 USDT0 per recorded screening. The proposed fee split is 70% for Xing and 30% for eligible circuit designers. At 1,000 monthly screenings, the illustrative bill is $34 assuming 1 USDT0 equals $1. These prices are untested. The deployed demo collects no Xing fees. [Unit economics and the Request Finance benchmark](BUSINESS.md#proposed-pricing) · [Dated pilot targets](BUSINESS.md#pilot-targets)

The separate prepaid module recorded one debit, rejected a duplicate, and refunded unused test-token credit on a fork. The current implementation credits a fixed treasury. The proposed split and mainnet collection still need deployment evidence. [Fee rehearsal](screening-fee.md)

## Why users would pay and keep using it

- **Reduce avoidable payment losses.** The value depends on invoice size and how often the controls catch exceptions. [Worked example](BUSINESS.md#proposed-pricing-example)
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

Xing’s public inbox reads the X Layer TapeSend hub directly. Ten checked deliveries matched their stored digests, including #11’s pending and settled alerts. The official client hides messages from this Hub implementation. The diagnostic patch documents the exact mismatch. [Verified #11 alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts) · [Compatibility evidence](tapesend.md#official-client-compatibility-report)

The demo owner confirmed receiving Telegram messages when a new payment, request #11, entered review and then settled. Both message links verify the corresponding TapeSend digests. A separate test triggered from the web inbox also reached the owner’s phone using recorded payment #10. [Request #11 and automatic alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts) · [Web test](https://xing-psi-blond.vercel.app/inbox#telegram) · [Worker status](https://xing-psi-blond.vercel.app/status)

## Bounded policy compiler and read-only catalog

The compiler generates TAP-02 netlists for four Anomaly Guard profiles from two options. It checks all eight inputs per profile against the intended behavior and verifies that each outcome is at least as strict as the deployed guard. Each report includes the netlist hash and truth table. The public catalog simulates these precompiled profiles and offers their reports for download. [Compiler source](../circuits/compile_policy.py) · [Public catalog](https://xing-psi-blond.vercel.app/policies)

On an X Layer fork, the owner chose between two factory profiles. With the baseline guard, a mandate-covered routine invoice settled in the request transaction. With the compiled review guard and the same mandate terms, the invoice waited for owner approval and the subsequent transfer matched the recorded amount. All 120 circuit decisions from the comparison replayed. Mainnet accounts use the fixed suite of nine pinned circuits. Mainnet activation, third-party listings, and purchases are outside the current release. [Fork rehearsal](pilot-readiness.md#replay-a-compiled-policy)

The external TapeGuard circuit was checked on X Layer. Its single output bit does not meet Xing’s two-bit verdict format. The same assessment records why neither FabX nor TapeCode currently simplifies Xing’s payment or replay workflow. [Ecosystem and external circuit assessment](ecosystem-fit.md)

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

The browser signed a verified 0.01 USDT0 mainnet deposit. A separate browser rehearsal on a disposable fork passed account creation, funding, agent submission, and owner approval with a matching token transfer. For mainnet request #11, the owner confirmed clicking **Approve and settle** in Xing and signing in their browser wallet. The recorded receipt matches the 0.01 USDT0 transfer to the requested recipient. [Mainnet settlement and alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts) · [Browser rehearsal](pilot-readiness.md#browser-rehearsal) The public usage page currently has no verified outside cohort. [Browser signing evidence](tapeout-verification.md#live-wallet-signing-through-the-web-ui) · [Public status](https://xing-psi-blond.vercel.app/status)

## Supporting material

[Verification](VERIFY.md) · [Assurance](ASSURANCE.md) · [Business model](BUSINESS.md) · [Customer evidence log](customer-log.md) · [Benchmark](BENCHMARK.md) · [Alternatives](BUSINESS.md#competition) · [Package release and verification](PUBLISH.md) · [Current limits](../LIMITS.md) · [Judge checklist](../JUDGES.md)

## Before sending the form

- A signed-out audit of the benchmark v2 README checked 111 distinct targets. All 72 local paths and anchors resolved. All 35 external URLs returned HTTP 200, covering 39 targets once fragments are counted separately. All eight external HTML fragments and PDF page references resolved. The wallet-free trust reset matched eight of eight circuit evaluations in a fresh browser.
- The signed-out Drive player advanced past 10 seconds. The public download matched the exported demo byte for byte, decoded in full, and runs 138.87 seconds with English and Simplified Chinese subtitle tracks.
- Use the [field-by-field answers](submission-form-answers.md) and complete the private entrant and team fields in the signed-in form.
- Submit through the [official Google Form](https://forms.gle/EoDNbxQ65dev1wFd9) by **7 December 2026 at 23:59 UTC**.
