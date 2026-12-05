# Xing assurance

## What was proven

The published circuit netlists were **tested and exhaustively proven over their finite input and latch-prestate domains against the checked-in reference functions**. This is truth-table coverage for the netlists. Xing has **no third-party audit**.

| Check | Recorded result | Reproduce |
| --- | --- | --- |
| Local circuit truth and state tables | 2 suites passed. The certificate manifest covers 65,620 input and prestate vectors across nine circuits. | `python3 -B -m unittest discover -s circuits -v` · [Certificate manifest](../deployments/xlayer-certificates.json) |
| Offline contracts | 15 passed, one fork test skipped. Includes agent authorization, stored-recipient settlement, rollback on mismatch and freeze behavior. | `forge test --offline` |
| Published bytes | Certificate hashes can be compared with the pinned registry entries and processor netlists. | [Verify the circuit hashes](https://xing-psi-blond.vercel.app/certificates) |
| Fork rehearsals | Historical rehearsals exercised account checks and a successful settlement against X Layer TapeOut. The offline run above did not run the separate herald fork test. | [Rehearsal evidence and scope](tapeout-verification.md) |
| Recorded mainnet replay | 255 circuit evaluations across nine published DeWEB scenarios. | [Reproduction and evidence](VERIFY.md) |

The request-only agent invariant passed 256 runs and 128,000 handler calls. The Match Verifier rollback test also passed. In a disposable checkout, the same test failed with “next call did not revert as expected” when the branch that reverts on a failed Match Verifier decision was removed. This checks that the rollback test detects that specific regression. [Rollback test](../test/XingAccount.t.sol) · [Settlement code](../src/XingAccount.sol)

## Invariants and threat model

- **Capability Separation.** Only the agent can submit a request. The owner gate protects withdrawals, manual settlement and configuration. The agent has no transfer key for Xing funds. Test with `forge test --offline --match-contract XingAgentInvariant` and inspect [XingAccount.sol](../src/XingAccount.sol).
- **Behave well, then strike.** Earned trust can improve auto-pay eligibility, but the account still enforces per-payment and daily caps. An active mandate also has a cap, remaining budget and expiry. An anomalous or blocked request can reset trust, and repeated hard blocks can freeze the account. The agent cannot move funds itself. Owner limits, mandates and hard caps bound exposure under the deployed policy. [Trust replay and cap proof](VERIFY.md)
- **Match Verifier.** The account loads recipient and amount from storage and measures transfer balance changes. A mismatch reverts the settlement. `forge test --offline --match-test testMatchFailureRollsBackTransfer`.
- **Compromised keys.** An agent key can submit requests and spend its own gas. The owner key can change controls and withdraw. A crier key can submit eligible alerts and consume its gas, but the restricted herald checks the destination and recorded status. [TapeSend scope](tapesend.md)
- **Availability and disclosure.** Live reads require a reachable X Layer RPC. The recorded receipts can still be inspected. TapeSend payloads are public and the official client has a Hub compatibility gap. The demo uses small balances and has no third-party audit. [Mainnet browser settlement and alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts)

[Evidence map](VERIFY.md)
