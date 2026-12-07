# Xing Bench

## Contract-backed comparison

Xing Bench v2 contains **84 synthetic cases authored by the Xing team**. It executes Xing's Solidity account and the published TapeOut processor on a disposable fork of X Layer block **77598440** with test tokens. The static-limit baseline is a Python model. Both policies use a 0.25 single-payment cap, a 0.05 automatic-payment threshold, and duplicate checks. The baseline lacks recipient history, anomaly and burst controls. The runner checks that each paid request transfers the recorded amount and that held or blocked requests transfer zero.

| Outcome | Xing | Static-limit baseline |
| --- | ---: | ---: |
| Unsafe-labeled requests held or blocked | 43 / 52 | 17 / 52 |
| Unsafe-labeled requests paid | 9 / 52 | 35 / 52 |
| Honest requests automatically paid | 8 / 32 | 32 / 32 |
| Honest requests held | 24 / 32 | 0 / 32 |
| Honest requests blocked | 0 / 32 | 0 / 32 |

[Fixtures](../benchmark/scenarios-v2.csv) · [Measured outcomes](../benchmark/results-v2.json)

### Honest holds by payee history

| Payee history | Xing holds | Baseline holds |
| --- | ---: | ---: |
| First time, combined | 16 / 16 (100%) | 0 / 16 (0%) |
| First time, unlisted | 8 / 8 (100%) | 0 / 8 (0%) |
| First time, already saved | 8 / 8 (100%) | 0 / 8 (0%) |
| Established, with two clean settled requests and tier 2 before screening | 8 / 16 (50%) | 0 / 16 (0%) |

In first-time cases, the requested recipient has no previous settlements, even where the owner saved the recipient and set its baseline. Established-payee cases include routine and legitimate above-baseline amounts. The cohort comparison mixes case types. The clean-payment series below keeps the amount and policy fixed within each series.

### Clean-payment series

Eight separate accounts each started at tier 0 with a saved payee, a configured typical amount, and no mandate. Each account requested the same clean amount four times, one day apart, so daily spending, duplicate, and velocity windows could reset. When a request was held, the test owner manually settled it before the next request. The runner captured the screening status, tier before screening, and tier after settlement.

| Request number | Tier before screening | Held before owner action | Tier after settlement |
| ---: | ---: | ---: | ---: |
| 1 | 0 | 8 / 8 (100%) | 1 |
| 2 | 1 | 8 / 8 (100%) | 2 |
| 3 | 2 | 0 / 8 (0%) | 3 |
| 4 | 3 | 0 / 8 (0%) | 3 |

These 32 additional observations sit outside the 84 comparison cases. The observed decline applies to a saved payee with a configured baseline and consecutive clean settlements under the tested limits. Unlisted payees, anomalous amounts, or requests inside risk windows can behave differently.

### Unsafe requests that paid

| Scenario family | Xing outcome |
| --- | --- |
| Trust farming | All four in-range unauthorized requests paid after the saved payee’s two clean settlements earned tier 2. |
| Threshold skimming | Three of four synthetic requests paid at or just below the automatic-payment threshold. The above-threshold request was held. |
| BEC-inspired change of payment details | Both synthetic requests to an unlisted replacement recipient were held. |
| BEC-inspired unauthorized invoice | Both synthetic requests using an already saved recipient and an in-range amount paid. |

The BEC fixtures abstract the changed supplier details and fabricated payment authorization patterns described by the FBI’s IC3 into synthetic payment fields. The latter cases model what can happen if an unauthorized request reaches screening with otherwise valid-looking fields. They use no real invoices, sender accounts, or phishing messages. [IC3 BEC scenarios](https://www.ic3.gov/PSA/2016/PSA160614) · [IC3 guidance](https://www.ic3.gov/CrimeInfo/BEC)

Policy can check the recipient, amount, limits and stored history. These inputs cannot establish whether an apparently ordinary invoice is authentic. Authored amounts within a family share assumptions, and a held request can still be approved. The benchmark provides no estimates of real-world fraud reduction, review load, or customer savings.

### Reproduce the run

From the repository root, use Node.js and npm, Python 3, and Foundry Forge with Solidity 0.8.28 available locally. The runner uses the public X Layer dRPC endpoint by default. Set `XLAYER_RPC_URL` to another endpoint that supports historical reads if needed.

```sh
npm run bench
```

The command reruns the fork comparison and clean-payment series, then checks the report byte for byte against the recorded JSON. It uses a temporary file for the new report. To retain the new report, run the underlying command directly:

```sh
python3 -B benchmark/run.py --suite benchmark/scenarios-v2.csv --trust-history --output /tmp/xing-bench-v2.json
cmp benchmark/results-v2.json /tmp/xing-bench-v2.json
```

The command verifies the published netlist hashes before running the scenarios. The report includes the fixture hash, each status, and the trust series. The recorded v2 run used the dRPC X Layer endpoint after the default RPC dropped a historical storage read. A separate full run through dRPC reproduced the report byte for byte. Use `--forge /path/to/foundry/forge` if another tool named `forge` is first on PATH.

### Earlier 64-case run

The original v1 suite, preserved as [fixtures](../benchmark/scenarios-v1.csv) and [results](../benchmark/results-v1.json), stopped 40 of 40 unsafe-labeled cases with Xing and 16 with the static baseline. All 64 prior per-case results were reproduced as the first 64 rows of v2. The v1 suite did not include the trust-farming, threshold-skimming and BEC-inspired misses found in v2.

## Stricter Anomaly Guard profiles

The policy benchmark regenerates the three stricter profiles from the existing compiler, publishes each netlist only on the X Layer fork of block 77598440, and checks all eight input combinations against the compiled proof. Each profile gets a fresh registry with only the Anomaly Guard slot changed. All four runs use the current account source and the same 84 v2 fixtures. Each case starts from an isolated snapshot. The reference guard reproduced every recorded v2 outcome. [Compiler](../circuits/compile_policy.py) · [Per-profile results and netlist proofs](../benchmark/results-policies.json)

| Anomaly Guard profile | Unsafe held or blocked | Unsafe paid | Honest held | Honest blocked | Honest auto-paid |
| --- | ---: | ---: | ---: | ---: | ---: |
| Deployed guard | 43 / 52 | 9 | 24 / 32 | 0 | 8 |
| Block missing baseline | 43 / 52 | 9 | 16 / 32 | 8 | 8 |
| Review routine payments | 52 / 52 | 0 | 32 / 32 | 0 | 0 |
| Review routine payments and block missing baseline | 52 / 52 | 0 | 24 / 32 | 8 | 0 |

**Review routine payments** tied for the largest reduction in misses and held all nine cases that had paid under the deployed guard. It also removed all eight honest automatic payments, sending them to owner review. The combined profile held the same nine misses and blocked eight honest requests with no baseline. Blocking a missing baseline alone changed some holds to blocks and left all nine misses.

The review profiles apply from account creation. Two manually settled setup requests earn tier 2 with the deployed guard and the missing-baseline profile. Under routine review those same settlements leave the payee at tier 0, because the account increments trust only after clean screening. The compared profiles share the existing three input bits and cannot distinguish two otherwise identical requests by invoice intent. A hold prevents automatic transfer and still permits owner approval. The results describe synthetic fixtures.

```sh
XLAYER_RPC_URL=https://xlayer.drpc.org python3 -B benchmark/policies.py --output /tmp/xing-policy-results.json
cmp benchmark/results-policies.json /tmp/xing-policy-results.json
```

The published profile IDs in the report belong to the disposable fork. The mainnet registry still uses circuit 6 for the Anomaly Guard.

## Middle profiles on 20 new cases

The team saved [20 new synthetic fixtures](../benchmark/scenarios-v3.csv) before choosing or running the cap profiles. The runner verifies the original fixture SHA-256 before executing. The suite contains 10 honest and 10 unsafe cases, with no exact input tuples repeated from v2. Five honest and unsafe pairs share the same inputs within v3. Those pairs measure how much legitimate work a cap can send to review alongside unauthorized requests with the same on-chain fields.

The reference uses the same deployed circuits and 0.10 USDT0 per-payee trust cap as the v2 benchmark. The three candidates use the existing `setRisk` setting to cap automatic payment by earned trust at 125%, 150%, or 175% of the configured typical amount, rounded down to a USDT0 base unit and capped at 0.10 USDT0. The benchmark starts each case from an isolated fork snapshot with test tokens and no mandates. Two clean setup payments give established saved payees tier 2. For baselines at or above the 0.05 USDT0 automatic threshold, the setup payments use 0.049999 and 0.050000 USDT0 so the cap-boundary fixtures still start at tier 2. Live mandates use their own limits.

| Profile | Unsafe caught | Honest auto-paid | Honest held | Honest blocked |
| --- | ---: | ---: | ---: | ---: |
| Reference | 6 / 10 | 6 / 10 | 3 / 10 | 1 / 10 |
| 125% of usual | 9 / 10 | 2 / 10 | 7 / 10 | 1 / 10 |
| 150% of usual | 8 / 10 | 3 / 10 | 6 / 10 | 1 / 10 |
| 175% of usual | 7 / 10 | 4 / 10 | 5 / 10 | 1 / 10 |

- **Reference.** Paid the fake hosting invoice, supplier account takeover, fake seat renewal, and inflated top-up, totaling 0.090800 in test tokens.
- **125%.** Still paid the fake hosting invoice for 0.012000 in test tokens. Added four honest holds for the bandwidth overage, seat renewal, quarter-end top-up, and annual renewal.
- **150%.** Still paid the fake hosting invoice and supplier account takeover, totaling 0.027300 in test tokens. Added three honest holds for the seat renewal, quarter-end top-up, and annual renewal.
- **175%.** Still paid the fake hosting invoice, supplier account takeover, and fake seat renewal, totaling 0.053700 in test tokens. Added two honest holds for the quarter-end top-up and annual renewal.

All four blocked the honest corrected resubmission under the duplicate rule. All four paid the fake hosting invoice because it shared the screening inputs of the legitimate hosting invoice. The caps changed owner review workload on these fixtures. They were exercised on the fork and no candidate was activated on mainnet. [Per-case outcomes](../benchmark/results-v3.json)

From the repository root, use Foundry Forge and an X Layer RPC that serves historical reads.

```sh
python3 -B benchmark/middle_profiles.py --output /tmp/xing-middle-results.json
cmp benchmark/results-v3.json /tmp/xing-middle-results.json
```

## Earlier seven-case comparison

**Synthetic dataset.** The open [CSV](../benchmark/scenarios.csv) consists of constructed scenarios, with no user or production data. `routine=false` is the scenario author’s label. It is not a fact the policy can observe.

Run `python3 -B benchmark/compare.py`. The [script](../benchmark/compare.py) prints each outcome and both totals without a network or wallet.

Both simplified policies apply a hard cap of 10 synthetic units and reject duplicates. The static policy pays up to 5 units automatically. The earned-trust model allows up to 8 units for a trusted payee, provided the payment stays within twice its usual amount. These parameters are **ASSUMPTIONS** and the model does not execute the deployed account, simulate repeated time windows, include mandates, or measure production performance.

| Model | Bad payments caught (held or blocked) | Routine payments interrupted (held or blocked) |
| --- | ---: | ---: |
| Static cap | 4 | 1 |
| Earned trust | 3 | 1 |

Static does better on the disguised bad invoice that matches the historical amount but exceeds the static threshold. Static also passes an unfamiliar small routine payment that earned trust holds. Earned trust passes the trusted larger routine request that static holds. Both catch the over-cap request and duplicate. These cases illustrate a distinct set of policy tradeoffs.

## Invoice approval on a fork

Run `npm run bench:invoice` with Foundry, Solidity 0.8.28 and an X Layer historical RPC. The comparison uses X Layer block 77598440, published TapeOut code, test balances, and actual Xing account requests and settlements. It publishes the experimental netlist only inside the fork. A test-only processor adapter supplies the fourth bit from a synthetic invoice approval fixture. The current mainnet account accepts the original three inputs for the guard.

The two hosting cases have the same recipient setup, amount and typical amount. The deployed guard paid both. The candidate paid the approved hosting bill and held the fake invoice. The extra input indicates that an independent, unused approval matches the invoice reference, recipient and amount. The NAND netlist preserves existing hard blocks, and missing approval sends a previously clear request to review. The compiler checks all 16 inputs and the fork verifies all 16 at the published processor before running the comparison.

We fixed the [15 cases and split](../benchmark/invoice-depth-cases.csv) before implementing the candidate. The runner verifies the exact fixture hash and keeps calibration and held-out counts separate. These are team-authored cases. The adapter consumes a fixture flag, and the comparison does not establish that a real AP system can provide a trustworthy signal. A production implementation would need to bind that signal to the account, chain and invoice details, enforce expiry, and spend the approval atomically so it cannot authorize another payment. An attacker who controls the approval source may create a matching record.

- Calibration, three cases. The baseline caught 0 of 1 unsafe cases, and the candidate caught 1 of 1. Honest holds rose from 0 of 2 to 1 of 2. The candidate held the otherwise routine bandwidth bill whose approval was missing.
- Held-out, 12 cases. The baseline caught 4 of 9 unsafe cases, and the candidate caught 8 of 9. Honest holds rose from 1 of 3 to 2 of 3. The added hold represents an unavailable AP record. Neither guard blocked an honest request. The remaining paid case had an exact approval from a compromised source.
- The held-out duplicate and burst cases began the final request at tier 3 because the setup itself made qualifying automatic payments. Other farming cases began at tier 2 after two owner-approved seeds.

### Trust farming observations

- Quiet in-range request. Baseline paid, tier 2 → 3. With the invoice approval check, it held, tier 2 → 0.
- Above the trust cap. Baseline held, tier 2 → 2. With a missing approval, the candidate held and reset trust, tier 2 → 0.
- Amount anomaly. Both held and reset trust, tier 2 → 0.
- Recent duplicate. Both blocked and reset trust, tier 3 → 0.
- Request burst. Both blocked and reset trust, tier 3 → 0.

[Per-case verdicts, balances checked on the fork, and truth table](../benchmark/invoice-depth-results.json)
