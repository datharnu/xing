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

There is no mainnet fee-module address in the X Layer deployment manifest. A mainnet rehearsal requires a signed deployment with designated meter and treasury addresses, then a funded factory-account owner to approve USDT0 and opt in. The account’s agent must submit a fresh screenable request after opt-in. Once the receipt passes preflight, the meter signs the debit and the owner signs opt-out to refund the unused credit.

The available Foundry keystores are encrypted and the session has no unlocked mainnet signer. Meter and treasury addresses have not been designated for a live deployment. No mainnet fee transaction was broadcast. Both fee tests passed again, including 256 runs of the charge-once and refund property. The only recorded debit and refund use test tokens on an X Layer fork.
