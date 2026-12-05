# Commercial assumptions and alternatives

## Proposed pricing example

Assume a team runs five agents at 200 screened requests each per month and a typical invoice is $200. At the [proposed prices](BUSINESS.md#proposed-pricing), 1,000 screenings cost 5 USDT0 per month. With the $29 team subscription, the illustrative total is **$34 per month or $408 per year**, assuming 1 USDT0 equals $1.

Preventing two $200 mistakes would recover $400, leaving $8 to cover. Three such mistakes would cover the annual fee through avoided losses alone. The hypothetical loss amounts and request volumes are inputs for a pilot conversation. Xing has yet to measure a customer’s savings.

## Competition

These are different layers of the payment stack. The comparison describes the linked examples and specifications. Individual deployments can add policies or approval flows.

| Approach | Who holds funds | Static or stateful rules | Replayable audit trail | Owner approval flow |
| --- | --- | --- | --- | --- |
| Xing | Owner-controlled Xing contract | Limits plus on-chain trust and freeze state | Decision inputs, outputs and latch state support replay at the receipt block | Pending requests enter the owner queue |
| [Safe modules](https://docs.safe.global/advanced/smart-account-overview) | Safe smart account | Depends on the enabled module or guard. Allowance modules can track limits over time | On-chain execution is inspectable. Rule event coverage depends on the module | Owners approve Safe transactions. Enabled modules can execute under their own permissions |
| [ERC-4337 smart accounts with session permissions](https://eips.ethereum.org/EIPS/eip-7715) | User’s smart account | The account and permission implementation define constraints and state | User operation and execution can be inspected. Policy reconstruction depends on implementation and logged data | Owner grants scoped permission. Per-payment approval depends on account logic |
| [x402-style spend limits](https://github.com/x402-foundation/x402/blob/main/specs/x402-specification-v2.md) | Payer’s configured wallet or smart account | Protocol authorizes a payment against resource requirements. Cumulative limits depend on payer tooling | Settlement can be inspected on the relevant chain. Off-chain policy events depend on the integration | Payer authorizes the payment payload. Shared owner queues are implementation-specific |
| [Pre-sign checkers](https://tenderly.co/blog/changelog/read-write-simulate-in-tenderly-explorer/) | Existing signer’s wallet or contract | Simulation can read chain state. Enforcement depends on the signer or account policy | A simulation can be reproduced with its inputs and state. It is separate from the final execution receipt | The signer reviews the preview and decides whether to sign |
| [Request Finance](https://www.requestfinance.com/products/accounts-payable) | Supports funding a business account and paying via stablecoins or bank transfer | Accounts-payable approval workflows | Vendor records, documents, and payment history | Bills route to designated approvers |

Request Finance covers the broader accounts-payable workflow. Xing focuses on agent-requested stablecoin payments where the contract enforces spending rules and keeps the evidence needed to replay a decision.

## Demand evidence

[Early company outreach and public market signals](BUSINESS.md#early-demand)

## Go-to-market

We plan to share the wallet-free demo in X Layer and TapeOut developer communities and use the published SDK and MCP server to reach agent builders. Agent builders can run `npm install xing-sdk@0.1.0 xing-mcp@0.1.0`. [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0)
