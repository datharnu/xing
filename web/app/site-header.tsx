import Link from "next/link";

export default function SiteHeader({ entry = false }: { entry?: boolean }) {
  return <header className="site-nav">
    <div className="site-nav-inner">
      <Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link>
      {!entry && <nav aria-label="Site navigation"><a href="#how-it-works">How it works</a><a href="/#proof">Mainnet proof</a><Link href="/attack">See blocked attacks</Link><Link href="/certificates">Certificates</Link></nav>}
      {entry ? <Link href="/" className="site-back">Back to homepage</Link> : <Link href="/app" className="site-button site-primary">Open app</Link>}
    </div>
  </header>;
}
