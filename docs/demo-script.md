# Xing demo video · review draft

**Target runtime: 2:55.** English narration with English and Simplified Chinese subtitles. The timestamps are edit targets. The final export must run under three minutes.

## Reference

`peal-tender.mp4` opens with a sparse diagram, then uses a numbered workflow and tight crops of real screens to focus attention. Xing will use that pacing and its own branding. The diagram gives way to the live console before 0:17. The closing card holds one action and the public URL.

## 0:00–0:16 · The problem

> The invoice looks familiar. The recipient is the same. But this time the amount is bigger than usual. If an AI agent is paying your bills, who stops it, and how do you check afterwards why it stopped?

**Visual.** Keep the vendor fixed and highlight the amount changing. Cut to the live Xing console by 0:15.

## 0:16–0:33 · Who can move the money

> The agent can only request a payment. The Xing account holds the funds and runs nine TapeOut circuits on X Layer. The account pays, holds for owner review, or blocks.

**Visual.** Keep the console visible as **Request → Screen → Pay / Hold / Block** appears. Highlight the request-only agent address and the three outcomes. [Permission evidence](ASSURANCE.md#invariants-and-threat-model)

## 0:33–0:57 · Replay the trust reset

> This recipient earned trust after two payments. A larger invoice dropped the trust tier from two to zero. Xing held the payment, and no funds moved. The on-chain record lets anyone rerun the checks with the same inputs and see the state before and after.

**Visual.** Open mainnet request #4, select **Replay on TapeOut**, and hold on **Trust tier 2 → 0** and the review outcome. Pause briefly on the replay match. [Trust reset](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

## 0:57–1:26 · Follow an approved payment

> Request eleven waited for the owner. They approved it in their browser wallet, and the receipt shows exactly one hundredth of a USDT-zero reaching the intended recipient. TapeSend recorded the pending and settled alerts. Both arrived in Telegram, and the settled alert opens the payment proof.

**Visual.** Follow the recorded mainnet sequence from **Pending** through **Approve and settle** to **0.01 USDT0** and the matching transfer. Label any recreated cursor movement over the approval screen as a walkthrough. Use the public TapeSend links for the alert sequence. Use a tight crop of the original Telegram messages if available with permission. [Settlement](https://xing-psi-blond.vercel.app/app?tx=0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930) · [Pending alert](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled alert](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)

## 1:26–1:49 · Test a changed recipient

> An OpenRouter model flagged a changed recipient in a synthetic invoice. In a separate fork run, an operator submitted both requests through Xing’s published M C P server. The matching request settled. Xing held the changed-recipient request with zero transfer. That decision came from the account’s rules, regardless of the model’s verdict.

**Visual.** Open the invoice challenge from the homepage. Show **Synthetic invoice · Model review**, then cut to **X Layer fork · Operator-submitted MCP · Test tokens**. Keep the two outcome rows visible together. [Challenge](https://xing-psi-blond.vercel.app/attack#invoice-review) · [OpenRouter evidence](../demos/openrouter-review.evidence.json) · [Fork evidence](../demos/payment-control.evidence.json)

## 1:49–2:16 · Who pays

> FBI complaints recorded about three billion dollars in business email compromise losses in twenty twenty-five. Xing is for operations teams that pay vendors in stablecoins and want to automate routine bills while reviewing exceptions. At proposed prices, a team with a thousand screenings would pay thirty-four dollars a month. The demo collects no fees.

**Visual.** Show **$3.05B in reported 2025 business email compromise losses · FBI IC3** as market context. Then show **Free for individuals**, the **$29/month team plan**, and **0.005 USDT0 per screening**. Build the example on screen as **$29 plan + $5 for 1,000 screenings ≈ $34/month**. Label the pricing **Proposed · Untested**. The README and benchmark retain the methodology and review tradeoff, and the business case records early demand and pricing limits. [FBI 2025 report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=26) · [Business case](BUSINESS.md) · [Benchmark](BENCHMARK.md#contract-backed-comparison)

## 2:16–2:42 · Put TapeOut to work

> TapeOut runs rules that remember, including the Panic Latch, which can freeze the account after consecutive blocks. On a fork, the standard rule paid a routine invoice. An owner-selected policy compiled into a circuit held that same request for review. And on DeWEB, all two hundred and fifty-five published checks matched.

**Visual.** Show the recorded latch state, then the compiled-policy comparison with **X Layer fork** visible on both rows. Finish on the TapeKit-hosted DeWEB replay with **255 matching evaluations · 9 published scenarios**. Keep the fork experiment distinct from the published DeWEB coverage. [Panic Latch evidence](VERIFY.md) · [Compiled policy run](pilot-readiness.md#replay-a-compiled-policy) · [Wallet-free DeWEB replay](https://2-2-478.tapekit.org/)

## 2:42–2:55 · Try it yourself

> The demo opens without a wallet. Replay a payment decision from the chain, including the rules that remember what happened before. Open Xing and replay the trust reset yourself.

**Visual.** Give five seconds to a real read-only MCP client running `npx --yes xing-mcp@0.1.0` and calling `xing_status` for request #1. Hold the `settled` result. Cut to the public replay already open in a fresh browser and leave the URL readable through the end card. [MCP install and result](PUBLISH.md#verified-public-install) · [Public demo](https://xing-psi-blond.vercel.app/)

## Production plan

1. Capture the public console, mainnet receipts, alert proofs, fork evidence, and read-only MCP call at 1920×1080. Build the opening diagram and chapter strip using Xing’s own branding.
2. After script approval, generate the English narration in ElevenLabs in short batches. Check the spoken names and units. Use the smallest set of retakes needed to match the visuals.
3. Assemble the video and align English and Simplified Chinese subtitle tracks to the final audio. Check runtime, legibility, links, and environment labels in the exported MP4.
4. Deliver the review cut and subtitle files. Add the video link to the README after the public cut is approved and verified.

### Submission scope

This narration draft uses the examples and pricing from the [README](../README.md). Keep the existing 2:19 video URL in the submission form unless this cut is recorded and the replacement is checked while signed out. Show proposed pricing as an example. Label the model review synthetic and the comparison a fork run. The mainnet demo receipts use small team-funded balances.
