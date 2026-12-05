# Xing Bench

## Contract-backed comparison

In 64 synthetic cases, Xing held or blocked **40 of 40** unsafe-labeled requests. The static baseline stopped **16 of 40**. Xing paid **8 of 24** honest requests automatically and held the other **16**. The static baseline paid all **24 of 24** honest requests automatically. Neither policy blocked an honest request in this suite. [Dataset](../benchmark/scenarios-v1.csv) · [Per-case results](../benchmark/results-v1.json)

The results compare Xing's Solidity account and canonical TapeOut circuits on a disposable fork of X Layer block 77598440 against a documented Python policy. Both use a 0.25 single-payment cap, a 0.05 automatic-payment threshold and duplicate checks. All fixtures fit the available balance and daily limit apart from the intentionally breached single-payment cap. The static baseline lacks recipient history, anomaly and burst controls. Each case starts with a fresh test-token account. The suite includes repeated and burst requests with explicit in-case history.

The labels and amounts are authored fixtures. Amount variations within one family share the same rule assumptions. These counts describe this suite, with no estimate of real-world fraud reduction, accuracy, or customer savings. A held request still needs owner review and can be paid later if approved.

Run from the repository root with Foundry Forge available and an X Layer RPC that serves historical reads:

```sh
python3 -B benchmark/run.py --output /tmp/xing-bench.json
cmp benchmark/results-v1.json /tmp/xing-bench.json
```

`cmp` exits zero when the rerun exactly matches the committed dataset hash, totals and per-case outcomes. Use `--forge /path/to/foundry/forge` if another tool named `forge` is first on PATH.

## Earlier seven-case comparison

**Synthetic dataset.** The open [CSV](../benchmark/scenarios.csv) consists of constructed scenarios, with no user or production data. `routine=false` is the scenario author’s label. It is not a fact the policy can observe.

Run `python3 -B benchmark/compare.py`. The [script](../benchmark/compare.py) prints each outcome and both totals without a network or wallet.

Both simplified policies apply a hard cap of 10 synthetic units and reject duplicates. The static policy pays up to 5 units automatically. The earned-trust model allows up to 8 units for a trusted payee, provided the payment stays within twice its usual amount. These parameters are **ASSUMPTIONS** and the model does not execute the deployed account, simulate repeated time windows, include mandates, or measure production performance.

| Model | Bad payments caught (held or blocked) | Routine payments interrupted (held or blocked) |
| --- | ---: | ---: |
| Static cap | 4 | 1 |
| Earned trust | 3 | 1 |

Static does better on the disguised bad invoice that matches the historical amount but exceeds the static threshold. Static also passes an unfamiliar small routine payment that earned trust holds. Earned trust passes the trusted larger routine request that static holds. Both catch the over-cap request and duplicate. These cases illustrate a distinct set of policy tradeoffs.
