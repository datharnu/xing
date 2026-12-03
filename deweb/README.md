# Xing on DeWEB

Open `index.html` locally to preview this self-contained mainnet evidence page. Upload only `index.html` to the X Layer site container for Xing processor circuit #2. The public TapeSend inbox stays at the same address. This static edition links to the hosted console for wallet actions and processor replay.

Verify the uploaded file and open the activated site in TapeKit before listing it as live. A successful upload alone does not verify public access.

Public site verified without a wallet. [DeWEB edition on TapeKit](https://2-2-478.tapekit.org/).

The first published edition had 4,282 bytes in one chunk for `index.html`. The SHA-256 returned by `fileInfo`, computed over the full `read` response, and computed from the local file all match.

```text
8664a57ef4404218fc7d04df7d89bc0c1655c85be33a924f9c03ae10f7e6ed5a
```

DomainBinding `isContainerLive` returned true for `0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`. The successful DomainBinding receipt at block 77548993 records the name `2.2.478.tape` and the circuit #2 container. [Activation receipt](https://www.oklink.com/x-layer/tx/0x1ac43cd4a14e77f46b7e78bce1d5b62f0c45967daaaac7e48e6426054ee83878). The first edition linked to the hosted console for live replay. Its successful `putFile` transaction at block 77549108 contains the circuit #2 container, `index.html`, and the 4,282-byte payload matching the SHA-256 above. [Original upload receipt](https://www.oklink.com/x-layer/tx/0xa839b9bdbbcd8e1ca5ee82d4386fd04a1df72f228293a10f7b935e844ef69d99).

## Live replay edition

Build the upload from the repository root:

```sh
python3 -B deweb/build.py --output /tmp/xing-deweb-replay/index.html
```

The build allows only the X Layer JSON-RPC endpoint. Scripts, styles, and scenario references are embedded. The page fetches the recorded transaction receipt, identifies Xing's decision and latch events, and calls the processor at the receipt block. The local build is 7,350 bytes with SHA-256 `0ee6a562e6b1770add7132916c910306e2a164fcf1b29d0b57f0cdaf386f961a`. SiteRegistry reports one chunk for the replay edition. Its metadata hash and a fresh SHA-256 over all returned bytes both match the build. In a clean browser session on the public TapeKit site, the trust-reset transaction matched 8 of 8 evaluations, including Trust Ladder latch state from 0x02 to 0x00. The successful replay `putFile` transaction at block 77550554 contains the same container and path and the 7,350-byte payload matching the replay SHA-256. [Replay upload receipt](https://www.oklink.com/x-layer/tx/0x169c4fe90fc4c03e5b967cf9d63f0bba9fec6c67e8408f50d9d571580153d737).
