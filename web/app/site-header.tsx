import Link from "next/link";
import { ThemeToggle } from "./theme";

export default function SiteHeader({ entry = false }: { entry?: boolean }) {
  return <header className="site-nav">
    <div className="site-nav-inner">
      <Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link>
      {!entry && <nav aria-label="Site navigation"><a href="#how-it-works">How it works</a><a href="/#proof">Mainnet proof</a><a href="#how-it-earns">Business model</a><Link href="/certificates">Certificates</Link></nav>}
      <div className="site-nav-actions">
        <ThemeToggle className="icon-button site-theme-toggle" />
        {entry ? <Link href="/" className="site-back">Back to homepage</Link> : <Link href="/app" className="site-open-app"><span>Open app</span></Link>}
      </div>
    </div>
  </header>;
}
