# Xing judging audit

Audit snapshot: 5 December 2026, release `0f916fb`. Scores are my assessment out of five, with equal weighting for this audit. They are not official weights, rankings, or forecasts. I checked source, executed local tests, and checked public endpoints. [Official criteria](https://web3.okx.com/xlayer/build-x-series?s7ungd=4) · [Verification and approval gates](JUDGES.md)

The scores below describe the audit snapshot. Later evidence includes the [live model review and separate MCP fork run](demos/invoice-review.md), the [64-case benchmark](docs/BENCHMARK.md#contract-backed-comparison), and the [prepaid fee fork rehearsal](docs/screening-fee.md).

## Depth-pass evidence

- Product value and readiness. [Monthly cost and payment-risk example](docs/worked-example.md) and [first-payment user-test script](docs/outside-users.md). The cost model is illustrative and the log contains no new participant reports.
- Innovation. [CLI replay and simulated stricter profile](docs/VERIFY.md#verify-it-yourself-in-3-commands), [held-out fork benchmark and trust traces](docs/BENCHMARK.md#invoice-approval-on-a-fork).
- Ecosystem. [Extended DeWEB fork upload and exact read-back](deweb/README.md#extended-replay-candidate), [FabX and TapeCode integration requirements](docs/ecosystem-fit.md).
- Submission. [Narration draft](docs/demo-script.md) and [form answers](docs/submission-form-answers.md).

## 1. User Value and Commercial Potential · 2.5 / 5

**Evidence.** The target is small operations or procurement teams already paying vendors in stablecoins. Xing combines bounded automation, an exception queue, and replayable receipts. The public SDK and MCP packages give agent builders a distribution path. Visa, BILL, and Billtrust reported a live agent invoice payment pilot. In AFP’s 2026 survey, 76% of responding organizations reported attempted or actual payments fraud in 2025. These establish industry context. The Xing team reports that one of about five companies contacted expressed interest. [Business case](docs/BUSINESS.md) · [Distribution](docs/BUSINESS.md#go-to-market) · [Visa pilot](https://corporate.visa.com/en/sites/visa-perspectives/newsroom/visa-bill-billtrust-launch-pilot.html) · [AFP survey](https://www.financialprofessionals.org/training-resources/resources/survey-research-economic-data/Details/payments-fraud)

**Gap.** No outside cohort is configured on the live endpoint. There is no verified pilot, willingness to pay, fee debit, or measured servicing cost. Free individual use, $29/month for teams, 0.005 USDT0 per screening, and the 70/30 split are proposals. [Live usage](https://xing-psi-blond.vercel.app/api/usage) · [Proposed pricing](docs/BUSINESS.md#proposed-pricing)

**Work.** M3 verifies outside onboarding and one payment. M4 consolidates the commercial case and records actual outreach. M5 exercises the opt-in fee. M2 quantifies policy tradeoffs on disclosed synthetic inputs.

## 2. Innovation · 4 / 5

**Evidence.** The account separates payment requests from owner powers, uses saved payees and earned trust for automatic settlement, records latch state, and verifies settlement against actual balance changes. Mainnet #4 shows trust falling from two to zero with no settlement. #5 screened and automatically settled 0.04 USDT0 in one transaction. The local request-only invariant passed 256 runs and 128,000 calls. The catalog generator verified four profiles and 32 input vectors. The prior paired fork run replayed 120 decisions for baseline and compiled policies. [Trust replay](https://xing-psi-blond.vercel.app/app?demo=1#trust) · [Same-transaction proof](https://xing-psi-blond.vercel.app/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [Assurance](docs/ASSURANCE.md) · [Policy proof](docs/pilot-readiness.md#replay-a-compiled-policy)

**Gap.** The current benchmark runs seven synthetic cases through two simplified models. Static caught four of four labeled bad cases and earned trust three of four. Both interrupted one of three routine cases. It provides no contract-backed performance comparison. There is no published end-to-end LLM injection run or verified third-party circuit operating through Xing. [Benchmark](docs/BENCHMARK.md) · [Registry](src/CircuitRegistry.sol)

**Work.** M1 has an approval gate for the proposed defensive demonstration. M2 produces a reproducible 50-plus-case evaluation. M7 tests a qualifying external circuit or records the specific blocker.

## 3. Ecosystem Integration · 4.5 / 5

**Evidence.** The deployed account applies nine published TapeOut circuits at payment decisions and settlement. The TapeKit public gateway responded over HTTP. A direct read from X Layer fetched the published DeWEB artifact and reproduced 255 of 255 evaluations across nine scenarios. Both #11 TapeSend digests verified against the public inbox. The owner reported receiving both Telegram forwards. [Circuit certificates](https://xing-psi-blond.vercel.app/certificates) · [DeWEB edition](https://2-2-478.tapekit.org/) · [Pending alert](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled alert](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)

**Gap.** Official TapeSend client playback is blocked by a Hub implementation pin mismatch. Xing’s digest-verifying reader works independently, and the tested diagnostic patch is available. The patch leaves the trust check in place. FabX and TapeCode are absent from the product. The rubric makes those tools optional. FabX offers circuit publication, design tasks, and a market. TapeCode presents itself as an app-building and publishing tool. Neither offers a verified invoice-rule dependency in the current audit. [Compatibility report](docs/tapesend.md#official-client-compatibility-report) · [FabX documentation](https://fabx.tech/en/about) · [TapeCode](https://tapecode.ai/)

**Work.** M6 records a primary-source fit decision and demonstrates an integration only if a concrete user workflow benefits. M7 evaluates external circuit provenance and compatibility.

## 4. Product Readiness and UX · 3.5 / 5

**Evidence.** The English and Chinese walkthroughs, wallet-free challenge, policy catalog, and status API responded. The live #11 owner settlement receipt confirms the requested 0.01 USDT0 transfer. The owner confirmed signing the approval in Xing’s browser flow. The agent submitted that request from its local keystore. A separate fresh-account browser rehearsal occurred on a fork. A clean install of the two npm packages found four MCP tools, read #1 as settled and verified its settlement receipt. The official MCP Registry lists version 0.1.0. [App](https://xing-psi-blond.vercel.app/app?demo=1) · [Browser and settlement evidence](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts) · [Fork rehearsal](docs/pilot-readiness.md#browser-rehearsal) · [Package checks](docs/PUBLISH.md#verified-public-install)

**Gap.** A fresh outside user has yet to demonstrate the complete hosted mainnet journey. Wallet and agent setup, network gas, and signing are friction points. The current deployment predates agent rotation, which was tested in updated contract source. Live preflight can return an inconclusive fallback. [Pilot guide](docs/pilot-readiness.md) · [Agent integration](docs/agent-integration.md#preflight-outcomes)

**Work.** M3 demonstrates actual owner onboarding, requests, approval, exact transfer, and the consenting outside-user counter. M1 and M2 measure what the payment controls do on defined inputs.

## 5. Demo video · 1 / 5

**Evidence.** There is a narration script and a local 77.6-second draft. The draft is not a submission artifact. The mainnet receipts, public walkthrough, DeWEB replay, and alert proof can support the final recording. [Current script](docs/demo-script.md)

**Gap.** No verified public submission video URL. The centerpiece depends on the approved M1 demonstration and its real evidence. The final video needs the problem, a product demonstration, target users and business model, and the TapeOut contribution in at most three minutes.

**Work.** M8 produces and checks the published video, places it at the top of the README, and verifies access without a wallet or sign-in.

**Audit total: 15.5 / 25.** The largest evidence gaps are outside-user onboarding, an honest contract-backed benchmark, and a published video. The intended milestone sequence and completion checks are in [JUDGES.md](JUDGES.md). Current boundaries are in [LIMITS.md](LIMITS.md).
