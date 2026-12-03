# Xing on DeWEB

Open `index.html` locally to preview this self-contained mainnet evidence page. Upload only `index.html` to the X Layer site container for Xing processor circuit #2. The public TapeSend inbox stays at the same address. This static edition links to the hosted console for wallet actions and processor replay.

Verify the uploaded file and open the activated site in TapeKit before listing it as live. A successful upload alone does not verify public access.

Public site verified without a wallet. [DeWEB edition on TapeKit](https://2-2-478.tapekit.org/).

The first published edition had 4,282 bytes in one chunk for `index.html`. The SHA-256 returned by `fileInfo`, computed over the full `read` response, and computed from the local file all match.

```text
8664a57ef4404218fc7d04df7d89bc0c1655c85be33a924f9c03ae10f7e6ed5a
```

DomainBinding `isContainerLive` returned true for `0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`. The upload and activation transaction hashes are still unrecorded here. The first edition linked to the hosted console for live replay.

## Live replay edition

Build the upload from the repository root:

```sh
python3 -B deweb/build.py --output /tmp/xing-deweb-replay/index.html
```

The build allows only the X Layer JSON-RPC endpoint. Scripts, styles, and scenario references are embedded. The page fetches the recorded transaction receipt, identifies Xing's decision and latch events, and calls the processor at the receipt block. The local build is 7,350 bytes with SHA-256 `0ee6a562e6b1770add7132916c910306e2a164fcf1b29d0b57f0cdaf386f961a`. SiteRegistry reports one chunk for the replay edition. Its metadata hash and a fresh SHA-256 over all returned bytes both match the build. In a clean browser session on the public TapeKit site, the trust-reset transaction matched 8 of 8 evaluations, including Trust Ladder latch state from 0x02 to 0x00. The replay upload transaction hash is pending.
