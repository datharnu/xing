"use client";

import Overview from "./overview";
import WalletDialog, { WalletIcon } from "./wallet-dialog";
import { laterDemoRecords } from "../lib/demo-records";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { encodeFunctionData, formatEther, isAddress, isHash, keccak256, stringToHex, zeroHash, type Address, type Hex } from "viem";
import {
  accountAbi, accountSnapshot, amount, deployment, explain, explorer, factory, factoryAbi, findRequest,
  getAddress, money, names, paymentOutcomes, payments, reader, readProof, replay, short, statuses, token,
  tokenAbi, write, zeroAddress, type Payment, type Proof,
} from "../lib/chain";
import { discoverWallets, DISCONNECTED, WALLET_KEY, type WalletOption } from "../lib/wallet";

type View = "Overview" | "Requests" | "Decision log" | "Account";
type Snapshot = Awaited<ReturnType<typeof accountSnapshot>>;
const views: View[] = ["Overview", "Requests", "Decision log", "Account"];
const explanation = (error: unknown) => error instanceof Error ? error.message.split("\n\n")[0] : "Something went wrong.";
const addressOf = (value: string) => {
  if (!isAddress(value.trim(), { strict: false }) || getAddress(value.trim()) === zeroAddress) {
    throw new Error("Enter a valid public 0x address.");
  }
  return getAddress(value.trim());
};

type IconName = View | "wallet" | "arrow" | "shield" | "menu" | "sidebar" | "search" | "close" | "theme";

function Icon({ name }: { name: IconName }) {
  const paths = {
    Overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    Requests: "M5 4h14v16H5z M8 9h8 M8 13h8 M8 17h4",
    "Decision log": "M4 6h16 M4 12h16 M4 18h16 M8 4v4 M15 10v4 M10 16v4",
    Account: "M4 8h16v12H4z M3 8l9-5 9 5 M8 11v6 M16 11v6",
    wallet: "M3 6h17v13H3z M20 10h-6v5h6 M16 12.5h1",
    arrow: "M6 18 18 6 M8 6h10v10",
    shield: "M12 3 20 6v6c0 4-4 7-8 9-4-2-8-5-8-9V6l8-3z M8 12l3 3 5-6",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    sidebar: "M3 5h18v14H3z M9 5v14",
    search: "M15.5 15.5 20 20 M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0",
    close: "M6 6l12 12 M18 6 6 18",
    theme: "M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M5 19l1.5-1.5 M17.5 6.5 19 5 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  };
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

function Link({ type, value, children }: { type: "tx" | "address"; value: string; children?: ReactNode }) {
  return <a className="external" href={`${explorer}/${type}/${value}`} target="_blank" rel="noreferrer">
    {children ?? short(value)} <Icon name="arrow" />
  </a>;
}

function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <section className="panel card"><div className="panel-head card-head ruled"><h2 className="h-card">{title}</h2>{aside}</div>{children}</section>;
}

function Field({ name, label, placeholder, defaultValue, numeric }: {
  name: string; label: string; placeholder?: string; defaultValue?: string; numeric?: boolean;
}) {
  return <label className="field"><span>{label}</span><input name={name} placeholder={placeholder}
    defaultValue={defaultValue} inputMode={numeric ? "decimal" : "text"} autoComplete="off" required /></label>;
}

function latchValue(slot: number, value?: Hex) {
  if (!value || value === "0x") return "Unavailable";
  const state = Number(value);
  if (slot === 7) return `Trust tier ${state}`;
  if (slot === 6) return state === 3 ? "Window counter at its limit (3)" : `Window counter at ${state}`;
  if (slot === 8) return state ? "Remembers a blocked request" : "No block remembered";
  return `State ${state}`;
}

export function ProofView({ proof, onlyId, highlightReplay = false }: { proof: Proof; onlyId?: bigint; highlightReplay?: boolean }) {
  const [result, setResult] = useState<{ text: string; tone: string }>();
  const [busy, setBusy] = useState(false);
  const decisions = proof.decisions.filter((item) => onlyId === undefined || item.id === onlyId);
  const match = decisions.filter((item) => item.slot === 4);
  const outcomes = paymentOutcomes(proof).filter((item) => onlyId === undefined || item.id === onlyId);
  function downloadCsv() {
    const columns = ["id", "slot", "processor", "circuitId", "inputs", "output", "preState", "nextState", "valid", "logIndex"] as const;
    const rows = decisions.map((decision) => columns.map((column) => String(decision[column] ?? "")).join(","));
    const file = new Blob([[columns.join(","), ...rows].join("\r\n")], { type: "text/csv" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `xing-${proof.hash}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function runReplay() {
    setBusy(true);
    setResult(undefined);
    try {
      let matched = 0;
      const batchSize = 4;
      for (let index = 0; index < decisions.length; index += batchSize) {
        const matches = await Promise.all(decisions.slice(index, index + batchSize).map((decision) => replay(decision, proof.block)));
        matched += matches.filter(Boolean).length;
      }
      setResult({ text: `${matched} of ${decisions.length} circuit evaluations matched`, tone: matched === decisions.length ? "good" : "bad" });
    } catch (error) {
      setResult({ text: `Live replay unavailable: ${explanation(error)}`, tone: "bad" });
    } finally {
      setBusy(false);
    }
  }
  const recorded = proof.source === "recorded";
  const controls = <div className={recorded ? `site-actions recorded-actions${highlightReplay ? " replay-highlight" : ""}` : "actions"}>
    {highlightReplay && <p className="replay-instruction">Start with Replay on TapeOut to check the recorded outcome against the original X Layer block.</p>}
    <button className={recorded ? "site-button site-primary" : "secondary"} disabled={busy || decisions.length === 0} onClick={runReplay}>{busy ? "Replaying…" : "Replay on TapeOut"}</button>
    <button className={recorded ? "site-button site-secondary" : "secondary"} onClick={downloadCsv}>Export CSV</button>
    <a className={recorded ? "site-button site-secondary" : "secondary"} href={`/api/decisions/${proof.hash}`} target="_blank" rel="noreferrer">Decision JSON {recorded && <span aria-hidden="true">↗</span>}</a>
    {result && <span role="status" className={`text-${result.tone}`}>{result.text}</span>}
  </div>;
  const details = <>
    {decisions.filter((item) => item.slot !== 4).map((item) => {
      const trustReset = item.slot === 7 && item.valid && item.nextState !== undefined
        && Number(item.nextState) === 0 && Number(item.preState) > 0;
      const tone = trustReset ? "trust-reset" : !item.valid || item.output === "0x01" ? "bad" : item.output === "0x02" ? "warn" : "good";
      const status = trustReset ? "Trust reset" : !item.valid ? "Error" : item.output === "0x01" ? "Block" : item.output === "0x02" ? "Manual" : "Clear";
      return <div className="decision-card" key={item.logIndex}>
        <div className="split"><strong>{names[item.slot] ?? `Circuit ${item.slot}`}</strong>
          <Badge tone={tone}>{trustReset && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 2v10m-4-4 4 4 4-4M3 14h10" /></svg>}{status}</Badge></div>
        <p>{trustReset ? `Trust tier ${Number(item.preState)} → ${Number(item.nextState)}. Automatic payment eligibility was removed.` : explain(item)}</p>
        {item.preState !== "0x" && <p className="muted">{latchValue(item.slot, item.preState)} → {latchValue(item.slot, item.nextState)}</p>}
        <details className="decision-bytes"><summary>Evidence</summary>
          <dl className="bytes"><dt>Input</dt><dd>{item.inputs}</dd><dt>Output</dt><dd>{item.output}</dd>
            {item.preState !== "0x" && <><dt>Latch before</dt><dd>{item.preState}</dd><dt>Latch after</dt><dd>{item.nextState ?? "Unavailable"}</dd></>}
          </dl>
        </details>
      </div>;
    })}
    {match.length > 0 && <div className="decision-card">
      <div className="split"><strong>Match verifier</strong><Badge tone={match.every((item) => item.valid && item.output === "0x00") ? "good" : "bad"}>
        {match.every((item) => item.valid && item.output === "0x00") ? "Match" : "Mismatch"}</Badge></div>
      <p>Compared {match.length} slices of the stored recipient and amount.</p>
      <details className="decision-bytes"><summary>Evidence</summary><dl className="bytes"><dt>Inputs</dt><dd>{match.map((item) => item.inputs).join(" ")}</dd>
        <dt>Outputs</dt><dd>{match.map((item) => item.output).join(" ")}</dd></dl></details>
    </div>}
  </>;
  return <div className={recorded ? "proof recorded-proof" : "proof"}>
    <div className="split proof-meta">
      <Link type="tx" value={proof.hash}>{recorded ? "View transaction on OKLink" : undefined}</Link>
      <span className="mono muted">{recorded ? "Recorded receipt" : "X Layer receipt"} · Block {String(proof.block)}</span>
    </div>
    {outcomes.map(({ id, payee, amount, status, reason, rule }) => <div className="proof-outcome" key={String(id)}>
      <div className="split"><strong>Request #{String(id)}</strong><Badge tone={status === "Paid" ? "good" : status === "Waiting for approval" ? "warn" : "bad"}>{status}</Badge></div>
      <dl><dt>Recipient</dt><dd title={payee} className="mono">{short(payee)}</dd>
        <dt>Amount</dt><dd>{money(amount)} USDT0</dd>
        <dt>Rule</dt><dd>{rule}</dd></dl>
      <p>{reason}</p>
    </div>)}
    {controls}
    {decisions.length > 0 && <details className="recorded-details" open>
      <summary>Rules evaluated · {decisions.length} circuit evaluations</summary>
      {details}
    </details>}
  </div>;
}

type Setting = "Account" | "Funds" | "Payee book" | "Mandates" | "Agent";
type Theme = "light" | "dark" | "system";
const settings: Setting[] = ["Account", "Funds", "Payee book", "Mandates", "Agent"];
const themes: Theme[] = ["light", "dark", "system"];

function SettingsSection({ id, title, description, children }: {
  id: string; title: string; description: string; children: ReactNode;
}) {
  return <section className="set-sec" aria-labelledby={id}>
    <div className="set-intro"><h2 className="h-sec" id={id}>{title}</h2><p className="covenant-note">{description}</p></div>
    {children}
  </section>;
}

function SettingsRow({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <div className="set-row"><div><p className="set-row-t">{title}</p>
    {description && <p className="set-row-s">{description}</p>}</div><div className="set-row-c">{children}</div></div>;
}

type Demo = {
  account: string; anomaly: string; manual: string; automatic: string;
  replayed: number; requestTransactions: Record<string, string>;
};

type RecordedEvidence = { title: string; hash: string; decisionCount: number };

function RecordedAccountEvidence({ evidence, demo }: { evidence: RecordedEvidence[]; demo: Demo }) {
  return <Panel title="Recorded mainnet evidence" aside={<Badge>Read-only</Badge>}>
    <div className="account-evidence">
      <p>Inspect the recorded transactions and replay their circuit decisions. These receipts are available while the live account loads.</p>
      <div className="actions">
        <a className="primary" href={`/app?tx=${demo.anomaly}`}>Replay trust reset <span aria-hidden="true">→</span></a>
        <a className="secondary" href={`/app?tx=${demo.manual}`}>View payment receipt <span aria-hidden="true">→</span></a>
        <a className="secondary" href="/inbox">Verify TapeSend alerts <span aria-hidden="true">→</span></a>
        <a className="secondary" href="/app?demo=1">Open public walkthrough <span aria-hidden="true">→</span></a>
      </div>
      <details>
        <summary>Browse all {evidence.length} recorded transactions</summary>
        <ul>{evidence.map(({ title, hash, decisionCount }) => <li key={hash}>
          <a href={`/app?tx=${hash}`}><strong>{title}</strong><span>{decisionCount} circuit evaluations <span aria-hidden="true">→</span></span></a>
        </li>)}</ul>
      </details>
      <details>
        <summary>More mainnet evidence</summary>
        <ul>
          {laterDemoRecords.map(({ title, hash }) => <li key={hash}>
            <a href={`${explorer}/tx/${hash}`}><strong>{title}</strong><span>OKLink ↗</span></a>
          </li>)}
          <li><a href="https://2-2-478.tapekit.org/"><strong>DeWEB replay</strong><span>TapeKit ↗</span></a></li>
        </ul>
      </details>
    </div>
  </Panel>;
}

export default function Console({ demo, initialMode, recordedEvidence }: {
  demo: Demo; initialMode: "demo" | "workspace"; recordedEvidence?: RecordedEvidence[];
}) {
  const [view, setView] = useState<View>("Overview");
  const [setting, setSetting] = useState<Setting>("Account");
  const [wallet, setWallet] = useState<Address>();
  const [walletOption, setWalletOption] = useState<WalletOption>();
  const [walletHasNoAccount, setWalletHasNoAccount] = useState(false);
  const [walletMenu, setWalletMenu] = useState(false);
  const walletButton = useRef<HTMLButtonElement>(null);
  const connection = useRef<{ address: Address; option: WalletOption } | null>(null);
  const walletRevision = useRef(0);
  const [demoMode, setDemoMode] = useState(initialMode === "demo");
  const [account, setAccount] = useState<Address>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [rows, setRows] = useState<Payment[]>([]);
  const [cursor, setCursor] = useState(0n);
  const [selected, setSelected] = useState<Payment>();
  const [usualAmount, setUsualAmount] = useState<bigint>();
  const [proof, setProof] = useState<Proof>();
  const [requestProof, setRequestProof] = useState<Proof>();
  const [searchBlock, setSearchBlock] = useState<bigint>();
  const [searchHint, setSearchHint] = useState("");
  const [filter, setFilter] = useState<"All" | "Pending">("All");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [transaction, setTransaction] = useState<Hex>();
  const [confirm, setConfirm] = useState<"settle" | "reject">();
  const running = useRef(false);
  const navigation = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");
  const [light, setLight] = useState(false);
  const [walletBalance, setWalletBalance] = useState<bigint>();
  const [scrolled, setScrolled] = useState(false);
  const isOwner = !demoMode && !!wallet && wallet === snapshot?.owner;
  const isAgent = !demoMode && !!wallet && wallet === snapshot?.agent;
  const showRecordedEvidence = demoMode && recordedEvidence && (!account || account.toLowerCase() === demo.account.toLowerCase());
  const liveAccountStatus = error ? "Live balances and request status are unavailable. You can still inspect the recorded receipts above."
    : "Reading live balances and request status from X Layer.";

  async function run(label: string, action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(label);
    setError("");
    try { await action(); }
    catch (failure) { setError(explanation(failure)); }
    finally { setBusy(""); running.current = false; }
  }

  async function openAccount(address: Address, readOnlyDemo = false, stillActive = () => true) {
    const state = await accountSnapshot(address);
    const list = await payments(address, state.count, state.now);
    if (!stillActive()) return;
    setAccount(address); setSnapshot(state); setCursor(state.count); setRows(list); setDemoMode(readOnlyDemo);
    setSelected(undefined); setRequestProof(undefined); setSearchBlock(undefined); setSearchHint(""); setConfirm(undefined);
    if (!readOnlyDemo || window.location.search) {
      window.history.replaceState(null, "", `?account=${address}${readOnlyDemo ? "" : "&workspace=1"}`);
    }
  }

  useEffect(() => {
    const saved = window.localStorage.getItem("xing-theme");
    if (saved === "light" || saved === "dark" || saved === "system") setTheme(saved);
    setCollapsed(window.localStorage.getItem("xing-sidebar-collapsed") === "true");

    const onScroll = () => setScrolled(window.scrollY > 4);
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (search.current?.open) search.current.close();
        else {
          navigation.current?.close();
          search.current?.showModal();
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const scheme = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => {
      const light = theme === "light" || (theme === "system" && scheme.matches);
      setLight(light);
      document.documentElement.dataset.theme = light ? "light" : "dark";
    };
    update();
    if (theme !== "system") return;
    scheme.addEventListener("change", update);
    return () => scheme.removeEventListener("change", update);
  }, [theme]);

  useEffect(() => {
    setWalletBalance(undefined);
    if (view !== "Account" || setting !== "Account" || !wallet) return;
    let current = true;
    void reader.getBalance({ address: wallet }).then((balance) => {
      if (current) setWalletBalance(balance);
    }).catch(() => {});
    return () => { current = false; };
  }, [wallet, view, setting, transaction]);

  function setThemePreference(next: Theme) {
    setTheme(next);
    window.localStorage.setItem("xing-theme", next);
  }

  function toggleTheme() {
    setThemePreference(light ? "dark" : "light");
  }

  function toggleSidebar() {
    setCollapsed(!collapsed);
    window.localStorage.setItem("xing-sidebar-collapsed", String(!collapsed));
  }

  function navigate(next: View) {
    navigation.current?.close();
    search.current?.close();
    setView(next);
    if ((next === "Overview" || next === "Requests") && demoMode && !account) {
      void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true));
    }
  }

  useEffect(() => {
    const parameters = new URLSearchParams(window.location.search);
    const account = parameters.get("account");
    const tx = parameters.get("tx");
    const workspace = parameters.get("workspace") === "1";
    const knownDemoProof = !!tx && [demo.anomaly, demo.manual, demo.automatic].includes(tx.toLowerCase());
    if (tx && isHash(tx)) {
      setDemoMode(!workspace && knownDemoProof);
      setView("Decision log");
      void run("Reading decision log", async () => setProof(await readProof(tx)));
    } else if (account && isAddress(account, { strict: false })) {
      const readOnlyDemo = !workspace && account.toLowerCase() === demo.account.toLowerCase();
      setDemoMode(readOnlyDemo);
      void run("Reading account", async () => {
        await openAccount(getAddress(account), readOnlyDemo);
        if (workspace) await restoreWorkspace();
      });
    } else if (workspace) {
      setDemoMode(false);
      void run("Opening workspace", restoreWorkspace);
    } else {
      void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true));
    }
  }, []);

  function clearWorkspace() {
    setAccount(undefined); setSnapshot(undefined); setRows([]); setCursor(0n);
    setSelected(undefined); setRequestProof(undefined); setSearchBlock(undefined);
    setSearchHint(""); setConfirm(undefined); setProof(undefined); setTransaction(undefined);
    setFilter("All"); setError("");
  }

  function disconnectWallet() {
    ++walletRevision.current;
    connection.current = null;
    window.sessionStorage.setItem(WALLET_KEY, DISCONNECTED);
    setWallet(undefined); setWalletOption(undefined); setWalletHasNoAccount(false); setWalletMenu(false);
    clearWorkspace();
    setDemoMode(false);
    window.history.replaceState(null, "", "?workspace=1");
    navigate("Requests");
    window.requestAnimationFrame(() => walletButton.current?.focus());
  }

  async function restoreWorkspace() {
    const preferred = window.sessionStorage.getItem(WALLET_KEY);
    if (preferred === DISCONNECTED) return;
    let active: Address | undefined;
    let option: WalletOption | undefined;
    try {
      const choices = await discoverWallets();
      option = preferred ? choices.find((item) => item.id === preferred) : choices.length === 1 ? choices[0] : undefined;
      if (!option) return;
      [active] = await option.provider.request({ method: "eth_accounts" });
    } catch {
      return;
    }
    if (active && option) await loadWallet(getAddress(active), option);
  }

  async function loadWallet(active: Address, option: WalletOption) {
    const previous = connection.current;
    const changed = previous && (previous.address !== active || previous.option.id !== option.id);
    const revision = ++walletRevision.current;
    const stillActive = () => revision === walletRevision.current;
    connection.current = { address: active, option };
    window.sessionStorage.setItem(WALLET_KEY, option.id);
    setWallet(active); setWalletOption(option); setWalletHasNoAccount(false);
    if (changed && !demoMode && account && (active === snapshot?.owner || active === snapshot?.agent)) {
      await openAccount(account, false, stillActive);
      return;
    }
    if (changed || demoMode) {
      clearWorkspace();
      setDemoMode(false);
      window.history.replaceState(null, "", "?workspace=1");
    }
    const registered = await reader.readContract({ address: factory, abi: factoryAbi, functionName: "accounts", args: [active] });
    if (!stillActive()) return;
    if (registered !== zeroAddress) {
      await openAccount(getAddress(registered), false, stillActive);
      if (stillActive()) navigate("Overview");
    } else {
      setWalletHasNoAccount(true);
      if (changed || demoMode) navigate("Account");
    }
  }

  async function switchWalletAccount() {
    if (!walletOption) return;
    setWalletMenu(false);
    try {
      await walletOption.provider.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] });
    } catch (failure) {
      if ((failure as { code?: number }).code === 4001) return;
      throw new Error("Switch the active account in your wallet extension. Xing will follow the wallet’s account change.");
    }
    const [active] = await walletOption.provider.request({ method: "eth_accounts" });
    if (active && connection.current?.address !== getAddress(active)) await loadWallet(getAddress(active), walletOption);
  }

  useEffect(() => {
    const provider = walletOption?.provider;
    if (!walletOption || !provider?.on) return;
    const changed = (accounts: unknown) => {
      if (!Array.isArray(accounts) || typeof accounts[0] !== "string" || !isAddress(accounts[0], { strict: false })) {
        disconnectWallet();
        return;
      }
      const active = getAddress(accounts[0]);
      if (connection.current?.address === active) return;
      void loadWallet(active, walletOption).catch((error) => setError(explanation(error)));
    };
    provider.on("accountsChanged", changed);
    provider.on("disconnect", disconnectWallet);
    return () => {
      provider.removeListener?.("accountsChanged", changed);
      provider.removeListener?.("disconnect", disconnectWallet);
    };
  }, [walletOption]);

  useEffect(() => {
    setUsualAmount(undefined);
    if (!account || !selected || selected.status !== 2 || !snapshot) return;
    let active = true;
    void reader.readContract({
      address: account, abi: accountAbi, functionName: "typicalAmount", args: [selected.payee], blockNumber: snapshot.block,
    }).then((value) => { if (active) setUsualAmount(value); }).catch(() => {});
    return () => { active = false; };
  }, [account, selected, snapshot]);

  async function switchPage(next: bigint) {
    if (!account || !snapshot) return;
    const list = await payments(account, next, snapshot.now);
    setRows(list); setCursor(next); setSelected(undefined); setRequestProof(undefined);
    setSearchBlock(undefined); setSearchHint(""); setConfirm(undefined);
  }

  async function findDecision(row: Payment, from?: bigint) {
    if (!account || !snapshot) return;
    const recorded = demoMode ? demo.requestTransactions[String(row.id)] : undefined;
    const found = recorded && isHash(recorded)
      ? { hash: recorded, previous: undefined, floor: 0n }
      : await findRequest(account, row.id, from ?? snapshot.block);
    if (found.hash) {
      const result = await readProof(found.hash);
      setRequestProof(result);
      setSearchHint(""); setSearchBlock(undefined);
    } else {
      setSearchBlock(found.previous);
      setSearchHint(`No receipt in the searched blocks, down to ${String(found.floor)}.`);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, label: string, action: (form: FormData) => Promise<void>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(label, () => action(data));
  }

  async function send(to: Address, data: Hex) {
    const active = connection.current;
    if (demoMode || !wallet || !active || active.address !== wallet) {
      throw new Error("Open your workspace and connect the authorized wallet.");
    }
    const hash = await write(to, data, wallet, active.option.provider);
    setTransaction(hash);
    return hash;
  }

  async function create(form: FormData) {
    if (!wallet) throw new Error("Connect the owner wallet first.");
    const agent = addressOf(String(form.get("agent")));
    const deposit = amount(String(form.get("deposit")));
    const single = amount(String(form.get("single")));
    const daily = amount(String(form.get("daily")));
    const autoPay = amount(String(form.get("autoPay")));
    if (agent === wallet || single === 0n || daily < single || autoPay > single) {
      throw new Error("Use a separate agent address and limits where automatic ≤ per payment ≤ daily.");
    }
    if (deposit > 0n) {
      const balance = await reader.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [wallet] });
      if (balance < deposit) throw new Error("Your owner wallet has less USDT0 than this deposit.");
      const allowance = await reader.readContract({ address: token, abi: tokenAbi, functionName: "allowance", args: [wallet, factory] });
      if (allowance < deposit) {
        if (allowance !== 0n) await send(token, encodeFunctionData({ abi: tokenAbi, functionName: "approve", args: [factory, 0n] }));
        await send(token, encodeFunctionData({ abi: tokenAbi, functionName: "approve", args: [factory, deposit] }));
      }
    }
    await send(factory, encodeFunctionData({ abi: factoryAbi, functionName: "create",
      args: [agent, { single, daily, autoPay, expiry: 3600n, duplicateWindow: 3600n }, [], deposit] }));
    const address = await reader.readContract({ address: factory, abi: factoryAbi, functionName: "accounts", args: [wallet] });
    await openAccount(address); setView("Overview");
  }

  const visible = rows.filter((row) => filter === "All" || row.status === 2);
  const statusTone = (status: number) => status === 2 ? "warn" : status === 3 ? "good" : status === 1 || status === 4 ? "bad" : "neutral";
  function sidebarContent(mobile: boolean) {
    return <>
      <div className="sidebar-top">
        <a href="/" className="brand" aria-label="Xing home"><span className="brand-mark" aria-hidden="true" /><span className="sidebar-label">Xing</span></a>
        <button type="button" className="icon-button sidebar-toggle" aria-label={mobile ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={mobile ? () => navigation.current?.close() : toggleSidebar}><Icon name={mobile ? "close" : "sidebar"} /></button>
      </div>
      <nav className="sidebar-nav" aria-label="Console">
        <button title="Search" onClick={() => { setError(""); navigation.current?.close(); search.current?.showModal(); }}>
          <Icon name="search" /><span className="sidebar-label">Search</span><kbd>⌘ K</kbd>
        </button>
        {views.map((name) => <button title={name} key={name} aria-current={view === name ? "page" : undefined}
          onClick={() => navigate(name)}><Icon name={name} /><span className="sidebar-label">{name}</span>
          {name === "Requests" && snapshot && <small className="sidebar-label">{String(snapshot.count)}</small>}</button>)}
      </nav>
      <div className="sidebar-section">
        <span className="sidebar-label">Payment accounts</span>
        <button className="sidebar-account" title="Xing payments" onClick={() => navigate("Overview")}>
          <span className="identity-mark" aria-hidden="true" /><strong className="sidebar-label">Xing payments</strong>
          <small className="sidebar-label">USDT0</small>
        </button>
      </div>
      <div className="sidebar-footer">
        <div className="processor-link"><Icon name="shield" /><div className="sidebar-label"><strong>TapeOut processor</strong><Link type="address" value={deployment.processor} /></div></div>
        <button type="button" className="icon-button" title={light ? "Switch to dark theme" : "Switch to light theme"}
          aria-label={light ? "Switch to dark theme" : "Switch to light theme"} onClick={toggleTheme}><Icon name="theme" /></button>
      </div>
    </>;
  }

  return <div className="shell" data-collapsed={collapsed}>
    {walletMenu && <WalletDialog demoDashboardHref={`/app?account=${demo.account}`} onClose={() => setWalletMenu(false)} onConnect={(address, option) => loadWallet(getAddress(address), option)}
      connection={wallet ? { address: wallet, option: walletOption } : undefined}
      accountActions={<div className="wallet-dialog-actions">
        <button type="button" className="secondary" onClick={() => void run("Switching wallet account", switchWalletAccount)}>Switch account</button>
        <button type="button" className="quiet" onClick={disconnectWallet}>Disconnect</button>
      </div>} />}
    <aside className="sidebar desktop-sidebar" aria-label="App navigation">{sidebarContent(false)}</aside>
    <dialog className="sidebar mobile-sidebar" ref={navigation} aria-label="App navigation"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="sidebar-drawer">{sidebarContent(true)}</div>
    </dialog>
    <dialog className="search-dialog" ref={search} aria-labelledby="search-title"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="search-body">
        <div className="split"><h2 id="search-title">Search Xing</h2>
          <button type="button" className="icon-button" aria-label="Close search" onClick={() => search.current?.close()}><Icon name="close" /></button></div>
        <form className="inline-form" onSubmit={(event) => submit(event, "Searching on X Layer", async (form) => {
          const query = String(form.get("query")).trim();
          if (isHash(query)) {
            const result = await readProof(query);
            setProof(result);
            window.history.replaceState(null, "", `?tx=${query}`);
            navigate("Decision log");
          } else {
            await openAccount(addressOf(query));
            navigate("Overview");
          }
        })}>
          <Field name="query" label="Account address or transaction hash" placeholder="0x…" />
          <button className="primary" disabled={!!busy}>Open</button>
        </form>
        {busy && <p className="notice" role="status">{busy}…</p>}
        {error && <p className="notice danger" role="alert">{error}</p>}
      </div>
    </dialog>

    <main className="frame">
      <header className="topbar" data-scrolled={scrolled}>
        <button type="button" className="icon-button menu-toggle" aria-label="Open navigation" onClick={() => navigation.current?.showModal()}><Icon name="menu" /></button>
        <span className="breadcrumb"><span>Accounts</span><span aria-hidden="true">/</span>{view === "Overview" ? "Xing payments" : view}</span>
        <div className="top-actions"><Badge tone="good"><i />X Layer <span className="wide">mainnet</span></Badge>
          {demoMode && <span className="demo-balance-note">Small demo balances</span>}
          <button type="button" className="icon-button top-search" aria-label="Search Xing" onClick={() => { setError(""); search.current?.showModal(); }}><Icon name="search" /></button>
          {demoMode ? <a className="wallet" href="/app"><Icon name="wallet" />My workspace</a>
            : <button type="button" ref={walletButton} className="wallet" disabled={!!busy} aria-haspopup="dialog"
                aria-expanded={walletMenu} onClick={() => setWalletMenu(true)}>
                {wallet ? <WalletIcon option={walletOption} /> : <Icon name="wallet" />}{wallet ? short(wallet) : "Connect wallet"}
              </button>}</div>
      </header>
      {view === "Overview" && <section className="account-masthead" aria-labelledby="account-title">
        <div className="identity-wrap">
          <div className="identity-avatar" aria-hidden="true"><span className="identity-mark" /></div>
          <div className="identity">
            <div className="identity-title"><h1 id="account-title">Xing payments</h1><span>USDT0</span></div>
            <div className="identity-actions">
              {demoMode ? <a className="primary" href={`?tx=${demo.anomaly}`}><Icon name="Decision log" />Replay trust reset</a>
                : <button className="primary" onClick={() => setView("Account")}>
                  <Icon name="Account" />{account ? "Manage account" : "Create account"}
                </button>}
              <Link type="address" value={deployment.factory}>View factory</Link>
            </div>
            <p>Review agent payment requests and verify the exact recipient and amount on X Layer.</p>
            <div className="identity-status">
              <Badge tone={snapshot?.frozen ? "bad" : account ? "good" : "neutral"}>
                <i />{demoMode ? "Read-only mainnet demo" : snapshot?.frozen ? "Frozen" : account ? "Account active" : "Account setup"}
              </Badge>
              <span><Icon name="shield" />{demoMode ? "Small demo balances · No wallet required" : "Owner-controlled funds"}</span>
            </div>
          </div>
        </div>
      </section>}
      <div className={`workspace${view === "Account" ? " set-page" : ""}`}>
        {view !== "Overview" && view !== "Account" && <div className="chead">
          <div className="chead-id"><span className="identity-mark" aria-hidden="true" /><div>
            <div className="name"><h1>{view === "Requests" ? "Payment requests" : "Decision log"}</h1></div>
            <p className="covenant-note">{view === "Requests" ? "Review the agent’s requests and see which payments went through." : "Inspect the rules that ran and replay their results on X Layer."}</p>
          </div></div>
          {view === "Requests" && snapshot && account && <button className="secondary" disabled={!!busy}
            onClick={() => void run("Refreshing requests", () => openAccount(account, demoMode))}>Refresh requests</button>}
        </div>}
        {view === "Account" ? <>
          <header className="set-head">
            <h1 className="h-page">Settings</h1>
            <p className="covenant-note">Your wallet, Xing account, and payment permissions.</p>
          </header>
          <nav className="worktabs set-tabs" aria-label="Settings">
            {settings.map((tab) => <span className="set-tab" key={tab}>
              {tab === "Payee book" && <span className="set-sep" aria-hidden="true" />}
              <button aria-current={setting === tab ? "page" : undefined} onClick={() => setSetting(tab)}>
                <Icon name={tab === "Funds" ? "wallet" : tab === "Agent" ? "Requests" : tab === "Account" ? "Account" : "shield"} />{tab}
              </button>
            </span>)}
          </nav>
        </> : <nav className="worktabs" aria-label="Xing account pages">
          {views.map((tab) => <button key={tab} aria-current={view === tab ? "page" : undefined} onClick={() => navigate(tab)}>
            <Icon name={tab} />{tab}
          </button>)}
        </nav>}

        {showRecordedEvidence && <RecordedAccountEvidence evidence={recordedEvidence} demo={demo} />}
        {!demoMode && !account && walletHasNoAccount && <Panel title="No Xing account for this wallet">
          <div className="account-evidence">
            <p>Your wallet is connected. You can explore the existing demo account and its payment history, or set up an account for this wallet.</p>
            <div className="actions">
              <a className="primary" href={`/app?account=${demo.account}`}>Open demo dashboard <span aria-hidden="true">→</span></a>
              <a className="secondary" href="/app?demo=1">Start public walkthrough</a>
              {view !== "Account" && <button className="secondary" onClick={() => { setSetting("Account"); navigate("Account"); }}>Set up my account</button>}
            </div>
          </div>
        </Panel>}
        {busy && !(showRecordedEvidence && !snapshot) && <p className="notice" role="status">{busy}…</p>}
        {error && !(showRecordedEvidence && !snapshot) && <p className="notice danger" role="alert">{error}</p>}
        {transaction && <p className="notice split" role="status"><strong>Transaction confirmed on X Layer</strong> <Link type="tx" value={transaction}>View transaction</Link></p>}

        {view === "Overview" && (snapshot && account ? <Overview account={account} agent={snapshot.agent}
          balance={snapshot.balance} count={snapshot.count} daily={snapshot.limits[1]} spentToday={snapshot.spentToday}
          perPayment={snapshot.limits[0]} automatic={snapshot.limits[2]} requests={rows}
          circuitCount={deployment.circuits.length} accountLink={<Link type="address" value={account} />}
          agentLink={<Link type="address" value={snapshot.agent} />}
          registryLink={<Link type="address" value={deployment.registry}>Circuit registry</Link>}
          onRequests={() => navigate("Requests")}
          beforeGrid={<div className={`strip ${snapshot.frozen ? "bad" : "good"}`}>
            <span className="strip-ic"><Icon name="shield" /></span>
            <div className="strip-txt"><b>{snapshot.frozen ? "Payments are frozen" : demoMode ? `Rules verified · ${demo.replayed} circuit evaluations matched` : "Rules armed · TapeOut screening active"}</b>
              <span>{snapshot.frozen ? "The owner can unfreeze the account to resume settlement." : demoMode
                ? "Mainnet requests, settlements, and replayable decisions."
                : "Requests are screened on chain before they can be settled."}</span></div>
            {demoMode && <div className="actions"><a className="secondary" href={`?tx=${demo.manual}`}>Manual settlement</a>
              <a className="primary" href={`?tx=${demo.automatic}`}>Mandate auto-pay</a></div>}
          </div>}
        /> : showRecordedEvidence ? <Panel title="Live account data">
          <div className="account-evidence">
            <p role={error ? "alert" : "status"}>{liveAccountStatus}</p>
            {error && <button className="secondary" disabled={!!busy} onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>Retry live account</button>}
          </div>
        </Panel> : <Panel title={demoMode ? "Mainnet account" : "Set up your Xing account"}>
          <div className="empty"><span className="empty-icon"><Icon name="Account" /></span>
            <strong>{demoMode ? "Live account data" : "Open a Xing account"}</strong>
            <p>{demoMode ? busy ? "Reading the account from X Layer." : "Live account data is unavailable. Recorded evidence is still available."
              : "Connect the owner wallet or open an existing account by its public address."}</p>
            {demoMode && !busy && <div className="actions"><a className="secondary" href="/app?demo=1">Open recorded evidence</a><button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>Retry live account</button></div>}
            {!demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
              <Field name="account" label="Xing account address" placeholder="0x…" /><button className="secondary" disabled={!!busy}>Open</button>
            </form>}
            {!demoMode && !walletHasNoAccount && <a className="secondary" href={`/app?account=${demo.account}`}>Open demo dashboard <span aria-hidden="true">→</span></a>}
          </div>
        </Panel>)}

        {view === "Requests" && <>
          <div className="request-ledger">
            <Panel title="Payment requests" aside={snapshot ? <div className="seg" aria-label="Filter requests">
              <button aria-pressed={filter === "All"} onClick={() => setFilter("All")}>All</button>
              <button aria-pressed={filter === "Pending"} onClick={() => setFilter("Pending")}>Pending review</button>
            </div> : null}>
              {snapshot && snapshot.count > 0n ? <>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th scope="col">Request</th><th scope="col">Recipient</th><th scope="col">Status</th><th className="r" scope="col">Amount</th></tr></thead>
                  <tbody>{visible.map((row) => <tr key={String(row.id)} data-selected={selected?.id === row.id}>
                    <td><button className="tlink" aria-pressed={selected?.id === row.id} onClick={() => {
                      setSelected(row); setRequestProof(undefined); setSearchBlock(undefined); setSearchHint(""); setConfirm(undefined);
                      window.requestAnimationFrame(() => document.getElementById("request-details")?.scrollIntoView({ block: "nearest" }));
                    }}>#{String(row.id)} <span aria-hidden="true">›</span></button></td>
                    <td className="mono" title={row.payee}>{short(row.payee)}</td>
                    <td><Badge tone={statusTone(row.status)}>{statuses[row.status]}</Badge></td>
                    <td className="r mono">{money(row.amount)} <span className="muted">USDT0</span></td>
                  </tr>)}</tbody>
                </table></div>
                {!visible.length && <p className="empty">No pending requests on this page.</p>}
                {snapshot.count > 8n && <div className="card-foot">
                  <button className="quiet" disabled={!!busy || cursor === snapshot.count} onClick={() => void run("Loading newer requests", () => switchPage(cursor + 8n))}>Newer</button>
                  <button className="quiet" disabled={!!busy || cursor <= 8n} onClick={() => void run("Loading older requests", () => switchPage(cursor - 8n))}>Older</button>
                </div>}
              </> : <div className="empty"><span className="empty-icon"><Icon name="Requests" /></span><strong>{snapshot ? "No requests yet" : demoMode ? "Live requests" : "Open a Xing account"}</strong>
                <p>{snapshot ? "Requests from the authorized agent will appear here." : showRecordedEvidence ? liveAccountStatus : demoMode ? busy ? "Loading the demo account on X Layer." : "Live account data is unavailable. Recorded evidence is still available." : "Connect the owner wallet or enter a public account address to view its queue."}</p>
                {!snapshot && demoMode && !busy && <div className="actions"><a className="secondary" href="/app?demo=1">Open recorded evidence</a><button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>Retry live account</button></div>}
                {!snapshot && !demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
                  <Field name="account" label="Xing account address" placeholder="0x…" /><button className="secondary" disabled={!!busy}>Open</button></form>}
              </div>}
            </Panel>
            {selected && <Panel title={`Request #${String(selected.id)}`} aside={<Badge tone={statusTone(selected.status)}>{statuses[selected.status]}</Badge>}>
              {selected ? <div className="detail" id="request-details"><p className="payment-amount">{money(selected.amount)} <small>USDT0</small></p>
                <dl className="kv"><dt>Recipient</dt><dd className="mono" title={selected.payee}>{short(selected.payee)}</dd><dt>Expires</dt><dd>{new Date(Number(selected.expiry) * 1000).toLocaleString()}</dd></dl>
                {selected.status === 2 && <div className="notice">
                  {usualAmount === undefined ? "Typical amount unavailable or still loading." : usualAmount === 0n
                    ? "No typical amount is configured for this payee."
                    : `Current typical amount: ${money(usualAmount)} USDT0. This request: ${money(selected.amount)} USDT0.`}
                  <p className="muted">The screening receipt shows which rules ran at submission, including any duplicate flag.</p>
                </div>}
                {selected.status === 2 && isOwner && !snapshot?.frozen && <div className="actions">
                  <button className="primary" disabled={!!busy} onClick={() => setConfirm("settle")}>Approve and settle</button>
                  <button className="secondary" disabled={!!busy} onClick={() => setConfirm("reject")}>Reject</button>
                </div>}
                {confirm && <div className="confirm" role="group" aria-label="Confirm payment decision"><p>{confirm === "settle" ? `Send ${money(selected.amount)} USDT0 to this recipient?` : "Reject this request on X Layer?"}</p>
                  {confirm === "settle" && <p className="mono">{selected.payee}</p>}
                  <div className="actions"><button className="primary" disabled={!!busy} onClick={() => account && void run("Confirm in wallet", async () => {
                    const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: confirm, args: [selected.id] }));
                    await openAccount(account);
                    if (confirm === "settle") { setProof(await readProof(hash)); setView("Decision log"); }
                  })}>Confirm</button><button className="quiet" onClick={() => setConfirm(undefined)}>Cancel</button></div></div>}
                {!requestProof && <p className="muted">Open the original screening receipt to see the rules and plain-language reason for this request.</p>}
                <div className="actions"><button className="secondary" disabled={!!busy}
                  onClick={() => void run("Finding request receipt", () => findDecision(selected, searchBlock))}>{searchBlock !== undefined ? "Search earlier blocks" : "View screening reason and evidence"}</button></div>
                {searchHint && <p className="muted">{searchHint}</p>}
                {requestProof && <ProofView key={requestProof.hash} proof={requestProof} onlyId={selected.id} />}
              </div> : <div className="empty"><span className="empty-icon"><Icon name="shield" /></span><strong>Select a request</strong>
                <p>The exact recipient, amount, and circuit decisions will appear here.</p></div>}
            </Panel>}
          </div>
        </>}

        {view === "Decision log" && <div className="columns">
          <Panel title="Transaction decisions"><form className="form" onSubmit={(event) => submit(event, "Reading decision log", async (form) => {
            const hash = String(form.get("hash")).trim();
            if (!isHash(hash)) throw new Error("Enter a complete transaction hash.");
            setProof(undefined); setProof(await readProof(hash));
            window.history.replaceState(null, "", `?tx=${hash}`);
          })}><Field name="hash" label="Transaction hash" placeholder="0x…" /><button className="primary" disabled={!!busy}>Inspect transaction</button></form>
            {proof ? <ProofView key={proof.hash} proof={proof} /> : <div className="empty">Paste a request or settlement transaction to view its proof.</div>}
          </Panel>
          <Panel title="Published circuits" aside={<Badge tone="good">Mainnet</Badge>}><div className="registry">
            {deployment.circuits.map((circuit, index) => <div key={circuit.id}><span>{names[index]}</span><Link type="tx" value={circuit.transactionHash}>#{circuit.id}</Link></div>)}
          </div></Panel>
        </div>}

        {view === "Account" && <div className="set-body" key={setting}>
          {setting === "Account" && <>
            <SettingsSection id="settings-wallet" title="Wallet" description="The wallet you use to authorize transactions in Xing.">
              {wallet && !demoMode ? <div className="set-card set-wallet">
                <div className="set-wallet-id"><WalletIcon option={walletOption} />
                  <div><Link type="address" value={wallet}><span className="mono">{wallet}</span></Link>
                    <span className="covenant-note">Connected with {walletOption?.name ?? "a browser wallet"}</span></div>
                </div>
                <div className="set-wallet-bal"><span className="covenant-label">X Layer balance</span>
                  <span>{walletBalance === undefined ? "—" : `${formatEther(walletBalance)} OKB`}</span></div>
                <div className="row wrap-ok set-wallet-actions">
                  <a className="secondary" href={`${explorer}/address/${wallet}`} target="_blank" rel="noreferrer">View on OKLink <Icon name="arrow" /></a>
                  <button className="secondary" disabled={!!busy} onClick={() => void run("Switching wallet account", switchWalletAccount)}>Switch account</button>
                  <button className="quiet" disabled={!!busy} onClick={disconnectWallet}>Disconnect</button>
                </div>
              </div> : <div className="set-card set-empty">
                <span className="icon-tile"><Icon name="wallet" /></span>
                <div><p className="h-card">{demoMode ? "Read-only demo" : "No wallet connected"}</p>
                  <p className="covenant-note">{demoMode ? "You can inspect the demo account without signing in." : "Connect a browser wallet to create or manage a Xing account."}</p></div>
                {demoMode ? <a className="secondary" href="/app">My workspace</a>
                  : <button className="primary" disabled={!!busy} onClick={() => setWalletMenu(true)}><Icon name="wallet" />Connect</button>}
              </div>}
            </SettingsSection>

            <SettingsSection id="settings-account" title="Xing account" description="The contract that holds USDT0 and screens payment requests.">
              {account && snapshot ? <div className="set-card set-rows">
                <SettingsRow title="Account" description="Registered on X Layer mainnet."><Link type="address" value={account} /></SettingsRow>
                <SettingsRow title="Owner" description="Authorizes settlement, withdrawals, and policy changes."><Link type="address" value={snapshot.owner} /></SettingsRow>
                <SettingsRow title="Request-only agent"><Link type="address" value={snapshot.agent} /></SettingsRow>
                <SettingsRow title="Payment status" description={snapshot.frozen ? "Settlement is paused." : "The account can screen requests and settle eligible payments."}>
                  <div className="actions"><Badge tone={snapshot.frozen ? "bad" : "good"}>{snapshot.frozen ? "Frozen" : "Active"}</Badge>
                    {isOwner && <button className="secondary" disabled={!!busy} onClick={() => void run("Confirm account status in wallet", async () => {
                      await send(account, encodeFunctionData({ abi: accountAbi, functionName: snapshot.frozen ? "unfreeze" : "freeze" }));
                      await openAccount(account);
                    })}>{snapshot.frozen ? "Unfreeze account" : "Freeze account"}</button>}</div>
                </SettingsRow>
              </div> : demoMode ? <div className="set-card covenant-note">Open the mainnet demo to load its account details.</div>
                : <form className="set-card" onSubmit={(event) => submit(event, "Create account in wallet", create)}>
                  <Field name="agent" label="Request-only agent address" placeholder="0x…" />
                  <div className="field-grid"><Field name="deposit" label="Initial deposit (USDT0)" defaultValue="0" numeric />
                    <Field name="single" label="Per-payment limit (USDT0)" defaultValue="1" numeric />
                    <Field name="daily" label="Daily limit (USDT0)" defaultValue="5" numeric />
                    <Field name="autoPay" label="Automatic limit (USDT0)" defaultValue="0" numeric /></div>
                  <p className="covenant-note">The contract fixes these limits at creation. A nonzero deposit may require a separate token approval.</p>
                  <button className="primary" disabled={!wallet || !!busy}>Create Xing account</button>
                </form>}
            </SettingsSection>

            <SettingsSection id="settings-preferences" title="Preferences" description="Kept in this browser only.">
              <div className="set-card set-rows"><SettingsRow title="Theme" description="Light, dark, or follow your system.">
                <div className="seg" aria-label="Theme">{themes.map((option) => <button key={option} aria-pressed={theme === option}
                  onClick={() => setThemePreference(option)}>{option[0].toUpperCase() + option.slice(1)}</button>)}</div>
              </SettingsRow></div>
            </SettingsSection>
          </>}

          {setting === "Funds" && <SettingsSection id="settings-funds" title="Funds" description="View your Xing balance and move USDT0 between the account and its owner wallet.">
            <div className="set-card set-rows">
              <SettingsRow title="Account balance" description="USDT0 held by the Xing contract."><span className="mono">{snapshot ? money(snapshot.balance) : "—"} USDT0</span></SettingsRow>
              <SettingsRow title="Daily limit"><span className="mono">{snapshot ? money(snapshot.limits[1]) : "—"} USDT0</span></SettingsRow>
            </div>
            {account && isOwner ? <form className="set-card" onSubmit={(event) => submit(event, "Confirm USDT0 transfer in wallet", async (form) => {
              const value = amount(String(form.get("amount")));
              if (value === 0n) throw new Error("Enter an amount above zero.");
              const withdraw = form.get("direction") === "withdraw";
              if (withdraw && snapshot && value > snapshot.balance) throw new Error("The withdrawal exceeds the Xing balance.");
              await send(withdraw ? account : token, withdraw
                ? encodeFunctionData({ abi: accountAbi, functionName: "withdraw", args: [value] })
                : encodeFunctionData({ abi: tokenAbi, functionName: "transfer", args: [account, value] }));
              await openAccount(account);
            })}><h3 className="h-card">Move funds</h3><div className="field-grid"><label className="field"><span>Action</span>
                <select name="direction"><option value="deposit">Deposit to Xing</option><option value="withdraw">Withdraw to owner</option></select></label>
              <Field name="amount" label="Amount (USDT0)" numeric /></div><p className="covenant-note">Review the token amount and destination in your wallet. The confirmed transaction will appear above.</p>
              <button className="primary" disabled={!!busy}>Continue in wallet</button></form>
              : <p className="covenant-note">{demoMode ? "This demo is read-only." : "Connect the account owner to move funds."}</p>}
          </SettingsSection>}

          {setting === "Payee book" && <SettingsSection id="settings-payees" title="Payee book" description="Set recipient status and the amounts used to screen future requests.">
            {account && isOwner ? <form className="set-card" onSubmit={(event) => submit(event, "Confirm payee update in wallet", async (form) => {
              const payee = addressOf(String(form.get("payee")));
              const status = Number(form.get("status"));
              const risk = status === 2 ? [amount(String(form.get("typical"))), amount(String(form.get("cap")))] as const : undefined;
              await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setPayee", args: [payee, status] }));
              if (risk) await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setRisk", args: [payee, ...risk] }));
            })}><Field name="payee" label="Recipient address" placeholder="0x…" />
              <label className="field"><span>Payee status</span><select name="status"><option value="2">Saved</option><option value="1">Cooling off</option><option value="3">Blocked</option><option value="0">Remove</option></select></label>
              <div className="field-grid"><Field name="typical" label="Typical amount (USDT0)" defaultValue="0" numeric />
                <Field name="cap" label="Trust cap (USDT0)" defaultValue="0" numeric /></div>
              <small className="muted">Saving a payee asks for a second confirmation to set its risk limits.</small>
              <button className="primary" disabled={!!busy}>Update payee</button></form>
              : <div className="set-card covenant-note">Only the account owner can update the payee book.</div>}
          </SettingsSection>}

          {setting === "Mandates" && <SettingsSection id="settings-mandates" title="Mandates" description="Authorize automatic payments to a saved recipient within a capped budget.">
            {account && isOwner ? <form className="set-card" onSubmit={(event) => submit(event, "Confirm mandate in wallet", async (form) => {
              const payee = addressOf(String(form.get("payee")));
              if (form.get("action") === "revoke") {
                await send(account, encodeFunctionData({ abi: accountAbi, functionName: "revokeMandate", args: [payee] }));
                return;
              }
              const cap = amount(String(form.get("cap")));
              const budget = amount(String(form.get("budget")));
              if (cap <= 0n || budget < cap) throw new Error("Set a positive per-payment cap and a total budget at least as large as the cap.");
              const expiry = (await reader.getBlock({ blockTag: "latest" })).timestamp + 86400n;
              await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setMandate",
                args: [payee, cap, budget, expiry] }));
            })}><Field name="payee" label="Saved recipient address" placeholder="0x…" />
              <label className="field"><span>Action</span><select name="action"><option value="set">Set a 24-hour mandate</option><option value="revoke">Revoke mandate</option></select></label>
              <div className="field-grid"><Field name="cap" label="Per-payment cap (USDT0)" defaultValue="0" numeric />
                <Field name="budget" label="Total budget (USDT0)" defaultValue="0" numeric /></div>
              <button className="primary" disabled={!!busy}>Confirm in wallet</button></form>
              : <div className="set-card covenant-note">Only the account owner can create or revoke mandates.</div>}
          </SettingsSection>}

          {setting === "Agent" && <SettingsSection id="settings-agent" title="Agent" description="The designated agent can submit requests for screening.">
            <div className="set-card set-rows"><SettingsRow title="Request-only address">
              {snapshot ? <Link type="address" value={snapshot.agent} /> : <span className="muted">No account selected</span>}
            </SettingsRow></div>
            {account && isAgent && <form className="set-card" onSubmit={(event) => submit(event, "Confirm agent request in wallet", async (form) => {
              const recipient = addressOf(String(form.get("recipient")));
              const reference = String(form.get("reference"));
              const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: "request",
                args: [recipient, amount(String(form.get("amount"))), reference ? keccak256(stringToHex(reference)) : zeroHash, zeroHash] }));
              await openAccount(account); setProof(await readProof(hash)); setView("Decision log");
            })}><h3 className="h-card">Submit a request</h3><Field name="recipient" label="Recipient address" placeholder="0x…" />
              <Field name="amount" label="Amount (USDT0)" numeric /><Field name="reference" label="Invoice reference (hashed on submission)" />
              <button className="primary" disabled={!!busy}>Submit for screening</button></form>}
          </SettingsSection>}
        </div>}
        <footer className="footer"><span>Xing on X Layer</span><Link type="address" value={deployment.registry}>Circuit registry</Link></footer>
      </div>
    </main>
  </div>;
}
