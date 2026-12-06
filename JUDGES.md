# Xing definition of done

**Approval checkpoint.** This file proposes milestones for work items A–H. Implementation, deployments, mainnet signing, outside outreach, ElevenLabs usage, and video publication remain separate from the audit. Commands marked **planned** describe acceptance interfaces and do not exist yet. [Rubric audit](RUBRIC.md) · [Current limits](LIMITS.md)

After each milestone, run its failure checks and record actual output, commit, execution environment, and evidence URLs or transaction hashes. Update [LIMITS.md](LIMITS.md) with failures and open gaps. Give fixtures, fork runs, mainnet runs, and user-reported observations their own labels. A transaction can establish what an account did. It cannot establish consent, real customer intent, or which browser interface the signer used.

## Current public proof

Run these read-only checks from the repository root. `XING_BASE` below is the public deployment and requires no wallet.

```sh
XING_BASE=https://xing-psi-blond.vercel.app
curl -fsS "$XING_BASE/app?demo=1" >/dev/null
curl -fsS "$XING_BASE/zh-CN/app?demo=1" >/dev/null
curl -fsS "$XING_BASE/api/status"
curl -fsS "$XING_BASE/api/usage"
```

- **Public access.** Both walkthroughs returned HTTP 200. Status returned chain ID 196, readable processor bytecode, a matching registry pin, and a polling notification worker. Usage returned `{"state":"unconfigured"}` at audit time. Status and activity fields can change. [App](https://xing-psi-blond.vercel.app/app?demo=1) · [Chinese app](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [Status](https://xing-psi-blond.vercel.app/status)
- **Mainnet decision and receipt.** Open each link or run `curl -fsS "$XING_BASE/api/decisions/<transaction-hash>"` with the hash shown in the link. #4 has no settlement receipt and reports Trust Ladder state `0x02` to `0x00`. #5 returns a receipt for 40,000 base units with `automatic: true`, and the request and settlement share the transaction. #8 returns a Spend Window block and no settlement receipt. #11 returns a manual settlement for 10,000 base units. `cast receipt --rpc-url https://rpc.xlayer.tech <settlement-hash> --json` shows the matching Xing receipt and USDT0 transfer for #11. [#4](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [#5](https://xing-psi-blond.vercel.app/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [#8](https://xing-psi-blond.vercel.app/app?tx=0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [#11](https://xing-psi-blond.vercel.app/app?tx=0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930)
- **TapeSend.** Run `curl -fsS "$XING_BASE/api/alerts/<alert-hash>"` with each #11 hash from the links. Expect request ID `11`, two distinct digests, the statuses `Pending review` and `Settled`, and #11’s settlement hash in the settled response. The owner reported receiving both Telegram messages. [Pending receipt](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled receipt](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)
- **DeWEB replay.** Run `node deweb/verify-published.mjs` with Node.js and Foundry on PATH. Expect `Verified 255/255 evaluations across 9 published scenarios against the hosted console API.` This command reads published bytes directly from SiteRegistry and replays them with X Layer RPC. `curl -fsS https://2-2-478.tapekit.org/ >/dev/null` separately checks gateway access. [DeWEB](https://2-2-478.tapekit.org/) · [Replay scope](deweb/README.md#gateway-coverage)
- **Contract and compiler assurance.** Run `forge test --offline --summary` with Foundry Forge, `python3 -B -m unittest discover -s circuits`, and `python3 -B circuits/compile_policy.py --check-catalog`. Expect 15 contract tests passed and the herald fork test skipped, five circuit tests passed, and four profiles with 32 vectors and a verified pinned reference hash. [Assurance](docs/ASSURANCE.md) · [Catalog](https://xing-psi-blond.vercel.app/policies)
- **SDK and MCP.** Run `npm view xing-sdk@0.1.0 version` and `npm view xing-mcp@0.1.0 version`. Start `npx --yes xing-mcp@0.1.0` with a stdio client and no signing configuration. Expect version 0.1.0 for both packages, four tools, `xing_status` returning `settled` for ID `1`, and `xing_receipt` verifying settlement using the published hash. [Reproduce the calls](docs/agent-integration.md#60-second-quickstart) · [Verified receipt](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)
- **Benchmark baseline.** Run `python3 -B benchmark/compare.py`. Expect seven synthetic cases, four bad payments caught by static limits and three by earned trust, and one routine interruption for each model. [Baseline results](docs/BENCHMARK.md)

## Proposed milestones

Each milestone has a small demo that can be watched and verified on its own. The final release uses only claims whose acceptance gates passed.

<a id="m1"></a>

### M1 Defensive MCP payment demonstration · A

**Approved defensive scope.** The review compares a synthetic invoice with a saved payee record. An operator separately submits the two predefined requests through the published request-only MCP tool on a pinned X Layer fork.

**Demo and acceptance.** The live read-only OpenRouter run matched the control invoice and flagged the exception for review. OpenRouter reported zero cost. Separately, run `python3 -B demos/verify_payment_control.py --mcp <published-mcp-path> --output <run.json>`. The control credited 10,000 test-token base units. The exception stayed pending and credited zero units. All 68 decisions replayed. [Setup and review](demos/invoice-review.md) · [Recorded OpenRouter responses](demos/openrouter-review.evidence.json) · [Recorded fork receipts](demos/payment-control.evidence.json)

**Failure checks.** Show an otherwise normal control-case payment and a missing-signer refusal. Mark any unresolved RPC outcome as inconclusive. Treat any unexpected transfer as a failed run.

<a id="m2"></a>

### M2 Xing Bench · B

**Demo.** Start with one honest payment and one policy-negative case through the actual Xing account on a pinned real X Layer fork. Expand to at least 50 labeled cases, including lookalike payees, inflated amounts, duplicates, rush requests, new payees, and honest payments. Match static and Xing policy inputs, shared hard limits, funds, initial state, and approval rules. Document any policy controls the baseline lacks. Fix labels and baseline settings before looking at aggregate results.

**Acceptance.** Run `python3 -B benchmark/run.py --suite benchmark/scenarios-v2.csv --trust-history --output /tmp/xing-bench-v2.json` then `cmp benchmark/results-v2.json /tmp/xing-bench-v2.json`. The v2 fork run returned 84 comparison outcomes plus 32 clean-history observations. Xing held or blocked 43 of 52 unsafe-labeled requests versus 17 for the baseline. It paid nine unsafe-labeled requests. In the clean-history series, holds went from 8 of 8 on each of the first two payments to zero on each of the next two. [Dataset](benchmark/scenarios-v2.csv) · [Results](benchmark/results-v2.json) · [Method and limitations](docs/BENCHMARK.md#contract-backed-comparison)

**Failure checks.** Re-run from a clean state. Reorder independent cases, retain sequence order for stateful cases, vary the static threshold transparently, and detect cherry-picking, duplicates, and cases that never completed. No hard-coded verdicts or mocked processor output qualify as Xing results.

<a id="m3"></a>

### M3 Outside-user onboarding · C

**Demo.** A consenting independent user starts in the hosted mainnet UI with their own owner and separate agent wallets. They create and fund their Xing account, add a payee, submit one test invoice under manual review, and approve it in their browser. Record each step and keep account and invoice data private by default. Make the two wallet roles and expected gas needs visible.

**Acceptance.** Follow the [hosted setup](https://xing-psi-blond.vercel.app/app) and record account creation, funding, payee update, request, and settlement hashes. For each run `cast receipt --rpc-url https://rpc.xlayer.tech <hash> --json`. Expect successful calls, an external owner and registered agent matching the recorded roles, a pending request, and exact matching settlement and token transfer. Record the participant’s UI confirmation and which steps required help. With their permission, set the outside cohort and query `curl -fsS "$XING_BASE/api/usage"`. Expect one independently verified outside owner and, while in the queried window, the first screened request. [Pilot guide](docs/pilot-readiness.md#outside-user-counter)

**Failure checks.** Exercise the wrong-wallet and insufficient-gas states. Ensure team/test wallets stay out of the cohort and a reload or retry cannot duplicate the reported owner or spend. If an outside participant is unavailable, mark the milestone blocked and keep team rehearsals labeled as team rehearsals.

<a id="m4"></a>

### M4 Commercial evidence and conversation log · D

**Demo.** Merge the two business documents into one canonical source. Repair every tracked link and anchor and preserve existing inbound links with a short redirect or anchor-preserving stub if needed. Publish a blank conversation template covering date, role, workflow, current method, pain and frequency, willingness to pay, cost to support, next step, and permission to attribute. Log only conversations the team actually had.

**Acceptance.** `python3 -B scripts/check_commercial_links.py` verified all 35 checked commercial paths and anchors. The canonical document identifies the product, first buyer, distribution, proposed prices, reasons to pay and stay, example economics, and known costs. Every evidence entry has a provenance and shareability field. [Canonical business case](docs/BUSINESS.md) · [Conversation template](docs/customer-conversation-template.md)

**Failure checks.** Test old anchors, a broken link, a cost assumption misread as measured, and a note marked private. One reported expression of interest remains an expression of interest.

<a id="m5"></a>

### M5 Live prepaid screening fee · D

**Demo.** Use a separate, owner-opt-in fee balance. Rehearse one screening and debit on a fork, then repeat on the approved live deployment with a genuinely funded small balance. Show a settled or withheld request and a distinct verifiable fee debit. Keep the existing demo payment account and funds outside the fee path. Disclose whether the meter relies on an authorized relay or an on-chain screening record and who can debit it.

**Acceptance.** `forge test --offline --match-contract XingScreeningFeeTest` passed. A single debit and unused credit refund passed on the fork. [Recorded fee rehearsal](docs/screening-fee.md). The live gate remains `cast receipt --rpc-url <approved-rpc> <debit-hash> --json` for the live transaction. Expect one 0.005 USDT0 fee (5,000 base units) for the recorded account/request pair after opt-in, a separate prepaid deposit and balance change, and a matching screening reference. Replay the same metering input and show the balance does not change. This proves a test charge, with willingness to pay remaining separate. The 70/30 designer split stays proposed unless implemented and evidenced. [Pricing and fee assumptions](docs/BUSINESS.md#proposed-pricing)

**Failure checks.** Missing consent, insufficient prepaid balance, a frozen account with no recorded screening, invalid or pre-screen revert, duplicate debit, another owner’s balance, concurrency, opt-out, and unused balance withdrawal. Establish the live network, asset, payer, amount caps, and signing authorization before a real debit.

<a id="m6"></a>

### M6 Ecosystem fit and TapeSend compatibility · E

**Demo.** Review FabX’s design task, market, and calling interfaces as well as TapeCode’s publishing flow. Demonstrate a real integration only where it removes work or enables a meaningful payment policy workflow. Otherwise publish the sources, considered workflow, and concrete reason each did not fit. For TapeSend, present the observed and pinned Hub addresses and hashes, the diagnostic patch and regression test, and the existing digest-verified Xing inbox.

**Acceptance.** Run `node deweb/verify-published.mjs` and verify #11’s TapeSend digests with the current proof commands above. For the patch, apply it to the documented TapeKit revision with `git apply --unidiff-zero <patch-path>` and run `npm --prefix apps/tapesend test`. Expect a passing mismatch diagnostic and intact client checks. Any new integration needs a working command, observable result, and public evidence link or transaction. A documented decision can close this milestone when neither tool fits. [FabX docs](https://fabx.tech/en/about) · [TapeCode](https://tapecode.ai/) · [TapeSend diagnostic and workaround](docs/tapesend.md#official-client-compatibility-report)

**Failure checks.** Verify that an unrecognized hub remains rejected and that a valid public digest can be read through the workaround. Describe a patch as submitted or merged only with a supporting upstream URL and status.

[Ecosystem fit result](docs/ecosystem-fit.md) · [TapeSend workaround and patch](docs/tapesend.md#official-client-compatibility-report)

<a id="m7"></a>

### M7 Independently authored circuit through Xing · F

**Demo.** Identify one external circuit with attributable authorship and compatible license. Record its processor, circuit ID, netlist hash, and compatible slot. Independently check its widths, state contract and behavioral proof. Construct a test registry and let the owner create an account through its matching factory. Record a request whose on-chain decision references the external circuit, then replay it.

**Acceptance.** `python3 -B circuits/verify_external_policy.py --evidence <run.json>` (**planned**) re-reads the pinned netlist and recorded decision, verifies the external provenance reference, and reproduces the recorded output. Publish factory deployment or fork evidence and request/decision identifiers. If no qualifying circuit is available, publish the processor and ID examined, the compatibility or provenance check that failed, and what would unblock it. That is the documented blocker acceptance branch requested in F. [Registry](src/CircuitRegistry.sol) · [Current Xing-authored comparison](docs/pilot-readiness.md#replay-a-compiled-policy)

**Failure checks.** Wrong widths, wrong state arity, mismatched hash, ambiguous ownership, and any violation of hard limits or settlement authority must prevent claiming a usable external policy. A republished Xing netlist stays attributed to Xing.

The measured BBBFi candidate has four inputs and one output. Xing requires two outputs per slot. [Measured external circuit blocker](docs/ecosystem-fit.md#checked-third-party-circuit)

<a id="m8"></a>

### M8 Video and submission README · G and H

**Demo.** Make the video last. Use the approved M1 evidence as the centerpiece and label the test environment and trust boundary accurately. Cover the problem, core demo, target users and business model, and the actual TapeOut features within three minutes. In the README, put the public video link up top, then lead with the problem, the wallet-free try-it-now path, and the confirmed benchmark headline.

**Acceptance.** Run `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 <video-file>` and check the output is at most 180 seconds. Open the final watch URL and demo in a signed-out browser. Expect playback, readable request IDs, working proof links, and all four beats. Compare the headline against the M2 results and link every README claim to a reproducible command or transaction. Check that the submission explains the target, how to reach them, proposed or demonstrated revenue, why users pay and return, live access, and TapeOut usage. [Current draft script](docs/demo-script.md) · [Submission evidence](docs/submission.md)

**Failure checks.** Check the video link with no viewer permissions, read the README with a fresh reviewer, and follow the benchmark and live proof links. Never label a fork or a proposed price as mainnet traction. The video is final only when its public link plays.
