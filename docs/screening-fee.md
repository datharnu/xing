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

The contract tests were run locally. The GitHub Actions workflow is prepared locally and still needs a credential with permission to publish workflows. The separate test module was deployed on X Layer mainnet. The public demo currently collects no fees.

### Initial mainnet planning estimates

The predeployment checks at X Layer block [77754342](https://www.oklink.com/x-layer/block/77754342), 6 December 2026 at 03:16 WAT, confirmed that the factory recognizes the demo owner’s Xing account, the account was unfrozen, and the factory uses the configured USDT0 token. [X Layer network information](https://web3.okx.com/ja/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information)

| Holder | OKB | USDT0 | What the balance covers |
| --- | ---: | ---: | --- |
| [Demo owner](https://www.oklink.com/x-layer/address/0x2d8035480831ae699d1bf678d6fcb006b9c6448a) | 0.046485079483345469 | 0.400000 | Gas for deployment, token approval, fee funding and opt-out at the observed gas price. The owner can fund 0.010000 USDT0, pay a single 0.005000 USDT0 debit from that credit, and receive 0.005000 USDT0 back on opt-out. The owner can also cover the debit gas if designated as meter. |
| [Demo agent](https://www.oklink.com/x-layer/address/0x685f9e9f87337a8e016fe2fbc6b5d23ef5a2dbb5) | 0.000675274082319707 | 0.000000 | Gas for one fresh screening at the observed gas price. |
| [Demo Xing account](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) | — | 4.780000 | Payment balance. The fee module pulls its funding from the owner wallet. |

At the observed gas price of 20,000,001 wei per gas, the unsigned estimates were **890,073 gas** for deployment (about **0.00001780 OKB**), **53,931 gas** for USDT0 approval, and **779,651 gas** for a fresh 0.010000 USDT0 screening to an unlisted recipient. The estimates used placeholder addresses and modeled the owner as meter. Request #11 used **753,981 gas**. [Request #11 receipt](https://www.oklink.com/x-layer/tx/0x8db0ae527fd614d4f42080ab44228523f41f9070a0a21440ceb51ac385b1e5dc)

For a balance check, a budget of 1.2 million gas for deployment and 200,000 each for approval, funding, opt-out and an owner-signed debit would use **0.000040000002 OKB** in execution gas. One million gas for agent screening would use **0.000020000001 OKB**. These are planning allowances at the observed price. Funding, debit and opt-out still need estimates against the deployed module. Final fees depend on the approved transactions and network conditions.

This initial check was read-only. A separate meter would need its own OKB for the debit. The treasury only receives USDT0. The full mainnet receipts are below.

### Approval plan for one mainnet debit and refund

This is a proposed transaction sequence for X Layer mainnet (chain 196). It was rehearsed on a disposable fork of [block 77760522](https://www.oklink.com/x-layer/block/77760522) using the real USDT0 contract and the existing demo account. Nothing was signed or broadcast on mainnet. The final gas cost depends on the wallet’s live quote.

| Role | Proposed address |
| --- | --- |
| Deployer, account owner and meter | `0x2d8035480831ae699d1bf678d6fcb006b9c6448a` |
| Request-only agent | `0x685f9e9f87337a8e016fe2fbc6b5d23ef5a2dbb5` |
| Existing Xing account | `0xc4caddfec442d6de398e54edebd43c22cef02a5b` |
| Factory used by the fee module | `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88` |
| USDT0 token | `0x779Ded0c9e1022225f8E0630b35a9b54bE713736` |
| Proposed treasury for the single debit | `0x5953fa04f87f68282555a9e7a927a5a8102905cc` |
| Recipient used solely for the fresh screening | `0x708ad0629a57d05670a3d5950b1dbe5a5f6e5c18` |
| Predicted fee-module contract | `0x97EB839A6A1c302126731060aA3f57fe311a1E40` if the owner deploys from nonce 51 |

Before execution, confirm that the treasury is controlled by the team and that using the owner as meter is acceptable for this test. Confirm the screening recipient and six signatures below. Recheck the owner’s nonce, wallet balances, and gas quote. Use the actual deployed contract address for approval and all subsequent fee transactions. No treasury signature is required.

| Order | Signer and approval | Measured fork gas | Estimated OKB at 21,000,000 wei per gas |
| --- | --- | ---: | ---: |
| 1 | Owner deploys `XingScreeningFees(factory, owner, treasury)`. | 882,122 | 0.000018524562 |
| 2 | Owner approves the deployed fee module for exactly 10,000 USDT0 base units. | 53,353 | 0.000001120413 |
| 3 | Owner calls `fund(account, 10000)`, prepaying 0.010000 USDT0 and opting in. | 133,367 | 0.000002800707 |
| 4 | Agent submits one fresh 0.010000 USDT0 screening request to the listed recipient. The fork request waited for manual review and moved no payment funds. | 721,999 | 0.000015161979 |
| 5 | After twelve following blocks and a passing preflight, owner as meter calls `debit(account, requestId, screeningTx)`. This sends 0.005000 USDT0 to the treasury. | 94,724 | 0.000001989204 |
| 6 | Owner calls `optOut(account)`. This returns the unused 0.005000 USDT0 and clears credit and opt-in. | 74,794 | 0.000001570674 |

**Total measured execution:** 1,960,359 gas. At the observed quote, that is **0.000026005560 OKB** from the owner and **0.000015161979 OKB** from the agent, or **0.000041167539 OKB** in total. The owner needs **0.010000 USDT0** upfront and receives **0.005000 USDT0** back, for a net **0.005000 USDT0** debit. The fork confirmed that the demo payment account’s USDT0 balance stayed unchanged. The plan leaves the screened payment unapproved. It does not include any separate TapeSend relay gas.

At the pinned block, the owner held 0.020484239483303469 OKB and 1.354860 USDT0. The agent held 0.000675274082319707 OKB. [Demo owner](https://www.oklink.com/x-layer/address/0x2d8035480831ae699d1bf678d6fcb006b9c6448a) · [Demo agent](https://www.oklink.com/x-layer/address/0x685f9e9f87337a8e016fe2fbc6b5d23ef5a2dbb5)

## Mainnet test record

On 6 December 2026, the project owner confirmed control of the treasury and approved the mainnet test. A fresh rehearsal pinned to [X Layer block 77761144](https://www.oklink.com/x-layer/block/77761144) reproduced the balances, gas quote and six execution gas measurements above. The screening stayed pending and the payment account's balance stayed unchanged.

The owner deployed the fee module at `0x97EB839A6A1c302126731060aA3f57fe311a1E40` on X Layer mainnet. The successful deployment used 882,122 gas at 20,000,001 wei per gas. Read-only checks verified the factory, meter, treasury, USDT0 token and fee. [Deployment receipt](https://www.oklink.com/x-layer/tx/0x885b8328a056e75fea3b938d2379e9b3ddfbe63438fbbd5e266ca1a8f9f5e5f0)

The owner authorized the fee module to pull exactly 10,000 USDT0 base units. The approval used 53,353 gas at 20,000,001 wei per gas. The on-chain allowance matched and fee credit was still zero. The deposit estimated successfully from the owner address. [Approval receipt](https://www.oklink.com/x-layer/tx/0xdfb841511457f67d7b04888f8f7416733ccbbc3ed8e069210d37ffceccd879c9)

The owner funded the module with 10,000 USDT0 base units. The deposit used 133,367 gas at 20,000,001 wei per gas. The module recorded 10,000 base units of credit, consumed the entire allowance and set request #12 as the first billable request. A read-only call from the agent returned request #12 for the planned screening. [Deposit receipt](https://www.oklink.com/x-layer/tx/0xdfadd1052b583243ddcef1e3b12c92f16895c256a1de1f1cdce2f132bb0bbf36)

The agent submitted request #12. Screening used 721,999 gas at 20,000,001 wei per gas. At verification the request was pending, and the receipt contained no USDT0 transfer. The fee preflight verified the slot-zero decision and confirmation depth and simulated one debit from the designated meter for 5,000 base units. [Screening receipt](https://www.oklink.com/x-layer/tx/0x7c32d84597328b6bfddebb7921e24a3d0b5525c811cd357d84ebd6f780ab7efc)

The meter debited request #12 once. The USDT0 transfer log shows 5,000 base units moved from the module to the confirmed treasury. The debit used 94,724 gas at 20,000,001 wei per gas. The module marked the request charged and retained 5,000 base units of unused credit. The opt-out estimated successfully from the owner address. [Debit receipt](https://www.oklink.com/x-layer/tx/0x5c65120942d707b86926eaa2f84809545ea2f6040e3e7655032699d2cebd69ed)

The owner opted out. The USDT0 transfer log shows 5,000 base units returned from the module to the owner. The refund used 74,794 gas at 20,000,001 wei per gas. Read-only checks confirmed zero fee credit, a cleared opt-in and a zero USDT0 balance in the module. Request #12 stayed pending. [Refund receipt](https://www.oklink.com/x-layer/tx/0x20eddb8bdfddc2281c5cce9601cdae4ff2f0115cc2fb454a41d3fdc1617b66fe)

The six mainnet receipts recorded **1,960,359 gas** and **0.000039207181960359 OKB** total execution fees. The owner paid **0.00002476720123836 OKB** and the agent paid **0.000014439980721999 OKB**. These figures cover the six test transactions. Separate TapeSend relay activity is outside the total.
