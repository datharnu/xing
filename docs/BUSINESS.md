# Xing business model

## Who pays and how we reach them

Operations and procurement teams would pay for shared approval queues and receipts. Agent builders can try the wallet-free demo, then run the SDK or MCP server from [the builder quickstart](agent-integration.md#60-second-quickstart). Distribution through developer communities and npm is a proposal. Public npm release is outside this submission pending package ownership verification. [Release checklist](PUBLISH.md)

## Proposed fee design and split

**Design only.** The deployed account collects no Xing fees. A future fee module could debit a separate, owner-funded fee balance once per successfully recorded screened request, including requests sent for review or blocked by policy. Reverts and attempts that never reach screening would create no charge. Deduplicate by account and request ID. Express the fee as `f` and the split as `p × f` for Xing plus `(1 − p) × f` for eligible circuit maintainers, with eligibility and rounding fixed before launch. The proposal needs independent fee metering and explicit owner consent. It creates no entitlement in the deployed circuits. **TODO:** choose and test the fee, split, rounding and team tier price.

A proposed team tier `m` per month would fund shared review, policy administration, and exports. The demo wallet is a single-owner account. A team tier and multi-user approval are outside this submission because they require a separate permissions model.

## Unit economics

**ASSUMPTIONS:** monthly volumes below are scenarios, with constant fee `f`, processing cost `c`, and team subscription `m` in the same currency. No traction, quotes, or pricing are inferred.

| Monthly requests | Gross revenue with one team subscription | Xing contribution before fixed costs |
| ---: | --- | --- |
| 100 | `100f + m` | `100(pf − c) + m` |
| 1,000 | `1,000f + m` | `1,000(pf − c) + m` |
| 10,000 | `10,000f + m` | `10,000(pf − c) + m` |

[Annual worked example and comparisons](commercial.md)

## Proposed three-month milestones

The dates are targets relative to the 7 Dec 2026 submission deadline. Numeric goals are TODOs. Count successful chain events only, deduplicate by transaction hash and log index, and publish the range and exclusions with every result.

| Target date (UTC) | Deliverable | Measurement |
| --- | --- | --- |
| 7 Jan 2027 | Establish a real pilot baseline | Distinct opt-in pilot owners with an account-creation event. TODO: target |
| 7 Feb 2027 | Verify repeated use of the review queue | Pilot `Requested`, `Settled` and `Rejected` by account and request ID. TODO: target |
| 7 Mar 2027 | Assess sustained use before a fee deployment | Pilot accounts with requests in consecutive reporting periods and owner-approved settlements. TODO: target |

## Outside testers

- **TODO:** consenting tester’s quote and permission to attribute it.
- **TODO:** consenting tester’s public wallet and a transaction they authorize us to cite.
- **TODO:** survey sample, dates and method, or confirmed pilot interest. [Demand evidence notes](commercial.md#demand-evidence)

The [public usage endpoint](https://xing-psi-blond.vercel.app/api/usage) reports registered, confirmed outside wallets and distinct screening events in its stated 500-block window. Operators must set `XING_OUTSIDE_OWNERS` to consenting, verified outside owners. Demo wallets are excluded. An unconfigured counter means no cohort has been supplied. It does not imply zero usage. **TODO:** supply the confirmed cohort.
