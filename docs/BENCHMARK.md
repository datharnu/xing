# Simulated comparison: earned trust and static caps

**Synthetic dataset.** The open [CSV](../benchmark/scenarios.csv) consists of constructed scenarios, with no user or production data. `routine=false` is the scenario author’s label. It is not a fact the policy can observe.

Run `python3 -B benchmark/compare.py`. The [script](../benchmark/compare.py) prints each outcome and both totals without a network or wallet.

Both simplified policies apply a hard cap of 10 synthetic units and reject duplicates. The static policy pays up to 5 units automatically. The earned-trust model allows up to 8 units for a trusted payee, provided the payment stays within twice its usual amount. These parameters are **ASSUMPTIONS** and the model does not execute the deployed account, simulate repeated time windows, include mandates, or measure production performance.

| Model | Bad payments caught (held or blocked) | Routine payments interrupted (held or blocked) |
| --- | ---: | ---: |
| Static cap | 4 | 1 |
| Earned trust | 3 | 1 |

Static does better on the disguised bad invoice that matches the historical amount but exceeds the static threshold. Static also passes an unfamiliar small routine payment that earned trust holds. Earned trust passes the trusted larger routine request that static holds. Both catch the over-cap request and duplicate. This fixture illustrates the tradeoff. It does not show which policy wins on real demand.
