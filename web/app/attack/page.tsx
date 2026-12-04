"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getAddress, parseAbi, type Hex } from "viem";
import { deployment, explain, explorer, names, reader, readProof, replay } from "../../lib/chain";
import SiteHeader from "../site-header";
import journal from "../../../deployments/xlayer-demo.json";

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
        ? `Blocked by ${item.circuit}. ${item.why} Circuit-only check.`
        : `Unexpected result from ${item.circuit}. No claim made about the account.` }));
    } catch {
      setResult((previous) => ({ ...previous, [item.title]: "The processor read failed. No outcome was verified." }));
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
        ? `Outcome unknown at block ${value.block}. The RPC returned a candidate request ID, but could not simulate the following payment-state read.`
        : `${value.outcome} at block ${value.block}. ${value.rule && value.reason ? `${value.rule} · ${value.reason}` : "The RPC response does not identify the deciding circuit."} Simulated account result.`);
    } catch (failure) {
      setCustom(failure instanceof Error ? failure.message : "Simulation unavailable.");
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
        [title]: `Waiting for approval · ${names[slot]} · ${explain(fuse)} ${matches.length} circuit evaluations matched at block ${proof.block}.`,
      }));
    } catch (error) {
      setResult((previous) => ({ ...previous, [title]: error instanceof Error ? error.message : "Replay failed." }));
    } finally {
      setActive(undefined);
    }
  }

  return <div className="site site-accord">
    <SiteHeader entry />
    <main className="public-evidence">
      <h1>Try to trick Xing</h1>
      <p>Replay recorded X Layer requests that stayed unpaid. Each check runs on TapeOut at the original block. No wallet is needed.</p>
      {cases.map((item) => <article key={item.title}>
        <h2>{item.title}</h2>
        <p role="status">{result[item.title]}</p>
        <div className="site-actions">
          <button className="site-button site-primary" disabled={!!active} onClick={() => void run(item)}>
            {active === item.title ? "Replaying…" : "Replay checks"}
          </button>
          <Link className="site-button site-secondary" href={`/app?tx=${item.tx}`}>Decision log</Link>
          <a className="site-button site-secondary" href={`${explorer}/tx/${item.tx}`}>Transaction ↗</a>
        </div>
      </article>)}
      <section className="judge-card">
        <h2>Run a real processor check</h2>
        <p>Each button supplies a known input to a deployed circuit. These are circuit checks and do not simulate an entire account.</p>
        <div className="site-actions">{vectors.map((item) => <button className="site-button site-secondary" key={item.title}
          disabled={!!active} onClick={() => void runVector(item)}>{item.title}</button>)}</div>
        {vectors.map((item) => result[item.title] && <p role="status" key={item.title}>{item.title} · {result[item.title]}</p>)}
      </section>
      <section className="judge-card">
        <h2>Try a different recipient or amount</h2>
        <p>Run a read-only simulation against the demo account’s current policy. No wallet or transaction is required.</p>
        <form className="site-simulation" onSubmit={(event) => void runCustom(event)}>
          <label>Recipient address<input name="recipient" required placeholder="0x…" /></label>
          <label>Amount (USDT0)<input name="amount" required placeholder="0.01" inputMode="decimal" /></label>
          <button className="site-button site-primary" disabled={!!active}>{active === "custom" ? "Simulating…" : "Simulate request"}</button>
        </form>
        {custom && <p role="status">{custom}</p>}
      </section>
    </main>
  </div>;
}
