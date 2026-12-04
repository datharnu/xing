# Three-minute demo script

| Time | Screen | Narration |
| --- | --- | --- |
| 0:00–0:20 | Homepage | “Xing is the wallet where the agent holds nothing. Your USDT0 sits in an owner-controlled account. The agent gets a request signer with enough OKB for gas.” |
| 0:20–0:45 | Open app → Open live demo | “This is X Layer mainnet. The first request used an unknown recipient and required review. The owner approved the exact amount recorded in the request.” |
| 0:45–1:15 | Approval and receipt | “Settlement reads the stored recipient and amount. Match Verifier checks the executed transfer, and the receipt is published on chain.” Show the [separate-recipient settlement and exact balance changes](separate-recipient.md). |
| 1:15–1:37 | Mandate and over-cap requests | “This mandate pays 0.04 USDT0 automatically. A 0.11 USDT0 request exceeds the 0.08 cap and requires approval.” |
| 1:37–2:10 | Replay trust reset | “Two clean payments earned tier 2. This invoice reset tier 2 to 0. The Decision event records the pre-state used by TapeOut’s step call.” Click Replay and show all eight evaluations match. |
| 2:10–2:35 | [Settled #1 alert transaction](https://www.oklink.com/x-layer/tx/0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9) → [Xing inbox](https://xing-psi-blond.vercel.app/inbox) | “This transaction delivered the settled alert for request #1. Here’s the same message in Xing’s inbox. TapeSend delivery is verified on chain; the official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests.” Show the success receipt, then the message and digest match. |
| 2:35–2:55 | Mainnet evidence and business model | “Xing is for people and teams who want AI agents to handle bills without giving them custody. Our planned model is a fee per screened request and a team tier for audit history and mandate management. The demo uses small real balances. There is no third-party audit.” |

Keep the public URL, processor address, replay, alert transaction, and Xing inbox open before recording. Record the video and use its actual URL in the submission. The linked receipts are in the [README](../README.md).
