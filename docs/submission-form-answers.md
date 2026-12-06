# Xing submission form answers

Field labels follow the OKX X Layer TapeOut Accelerate registration form supplied by the team. Complete the bracketed fields in the signed-in form. Keep personal details in the form. [Official registration](https://forms.gle/EoDNbxQ65dev1wFd9)

## Full Name · Required

[Entrant’s full name]

## Nationality · Required

[Entrant’s nationality]

## Project name · Required

Xing

## Please upload your project logo · Required

Upload [Xing logo](evidence/xing-logo-256.png). PNG, 256 × 256 pixels, under 10 MB.

## Telegram handle · Required

[@handle used for submission]

## Project X Account · Required

[Confirmed public project X URL or @handle]

## Team contact email address · Required

[Confirmed team contact email]

## How many people in your team? · Required

[Actual team size, 1–4]

## Tell us about your team. What is your background? · Required

[Name or role of each member, their relevant background, and their actual Xing contribution.]

## What is your elevator pitch for your project? · Required

Xing helps small teams that already pay vendors in stablecoins delegate invoice requests to AI agents. The agent has a request-only key. The owner-controlled account uses nine TapeOut circuits on X Layer across screening and settlement. It pays qualifying requests, holds exceptions for review, or blocks them. Xing records circuit checks, including changes in payee trust, for wallet-free replay on DeWEB through TapeKit. TapeSend records status alerts. We propose free individual use, a $29/month team plan, and 0.005 USDT0 per recorded team screening.

## Link to Github repo · Required

https://github.com/datharnu/xing

## Link to Demo Video · Required

https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link

Runtime: 2:19. Covers the payment problem, working product, target customers and proposed pricing, and TapeOut integrations.

## Link to project website

https://xing-psi-blond.vercel.app/

## Supporting details from the published requirements

### Product and access

Teams use Xing to let agents request vendor payments while keeping owner-defined limits and visibility over exceptions. The Match Verifier checks the recipient and amount at settlement. The public walkthrough shows paid, held, and blocked requests. Nine published DeWEB examples can be replayed without a wallet. [Product walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) · [DeWEB replay](https://2-2-478.tapekit.org/)

### Target users and how we reach them

Our first intended buyers are small operations and procurement teams that already pay vendors in stablecoins. We plan to reach teams and agent builders through the wallet-free demo, X Layer and TapeOut developer communities, and the published SDK and MCP server. One outside tester explored the dashboard and asked for clearer first-time guidance. The test produced no payment commitment. [Target users](../README.md#who-its-for) · [Distribution plan](BUSINESS.md#go-to-market) · [Tester feedback](customer-log.md#6-december-2026--outside-tester-feedback)

### Revenue model

The proposed prices are free for individuals, $29/month for teams, and 0.005 USDT0 per recorded team screening from a prepaid balance, with a proposed 70% Xing and 30% eligible circuit-designer split on that fee. At 1,000 screenings the illustrative bill is $34/month, assuming 1 USDT0 equals $1. Pricing is untested and the public demo is free. In a team-funded mainnet test, the separate module charged 0.005 USDT0 for one screening and returned 0.005 USDT0 of unused credit. The test generated no customer revenue. [Revenue model and receipts](../README.md#revenue-model-proposed)

### Why users pay and keep using it

Teams would pay to automate qualifying invoices, review exceptions before money moves, and keep receipts for reconciliation. Over time, saved payee rules, trust tiers and mandates can reduce manual review of qualifying routine payments. Finance and audit teams can revisit the receipts and replay recorded decisions. [Why users pay](../README.md#why-users-pay-and-keep-using-it)

### TapeOut features used

The TapeOut processor runs nine circuits during screening and settlement on X Layer mainnet, chain 196. TapeSend records pending, blocked and settled alerts. DeWEB publishes the recorded replays, and TapeKit opens them without a wallet. The processor is `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a`. The circuit list is 1 Payee Book, 2 Spend Window, 3 Duplicate Guard, 4 Mandate Check, 5 Match Verifier, 6 Anomaly Guard, 7 Velocity Guard, 8 Trust Ladder, and 9 Panic Latch. [Integration and circuit IDs](../README.md#built-on-tapeout)

### What was built during the event

The payment contracts, nine TapeOut circuits, SDK and MCP tools, TapeSend relay, and DeWEB replay were built during X Layer TapeOut Accelerate. The first recorded commit was 3 December 2026. [Dated build log](../README.md#what-was-built-when)
