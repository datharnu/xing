# Xing judge demo

**Target runtime: 2:30.** Start signed out at the [public walkthrough](https://xing-psi-blond.vercel.app/app?demo=1). Open the proof tabs below before recording. Use the recorded mainnet transactions throughout. Add the finished video URL to the [submission](submission.md) after recording.

## 0:00–0:45 · The invoice the agent couldn’t pay

“Imagine you run operations for a small team. Your agent handles recurring bills. You want the routine ones to go through within your limits, and a chance to review the ones that look wrong.”

Open [Replay a trust reset](https://xing-psi-blond.vercel.app/app?demo=1#trust). “This payee earned trust after two owner-approved demo payments of 0.06 and 0.07 USDT0. When the agent asked for 0.16, Xing dropped the payee from trust tier 2 to 0 and held the request for the owner. No USDT0 moved.”

Click **Replay on TapeOut**. Show the Trust Ladder’s before and after state and the eight matching historical evaluations. The settlement circuit runs when a payment settles. [Trust-reset transaction](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

## 0:45–1:30 · Follow one request all the way to the recipient

“Here’s what happens when the owner approves a payment. In request #11, the agent asked for 0.01 USDT0 to a separate recipient. The owner selected **Approve and settle** in Xing and signed in their browser wallet. The recipient and amount in the request, Xing’s receipt, and the USDT0 transfer all match.”

Open the [agent request](https://xing-psi-blond.vercel.app/app?tx=0x8db0ae527fd614d4f42080ab44228523f41f9070a0a21440ceb51ac385b1e5dc), then the [owner settlement](https://xing-psi-blond.vercel.app/app?tx=0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930). Point to the Match Verifier, then use the [transfer receipt on OKLink](https://www.oklink.com/x-layer/tx/0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930) to show the USDT0 transfer.

“TapeSend recorded both the pending review and settlement alerts for request #11, and Xing forwarded them to Telegram.” Show the two received messages on the phone, then tap the settled message and open the verified TapeSend proof. Crop the recording to the bot messages and proof page. [Pending alert](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled alert](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)

## 1:30–2:00 · Show the owner’s boundaries

“Routine payments can go through automatically when the owner’s rules allow it. This 0.04 USDT0 payment fit a live mandate. This other request asked for 0.250001 USDT0 against a 0.25 limit. The contract blocked it, and no USDT0 moved.”

Open [mandate auto-pay](https://xing-psi-blond.vercel.app/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d), then the [hard-cap block](https://xing-psi-blond.vercel.app/app?demo=1#hard-limit).

## 2:00–2:30 · Explain what judges can reproduce

“The agent key can submit requests. The Xing account holds the funds and enforces the rules. TapeOut runs the published checks, and anyone can replay the recorded decisions without connecting a wallet.”

Open the [DeWEB replay on TapeKit](https://2-2-478.tapekit.org/) and show the scenario selector. The published edition covers nine scenarios and 255 circuit evaluations. Close with the audience and business model. “We’re starting with teams that pay vendors in stablecoins. One company expressed interest in trying Xing after launch. We’re proposing a $29 monthly team plan and a fee of 0.005 USDT0 per screened request. Both prices are untested. The demo collects no fees.” [Business case](BUSINESS.md)

## Recording notes

Request #4 demonstrates the Trust Ladder reset. Request #11 demonstrates mainnet browser approval, the matching USDT0 transfer, and automatic phone alerts. Show their IDs on screen to make each example easy to follow. [Verification guide](VERIFY.md) · [Separate-recipient proof](separate-recipient.md)
