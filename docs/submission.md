# TapeOut Accelerate submission

**Public access** [Xing](https://xing-psi-blond.vercel.app) · [Wallet-free mainnet demo](https://xing-psi-blond.vercel.app/app?demo=1)

[DeWEB edition on TapeKit](https://2-2-478.tapekit.org/) · On-chain name `tape://2.2.478.tape/`

## Project description

Xing is an X Layer payment account for AI agents. The agent can request a payment. USDT0 stays in an owner-controlled contract, and settlement uses the exact recipient and amount recorded in the screened request. Owners can approve payments by hand or authorize bounded auto-pay through mandates and earned payee trust.

Xing is built for individuals and small teams whose agents handle bills, subscriptions, and API spend. Agent platforms can integrate the same request and receipt flow. We plan to reach users through MCP, developer communities, and a wallet-free demo. The planned model is a fee per screened request, with a team tier for audit history, multiple agents, and mandate management. Payee history and reusable mandates make repeated payments easier to manage.

## TapeOut integration and evidence

Xing uses the TapeOut factory, TAP-02 netlists, and the processor’s `eval` and `step` calls. Requests emit circuit inputs, outputs, and latch pre-state for replay. The Match Verifier runs during settlement. The mainnet processor address, all nine circuit IDs, and supporting transactions are in the [deployment section](../README.md#mainnet-deployment).

Mainnet evidence covers manual approval, a live mandate with auto-pay and over-cap fallback, and earned trust dropping after an anomalous request. The recorded run replayed 255 circuit evaluations, including the Match Verifier’s byte checks. Request #10 paid 0.01 USDT0 to a separate recipient, and all 60 evaluations matched during replay. The contracts use small demo balances. There is no third-party audit.

[Separate-recipient settlement evidence](separate-recipient.md)

TapeSend delivery is verified on chain. The official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests.

[Settled #1 alert transaction](https://www.oklink.com/x-layer/tx/0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9) · [Xing inbox](https://xing-psi-blond.vercel.app/inbox)

The hosted console replayed the trust reset on a physical phone and matched all eight circuit evaluations. [Phone screenshot](evidence/phone-replay.jpg)

## Before sending the form

- Verify the public access link in a private browser window. Open the demo and replay the trust reset without a wallet.
- Add the video URL. Record from the [demo script](demo-script.md) and keep the finished video under three minutes.
- Copy the verified processor and circuit IDs from the README. Briefly disclose any planned integrations.
- Submit through the [official Google Form](https://forms.gle/EoDNbxQ65dev1wFd9) by **7 December 2026 at 23:59 UTC**.
