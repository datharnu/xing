# Prepaid screening fee

The fee module is separate from the payment account. The payment path never calls or depends on it. An account owner opts in by funding the module with the factory's configured token. The module fixes the fee at 5,000 base units, equivalent to 0.005 USDT0 with the six-decimal USDT0 token. The immutable meter can debit one fee per account and request at or after opt-in. Any unused balance remains refundable to the account owner. [Contract](../src/XingScreeningFees.sol) · [Tests](../test/XingScreeningFee.t.sol)

The meter must verify the successful transaction, account, request ID, canonical slot-zero decision, and its confirmation depth before attempting a debit. The contract verifies the account via enrollment in its factory and enforces owner consent, request ID bounds, fee amount, budget, and deduplication. It trusts the designated meter’s attestation that the provided hash contains a valid screening decision. A compromised meter can spend the opted-in fee balance on existing request IDs. It cannot transfer payment funds or bypass the per-request fee and prepaid credit limits.

The current module sends the fee to a fixed treasury. The 70/30 designer split remains proposed. Test runs are not customer revenue.

## Prepare a debit

With the intended fee contract and screening already recorded, prepare the transaction without signing:

```sh
python3 -B scripts/screening_fee_preflight.py FEE_CONTRACT XING_ACCOUNT REQUEST_ID SCREENING_TX
```

The command verifies the receipt and a valid slot-zero Decision at least twelve blocks deep. It then simulates the debit from the configured meter and prints the unsigned calldata. Reverted or frozen-before-screening requests do not have the required valid decision. The transaction signer still needs to verify the target chain, treasury and fee.

## Checks and release status

`forge test --offline --match-contract XingScreeningFeeTest` covers the opt-in boundary, an unauthorized meter, duplicate debit, insufficient credit, exact refund, and conservation. In the recorded fork run, the owner prepaid 10,000 test-token base units. The preflight verified a real TapeOut decision. The meter debited 5,000 units once, the duplicate preflight failed, and opting out refunded the remaining 5,000 units. Add `--fee` to the [MCP rehearsal command](../demos/invoice-review.md) to repeat it. [Fork transaction record](../demos/payment-control.evidence.json)

The contract tests were run locally. The GitHub Actions workflow is prepared locally and still needs a credential with permission to publish workflows. The module has yet to be deployed on mainnet. The public demo currently collects no fees.

### Mainnet debit and refund blocker

The X Layer deployment manifest contains no fee-module deployment. The read-only checks at X Layer block [77754342](https://www.oklink.com/x-layer/block/77754342), 6 December 2026 at 03:16 WAT, confirmed that the factory recognizes the demo owner’s Xing account, the account was unfrozen, and the factory uses the configured USDT0 token. [X Layer network information](https://web3.okx.com/ja/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information)

| Holder | OKB | USDT0 | What the balance covers |
| --- | ---: | ---: | --- |
| [Demo owner](https://www.oklink.com/x-layer/address/0x2d8035480831ae699d1bf678d6fcb006b9c6448a) | 0.046485079483345469 | 0.400000 | Gas for deployment, token approval, fee funding and opt-out at the observed gas price. The owner can fund 0.010000 USDT0, pay a single 0.005000 USDT0 debit from that credit, and receive 0.005000 USDT0 back on opt-out. The owner can also cover the debit gas if designated as meter. |
| [Demo agent](https://www.oklink.com/x-layer/address/0x685f9e9f87337a8e016fe2fbc6b5d23ef5a2dbb5) | 0.000675274082319707 | 0.000000 | Gas for one fresh screening at the observed gas price. |
| [Demo Xing account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) | — | 4.780000 | Payment balance. The fee module pulls its funding from the owner wallet. |

At the observed gas price of 20,000,001 wei per gas, the unsigned estimates were **890,073 gas** for deployment (about **0.00001780 OKB**), **53,931 gas** for USDT0 approval, and **779,651 gas** for a fresh 0.010000 USDT0 screening to an unlisted recipient. The estimates used placeholder addresses and modeled the owner as meter. Request #11 used **753,981 gas**. [Request #11 receipt](https://www.oklink.com/x-layer/tx/0x8db0ae527fd614d4f42080ab44228523f41f9070a0a21440ceb51ac385b1e5dc)

For a balance check, a budget of 1.2 million gas for deployment and 200,000 each for approval, funding, opt-out and an owner-signed debit would use **0.000040000002 OKB** in execution gas. One million gas for agent screening would use **0.000020000001 OKB**. These are planning allowances at the observed price. Funding, debit and opt-out still need estimates against the deployed module. Final fees depend on the approved transactions and network conditions.

Mainnet execution awaits confirmation, final meter and treasury addresses, and signing access for the deployer, owner, agent and meter. A separate meter must have its own OKB for the debit. The treasury only receives USDT0. The agent submits a fresh screenable request after opt-in, and the meter waits for the receipt and twelve following blocks before preflight and debit. The owner then signs opt-out to refund the unused credit. No transaction was signed or broadcast for this check. The recorded debit and refund used test tokens on an X Layer fork.
