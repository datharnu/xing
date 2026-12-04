# Xing business case

Xing helps small operations and procurement teams delegate recurring vendor bills to AI agents while keeping unusual payments under owner review. The first customers we want to test with are teams already paying vendors in stablecoins. A solo founder is a fit for the proposed individual tier. Agent platforms are a possible distribution channel through the SDK or MCP server. [Builder quickstart](agent-integration.md#60-second-quickstart)

## Early demand

We contacted approximately five companies. Two said they would be interested in trying Xing after launch. This is early outreach reported by the Xing team. Pilot starts, live outside usage, and willingness to pay remain unverified. The next step is to agree on one recurring payment each interested team would try and which exceptions it wants to review.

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

[Worked example and alternatives](commercial.md)

## Pilot targets

These are proposed targets. Follow-up starts with the two companies that expressed interest.

- **January 2027.** Aim for three pilot teams and a public MCP package. Count opt-in teams with a created account separately from companies that expressed interest.
- **February 2027.** Aim for 500 screened pilot requests and a fee-module testnet trial. Measure repeat use, requests held for review, and owner-approved settlements.
- **March 2027.** Assess whether teams return and whether one will pay. Make any mainnet fee rollout contingent on pilot results, cost measurements, and owner opt-in.

The usage endpoint at `/api/usage` reports activity for consenting, verified outside wallets once operators configure the cohort. Demo wallets are excluded.

[External evidence, competition, and distribution](commercial.md)
