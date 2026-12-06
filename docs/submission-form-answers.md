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

Xing lets small operations teams that already pay vendors in stablecoins delegate invoice requests to AI agents while keeping payment authority in an owner-controlled account. Nine TapeOut circuits on X Layer screen requests for payment, approval, or blocking. Xing records the checks so anyone can replay the decision, including changes in payee trust. TapeSend delivers status alerts, and the DeWEB replay opens without a wallet through TapeKit. We propose free individual use, a $29/month team plan, and 0.005 USDT0 per screened team request. Our next step is a consented pilot with a recurring stablecoin invoice.

## Link to Github repo · Required

https://github.com/datharnu/xing

## Link to Demo Video · Required

https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link

Runtime: 2:19. Covers the payment problem, working product, target customers and proposed pricing, and TapeOut integrations.

## Link to project website

https://xing-psi-blond.vercel.app/

## Supporting details from the published requirements

- **Access and evidence.** The hosted [wallet-free product walkthrough](https://xing-psi-blond.vercel.app/app?demo=1) traces a paid, held, or blocked request. [On-chain replay](https://2-2-478.tapekit.org/) covers nine published examples.
- **Users and distribution.** Initial buyers are small operations and procurement teams already paying vendors in stablecoins. We plan to reach agent builders via the wallet-free demo, published SDK and MCP server, and X Layer and TapeOut developer communities. Approximately five companies were contacted, and one expressed interest in a post-launch trial. Outside use and willingness to pay remain unverified. [Business case](BUSINESS.md) · [Customer log](customer-log.md)
- **What makes Xing different.** The request-only agent key delegates screening to the account. The Trust Ladder records prior and next trust state, the Match Verifier checks the recipient and amount, and the Panic Latch can freeze the account after consecutive blocks in the risk window. [Reproduce the checks](VERIFY.md)
- **Business model and retention.** Pricing is proposed. At 1,000 team screenings, the illustrative bill is $34/month assuming 1 USDT0 equals $1. Repeat users can retain payee rules and receipts for future approvals and reconciliation. The deployed demo collects no fees. [Prices and example](BUSINESS.md#proposed-pricing)
- **TapeOut deployment.** The X Layer mainnet processor is `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a` (chain 196). Circuit IDs: 1 Payee Book, 2 Spend Window, 3 Duplicate Guard, 4 Mandate Check, 5 Match Verifier, 6 Anomaly Guard, 7 Velocity Guard, 8 Trust Ladder, 9 Panic Latch. [Manifest](../deployments/xlayer.json)
- **New work during the event.** Payment contracts, nine circuits, SDK and MCP tools, the TapeSend relay, and DeWEB replay were built during X Layer TapeOut Accelerate. The first recorded commit was 3 December 2026. [Dated build log](../README.md#what-was-built-when)
- **Plans.** Run a consented outside pilot, measure recurring usage, and test prepaid billing on mainnet after signer-dependent setup. [Pilot handoff](pilot-readiness.md#mainnet-pilot-handoff) · [Fee status](screening-fee.md)
