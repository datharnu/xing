# Verify Xing

Agent asks, account decides, settlement is verified, everything replays. These are checks for the recorded X Layer demo. A contract outcome, a replay result, and a live service response are separate observations.

| Claim | Exact verification path |
| --- | --- |
| Capability Separation | Run `forge test --offline --match-contract XingAgentInvariant`. Inspect `onlyOwner`, `request`, `settle` and `withdraw` in [XingAccount.sol](../src/XingAccount.sol). [Recorded agent request](https://xing-psi-blond.vercel.app/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) |
| Match Verifier | Open the [recorded owner settlement](https://xing-psi-blond.vercel.app/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc). Click Replay on TapeOut and expand Match verifier. For a distinct payee, compare the Xing Receipt and USDT0 Transfer in [settlement #10](https://www.oklink.com/x-layer/tx/0x746956919f408ef123ada256be9cdd27eea9eb5a5eab80ab6e489d966985e922). |
| Trust Ladder | Open the [trust-reset receipt](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19), replay it, and inspect the trust tier before and after. [Decision JSON](https://xing-psi-blond.vercel.app/api/decisions/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) |
| Panic Latch | Run `forge test --offline --match-test testVelocityBlocksFourthAndPanicFreezesOnFifth`. The [trust-reset replay](https://xing-psi-blond.vercel.app/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) shows the Panic Latch state in a different transaction. The local test is the freeze proof. |
| Hard cap applies | Inspect [request #8](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) and its [blocked alert](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee). |
| Published netlists match tested bytes | Open [Circuit certificates](https://xing-psi-blond.vercel.app/certificates), click Verify all nine hashes, and compare with [the certificate manifest](../deployments/xlayer-certificates.json). |
| TapeSend delivery | Open [the inbox](https://xing-psi-blond.vercel.app/inbox) and verify each shown alert. [Digest implementation](../web/app/inbox/screen.tsx) · [Evidence for eight alert digests](tapesend.md#inbox-digest-readback) |
| Published replay is wallet-free and matches recorded output | Open [TapeKit](https://2-2-478.tapekit.org/) or run `node deweb/verify-published.mjs` from the repo root with Node.js and Foundry on PATH. The verifier reads the published bytes, checks their hash, and compares all 255 circuit evaluations across nine published scenarios with the console API. |
| Browser-signed deposit and settlement | Inspect the [deposit receipt](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a) with the signer-path evidence in [the verification notes](tapeout-verification.md#live-wallet-signing-through-the-web-ui). The full browser workflow passed on a disposable X Layer fork using a test wallet adapter. The owner confirmed signing the mainnet approval for request #11 through Xing. The on-chain receipt and token transfer match the recorded request. [Browser rehearsal](pilot-readiness.md#browser-rehearsal) · [Mainnet settlement and alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts) |
| Published agent tools | Install both packages from npm and try the read-only MCP configuration. Request #1 status and settlement receipt were verified after a clean install. [Tested outcomes](PUBLISH.md#verified-public-install) |
| Public status and mobile | Open the [status page](https://xing-psi-blond.vercel.app/status) for chain checks or the [Simplified Chinese walkthrough](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1). [Physical phone replay](evidence/phone-replay.jpg) |
| Demand and revenue | [Early outreach](BUSINESS.md#early-demand) and [proposed prices](BUSINESS.md#proposed-pricing). Demo activity is excluded from pilot usage and revenue. |

[Assurance and threat model](ASSURANCE.md) · [Deployments](../deployments/xlayer.json) · [Recorded demo journal](../deployments/xlayer-demo.json)

[Compiled policy, owner recovery, and phone-alert verification](pilot-readiness.md)
