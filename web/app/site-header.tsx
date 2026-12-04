"use client";

import { LanguageSwitch, LocalLink as Link, useLocale } from "./locale";
import { ThemeToggle } from "./theme";

export default function SiteHeader({ pathname = "/" }: { pathname?: string }) {
  const { t } = useLocale();
  const entry = pathname !== "/";
  return <header className="site-nav">
    <div className="site-nav-inner">
      <Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link>
      {!entry && <nav aria-label={t("Site navigation")}><a href="#how-it-works">{t("How it works")}</a><a href="#proof">{t("Mainnet proof")}</a><a href="#how-it-earns">{t("Business model")}</a><Link href="/certificates">{t("Certificates")}</Link></nav>}
      <div className="site-nav-actions">
        <LanguageSwitch pathname={pathname} />
        <ThemeToggle className="icon-button site-theme-toggle" />
        {entry ? <Link href="/" className="site-back">{t("Back to homepage")}</Link> : <Link href="/app" className="site-open-app"><span>{t("Open app")}</span></Link>}
      </div>
    </div>
  </header>;
}
