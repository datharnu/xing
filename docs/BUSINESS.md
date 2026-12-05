# Xing business case

Our first prospective buyer is a small operations team that already pays vendors in stablecoins. The reason to pay in month one would be to delegate routine invoices to an agent, review exceptions before funds move, and keep receipts for reconciliation. A solo founder is a fit for the proposed individual tier. Agent platforms are a possible distribution channel through the SDK or MCP server. [Builder quickstart](agent-integration.md#60-second-quickstart)

## Early demand

We contacted approximately five companies. One expressed interest in trying Xing after launch. This is early outreach reported by the Xing team. Pilot participation, live outside usage, and willingness to pay remain unverified.

## Why now

- **Businesses are testing agent-paid invoices.** In October 2026, Visa, BILL, and Billtrust reported a live pilot processing approved invoice payments through supplier portals. That supports the invoice automation use case. Xing addresses the stablecoin payment decision and its on-chain evidence. [Visa’s pilot announcement](https://corporate.visa.com/en/sites/visa-perspectives/newsroom/visa-bill-billtrust-launch-pilot.html)
- **Payment exceptions can carry a real cost.** In AFP’s 2026 survey, 76% of responding organizations reported attempted or actual payments fraud in 2025. In April 2026, Zephyr Energy disclosed that a contractor payment of approximately £700,000 was redirected to a third-party account. Those sources describe the wider payment-control problem. Xing’s own demo shows an unusual invoice being held for review before funds moved. [AFP survey](https://www.financialprofessionals.org/training-resources/resources/survey-research-economic-data/Details/payments-fraud) · [Zephyr Energy disclosure](https://data.fca.org.uk/artefacts/NSM/RNS/7a1bddd4-4ebc-40c3-9d32-841ebf646163.html) · [Xing trust reset](https://xing-psi-blond.vercel.app/app?demo=1#trust)

## Proposed pricing

**All prices are proposed and untested. The deployed demo collects no Xing fees.**

- **Individual.** Free Xing plan for a single owner and one account. Network gas still applies.
- **Team subscription.** $29 per month for shared review, policy management, and audit exports. The deployed account has one owner. Shared approvals and multi-agent team administration require additional work.
- **Team usage fee.** 0.005 USDT0 per successfully recorded screening from a separate, prepaid fee balance. The proposed fee applies to recorded approvals, holds, and blocks. Reverted transactions and attempts that never reach screening carry no Xing fee. The accounting would deduplicate by account and request ID and require owner opt-in before deployment.

The team subscription is the main proposed revenue source. A 70% Xing and 30% eligible circuit-designer split is an untested design for the usage fee. Circuit eligibility, rounding, fee abuse limits, and pricing still need testing.

Request Finance lists its Starter plan at $50 per month and its Growth plan with approval workflows at $300 per month, as checked on 4 December 2026. Its account, payments, and accounting products have a broader scope. The published prices give context for subscription billing in stablecoin payable software. Xing’s $29 price and screening fee are hypotheses to test with prospects. [Request Finance pricing](https://www.requestfinance.com/pricing)

## Unit economics

These are scenarios for one team per month. Dollar totals assume 1 USDT0 equals $1 for illustration.

| Monthly requests | Gross request fees | Total billed with $29 subscription | Xing share of request fees | Xing revenue after designer share |
| ---: | ---: | ---: | ---: | ---: |
| 100 | $0.50 | $29.50 | $0.35 | $29.35 |
| 1,000 | $5.00 | $34.00 | $3.50 | $32.50 |
| 10,000 | $50.00 | $79.00 | $35.00 | $64.00 |

The agent pays the gas for its request transactions. Owner transactions have their own gas costs, and the TapeSend relay pays to publish alerts. The documented local relay caps execution gas per attempt at about 0.0000092 OKB. Hosting, RPC usage, and support still need to be measured. The last column shows revenue before those costs. [TapeSend cost and relay limits](tapesend.md)

## Pilot targets

These dates are targets. Both npm packages and the official MCP Registry listing are already public. [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0) · [Official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.datharnu%2Fxing)

- **10 January 2027.** Aim for 10 outside owners and three pilot teams.
- **16 February 2027.** Aim for 25 cumulative outside owners and 500 cumulative screened pilot requests. Target a testnet fee-module trial with a verifiable owner opt-in and debit.
- **20 March 2027.** Aim for one paying team, counted once after its first confirmed subscription payment. Consider an opt-in mainnet fee rollout after the testnet trial and cost review.

For the cumulative targets, count distinct consenting outside owners from the X Layer factory’s `AccountCreated` events. Exclude Xing team, demo, and test wallets. Count a pilot team once when it has agreed to participate and created an account. Count one screened request per account and request ID from the first screening circuit’s `Decision` event (slot 0).

Use a cumulative event review for these milestones. The live usage endpoint reads from a configured cohort of up to 20 owners and counts screenings in the latest 500 blocks. [Counting implementation](../web/app/api/usage/route.ts)

[Customer-conversation template](customer-conversation-template.md)

[Prepaid fee implementation and verification status](screening-fee.md)
## Proposed pricing example

Assume a team runs five agents at 200 screened requests each per month and a typical invoice is $200. At the [proposed prices](#proposed-pricing), 1,000 screenings cost 5 USDT0 per month. With the $29 team subscription, the illustrative total is **$34 per month or $408 per year**, assuming 1 USDT0 equals $1.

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

[Early company outreach and public market signals](#early-demand)

## Go-to-market

We plan to share the wallet-free demo in X Layer and TapeOut developer communities and use the published SDK and MCP server to reach agent builders. Agent builders can run `npm install xing-sdk@0.1.0 xing-mcp@0.1.0`. [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0)
