# Worked example for a monthly invoice run

This is an illustrative month for a small team paying vendors in USDT0 on X Layer. The invoice mix, labor rates, exchange rates, gas and payment outcomes below are assumptions. The prices are Xing’s proposed team prices. [Pricing and limits](../README.md#revenue-model-proposed)

## Invoices and fees

- Software subscriptions — 80 invoices at 90 USDT0 each, or 7,200 USDT0.
- Hosting and infrastructure — 30 invoices at 300 USDT0 each, or 9,000 USDT0.
- Contractors and services — 10 invoices at 900 USDT0 each, or 9,000 USDT0.
- Legitimate total — 120 invoices and 25,200 USDT0. Assume each is screened once and two wait for manual review. Assume one additional 900 USDT0 request fails an invoice approval check and enters review, bringing the month to 121 screenings.

Assume 1 USDT0 equals $1. The proposed charge is a $29 plan plus 121 × 0.005 USDT0, or **$29.605** before rounding, taxes and network costs. The prepaid screening component is 0.605 USDT0. Its proposed 70/30 split is 0.4235 USDT0 to Xing and 0.1815 USDT0 to eligible circuit designers, before any per-screen rounding. Assume gas costs 0.002 OKB for the month and 1 OKB equals $50, so the example adds $0.10. This gas number is a scenario input. The team’s actual costs depend on approvals, storage, network prices and exchange rates.

Assume the owner spends 10 minutes per held request at $40/hour. Three holds cost $20 in review time. The resulting modeled fee, gas and gross review expense total **$49.705** before rounding. The model excludes wallet funding fees, onboarding time, taxes, and any change in the team’s existing review work.

## Payment risk avoided

Assume the team would otherwise have paid the extra 900 USDT0 request in full and recovered nothing. Assume the proposed approval signal routes it to review, the owner checks the invoice using an independent record, and the owner rejects the request. The **900 USDT0** is the payment avoided in this scenario. With no fraudulent request that month, the scenario's avoided payment is 0 USDT0. With a compromised approval source or an owner approving the request, the team could lose the full 900 USDT0.

An apparently routine invoice can have the same screening inputs as a legitimate one. The approval signal in this example was tested on a fork with synthetic records. The example assumes a live, trustworthy invoice approval source that the deployed Xing demo does not provide. The figures are a worked example of the assumptions above. [Invoice approval experiment](BENCHMARK.md#invoice-approval-on-a-fork)
