"use client";

import { LanguageSwitch, useLocale } from "./locale";
import type { translator } from "../lib/translations";
import Overview from "./overview";
import { ThemeIcon, ThemeToggle, themes, useTheme } from "./theme";
import WalletDialog, { WalletIcon } from "./wallet-dialog";
import { laterDemoRecords } from "../lib/demo-records";
import { useEffect, useEffectEvent, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BaseError, encodeFunctionData, formatEther, isAddress, isHash, keccak256, stringToHex, zeroHash, type Address, type Hex } from "viem";
import {
  accountAbi, accountSnapshot, amount, deployment, explain, explorer, factory, factoryAbi, findRequest,
  getAddress, money, names, paymentOutcomes, payments, reader, readProof, replay, short, statuses, token,
  tokenAbi, write, zeroAddress, type Payment, type Proof,
} from "../lib/chain";
import { discoverWallets, DISCONNECTED, WALLET_KEY, type WalletOption } from "../lib/wallet";

type View = "Overview" | "Requests" | "Decision log" | "Account";
type Snapshot = Awaited<ReturnType<typeof accountSnapshot>>;
const views: View[] = ["Overview", "Requests", "Decision log", "Account"];
function explanation(error: unknown) {
  const cause = error instanceof BaseError ? error.walk((item) => typeof item === "object" && item !== null && "code" in item) : error;
  const code = typeof cause === "object" && cause !== null && "code" in cause ? String(cause.code) : "";
  if (code === "4001") return "You declined the wallet action. Review it and try again.";
  if (code === "-32002") return "Your wallet already has a request open. Unlock it and respond there.";
  if (code === "4900" || code === "4901") return "Reconnect your wallet and switch to X Layer Mainnet.";
  if (error instanceof BaseError) {
    const message = error.shortMessage;
    if (/insufficient funds|gas required exceeds/i.test(message)) return "This wallet needs more OKB on X Layer to pay the network fee.";
    return "X Layer could not complete this action. Check the network and wallet, then try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
function localizedError(t: ReturnType<typeof translator>, message: string) {
  const submitted = /^Transaction submitted: (0x[0-9a-f]{64})\. Check its status before retrying\.$/i.exec(message);
  if (submitted) return t("Transaction submitted: {0}. Check its status before retrying.", submitted[1]);
  const reverted = /^Transaction reverted: (0x[0-9a-f]{64})$/i.exec(message);
  if (reverted) return t("Transaction reverted: {0}", reverted[1]);
  return t(message);
}
const addressOf = (value: string) => {
  if (!isAddress(value.trim(), { strict: false }) || getAddress(value.trim()) === zeroAddress) {
    throw new Error("Enter a valid public 0x address.");
  }
  return getAddress(value.trim());
};

type IconName = View | "wallet" | "arrow" | "shield" | "menu" | "search" | "close";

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
    search: "M15.5 15.5 20 20 M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0",
    close: "M6 6l12 12 M18 6 6 18",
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

function Field({ name, label, placeholder, defaultValue, numeric, help, optional }: {
  name: string; label: string; placeholder?: string; defaultValue?: string; numeric?: boolean;
  help?: string; optional?: boolean;
}) {
  const hint = useId();
  return <label className="field"><span>{label}</span><input name={name} placeholder={placeholder}
    defaultValue={defaultValue} inputMode={numeric ? "decimal" : "text"} autoComplete="off"
    aria-describedby={help ? hint : undefined} required={!optional} />
    {help && <small className="muted" id={hint}>{help}</small>}</label>;
}

function latchValue(t: ReturnType<typeof translator>, slot: number, value?: Hex) {
  if (!value || value === "0x") return t("Unavailable");
  const state = Number(value);
  if (slot === 7) return t("Trust tier {0}", state);
  if (slot === 6) return state === 3 ? t("Window counter at its limit (3)") : t("Window counter at {0}", state);
  if (slot === 8) return state ? t("Remembers a blocked request") : t("No block remembered");
  return t("State {0}", state);
}

export function ProofView({ proof, onlyId, highlightReplay = false, publicReceipt = false }: {
  proof: Proof; onlyId?: bigint; highlightReplay?: boolean; publicReceipt?: boolean;
}) {
  const { t } = useLocale();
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
      setResult({ text: t("{0} of {1} circuit evaluations matched", matched, decisions.length), tone: matched === decisions.length ? "good" : "bad" });
    } catch (error) {
      setResult({ text: t("Live replay unavailable: {0}", t(explanation(error))), tone: "bad" });
    } finally {
      setBusy(false);
    }
  }
  const recorded = proof.source === "recorded";
  const siteControls = recorded || publicReceipt;
  const controls = <div className={siteControls ? `site-actions recorded-actions${highlightReplay ? " replay-highlight" : ""}` : "actions"}>
    {highlightReplay && <p className="replay-instruction">{t("Start with Replay on TapeOut to check the recorded outcome against the original X Layer block.")}</p>}
    <button className={siteControls ? "site-button site-primary" : "secondary"} disabled={busy || decisions.length === 0} onClick={runReplay}>{busy ? t("Replaying…") : t("Replay on TapeOut")}</button>
    <button className={siteControls ? "site-button site-secondary" : "secondary"} onClick={downloadCsv}>{t("Export CSV")}</button>
    <a className={siteControls ? "site-button site-secondary" : "secondary"} href={`/api/decisions/${proof.hash}`} target="_blank" rel="noreferrer">{t("Decision JSON")}{" "}{siteControls && <span aria-hidden="true">↗</span>}</a>
    {result && <span role="status" className={`text-${result.tone}`}>{result.text}</span>}
  </div>;
  const details = <>
    {decisions.filter((item) => item.slot !== 4).map((item) => {
      const trustReset = item.slot === 7 && item.valid && item.nextState !== undefined
        && Number(item.nextState) === 0 && Number(item.preState) > 0;
      const tone = trustReset ? "trust-reset" : !item.valid || item.output === "0x01" ? "bad" : item.output === "0x02" ? "warn" : "good";
      const status = trustReset ? "Trust reset" : !item.valid ? "Error" : item.output === "0x01" ? "Block" : item.output === "0x02" ? "Manual" : "Clear";
      return <div className="decision-card" key={item.logIndex}>
        <div className="split"><strong>{names[item.slot] ? t(names[item.slot]) : t("Circuit {0}", item.slot)}</strong>
          <Badge tone={tone}>{trustReset && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 2v10m-4-4 4 4 4-4M3 14h10" /></svg>}{t(status)}</Badge></div>
        <p>{trustReset ? t("Trust tier {0} → {1}. Automatic payment eligibility was removed.", Number(item.preState), Number(item.nextState))
          : item.slot === 7 && item.valid ? t("Trust tier moved from {0} to {1}.", Number(item.preState), Number(item.nextState)) : t(explain(item))}</p>
        {item.preState !== "0x" && <p className="muted">{latchValue(t, item.slot, item.preState)} → {latchValue(t, item.slot, item.nextState)}</p>}
        <details className="decision-bytes"><summary>{t("Evidence")}</summary>
          <dl className="bytes"><dt>{t("Input")}</dt><dd>{item.inputs}</dd><dt>{t("Output")}</dt><dd>{item.output}</dd>
            {item.preState !== "0x" && <><dt>{t("Latch before")}</dt><dd>{item.preState}</dd><dt>{t("Latch after")}</dt><dd>{item.nextState ?? t("Unavailable")}</dd></>}
          </dl>
        </details>
      </div>;
    })}
    {match.length > 0 && <div className="decision-card">
      <div className="split"><strong>{t("Match verifier")}</strong><Badge tone={match.every((item) => item.valid && item.output === "0x00") ? "good" : "bad"}>
        {match.every((item) => item.valid && item.output === "0x00") ? t("Match") : t("Mismatch")}</Badge></div>
      <p>{t("Compared {0} slices of the stored recipient and amount.", match.length)}</p>
      <details className="decision-bytes"><summary>{t("Evidence")}</summary><dl className="bytes"><dt>{t("Inputs")}</dt><dd>{match.map((item) => item.inputs).join(" ")}</dd>
        <dt>{t("Outputs")}</dt><dd>{match.map((item) => item.output).join(" ")}</dd></dl></details>
    </div>}
  </>;
  return <div className={siteControls ? "proof recorded-proof" : "proof"}>
    <div className="split proof-meta">
      <Link type="tx" value={proof.hash}>{siteControls ? t("View transaction on OKLink") : undefined}</Link>
      <span className="mono muted">{recorded ? t("Recorded receipt") : t("X Layer receipt")} · {t("Block {0}", proof.block)}</span>
    </div>
    {outcomes.map(({ id, payee, amount, status, reason, rule }) => <div className="proof-outcome" key={String(id)}>
      <div className="split"><strong>{t("Request #{0}", id)}</strong><Badge tone={status === "Paid" ? "good" : status === "Waiting for approval" ? "warn" : "bad"}>{t(status)}</Badge></div>
      <dl><dt>{t("Recipient")}</dt><dd title={payee} className="mono">{short(payee)}</dd>
        <dt>{t("Amount")}</dt><dd>{money(amount)} USDT0</dd>
        <dt>{t("Rule")}</dt><dd>{t(rule)}</dd></dl>
      <p>{t(reason)}</p>
    </div>)}
    {controls}
    {decisions.length > 0 && <details className="recorded-details" open={!highlightReplay}>
      <summary>{t("Rules evaluated · {0} circuit evaluations", decisions.length)}</summary>
      {details}
    </details>}
  </div>;
}

type Setting = "Account" | "Funds" | "Payee book" | "Mandates" | "Agent";
const settings: Setting[] = ["Account", "Funds", "Payee book", "Mandates", "Agent"];

function SettingsSection({ id, title, description, children }: {
  id: string; title: string; description: string; children: ReactNode;
}) {
  return <section className="set-sec" aria-labelledby={id}>
    <div className="set-intro"><h2 className="h-sec" id={id} tabIndex={-1}>{title}</h2><p className="workspace-note">{description}</p></div>
    {children}
  </section>;
}

function SettingsRow({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <div className="set-row"><div><p className="set-row-t">{title}</p>
    {description && <p className="set-row-s">{description}</p>}</div><div className="set-row-c">{children}</div></div>;
}

type Demo = {
  account: string; anomaly: string; manual: string; automatic: string;
  requestTransactions: Record<string, string>;
};

type RecordedEvidence = { title: string; hash: string; decisionCount: number };

function RecordedAccountEvidence({ evidence, demo }: { evidence: RecordedEvidence[]; demo: Demo }) {
  const { t, path } = useLocale();
  return <Panel title={t("Recorded mainnet evidence")} aside={<Badge>{t("Read-only")}</Badge>}>
    <div className="account-evidence">
      <p>{t("Inspect the recorded transactions and replay their circuit decisions. These receipts are available while the live account loads.")}</p>
      <div className="actions">
        <a className="primary" href={path(`/app?tx=${demo.anomaly}`)}>{t("Replay trust reset")}{" "}<span aria-hidden="true">→</span></a>
        <a className="secondary" href={path(`/app?tx=${demo.manual}`)}>{t("View payment receipt")}{" "}<span aria-hidden="true">→</span></a>
        <a className="secondary" href={path("/inbox")}>{t("Verify TapeSend alerts")}{" "}<span aria-hidden="true">→</span></a>
        <a className="secondary" href={path("/app?demo=1")}>{t("Open public walkthrough")}{" "}<span aria-hidden="true">→</span></a>
      </div>
      <details>
        <summary>{t("Browse all {0} recorded transactions", evidence.length)}</summary>
        <ul>{evidence.map(({ title, hash, decisionCount }) => <li key={hash}>
          <a href={path(`/app?tx=${hash}`)}><strong>{t(title)}</strong><span>{t("{0} circuit evaluations", decisionCount)} <span aria-hidden="true">→</span></span></a>
        </li>)}</ul>
      </details>
      <details>
        <summary>{t("More mainnet evidence")}</summary>
        <ul>
          {laterDemoRecords.map(({ title, hash }) => <li key={hash}>
            <a href={`${explorer}/tx/${hash}`}><strong>{t(title)}</strong><span>OKLink ↗</span></a>
          </li>)}
          <li><a href="https://2-2-478.tapekit.org/"><strong>{t("DeWEB replay")}</strong><span>TapeKit ↗</span></a></li>
        </ul>
      </details>
    </div>
  </Panel>;
}

export default function Console({ demo, initialMode, recordedEvidence }: {
  demo: Demo; initialMode: "demo" | "workspace"; recordedEvidence?: RecordedEvidence[];
}) {
  const { t, path, locale } = useLocale();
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
  const { theme, light, setThemePreference } = useTheme();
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
    setWalletBalance(undefined);
    if (view !== "Account" || setting !== "Account" || !wallet) return;
    let current = true;
    void reader.getBalance({ address: wallet }).then((balance) => {
      if (current) setWalletBalance(balance);
    }).catch(() => {});
    return () => { current = false; };
  }, [wallet, view, setting, transaction]);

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

  const onWalletAccountsChanged = useEffectEvent((option: WalletOption, accounts: unknown) => {
    if (connection.current?.option.provider !== option.provider) return;
    if (!Array.isArray(accounts) || typeof accounts[0] !== "string" || !isAddress(accounts[0], { strict: false })) {
      disconnectWallet();
      return;
    }
    const active = getAddress(accounts[0]);
    if (connection.current?.address === active) return;
    void loadWallet(active, option).catch((error) => setError(explanation(error)));
  });

  const onWalletDisconnected = useEffectEvent((option: WalletOption) => {
    if (connection.current?.option.provider === option.provider) disconnectWallet();
  });

  useEffect(() => {
    const provider = walletOption?.provider;
    if (!walletOption || !provider?.on) return;
    const changed = (accounts: unknown) => onWalletAccountsChanged(walletOption, accounts);
    const disconnected = () => onWalletDisconnected(walletOption);
    provider.on("accountsChanged", changed);
    provider.on("disconnect", disconnected);
    return () => {
      provider.removeListener?.("accountsChanged", changed);
      provider.removeListener?.("disconnect", disconnected);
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
      setSearchHint(t("No receipt in the searched blocks, down to {0}.", found.floor));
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
  function openRequest(row: Payment) {
    setSelected(row); setRequestProof(undefined); setSearchBlock(undefined); setSearchHint(""); setConfirm(undefined);
    if (view !== "Requests") {
      setFilter("All");
      navigate("Requests");
    }
    window.requestAnimationFrame(() => {
      const details = document.getElementById("request-details");
      details?.focus({ preventScroll: true });
      details?.scrollIntoView({ block: "nearest" });
    });
  }

  function openSetting(tab: Setting, section: string) {
    setSetting(tab);
    navigate("Account");
    window.requestAnimationFrame(() => {
      const heading = document.getElementById(section);
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    });
  }

  function navigationButtons() {
    return views.map((name) => <button type="button" key={name} aria-current={view === name ? "page" : undefined}
      onClick={() => navigate(name)}>{t(name === "Account" ? "Settings" : name)}</button>);
  }

  return <div className="shell">
    {walletMenu && <WalletDialog demoDashboardHref={`/app?account=${demo.account}`} onClose={() => setWalletMenu(false)} onConnect={(address, option) => loadWallet(getAddress(address), option)}
      connection={wallet ? { address: wallet, option: walletOption } : undefined}
      accountActions={<div className="wallet-dialog-actions">
        <button type="button" className="secondary" onClick={() => void run("Switching wallet account", switchWalletAccount)}>{t("Switch account")}</button>
        <button type="button" className="quiet" onClick={disconnectWallet}>{t("Disconnect")}</button>
      </div>} />}
    <dialog className="sidebar mobile-sidebar" ref={navigation} aria-label={t("App navigation")}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="sidebar-drawer">
        <div className="split"><a href={path("/")} className="brand"><span className="brand-mark" aria-hidden="true" />Xing</a>
          <button type="button" className="icon-button" aria-label={t("Close navigation")} onClick={() => navigation.current?.close()}><Icon name="close" /></button></div>
        <nav className="console-nav" aria-label={t("Workspace navigation")}>{navigationButtons()}</nav>
        <button type="button" className="secondary" onClick={() => { navigation.current?.close(); search.current?.showModal(); }}><Icon name="search" />{t("Search Xing")}</button>
        <button type="button" className="secondary" onClick={() => setThemePreference(light ? "dark" : "light")}><ThemeIcon light={light} />{light ? t("Dark theme") : t("Light theme")}</button>
      </div>
    </dialog>
    <dialog className="search-dialog" ref={search} aria-labelledby="search-title"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="search-body">
        <div className="split"><h2 id="search-title">{t("Search Xing")}</h2>
          <button type="button" className="icon-button" aria-label={t("Close search")} onClick={() => search.current?.close()}><Icon name="close" /></button></div>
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
          <Field name="query" label={t("Account address or transaction hash")} placeholder="0x…" />
          <button className="primary" disabled={!!busy}>{t("Open")}</button>
        </form>
        {busy && <p className="notice" role="status">{t(busy)}…</p>}
        {error && <p className="notice danger" role="alert">{localizedError(t, error)}</p>}
      </div>
    </dialog>

    <main className="frame">
      <header className="topbar" data-scrolled={scrolled}>
        <button type="button" className="icon-button menu-toggle" aria-label={t("Open navigation")} onClick={() => navigation.current?.showModal()}><Icon name="menu" /></button>
        <a href={path("/")} className="brand"><span className="brand-mark" aria-hidden="true" />Xing</a>
        <nav className="console-nav console-nav-desktop" aria-label={t("Workspace navigation")}>{navigationButtons()}</nav>
        <div className="top-actions"><Badge tone="good"><i />X Layer <span className="wide">{t("mainnet")}</span></Badge>
          <button type="button" className="icon-button top-search" aria-label={t("Search Xing")} onClick={() => { setError(""); search.current?.showModal(); }}><Icon name="search" /></button>
          <ThemeToggle className="icon-button console-theme" />
          <LanguageSwitch pathname="/app" />
          {demoMode ? <a className="wallet" href={path("/app")}><Icon name="wallet" />{t("My workspace")}</a>
            : <button type="button" ref={walletButton} className="wallet" disabled={!!busy} aria-haspopup="dialog"
                aria-expanded={walletMenu} onClick={() => setWalletMenu(true)}>
                {wallet ? <WalletIcon option={walletOption} /> : <Icon name="wallet" />}{wallet ? short(wallet) : t("Connect wallet")}
              </button>}</div>
      </header>
      {view === "Overview" && <section className="account-masthead" aria-labelledby="account-title">
        <div className="identity-wrap">
          <div className="identity">
            <div className="identity-title"><h1 id="account-title">{t("Xing payments")}</h1><span>USDT0</span></div>
            <div className="identity-actions">
              {demoMode ? <a className="primary" href={`?tx=${demo.anomaly}`}><Icon name="Decision log" />{t("Replay trust reset")}</a>
                : <button className="primary" onClick={() => openSetting("Account", "settings-account")}>
                  <Icon name="Account" />{account ? t("Manage account") : t("Create account")}
                </button>}
              <Link type="address" value={deployment.factory}>{t("View factory")}</Link>
            </div>
            <p>{t("Review agent payment requests and verify the exact recipient and amount on X Layer.")}</p>
            <div className="identity-status">
              <Badge tone={snapshot?.frozen ? "bad" : account ? "good" : "neutral"}>
                <i />{demoMode ? t("Read-only mainnet demo") : snapshot?.frozen ? t("Frozen") : account ? t("Account active") : t("Account setup")}
              </Badge>
              <span><Icon name="shield" />{demoMode ? t("Small demo balances · No wallet required") : t("Owner-controlled funds")}</span>
            </div>
          </div>
        </div>
      </section>}
      <div className={`workspace${view === "Account" ? " set-page" : ""}`}>
        {view !== "Overview" && view !== "Account" && <div className="chead">
          <div className="chead-id"><div>
            <div className="name"><h1>{view === "Requests" ? t("Payment requests") : t("Decision log")}</h1></div>
            <p className="workspace-note">{view === "Requests" ? t("Review the agent’s requests and see which payments went through.") : t("Inspect the rules that ran and replay their results on X Layer.")}</p>
          </div></div>
          {view === "Requests" && snapshot && account && <button className="secondary" disabled={!!busy}
            onClick={() => void run("Refreshing requests", () => openAccount(account, demoMode))}>{t("Refresh requests")}</button>}
        </div>}
        {view === "Account" ? <>
          <header className="set-head">
            <h1 className="h-page">{t("Settings")}</h1>
            <p className="workspace-note">{t("Your wallet, Xing account, and payment permissions.")}</p>
          </header>
          <nav className="worktabs set-tabs" aria-label={t("Settings")}>
            {settings.map((tab) => <span className="set-tab" key={tab}>
              {tab === "Payee book" && <span className="set-sep" aria-hidden="true" />}
              <button aria-current={setting === tab ? "page" : undefined} onClick={() => setSetting(tab)}>
                <Icon name={tab === "Funds" ? "wallet" : tab === "Agent" ? "Requests" : tab === "Account" ? "Account" : "shield"} />{t(tab)}
              </button>
            </span>)}
          </nav>
        </> : null}

        {showRecordedEvidence && !snapshot && <RecordedAccountEvidence evidence={recordedEvidence} demo={demo} />}
        {!demoMode && !account && walletHasNoAccount && <Panel title={t("No Xing account for this wallet")}>
          <div className="account-evidence">
            <p>{t("Your wallet is connected. You can explore the existing demo account and its payment history, or set up an account for this wallet.")}</p>
            <div className="actions">
              <a className="primary" href={path(`/app?account=${demo.account}`)}>{t("Open demo dashboard")}{" "}<span aria-hidden="true">→</span></a>
              <a className="secondary" href={path("/app?demo=1")}>{t("Start public walkthrough")}</a>
              {view !== "Account" && <button className="secondary" onClick={() => { setSetting("Account"); navigate("Account"); }}>{t("Set up my account")}</button>}
            </div>
          </div>
        </Panel>}
        {busy && !(showRecordedEvidence && !snapshot) && <p className="notice" role="status">{t(busy)}…</p>}
        {error && !(showRecordedEvidence && !snapshot) && <p className="notice danger" role="alert">{localizedError(t, error)}</p>}
        {transaction && <p className="notice split" role="status"><strong>{t("Transaction confirmed on X Layer")}</strong> <Link type="tx" value={transaction}>{t("View transaction")}</Link></p>}

        {!demoMode && (view === "Overview" || view === "Account") && (!snapshot || snapshot.count === 0n || (snapshot.count === 1n && rows.some(row => row.status === 2))) &&
          <Panel title={t("Set up your first agent payment")}>
            <ol className="first-payment-steps">
              <li><button type="button" className="secondary" disabled={!!busy}
                onClick={() => wallet ? openSetting("Account", "settings-account") : setWalletMenu(true)}>
                {account ? t("Manage account") : wallet ? t("Create Xing account") : t("Connect wallet")}</button>
                <p>{t("Connect the owner wallet, then create an account with a separate request-only agent address. Set the automatic limit to 0 for manual approval.")}</p></li>
              <li><button type="button" className="secondary" onClick={() => openSetting("Funds", "settings-funds")}>{t("Funds")}</button>
                <p>{t("Deposit a small test amount of USDT0. The owner and agent both need OKB for network fees.")}</p></li>
              <li><button type="button" className="secondary" onClick={() => openSetting("Payee book", "settings-payees")}>{t("Payee book")}</button>
                <p>{t("Save the intended recipient before you send a request. Check the address against your invoice records.")}</p></li>
              <li><button type="button" className="secondary" onClick={() => openSetting("Agent", "settings-agent")}>{t("Agent")}</button>
                <p>{t("Keep the Xing account open. Switch to its agent wallet, then submit the saved recipient and amount for screening.")}</p></li>
              <li><button type="button" className="secondary" onClick={() => navigate("Requests")}>{t("Requests")}</button>
                <p>{t("Switch back to the owner wallet. Review the recipient and amount, approve or reject, then inspect the receipt.")}</p></li>
            </ol>
          </Panel>}
        {view === "Overview" && (snapshot && account ? <>
          <Overview balance={snapshot.balance} count={snapshot.count} daily={snapshot.limits[1]} spentToday={snapshot.spentToday}
            perPayment={snapshot.limits[0]} automatic={snapshot.limits[2]} requests={rows} isLatestPage={cursor === snapshot.count}
            isOwner={isOwner} frozen={snapshot.frozen} circuitCount={deployment.circuits.length}
            accountLink={<Link type="address" value={account} />} agentLink={<Link type="address" value={snapshot.agent} />}
            registryLink={<Link type="address" value={deployment.registry}>{t("Circuit registry")}</Link>}
            onRequests={() => { setFilter("All"); navigate("Requests"); }} onRequest={openRequest} />
          {showRecordedEvidence && <RecordedAccountEvidence evidence={recordedEvidence} demo={demo} />}
        </> : showRecordedEvidence ? <Panel title={t("Live account data")}>
          <div className="account-evidence">
            <p role={error ? "alert" : "status"}>{t(liveAccountStatus)}</p>
            {error && <button className="secondary" disabled={!!busy} onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>{t("Retry live account")}</button>}
          </div>
        </Panel> : <Panel title={demoMode ? t("Mainnet account") : t("Set up your Xing account")}>
          <div className="empty"><span className="empty-icon"><Icon name="Account" /></span>
            <strong>{demoMode ? t("Live account data") : t("Open a Xing account")}</strong>
            <p>{demoMode ? busy ? t("Reading the account from X Layer.") : t("Live account data is unavailable. Recorded evidence is still available.")
              : t("Connect the owner wallet or open an existing account by its public address.")}</p>
            {demoMode && !busy && <div className="actions"><a className="secondary" href={path("/app?demo=1")}>{t("Open recorded evidence")}</a><button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>{t("Retry live account")}</button></div>}
            {!demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
              <Field name="account" label={t("Xing account address")} placeholder="0x…" /><button className="secondary" disabled={!!busy}>{t("Open")}</button>
            </form>}
            {!demoMode && !walletHasNoAccount && <a className="secondary" href={path(`/app?account=${demo.account}`)}>{t("Open demo dashboard")}{" "}<span aria-hidden="true">→</span></a>}
          </div>
        </Panel>)}

        {view === "Requests" && <>
          <div className="request-ledger">
            <Panel title={t("Payment requests")} aside={snapshot ? <div className="seg" aria-label={t("Filter requests")}>
              <button aria-pressed={filter === "All"} onClick={() => setFilter("All")}>{t("All")}</button>
              <button aria-pressed={filter === "Pending"} onClick={() => setFilter("Pending")}>{t("Pending review")}</button>
            </div> : null}>
              {snapshot && snapshot.count > 0n ? <>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th scope="col">{t("Request")}</th><th scope="col">{t("Recipient")}</th><th scope="col">{t("Status")}</th><th className="r" scope="col">{t("Amount")}</th></tr></thead>
                  <tbody>{visible.map((row) => <tr key={String(row.id)} data-selected={selected?.id === row.id}>
                    <td><button className="tlink" aria-pressed={selected?.id === row.id} onClick={() => openRequest(row)}>#{String(row.id)} <span aria-hidden="true">›</span></button></td>
                    <td className="mono" title={row.payee}>{short(row.payee)}</td>
                    <td><Badge tone={statusTone(row.status)}>{t(statuses[row.status])}</Badge></td>
                    <td className="r mono">{money(row.amount)} <span className="muted">USDT0</span></td>
                  </tr>)}</tbody>
                </table></div>
                {!visible.length && <p className="empty">{t("No pending requests on this page.")}</p>}
                {snapshot.count > 8n && <div className="card-foot">
                  <button className="quiet" disabled={!!busy || cursor === snapshot.count} onClick={() => void run("Loading newer requests", () => switchPage(cursor + 8n))}>{t("Newer")}</button>
                  <button className="quiet" disabled={!!busy || cursor <= 8n} onClick={() => void run("Loading older requests", () => switchPage(cursor - 8n))}>{t("Older")}</button>
                </div>}
              </> : <div className="empty"><span className="empty-icon"><Icon name="Requests" /></span><strong>{snapshot ? t("No requests yet") : demoMode ? t("Live requests") : t("Open a Xing account")}</strong>
                <p>{snapshot ? t("Requests from the authorized agent will appear here.") : showRecordedEvidence ? t(liveAccountStatus) : demoMode ? busy ? t("Loading the demo account on X Layer.") : t("Live account data is unavailable. Recorded evidence is still available.") : t("Connect the owner wallet or enter a public account address to view its queue.")}</p>
                {!snapshot && demoMode && !busy && <div className="actions"><a className="secondary" href={path("/app?demo=1")}>{t("Open recorded evidence")}</a><button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>{t("Retry live account")}</button></div>}
                {!snapshot && !demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
                  <Field name="account" label={t("Xing account address")} placeholder="0x…" /><button className="secondary" disabled={!!busy}>{t("Open")}</button></form>}
              </div>}
            </Panel>
            {selected && <Panel title={t("Request #{0}", selected.id)} aside={<Badge tone={statusTone(selected.status)}>{t(statuses[selected.status])}</Badge>}>
              {selected ? <div className="detail" id="request-details" tabIndex={-1}><p className="payment-amount">{money(selected.amount)} <small>USDT0</small></p>
                <dl className="kv"><dt>{t("Recipient")}</dt><dd className="mono" title={selected.payee}>{short(selected.payee)}</dd><dt>{t("Expires")}</dt><dd>{new Date(Number(selected.expiry) * 1000).toLocaleString(locale)}</dd></dl>
                {selected.status === 2 && <div className="notice">
                  {usualAmount === undefined ? t("Typical amount unavailable or still loading.") : usualAmount === 0n
                    ? t("No typical amount is configured for this payee.")
                    : t("Current typical amount: {0} USDT0. This request: {1} USDT0.", money(usualAmount), money(selected.amount))}
                  <p className="muted">{t("The screening receipt shows which rules ran at submission, including any duplicate flag.")}</p>
                  {isOwner && !snapshot?.frozen && <p className="muted">{t("Approving sends the displayed amount to the recipient. Rejecting closes the request without transferring funds.")}</p>}
                </div>}
                {selected.status === 2 && isOwner && !snapshot?.frozen && <div className="actions">
                  <button className="primary" disabled={!!busy} onClick={() => setConfirm("settle")}>{t("Approve and settle")}</button>
                  <button className="secondary" disabled={!!busy} onClick={() => setConfirm("reject")}>{t("Reject")}</button>
                </div>}
                {confirm && <div className="confirm" role="group" aria-label={t("Confirm payment decision")}><p>{confirm === "settle" ? t("Send {0} USDT0 to this recipient?", money(selected.amount)) : t("Reject this request on X Layer?")}</p>
                  {confirm === "settle" && <p className="mono">{selected.payee}</p>}
                  <div className="actions"><button className="primary" disabled={!!busy} onClick={() => account && void run("Confirm in wallet", async () => {
                    const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: confirm, args: [selected.id] }));
                    await openAccount(account);
                    if (confirm === "settle") { setProof(await readProof(hash)); setView("Decision log"); }
                  })}>{busy === "Confirm in wallet" ? t("Waiting for wallet or X Layer…") : t("Confirm")}</button><button className="quiet" disabled={!!busy} onClick={() => setConfirm(undefined)}>{t("Cancel")}</button></div></div>}
                {!requestProof && <p className="muted">{t("Open the original screening receipt to see the rules and plain-language reason for this request.")}</p>}
                <div className="actions"><button className="secondary" disabled={!!busy}
                  onClick={() => void run("Finding request receipt", () => findDecision(selected, searchBlock))}>{searchBlock !== undefined ? t("Search earlier blocks") : t("View screening reason and evidence")}</button></div>
                {searchHint && <p className="muted">{searchHint}</p>}
                {requestProof && <ProofView key={requestProof.hash} proof={requestProof} onlyId={selected.id} />}
              </div> : <div className="empty"><span className="empty-icon"><Icon name="shield" /></span><strong>{t("Select a request")}</strong>
                <p>{t("The exact recipient, amount, and circuit decisions will appear here.")}</p></div>}
            </Panel>}
          </div>
        </>}

        {view === "Decision log" && <div className="columns">
          <Panel title={t("Transaction decisions")}><form className="form" onSubmit={(event) => submit(event, "Reading decision log", async (form) => {
            const hash = String(form.get("hash")).trim();
            if (!isHash(hash)) throw new Error("Enter a complete transaction hash.");
            setProof(undefined); setProof(await readProof(hash));
            window.history.replaceState(null, "", `?tx=${hash}`);
          })}><Field name="hash" label={t("Transaction hash")} placeholder="0x…" /><button className="primary" disabled={!!busy}>{t("Inspect transaction")}</button></form>
            {proof ? <ProofView key={proof.hash} proof={proof} /> : <div className="empty">{t("Paste a request or settlement transaction to view its proof.")}</div>}
          </Panel>
          <Panel title={t("Published circuits")} aside={<Badge tone="good">{t("Mainnet")}</Badge>}><div className="registry">
            {deployment.circuits.map((circuit, index) => <div key={circuit.id}><span>{t(names[index])}</span><Link type="tx" value={circuit.transactionHash}>#{circuit.id}</Link></div>)}
          </div></Panel>
        </div>}

        {view === "Account" && <div className="set-body" key={setting}>
          {setting === "Account" && <>
            <SettingsSection id="settings-wallet" title={t("Wallet")} description={t("The wallet you use to authorize transactions in Xing.")}>
              {wallet && !demoMode ? <div className="set-card set-wallet">
                <div className="set-wallet-id"><WalletIcon option={walletOption} />
                  <div><Link type="address" value={wallet}><span className="mono">{wallet}</span></Link>
                    <span className="workspace-note">{t("Connected with {0}", walletOption?.name ?? t("a browser wallet"))}</span></div>
                </div>
                <div className="set-wallet-bal"><span className="field-label">{t("X Layer balance")}</span>
                  <span>{walletBalance === undefined ? "—" : `${formatEther(walletBalance)} OKB`}</span></div>
                <div className="row wrap-ok set-wallet-actions">
                  <a className="secondary" href={`${explorer}/address/${wallet}`} target="_blank" rel="noreferrer">{t("View on OKLink")}{" "}<Icon name="arrow" /></a>
                  <button className="secondary" disabled={!!busy} onClick={() => void run("Switching wallet account", switchWalletAccount)}>{t("Switch account")}</button>
                  <button className="quiet" disabled={!!busy} onClick={disconnectWallet}>{t("Disconnect")}</button>
                </div>
              </div> : <div className="set-card set-empty">
                <span className="icon-tile"><Icon name="wallet" /></span>
                <div><p className="h-card">{demoMode ? t("Read-only demo") : t("No wallet connected")}</p>
                  <p className="workspace-note">{demoMode ? t("You can inspect the demo account without signing in.") : t("Connect a browser wallet to create or manage a Xing account.")}</p></div>
                {demoMode ? <a className="secondary" href={path("/app")}>{t("My workspace")}</a>
                  : <button className="primary" disabled={!!busy} onClick={() => setWalletMenu(true)}><Icon name="wallet" />{t("Connect")}</button>}
              </div>}
            </SettingsSection>

            <SettingsSection id="settings-account" title={t("Xing account")} description={t("The contract that holds USDT0 and screens payment requests.")}>
              {account && snapshot ? <div className="set-card set-rows">
                <SettingsRow title={t("Account")} description={t("Registered on X Layer mainnet.")}><Link type="address" value={account} /></SettingsRow>
                <SettingsRow title={t("Owner")} description={t("Authorizes settlement, withdrawals, and policy changes.")}><Link type="address" value={snapshot.owner} /></SettingsRow>
                <SettingsRow title={t("Request-only agent")}><Link type="address" value={snapshot.agent} /></SettingsRow>
                <SettingsRow title={t("Payment status")} description={snapshot.frozen ? t("Settlement is paused.") : t("The account can screen requests and settle eligible payments.")}>
                  <div className="actions"><Badge tone={snapshot.frozen ? "bad" : "good"}>{snapshot.frozen ? t("Frozen") : t("Active")}</Badge>
                    {isOwner && <button className="secondary" disabled={!!busy} onClick={() => void run("Confirm account status in wallet", async () => {
                      await send(account, encodeFunctionData({ abi: accountAbi, functionName: snapshot.frozen ? "unfreeze" : "freeze" }));
                      await openAccount(account);
                    })}>{snapshot.frozen ? t("Unfreeze account") : t("Freeze account")}</button>}</div>
                </SettingsRow>
              </div> : demoMode ? <div className="set-card workspace-note">{t("Open the mainnet demo to load its account details.")}</div>
                : <form className="set-card" aria-busy={busy === "Create account in wallet"} onSubmit={(event) => submit(event, "Create account in wallet", create)}>
                  <Field name="agent" label={t("Request-only agent address")} placeholder="0x…" help={t("Use the public address of a separate wallet that will submit requests.")} />
                  <div className="field-grid"><Field name="deposit" label={t("Initial deposit (USDT0)")} defaultValue="0" numeric help={t("Leave at 0 to fund the account later from Funds.")} />
                    <Field name="single" label={t("Per-payment limit (USDT0)")} defaultValue="1" numeric help={t("The most the account can pay for one request.")} />
                    <Field name="daily" label={t("Daily limit (USDT0)")} defaultValue="5" numeric help={t("The most the account can spend in a UTC day.")} />
                    <Field name="autoPay" label={t("Automatic limit (USDT0)")} defaultValue="0" numeric help={t("Start at 0 so an owner reviews the first payment.")} /></div>
              <p className="workspace-note">{t("The contract fixes these limits at creation. A nonzero deposit may require a separate token approval.")}{" "}{t("Set the automatic limit to 0 to start with owner approval.")}</p>
                  <button className="primary" disabled={!wallet || !!busy}>{busy === "Create account in wallet" ? t("Waiting for wallet or X Layer…") : t("Create Xing account")}</button>
                </form>}
            </SettingsSection>

            <SettingsSection id="settings-preferences" title={t("Preferences")} description={t("Kept in this browser only.")}>
              <div className="set-card set-rows"><SettingsRow title={t("Theme")} description={t("Light, dark, or follow your system.")}>
                <div className="seg" aria-label={t("Theme")}>{themes.map((option) => <button key={option} aria-pressed={theme === option}
                  onClick={() => setThemePreference(option)}>{t(option[0].toUpperCase() + option.slice(1))}</button>)}</div>
              </SettingsRow></div>
            </SettingsSection>
          </>}

          {setting === "Funds" && <SettingsSection id="settings-funds" title={t("Funds")} description={t("View your Xing balance and move USDT0 between the account and its owner wallet.")}>
            <div className="set-card set-rows">
              <SettingsRow title={t("Account balance")} description={t("USDT0 held by the Xing contract.")}><span className="mono">{snapshot ? money(snapshot.balance) : "—"} USDT0</span></SettingsRow>
              <SettingsRow title={t("Daily limit")}><span className="mono">{snapshot ? money(snapshot.limits[1]) : "—"} USDT0</span></SettingsRow>
            </div>
            {account && isOwner ? <form className="set-card" aria-busy={busy === "Confirm USDT0 transfer in wallet"} onSubmit={(event) => submit(event, "Confirm USDT0 transfer in wallet", async (form) => {
              const value = amount(String(form.get("amount")));
              if (value === 0n) throw new Error("Enter an amount above zero.");
              const withdraw = form.get("direction") === "withdraw";
              if (withdraw && snapshot && value > snapshot.balance) throw new Error("The withdrawal exceeds the Xing balance.");
              await send(withdraw ? account : token, withdraw
                ? encodeFunctionData({ abi: accountAbi, functionName: "withdraw", args: [value] })
                : encodeFunctionData({ abi: tokenAbi, functionName: "transfer", args: [account, value] }));
              await openAccount(account);
            })}><h3 className="h-card">{t("Move funds")}</h3><div className="field-grid"><label className="field"><span>{t("Action")}</span>
                <select name="direction"><option value="deposit">{t("Deposit to Xing")}</option><option value="withdraw">{t("Withdraw to owner")}</option></select></label>
              <Field name="amount" label={t("Amount (USDT0)")} numeric /></div><p className="workspace-note">{t("A deposit adds to your Xing balance for future payments. A withdrawal returns funds to the owner wallet.")}{" "}{t("Review the token amount and destination in your wallet.")}</p>
              <button className="primary" disabled={!!busy}>{busy === "Confirm USDT0 transfer in wallet" ? t("Waiting for wallet or X Layer…") : t("Continue in wallet")}</button></form>
              : <p className="workspace-note">{demoMode ? t("This demo is read-only.") : t("Connect the account owner to move funds.")}</p>}
          </SettingsSection>}

          {setting === "Payee book" && <SettingsSection id="settings-payees" title={t("Payee book")} description={t("Set recipient status and the amounts used to screen future requests.")}>
            {account && isOwner ? <form className="set-card" aria-busy={busy === "Confirm payee update in wallet"} onSubmit={(event) => submit(event, "Confirm payee update in wallet", async (form) => {
              const payee = addressOf(String(form.get("payee")));
              const status = Number(form.get("status"));
              const risk = status === 2 ? [amount(String(form.get("typical"))), amount(String(form.get("cap")))] as const : undefined;
              await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setPayee", args: [payee, status] }));
              if (risk) await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setRisk", args: [payee, ...risk] }));
            })}><Field name="payee" label={t("Recipient address")} placeholder="0x…" />
              <label className="field"><span>{t("Payee status")}</span><select name="status"><option value="2">{t("Saved")}</option><option value="1">{t("Cooling off")}</option><option value="3">{t("Blocked")}</option><option value="0">{t("Remove")}</option></select></label>
              <div className="field-grid"><Field name="typical" label={t("Typical amount (USDT0)")} defaultValue="0" numeric />
                <Field name="cap" label={t("Trust cap (USDT0)")} defaultValue="0" numeric /></div>
              <small className="muted">{t("Use the wallet that should receive the payment. The typical amount is its usual payment size. A trust cap of 0 disables automatic payments based on earned trust.")}{" "}{t("Saving a payee asks for a second confirmation to set its risk limits.")}</small>
              <button className="primary" disabled={!!busy}>{busy === "Confirm payee update in wallet" ? t("Waiting for wallet or X Layer…") : t("Update payee")}</button></form>
              : <div className="set-card workspace-note">{t("Only the account owner can update the payee book.")}</div>}
          </SettingsSection>}

          {setting === "Mandates" && <SettingsSection id="settings-mandates" title={t("Mandates")} description={t("Authorize automatic payments to a saved recipient within a capped budget.")}>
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
            })}><Field name="payee" label={t("Saved recipient address")} placeholder="0x…" />
              <label className="field"><span>{t("Action")}</span><select name="action"><option value="set">{t("Set a 24-hour mandate")}</option><option value="revoke">{t("Revoke mandate")}</option></select></label>
              <div className="field-grid"><Field name="cap" label={t("Per-payment cap (USDT0)")} defaultValue="0" numeric />
                <Field name="budget" label={t("Total budget (USDT0)")} defaultValue="0" numeric /></div>
              <button className="primary" disabled={!!busy}>{t("Confirm in wallet")}</button></form>
              : <div className="set-card workspace-note">{t("Only the account owner can create or revoke mandates.")}</div>}
          </SettingsSection>}

          {setting === "Agent" && <SettingsSection id="settings-agent" title={t("Agent")} description={t("The designated agent can submit requests for screening.")}>
            <div className="set-card set-rows"><SettingsRow title={t("Request-only address")}>
              {snapshot ? <Link type="address" value={snapshot.agent} /> : <span className="muted">{t("No account selected")}</span>}
            </SettingsRow></div>
            {account && isAgent && <form className="set-card" aria-busy={busy === "Confirm agent request in wallet"} onSubmit={(event) => submit(event, "Confirm agent request in wallet", async (form) => {
              const recipient = addressOf(String(form.get("recipient")));
              const reference = String(form.get("reference") ?? "").trim();
              const value = amount(String(form.get("amount")));
              if (value === 0n) throw new Error("Enter an amount above zero.");
              const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: "request",
                args: [recipient, value, reference ? keccak256(stringToHex(reference)) : zeroHash, zeroHash] }));
              await openAccount(account); setProof(await readProof(hash)); setView("Decision log");
            })}><h3 className="h-card">{t("Submit a request")}</h3><Field name="recipient" label={t("Recipient address")} placeholder="0x…" />
              <Field name="amount" label={t("Amount (USDT0)")} numeric /><Field name="reference" label={t("Invoice reference (hashed on submission)")} help={t("Optional. Use a reference you can match to your records.")} optional />
                <p className="workspace-note">{t("Use the same recipient address saved in the Payee book. If screening sends the request to review, switch to the owner wallet and open Requests.")}</p>
                <button className="primary" disabled={!!busy}>{busy === "Confirm agent request in wallet" ? t("Waiting for wallet or X Layer…") : t("Submit for screening")}</button></form>}
            {account && !isAgent && <div className="set-card">
              <p className="workspace-note">{t("Switch to the request-only wallet shown above to send a payment request.")}</p>
              <button type="button" className="secondary" disabled={!!busy} onClick={() => wallet
                ? void run("Switching wallet account", switchWalletAccount) : setWalletMenu(true)}>
                {wallet ? t("Switch account") : t("Connect wallet")}</button>
            </div>}
          </SettingsSection>}
        </div>}
        <footer className="footer"><span>{t("Xing on X Layer")}</span><Link type="address" value={deployment.registry}>{t("Circuit registry")}</Link></footer>
      </div>
    </main>
  </div>;
}
