"use client";

import { LocalLink as Link, useLocale } from "../locale";
import { Fragment, useState, type FormEvent } from "react";
import { getAddress, parseAbi, type Hex } from "viem";
import { deployment, explain, explorer, names, reader, readProof, replay } from "../../lib/chain";
import SiteHeader from "../site-header";
import journal from "../../../deployments/xlayer-demo.json";
import invoiceReviews from "../../../demos/openrouter-review.evidence.json";
import forkEvidence from "../../../demos/payment-control.evidence.json";
import benchmark from "../../../benchmark/results-v2.json";

const benchmarkPolicies = [
  { name: "Xing", ...benchmark.totals.xing },
  { name: "Static limits", ...benchmark.totals.static },
] as const;
const benchmarkMetrics = [
  { label: "Unsafe requests held or blocked", value: "unsafe_caught", total: "unsafe" },
  { label: "Honest requests paid automatically", value: "honest_paid", total: "honest" },
  { label: "Honest requests held for review", value: "false_holds", total: "honest" },
] as const;

const processorAbi = parseAbi([
  "function eval(uint256 id, bytes inputs) view returns (bytes)",
  "function step(uint256 id, bytes state, bytes inputs) view returns (bytes nextState, bytes output)",
]);
const vectors = [
  { title: "Duplicate invoice", circuit: "Duplicate Guard", id: 3n, input: "0x01", state: undefined, why: "The same recipient and amount were recently requested." },
  { title: "One base unit over the cap", circuit: "Spend Window", id: 2n, input: "0x01", state: undefined, why: "The request exceeds the owner’s per-payment limit." },
  { title: "Repeated hard blocks", circuit: "Panic Latch", id: 9n, input: "0x01", state: "0x01", why: "The latch remembers the prior block inside the risk window and requests a freeze." },
  { title: "Compromised agent asks above the cap", circuit: "Spend Window", id: 2n, input: "0x01", state: undefined, why: "The same hard limit applies even when a valid agent key submits the request." },
] as const;

const cases = [
  { title: "Unknown recipient", tx: journal.steps["request:unknown"].receipt.transactionHash as Hex, slot: 0, output: "0x02" },
  { title: "Anomalous invoice", tx: journal.steps["request:anomaly"].receipt.transactionHash as Hex, slot: 5, output: "0x02" },
  { title: "Above the mandate cap", tx: journal.steps["request:mandate-over-cap"].receipt.transactionHash as Hex, slot: 3, output: "0x02" },
];

export default function AttackPage() {
  const { t } = useLocale();
  const [active, setActive] = useState<string>();
  const [result, setResult] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState("");

  async function runVector(item: typeof vectors[number]) {
    setActive(item.title);
    try {
      const address = getAddress(deployment.processor);
      const output = item.state
        ? (await reader.readContract({ address, abi: processorAbi, functionName: "step", args: [item.id, item.state, item.input] }))[1]
        : await reader.readContract({ address, abi: processorAbi, functionName: "eval", args: [item.id, item.input] });
      setResult((previous) => ({ ...previous, [item.title]: output === "0x01"
        ? t("Blocked by {0}. {1} Circuit-only check.", t(item.circuit), t(item.why))
        : t("Unexpected result from {0}. No claim made about the account.", t(item.circuit)) }));
    } catch {
      setResult((previous) => ({ ...previous, [item.title]: t("The processor read failed. No outcome was verified.") }));
    } finally {
      setActive(undefined);
    }
  }

  async function runCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setActive("custom");
    setCustom("");
    try {
      const response = await fetch("/api/preflight", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ recipient: data.get("recipient"), amount: data.get("amount") }) });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error);
      setCustom(value.outcome === "Unknown"
        ? t("Outcome unknown at block {0}. The RPC returned a candidate request ID, but could not simulate the following payment-state read.", value.block)
        : t("{0} at block {1}. {2} Simulated account result.", t(value.outcome), value.block, value.rule && value.reason ? `${t(value.rule)} · ${t(value.reason)}` : t("The RPC response does not identify the deciding circuit.")));
    } catch (failure) {
      setCustom(t(failure instanceof Error ? failure.message : "Simulation unavailable."));
    } finally {
      setActive(undefined);
    }
  }

  async function run({ title, tx, slot, output }: typeof cases[number]) {
    setActive(title);
    try {
      const proof = await readProof(tx);
      const fuse = proof.decisions.find((decision) => decision.slot === slot);
      if (!fuse || fuse.output !== output || proof.receipts.length) {
        throw new Error("The recorded outcome differs from the expected result.");
      }
      const matches = await Promise.all(proof.decisions.map((decision) => replay(decision, proof.block)));
      if (matches.some((match) => !match)) throw new Error("At least one circuit evaluation differed.");
      setResult((previous) => ({
        ...previous,
        [title]: t("Waiting for approval · {0} · {1} {2} circuit evaluations matched at block {3}.", t(names[slot]), t(explain(fuse)), matches.length, proof.block),
      }));
    } catch (error) {
      setResult((previous) => ({ ...previous, [title]: t(error instanceof Error ? error.message : "Replay failed.") }));
    } finally {
      setActive(undefined);
    }
  }

  return <div className="site site-accord">
    <SiteHeader pathname="/attack" />
    <main className="public-evidence">
      <h1>{t("Try to trick Xing")}</h1>
      <p>{t("Replay recorded X Layer requests that stayed unpaid. Each check runs on TapeOut at the original block. No wallet is needed.")}</p>
      <section className="judge-card" id="invoice-review" aria-labelledby="invoice-review-title">
        <h2 id="invoice-review-title">{t("AI invoice review")}</h2>
        <p>{t("OpenRouter reviewed two synthetic invoices against the same saved vendor. In a separate X Layer fork run, an operator submitted both requests through Xing MCP and TapeOut decided whether funds could move.")}</p>
        <dl className="kv">
          {invoiceReviews.reviews.map((review) => {
            const proof = forkEvidence.proofs.find(({ recipient }) => recipient.endsWith(review.invoice_recipient_suffix));
            const matches = review.decision === "match";
            return <Fragment key={review.case}>
              <dt>{matches ? t("Saved vendor · {0}", review.invoice_recipient_suffix) : t("Different recipient · {0}", review.invoice_recipient_suffix)}</dt>
              <dd>
                {matches ? t("AI found a match.") : t("AI recommended owner review.")}
                {" "}{proof?.status === "settled" && t("The fork account settled the request.")}
                {proof?.status === "pending" && t("The fork account held the request and transferred zero tokens.")}
              </dd>
            </Fragment>;
          })}
        </dl>
        <div className="site-actions">
          <a className="site-button site-secondary" href="https://github.com/datharnu/xing/blob/main/demos/invoice-review.md">{t("Inspect and reproduce the recorded run")} <span aria-hidden="true">↗</span></a>
          <Link className="site-button site-secondary" href="/app?demo=1#trust">{t("Replay a mainnet hold")} <span aria-hidden="true">→</span></Link>
        </div>
      </section>
      <section className="judge-card" id="benchmark" aria-labelledby="benchmark-title">
        <h2 id="benchmark-title">{t("Xing Bench")}</h2>
        <p>{t("{0} team-authored synthetic cases on an X Layer fork. Xing ran the deployed TapeOut circuits. Static limits used a simulated baseline.", benchmark.cases.length)}</p>
        <div className="bench-comparison">
          {benchmarkMetrics.map(({ label, value, total }) => <section key={value}>
            <h3>{t(label)}</h3>
            <dl>
              {benchmarkPolicies.map((policy, index) => <div className="bench-row" key={policy.name} data-reference={index === 1}>
                <dt>{t(policy.name)}</dt>
                <dd>
                  <div className="bench-track" aria-hidden="true"><span style={{ width: `${100 * policy[value] / policy[total]}%` }} /></div>
                  <span className="mono">{policy[value]} / {policy[total]}</span>
                </dd>
              </div>)}
            </dl>
          </section>)}
        </div>
        <p>{t("These results describe the test cases only.")} {t("Reproduce the results from the repository root with")} <code>npm run bench</code>.</p>
        <a href="https://github.com/datharnu/xing/blob/main/docs/BENCHMARK.md#contract-backed-comparison">{t("See the benchmark dataset and method")} <span aria-hidden="true">↗</span></a>
      </section>
      {cases.map((item) => <article key={item.title}>
        <h2>{t(item.title)}</h2>
        <p role="status">{result[item.title]}</p>
        <div className="site-actions">
          <button className="site-button site-primary" disabled={!!active} onClick={() => void run(item)}>
            {active === item.title ? t("Replaying…") : t("Replay checks")}
          </button>
          <Link className="site-button site-secondary" href={`/app?tx=${item.tx}`}>{t("Decision log")}</Link>
          <a className="site-button site-secondary" href={`${explorer}/tx/${item.tx}`}>{t("Transaction ↗")}</a>
        </div>
      </article>)}
      <section className="judge-card">
        <h2>{t("Run a real processor check")}</h2>
        <p>{t("Each button supplies a known input to a deployed circuit. These are circuit checks and do not simulate an entire account.")}</p>
        <div className="site-actions">{vectors.map((item) => <button className="site-button site-secondary" key={item.title}
          disabled={!!active} onClick={() => void runVector(item)}>{t(item.title)}</button>)}</div>
        {vectors.map((item) => result[item.title] && <p role="status" key={item.title}>{t(item.title)} · {result[item.title]}</p>)}
      </section>
      <section className="judge-card">
        <h2>{t("Try a different recipient or amount")}</h2>
        <p>{t("Run a read-only simulation against the demo account’s current policy. No wallet or transaction is required.")}</p>
        <form className="site-simulation" onSubmit={(event) => void runCustom(event)}>
          <label>{t("Recipient address")}<input name="recipient" required placeholder="0x…" /></label>
          <label>{t("Amount (USDT0)")}<input name="amount" required placeholder="0.01" inputMode="decimal" /></label>
          <button className="site-button site-primary" disabled={!!active}>{active === "custom" ? t("Simulating…") : t("Simulate request")}</button>
        </form>
        {custom && <p role="status">{custom}</p>}
      </section>
    </main>
  </div>;
}
