"use client";

import { useState } from "react";
import { LocalLink as Link, useLocale } from "./locale";

const sources = [
  {
    title: "AI agents are paying approved invoices",
    finding: "Visa, BILL, and Billtrust reported that authorized agents were completing approved invoice payments through supplier portals in a live pilot with participating buyers.",
    publisher: "Visa · October 2026",
    host: "corporate.visa.com",
    highlight: "Live pilot",
    sourceLabel: "Read Visa’s pilot announcement",
    href: "https://corporate.visa.com/en/sites/visa-perspectives/newsroom/visa-bill-billtrust-launch-pilot.html",
  },
  {
    title: "Payment fraud is widespread",
    finding: "In AFP’s 2026 survey, 76% of responding organizations reported attempted or actual payments fraud in 2025.",
    publisher: "Association for Financial Professionals · 2026",
    host: "financialprofessionals.org",
    highlight: "76%",
    sourceLabel: "Read the AFP survey",
    href: "https://www.financialprofessionals.org/training-resources/resources/survey-research-economic-data/Details/payments-fraud",
  },
  {
    title: "One contractor payment was diverted",
    finding: "Zephyr Energy disclosed that a contractor payment of approximately £700,000 was diverted to a third-party account.",
    publisher: "Zephyr Energy · April 2026",
    host: "data.fca.org.uk",
    highlight: "£700,000",
    sourceLabel: "Read Zephyr Energy’s disclosure",
    href: "https://data.fca.org.uk/artefacts/NSM/RNS/7a1bddd4-4ebc-40c3-9d32-841ebf646163.html",
  },
];

export default function Research() {
  const { t } = useLocale();
  const [active, setActive] = useState(0);

  return <section data-landing-reveal className="site-section landing-research" id="research" aria-labelledby="research-title">
    <header>
      <p className="evidence-caption network-label">{t("Research")}</p>
      <h2 id="research-title">{t("The research behind Xing.")}</h2>
    </header>
    <div className="research-layout">
      <ul className="research-sources">
        {sources.map((source, index) => <li key={source.href} data-active={index === active}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(index); }}
          onFocus={() => setActive(index)}>
          <h3><button type="button" aria-pressed={index === active} onClick={() => setActive(index)}>{t(source.title)}</button></h3>
          <p>{t(source.finding)}</p>
          <a href={source.href}>{t(source.sourceLabel)} <span aria-hidden="true">↗</span></a>
        </li>)}
      </ul>
      <div className="research-deck" aria-hidden="true">
        {sources.map((source, index) => <div key={source.href} className="research-preview" data-depth={(index - active + sources.length) % sources.length}>
          <div className="research-preview-chrome mono"><span className="research-window-dots" /><span>{source.host}</span></div>
          <div className="research-preview-content">
            <span className="research-preview-publisher">{t(source.publisher)}</span>
            <strong>{t(source.highlight)}</strong>
            <span className="research-preview-finding">{t(source.title)}</span>
          </div>
        </div>)}
      </div>
    </div>
    <div className="research-proof">
      <p>{t("Xing applies spending rules to agent requests for teams that already pay vendors in stablecoins. In the mainnet demo, Xing held an unusually large 0.16 USDT0 invoice for owner review before any funds moved.")}</p>
      <Link href="/app?demo=1#trust">{t("Replay the held payment")} <span aria-hidden="true">→</span></Link>
    </div>
  </section>;
}
