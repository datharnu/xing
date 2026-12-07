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
| Published replay is wallet-free and matches recorded output | Open [TapeKit](https://2-2-478.tapekit.org/) or run `node deweb/verify-published.mjs` from the repo root with Node.js and Foundry on PATH. The verifier reads the published bytes, checks their hash, and compares all 466 circuit evaluations across 19 published scenarios with the console API. |
| Browser-signed deposit and settlement | Inspect the [deposit receipt](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a) with the signer-path evidence in [the verification notes](tapeout-verification.md#live-wallet-signing-through-the-web-ui). The full browser workflow passed on a disposable X Layer fork using a test wallet adapter. The owner confirmed signing the mainnet approval for request #11 through Xing. The on-chain receipt and token transfer match the recorded request. [Browser rehearsal](pilot-readiness.md#browser-rehearsal) · [Mainnet settlement and alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts) |
| Published agent tools | Install both packages from npm and try the read-only MCP configuration. Request #1 status and settlement receipt were verified after a clean install. [Tested outcomes](PUBLISH.md#verified-public-install) |
| Public status and mobile | Open the [status page](https://xing-psi-blond.vercel.app/status) for chain checks or the [Simplified Chinese walkthrough](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1). [Physical phone replay](evidence/phone-replay.jpg) |
| Demand and revenue | [Early outreach](BUSINESS.md#early-demand) and [proposed prices](BUSINESS.md#proposed-pricing). Demo activity is excluded from pilot usage and revenue. |

[Assurance and threat model](ASSURANCE.md) · [Deployments](../deployments/xlayer.json) · [Recorded demo journal](../deployments/xlayer-demo.json)

## Second-account mainnet receipts

On 6 December 2026, a second X Layer owner created an account at the published factory and deposited 0.01 USDT0. The designated agent submitted request #1. A historical read at the request block showed status `2` (pending). The owner then signed `settle(1)` in a separate transaction, and the historical state moved to `3` (settled). The Xing receipt and the USDT0 transfer both record 10,000 base units (0.01 USDT0) to `0x0983…7aa8a`. [Account creation](https://www.oklink.com/x-layer/tx/0x50f5beb8255af5b341ec59165bb0adad7ba89abf66baeb79091db8f5cc0a678c) · [Deposit](https://www.oklink.com/x-layer/tx/0x9e7b4c10b61be1959d6f0b594e940473d33ad9a805f68d76fbcd5e003b9f7a45) · [Agent request](https://www.oklink.com/x-layer/tx/0xf9f30bc19d63ad9faf4229798814c5d4af631f39cce3e29249fe467ad5a7465d) · [Owner settlement](https://www.oklink.com/x-layer/tx/0x8c6c185034908bc2599b461e4ea84f57a3626b3afcdc1d945ae3a341c8c7090f)

This is transaction evidence for a team-funded test. The receipts establish the signers and on-chain state. The supplied screenshots also show a connected OKX wallet and the account's Funds view on mobile. The [written dashboard feedback](customer-log.md#6-december-2026--outside-tester-feedback) is a separate record.

<details>
<summary>View the supplied mobile screenshots</summary>

<p>
  <a href="evidence/second-account-okx-wallet.png"><img src="evidence/second-account-okx-wallet.png" width="220" alt="Xing Settings showing the connected OKX Wallet and second Xing account on X Layer" /></a>
  <a href="evidence/second-account-funds.png"><img src="evidence/second-account-funds.png" width="220" alt="Xing Funds view showing an account balance and daily limit of 0.01 USDT0" /></a>
  <a href="evidence/second-account-settlement.png"><img src="evidence/second-account-settlement.png" width="220" alt="OKLink settlement showing a 0.01 USDT0 transfer from the second Xing account to the recipient" /></a>
</p>

</details>

## Live bytecode and pinned source

The bytecode check reads X Layer chain 196 at block 77598440, compares with the latest code, and rebuilds source from the two pinned Git revisions. It uses Solidity 0.8.28 commit `7893614a`, the optimizer at 200 runs, via IR, Prague EVM, and the IPFS metadata hash. The account's immutable fields use the owner, agent, token and registry read from the deployed account, plus the factory verified against its owner-to-account mapping. The comparison includes compiler metadata and compares every runtime byte.

| Contract | Deployed runtime Keccak-256 | Build that matches |
| --- | --- | --- |
| [Demo XingAccount](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) | `0xfd896f093232cbde3ff9a5ed96ed2ea813fda547e35b2e5cf7bde706c92da7f1` | `896de6d` |
| [CircuitRegistry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) | `0xe579efcca9afa16e6138beb860c2e5217e251bc645d8857fd92a1c4677ca0b28` | `896de6d` and `0081fea` |

The rotation-enabled account build at `0081fea`, materialized with the same constructor addresses, has runtime hash `0x58a1cb02e25512d554e5d81c25f28b0c226d78590fc7df219400ecf9705794b1`. That build is also the current account source. The live demo runs the version before rotation. The registry runtime hash establishes code identity. The [circuit certificate check](https://xing-psi-blond.vercel.app/certificates) separately checks the configured circuit hashes. [Recorded bytecode report](../deployments/xlayer-bytecode-check.json)

```sh
python3 -B scripts/check_deployed_bytecode.py --rpc https://xlayer.drpc.org > /tmp/xing-bytecode-check.json
cmp deployments/xlayer-bytecode-check.json /tmp/xing-bytecode-check.json
```

A current-source mainnet deployment requires a funded signing wallet to deploy a rotation-enabled factory and a signed owner action to create a new account. The available local keystores require signer access. The existing mainnet account retains its earlier runtime.

### Rotation-enabled mainnet deployment and replay

On 7 December 2026, a second rotation-enabled factory and account from the current source were deployed on X Layer mainnet against the existing pinned [CircuitRegistry](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c). The original demo account (`0xc4caddfec442d6de398e54edebd43c22cef02a5b`) remains the primary demo record.

- Rotation-enabled factory: [`0x25FD79bed82b6F020B6e512339215e40a8dd1CBf`](https://www.oklink.com/x-layer/address/0x25FD79bed82b6F020B6e512339215e40a8dd1CBf) · [Deploy receipt](https://www.oklink.com/x-layer/tx/0xbbd1ad4ae61e38746146381e391e07ab46555483b689fcb3c4c7a9dfbe2502a2) (block `77894041`)
- Rotation-enabled account: [`0x75Cb32234f99B25052E80da0BDe51e379836E55c`](https://www.oklink.com/x-layer/address/0x75Cb32234f99B25052E80da0BDe51e379836E55c) · [USDT0 approve](https://www.oklink.com/x-layer/tx/0xed2f230df65ddcbcc7ff737ea29ccd94bd7a58401cea766a3ea7e6f94e96be49) (block `77894049`) · [Account creation](https://www.oklink.com/x-layer/tx/0xab4386ebd1781797025e9cda079418d5ae8e037a2dca31a75d46c44f675ea4c5) (block `77894054`) · Runtime Keccak-256 `0x9178389e7d1676067555d0e1d8cc8b237d2ba54884537289a054f56be2e18e46` (`rotateAgent(address)` selector `0x02555a6a` present)
- Agent request #1 (`0.01 USDT0` to `0x708ad0629a57d05670a3d5950b1dbe5a5f6e5c18`): [Mainnet receipt](https://www.oklink.com/x-layer/tx/0x4258952db9e907e8ac444f464527fa6ea11cc47a9e4edd6d6c38ac40a65e8171) · [Console replay](https://xing-psi-blond.vercel.app/app?tx=0x4258952db9e907e8ac444f464527fa6ea11cc47a9e4edd6d6c38ac40a65e8171) — `npm run replay` matched **8/8** processor evaluations at block `77894063`.
- Owner settlement #1 (`0.01 USDT0` transferred): [Mainnet receipt](https://www.oklink.com/x-layer/tx/0x16c161b27bd73b30dda7578a6547bc6b6719acb37100f7e1d75670cb5224d760) · [Console replay](https://xing-psi-blond.vercel.app/app?tx=0x16c161b27bd73b30dda7578a6547bc6b6719acb37100f7e1d75670cb5224d760) — `npm run replay` matched **52/52** processor evaluations at block `77894070` (**60/60** total across request and settlement).

### Current-source fork replay

On an X Layer fork pinned to block 77598440, a fresh factory deployed the rotation-enabled account against the existing registry. The account held a new request, refused an agent settlement attempt, and paid the exact recorded recipient and 5,000,000 test-token base units after the owner approved. The replay matched all 60 recorded circuit decisions at their fork blocks.

- Fork account: `0x5b59cd611db9141d8079a4d183b50d3f82da0516`
- Fork request: `0x4d22c917a9a77cb74d176d4bf7f8dd91dd08f1b08c119d820209068f66bae9c6`
- Fork settlement: `0x5df3ecf2b3e0d93743105a06f2c8cfa519d64dc64de0d90052d70570267dcd51`

```sh
XLAYER_FORK_BLOCK=77598440 XLAYER_RPC_URL=https://xlayer.drpc.org \
  python3 -B circuits/rehearse.py --pinned-registry
```

These hashes belong to the disposable fork. A new rehearsal uses fresh addresses and produces new hashes.

[Compiled policy, owner recovery, and phone-alert verification](pilot-readiness.md)

## Verify it yourself in 3 commands

From the parent directory of your Xing checkout, use Node.js 20 or later and an X Layer RPC that serves historical calls.

```sh
cd xing
node --version
npm run replay -- 0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19
```

Each row shows the recorded input and output, plus the prior and next state where present. The last line for this receipt is `PASS 8/8 processor evaluations at block 77530299`. A different hash, an unsuccessful receipt, a mismatch, or an RPC failure returns a nonzero exit status. The CLI replays direct calls to accounts registered with the pinned Xing factory and uses the processor and circuit ID in the receipt. It compares recorded prior state with the receipt as well as re-running the computation. Different prior states can produce the same new state when a circuit resets.

Set `XLAYER_RPC_URL` to use a different historical X Layer provider. With Foundry’s Anvil installed, `npm run test:replay` starts a zero-account fork and checks that changing the recorded prior state in memory is detected. It also verifies that a changed next state fails against the processor result.

### Simulated stricter profile

`npm run replay:counterfactual` verifies each listed historical request on X Layer, then evaluates the compiled routine-review netlist on the same recorded Anomaly Guard inputs. A review vote leaves existing hard blocks intact. The independent comparison freezes historical facts for each request, so a simulated hold leaves the next historical request's inputs and prior state as recorded. Of 13 recorded requests, only #5 changed from paid to held. Five guard votes changed from clear to review, including four requests that were already held. The run simulates request verdicts only. It produces no simulated settlement receipt or balance history. [Per-request simulation](../benchmark/counterfactual-mainnet.json)
