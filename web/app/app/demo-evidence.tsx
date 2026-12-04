import Link from "next/link";
import { demoAccount, demoScenarios, recordedDemoProof } from "../../lib/demo-evidence";
import { explorer, money } from "../../lib/chain";
import { ProofView } from "../console";
import SiteHeader from "../site-header";

export default function DemoEvidence({ hash }: { hash?: string }) {
  const selected = hash ? recordedDemoProof(hash) : undefined;
  const trust = demoScenarios[6].proof;
  const manual = demoScenarios[1].proof;
  const trustChange = trust.decisions.find((decision) => decision.slot === 7);
  const before = Number(trustChange?.preState);
  const after = Number(trustChange?.nextState);

  return <div className="site"><SiteHeader entry /><main className="public-evidence">
    <h1>{selected?.title ?? "Xing mainnet evidence"}</h1>
    <p>Read recorded X Layer receipts without a wallet. Live replay runs the circuits again at the original block and requires an X Layer RPC connection.</p>
    {selected ? <>
      <ProofView key={selected.proof.hash} proof={selected.proof} />
      <p><Link href="/app?demo=1">Back to all demo evidence</Link></p>
    </> : <>
      <article>
        <h2>Trust Ladder reset</h2>
        <p>Two routine payments earned trust. When the next invoice exceeded the payee’s usual amount, its trust tier fell from {before} to {after}. The request needed owner approval and no payment settled in that transaction.</p>
        <p><Link href={`/app?tx=${demoScenarios[3].proof.hash}`}>First routine settlement</Link> · <Link href={`/app?tx=${demoScenarios[5].proof.hash}`}>Second routine settlement</Link></p>
        <ProofView proof={trust} />
      </article>
      <article>
        <h2>Manual payment receipt</h2>
        <p>The owner approved the exact recorded payment of {money(manual.receipts[0].amount)} USDT0. This settlement used a terminal signer.</p>
        <p><Link href={`/app?tx=${demoScenarios[0].proof.hash}`}>Original request</Link> · <Link href={`/app?tx=${manual.hash}`}>Settlement proof</Link></p>
      </article>
      <article>
        <h2>TapeSend alerts</h2>
        <p><Link href="/inbox">Inspect pending, blocked, and settled alerts</Link></p>
      </article>
      <article>
        <h2>All published replay scenarios</h2>
        <ol>{demoScenarios.map(({ title, proof }) => <li key={proof.hash}>
          <Link href={`/app?tx=${proof.hash}`}>{title}</Link> · {proof.decisions.length} recorded decisions
        </li>)}</ol>
        <p><a href="https://2-2-478.tapekit.org/">Open the TapeKit replay</a> · <a href={`${explorer}/address/${demoAccount}`}>Mainnet demo account</a> · <Link href={`/app?account=${demoAccount}`}>Open live account</Link></p>
      </article>
    </>}
  </main></div>;
}
