"use client";

import Link from "next/link";
import { useState } from "react";
import type { Hex } from "viem";
import { explain, explorer, names, readProof, replay } from "../../lib/chain";
import SiteHeader from "../site-header";
import journal from "../../../deployments/xlayer-demo.json";

const cases = [
  { title: "Unknown recipient", tx: journal.steps["request:unknown"].receipt.transactionHash as Hex, slot: 0, output: "0x02" },
  { title: "Anomalous invoice", tx: journal.steps["request:anomaly"].receipt.transactionHash as Hex, slot: 5, output: "0x02" },
  { title: "Above the mandate cap", tx: journal.steps["request:mandate-over-cap"].receipt.transactionHash as Hex, slot: 3, output: "0x02" },
];

export default function AttackPage() {
  const [active, setActive] = useState<string>();
  const [result, setResult] = useState<Record<string, string>>({});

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
        [title]: `${names[slot]} · ${explain(fuse)} ${matches.length} circuit evaluations matched at block ${proof.block}.`,
      }));
    } catch (error) {
      setResult((previous) => ({ ...previous, [title]: error instanceof Error ? error.message : "Replay failed." }));
    } finally {
      setActive(undefined);
    }
  }

  return <div className="site">
    <SiteHeader entry />
    <main className="public-evidence">
      <h1>See blocked attacks</h1>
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
    </main>
  </div>;
}
