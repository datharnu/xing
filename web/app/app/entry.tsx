import Link from "next/link";
import SiteHeader from "../site-header";

export default function Entry() {
  return <div className="site">
    <SiteHeader entry />
    <main className="site-entry">
      <div className="site-grid" aria-hidden="true" />
      <header className="site-intro"><h1>Open Xing</h1><p>Explore the live payment demo or connect your wallet to manage an account.</p></header>
      <div className="entry-grid">
        <Link className="entry-card" href="/app?demo=1" aria-labelledby="entry-demo">
          <span className="entry-indicator">Read-only</span>
          <h2 id="entry-demo">View live demo</h2>
          <p>Browse real mainnet requests, settlement receipts, and TapeOut replays. No wallet required.</p>
          <span className="site-button site-primary">Open live demo <span aria-hidden="true">→</span></span>
        </Link>
        <Link className="entry-card" href="/app?workspace=1" aria-labelledby="entry-workspace">
          <span className="entry-indicator">Your wallet</span>
          <h2 id="entry-workspace">My workspace</h2>
          <p>Open your workspace, then connect your wallet to review requests and sign payments.</p>
          <span className="site-button site-secondary">Open workspace <span aria-hidden="true">→</span></span>
        </Link>
      </div>
    </main>
  </div>;
}
