# Xing on DeWEB

The DeWEB page is a self-contained mainnet replay served from the X Layer site container for Xing processor circuit #2. Use the generated replay HTML for the current candidate. `index.html` in the repository is the original static edition.

Verify the uploaded file and open the activated site in TapeKit before listing it as live. A successful upload alone does not verify public access.

Public site verified without a wallet. [DeWEB edition on TapeKit](https://2-2-478.tapekit.org/).

The first published edition had 4,282 bytes in one chunk for `index.html`. The SHA-256 returned by `fileInfo`, computed over the full `read` response, and computed from the local file all match.

```text
8664a57ef4404218fc7d04df7d89bc0c1655c85be33a924f9c03ae10f7e6ed5a
```

A retrospective X Layer read returned `monthlyFee() = 0` at block 77548992, immediately before the successful bind, which sent 0 OKB in transaction value. A subsequent read also returned a zero monthly fee and live container. The original pre-signing fee-read output has not been located. DomainBinding `isContainerLive` returned true for `0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`. The successful DomainBinding receipt at block 77548993 records the name `2.2.478.tape` and the circuit #2 container. [Activation receipt](https://www.oklink.com/x-layer/tx/0x1ac43cd4a14e77f46b7e78bce1d5b62f0c45967daaaac7e48e6426054ee83878). The first edition linked to the hosted console for live replay. Its successful `putFile` transaction at block 77549108 contains the circuit #2 container, `index.html`, and the 4,282-byte payload matching the SHA-256 above. [Original upload receipt](https://www.oklink.com/x-layer/tx/0xa839b9bdbbcd8e1ca5ee82d4386fd04a1df72f228293a10f7b935e844ef69d99).

## Live replay edition

Read back the published edition using the verifier below. The checkout generates the extended candidate separately.

The build allows only the X Layer JSON-RPC endpoint. Scripts, styles, and scenario references are embedded. The page fetches the recorded transaction receipt, identifies Xing's `Decision` and `LatchState` events, and calls the processor at the receipt block. The published edition is 7,350 bytes with SHA-256 `0ee6a562e6b1770add7132916c910306e2a164fcf1b29d0b57f0cdaf386f961a`. SiteRegistry reports one chunk for the replay edition. Its metadata hash and a fresh SHA-256 over all returned bytes both match the build. In a clean browser session on the public TapeKit site, the trust-reset transaction matched 8 of 8 evaluations, including Trust Ladder latch state from 0x02 to 0x00. The successful replay `putFile` transaction at block 77550554 contains the same container and path and the 7,350-byte payload matching the replay SHA-256. [Replay upload receipt](https://www.oklink.com/x-layer/tx/0x169c4fe90fc4c03e5b967cf9d63f0bba9fec6c67e8408f50d9d571580153d737).


### Gateway coverage

The published replay selector uses the request and settlement receipts already in the mainnet demo journal when the HTML was built. It repeats the recorded circuit evaluations and verifies latch state on X Layer. The nine DeWEB scenarios cover requests #1–#6 and the separate settlements for #1–#3, with #5 settling inside its request transaction; later recorded requests, including #9 and #10, replay in the web console. The page does not show live inbox messages or sign wallet actions. The public gateway trust-reset replay at block 77530299 matched the main-console receipt row by row. All eight inputs and outputs matched, including the Velocity Guard latch (0x03 to 0x01), Panic Latch (0x00 to 0x00), and Trust Ladder latch (0x02 to 0x00). The public gateway replay for the unknown-payee request at block 77529777 also matched the main-console receipt row by row: eight evaluations and three latch pre/post pairs. The unknown-payee settlement replay matched 52 of 52 evaluations at block 77529794, consistent with the main-console receipt. [Settlement receipt](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc). All nine scenarios were checked directly in the public browser gateway. The displayed counts, transaction hashes, and block numbers match the main-console journal. A separate read-only run fetched the exact published HTML from SiteRegistry, verified its SHA-256, then executed its replay code against X Layer for all nine scenarios. All 255 circuit evaluations matched the hosted console API, including latch values.

### Publication activity

The explorer histories show the operator permissions, gas funding and refunds alongside the verified uploads. The additional successful `putFile` call did not contain either verified edition's full payload and is not used as evidence for either edition.

- First operator: [gas funding](https://www.oklink.com/x-layer/tx/0xd5a07c78401bd05891000d574ee1c8a06e6b703ac7b7d6aef0dbd5865dcd4bd6), [permission](https://www.oklink.com/x-layer/tx/0x8526ca93c4829e15ceb9aec5d736f5d79f62fa90ca3ea8b7207cdf93af8febcf), [additional file call](https://www.oklink.com/x-layer/tx/0x1c6e123f335fbd6a74d8b8e608633c6deeb45b08d3d37f9513c7835caf55d955), [fallback setting](https://www.oklink.com/x-layer/tx/0x3c1e1f9d3a293e2f8fc0419ec1b5cb90a77c0028bb65b7b046a396992538b632), [gas refund](https://www.oklink.com/x-layer/tx/0x058fdc35ab97b911bc98b74cee27bf6c837d85909fb20bca2a113801e5a994d7).
- Replay operator: [gas funding](https://www.oklink.com/x-layer/tx/0x88ed1acf3c8fd2007e36d37b2f72a4e88ff39baa2b938e807ec743db0880e20c), [permission](https://www.oklink.com/x-layer/tx/0xc18728886d96c6ed121f0ba1a357e619cbc4936dc176f907261deba1a46824d8), [gas refund](https://www.oklink.com/x-layer/tx/0x6bbd2940fef314c11d70bf1b0e8c996faaeda32a791dec12d461b0529828b76d).

Reproduce the chain-to-console comparison from the repository root with Node.js 20 or later and Foundry on PATH:

```sh
node deweb/verify-published.mjs
```

### Extended replay candidate

The extended selector adds requests #7–#12, the settlements of #10 and #11, and the second account’s request #1 and settlement. Each entry specifies its receipt and block. The second account entries pin that account explicitly. [Receipt manifest](candidate-transactions.json)

```sh
python3 -B deweb/build.py --candidate --output /tmp/xing-deweb/index.html
node deweb/verify-published.mjs --candidate /tmp/xing-deweb/index.html
XING_DEWEB_FORK_BLOCK=77550554 node deweb/rehearse-upload.mjs /tmp/xing-deweb/index.html
```

The candidate matched **466 of 466 circuit evaluations across 19 scenarios** against the hosted console API. The file is **9,794 bytes**. Its SHA-256 is `920036e9e4f5186e5968ae161b5b530840663e8b2e45284e67ad9453676f9c79`. On a disposable fork at the earlier publication block, the rehearsal wrote this exact file and compared the full, ABI-decoded SiteRegistry response byte for byte (`2,271,127 gas`).

On 7 December 2026, the container owner published this 19-scenario build to the same X Layer SiteRegistry container (`0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`, `index.html`), updating `https://2-2-478.tapekit.org/` in place at block `77894275` (`2,271,127 gas`, `0.00004542 OKB`). [Extended upload receipt](https://www.oklink.com/x-layer/tx/0xd998de0d4aab9ed43bb1dfa8e04b9781091f523bb96d0eb20f757660f7ea8af3). Running `node deweb/verify-published.mjs --published-build /tmp/xing-deweb/index.html` after confirmation read back all **9,794 bytes** from X Layer mainnet, matched the local build byte for byte (`SHA-256 920036e9e4f5186e5968ae161b5b530840663e8b2e45284e67ad9453676f9c79`), and verified **466 of 466 evaluations across 19 published scenarios** against the hosted console API.

Install the web dependencies with `npm ci --prefix web` and run `npm run test:tapesend` to check the two recorded request #11 inbox digests. The regression exercises the same digest function used by the alert API and inbox, including mutations to the payload and reference.
