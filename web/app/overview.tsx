"use client";

import { useId, useState, type ReactNode } from "react";
import { money, short, type Payment } from "../lib/chain";

type OverviewProps = {
  account: string;
  agent: string;
  balance: bigint;
  count: bigint;
  daily: bigint;
  spentToday: bigint;
  perPayment: bigint;
  automatic: bigint;
  requests: Payment[];
  circuitCount: number;
  beforeGrid: ReactNode;
  accountLink: ReactNode;
  agentLink: ReactNode;
  registryLink: ReactNode;
  onRequests: () => void;
};

function Figure({ value, unit }: { value: ReactNode; unit?: string }) {
  return <span className="covenant-figure">{value}{unit && <span className="covenant-unit">{unit}</span>}</span>;
}

function AmountChart({ points }: { points: Payment[] }) {
  const gradient = useId();
  if (!points.length) return <div className="covenant-chart-empty">No payments in this view.</div>;
  const width = 520;
  const baseline = 133;
  const top = 12;
  const right = 454;
  const max = points.reduce((larger, point) => point.amount > larger ? point.amount : larger, 1n);
  const dots = points.map((point, i) => ({
    x: points.length === 1 ? right / 2 : 6 + i * (right - 6) / (points.length - 1),
    y: baseline - Number(point.amount * 10000n / max) / 10000 * (baseline - top),
  }));
  const line = dots.map((dot, i) => `${i ? "L" : "M"}${dot.x},${dot.y}`).join(" ");
  const first = dots[0];
  const last = dots[dots.length - 1];

  return <div className="covenant-chart">
    <svg viewBox={`0 0 ${width} 158`} role="img" aria-label={`Requested USDT0 by request ID: ${points.map((point) => `#${point.id} ${money(point.amount)}`).join(", ")}`}>
      <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="var(--ink)" stopOpacity=".17" /><stop offset="100%" stopColor="var(--ink)" stopOpacity="0" />
      </linearGradient></defs>
      {[1, .5, 0].map((fraction) => {
        const y = baseline - fraction * (baseline - top);
        return <g key={fraction}><line x1="0" x2={right} y1={y} y2={y} stroke="var(--line-strong)" strokeDasharray="3 4" />
          <text x={right + 9} y={y + 3} className="covenant-chart-tick">{money(fraction === .5 ? max / 2n : fraction === 1 ? max : 0n)}</text></g>;
      })}
      {points.length > 1 && <>
        <path d={`${line} L${last.x},${baseline} L${first.x},${baseline} Z`} fill={`url(#${gradient})`} />
        <path d={line} fill="none" stroke="var(--ink)" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
      </>}
      {dots.map((dot, i) => <g key={String(points[i].id)}>
        <circle cx={dot.x} cy={dot.y} r="3" fill="var(--ink)"><title>Request #{String(points[i].id)} · {money(points[i].amount)} USDT0</title></circle>
        <text x={dot.x} y="154" className="covenant-chart-tick" textAnchor={i === 0 ? "start" : i === dots.length - 1 ? "end" : "middle"}>#{String(points[i].id)}</text>
      </g>)}
    </svg>
  </div>;
}

export default function Overview({
  account, agent, balance, count, daily, spentToday, perPayment, automatic, requests, circuitCount,
  beforeGrid, accountLink, agentLink, registryLink, onRequests,
}: OverviewProps) {
  const [range, setRange] = useState<"all" | "settled">("all");
  const ordered = [...requests].sort((a, b) => a.id < b.id ? -1 : 1);
  const visible = range === "settled" ? ordered.filter((point) => point.status === 3) : ordered;
  const total = visible.reduce((sum, point) => sum + point.amount, 0n);
  const remaining = daily > spentToday ? daily - spentToday : 0n;
  const progress = daily ? Number((spentToday > daily ? daily : spentToday) * 10000n / daily) / 100 : 0;

  return <>
    {beforeGrid}
    <div className="hgrid ov">
      <section className="hcell a-t">
        <div className="split"><span className="covenant-label">Treasury</span>{accountLink}</div>
        <div className="fig-xl"><Figure value={money(balance)} unit="USDT0" /></div>
        <p className="covenant-note">USDT0 held by the Xing account</p>
        <div className="segbar" aria-hidden="true"><i /></div>
        <div className="legend">
          <div className="legend-row"><span className="sw" /><span>Available balance</span><span className="v">{money(balance)} USDT0</span></div>
          <div className="legend-row out"><span className="sw" /><span>Spent today</span><span className="v">{money(spentToday)} USDT0</span></div>
        </div>
        <div className="nav-line"><span>Account</span><span className="mono" title={account}>{short(account)}</span></div>
        <div className="cell-foot"><button className="tlink" onClick={onRequests}>View payment requests <span aria-hidden="true">›</span></button></div>
      </section>
      <section className="hcell a-p">
        <div className="split"><span className="covenant-label">Payment activity</span>
          <div className="seg" aria-label="Filter chart">
            <button aria-pressed={range === "all"} onClick={() => setRange("all")}>Recent requests</button>
            <button aria-pressed={range === "settled"} onClick={() => setRange("settled")}>Settled</button>
          </div>
        </div>
        <div className="fig-lg"><Figure value={money(total)} unit="USDT0" /></div>
        <p className="covenant-note">{visible.length} {range === "settled" ? "settled" : "recent"} {visible.length === 1 ? "request" : "requests"} shown · {String(count)} received by the account</p>
        <AmountChart points={visible} />
      </section>
      <section className="hcell a-b">
        <div className="split"><span className="covenant-label">Daily spending limit</span><span className="covenant-tag">UTC day</span></div>
        <div className="fig-md"><Figure value={money(remaining)} unit="USDT0 remaining" /></div>
        <meter min={0} max={100} value={progress} aria-label="Daily spend used" className="covenant-meter" />
        <dl className="kv"><dt>Daily cap</dt><dd>{money(daily)} USDT0</dd><dt>Settled today</dt><dd>{money(spentToday)} USDT0</dd>
          <dt>Per-payment cap</dt><dd>{money(perPayment)} USDT0</dd></dl>
      </section>
      <section className="hcell a-l">
        <div className="split"><span className="covenant-label">Payment rules</span><span className="covenant-tag">On-chain</span></div>
        <div className="fig-md"><Figure value={circuitCount} unit="TapeOut circuits" /></div>
        <dl className="kv"><dt>Request-only agent</dt><dd title={agent}>{agentLink}</dd>
          <dt>Auto-pay threshold</dt><dd>{money(automatic)} USDT0</dd></dl>
        <div className="cell-foot">{registryLink}</div>
      </section>
    </div>
  </>;
}
