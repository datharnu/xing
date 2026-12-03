"use client";

import Overview from "./overview";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { encodeFunctionData, isAddress, isHash, keccak256, stringToHex, zeroHash, type Address, type Hex } from "viem";
import {
  accountAbi, accountSnapshot, amount, deployment, explain, explorer, factory, factoryAbi, findRequest,
  getAddress, money, names, payments, reader, readProof, replay, short, statuses, token,
  tokenAbi, write, zeroAddress, type Payment, type Proof,
} from "../lib/chain";
import { discoverWallets, DISCONNECTED, noWalletError, WALLET_KEY, type WalletOption } from "../lib/wallet";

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

function ProofView({ proof, onlyId }: { proof: Proof; onlyId?: bigint }) {
  const [result, setResult] = useState<{ text: string; tone: string }>();
  const [busy, setBusy] = useState(false);
  const decisions = proof.decisions.filter((item) => onlyId === undefined || item.id === onlyId);
  const match = decisions.filter((item) => item.slot === 4);
  async function runReplay() {
    setBusy(true);
    setResult(undefined);
    try {
      let matched = 0;
      for (const decision of decisions) if (await replay(decision, proof.block)) matched++;
      setResult({ text: `${matched} of ${decisions.length} decisions matched`, tone: matched === decisions.length ? "good" : "bad" });
    } catch (error) {
      setResult({ text: explanation(error), tone: "bad" });
    } finally {
      setBusy(false);
    }
  }
  return <div className="proof">
    <div className="split proof-meta"><Link type="tx" value={proof.hash} /><span className="mono muted">Block {String(proof.block)}</span></div>
    {proof.receipts.map((receipt) => <div className="receipt split" key={String(receipt.id)}>
      <Badge tone="good">Receipt #{String(receipt.id)}</Badge><span className="mono">{money(receipt.amount)} USDT0</span>
    </div>)}
    {decisions.filter((item) => item.slot !== 4).map((item) => <details className="decision" key={item.logIndex}>
      <summary><span className="timeline-icon"><Icon name="shield" /></span><div><strong>{names[item.slot] ?? `Circuit ${item.slot}`}</strong><small>{explain(item)}</small></div>
        <Badge tone={!item.valid || item.output === "0x01" ? "bad" : item.output === "0x02" ? "warn" : "good"}>
          {!item.valid ? "Error" : item.output === "0x01" ? "Block" : item.output === "0x02" ? "Manual" : "Clear"}
        </Badge></summary>
      <dl className="bytes"><dt>Input</dt><dd>{item.inputs}</dd><dt>Output</dt><dd>{item.output}</dd>
        {item.preState !== "0x" && <><dt>Latch before</dt><dd>{item.preState}</dd><dt>Latch after</dt><dd>{item.nextState ?? "Unavailable"}</dd></>}
      </dl>
    </details>)}
    {match.length > 0 && <details className="decision"><summary><span className="timeline-icon"><Icon name="shield" /></span><div><strong>Match verifier</strong>
      <small>{match.length} slices of the stored recipient and amount</small></div><Badge tone={match.every((item) => item.valid && item.output === "0x00") ? "good" : "bad"}>
        {match.every((item) => item.valid && item.output === "0x00") ? "Match" : "Mismatch"}
      </Badge></summary><dl className="bytes"><dt>Inputs</dt><dd>{match.map((item) => item.inputs).join(" ")}</dd>
      <dt>Outputs</dt><dd>{match.map((item) => item.output).join(" ")}</dd></dl></details>}
    <div className="actions"><button className="secondary" disabled={busy || decisions.length === 0} onClick={runReplay}>{busy ? "Replaying…" : "Replay on TapeOut"}</button>
      {result && <span role="status" className={`text-${result.tone}`}>{result.text}</span>}</div>
  </div>;
}

type Demo = {
  account: string; anomaly: string; manual: string; automatic: string;
  replayed: number; requestTransactions: Record<string, string>;
};

export default function Console({ demo, initialMode }: { demo: Demo; initialMode: "demo" | "workspace" }) {
  const [view, setView] = useState<View>("Overview");
  const [wallet, setWallet] = useState<Address>();
  const [walletOption, setWalletOption] = useState<WalletOption>();
  const [walletChoices, setWalletChoices] = useState<WalletOption[]>([]);
  const [walletMenu, setWalletMenu] = useState(false);
  const walletMenuRoot = useRef<HTMLDivElement>(null);
  const walletButton = useRef<HTMLButtonElement>(null);
  const connection = useRef<{ address: Address; option: WalletOption } | null>(null);
  const walletRevision = useRef(0);
  const [demoMode, setDemoMode] = useState(initialMode === "demo");
  const [account, setAccount] = useState<Address>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [rows, setRows] = useState<Payment[]>([]);
  const [cursor, setCursor] = useState(0n);
  const [selected, setSelected] = useState<Payment>();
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
  const [light, setLight] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isOwner = !demoMode && !!wallet && wallet === snapshot?.owner;
  const isAgent = !demoMode && !!wallet && wallet === snapshot?.agent;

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
    const theme = window.localStorage.getItem("xing-theme") === "light";
    setLight(theme);
    document.documentElement.dataset.theme = theme ? "light" : "dark";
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

  function toggleTheme() {
    const next = light ? "dark" : "light";
    setLight(next === "light");
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("xing-theme", next);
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
    setWallet(undefined); setWalletOption(undefined); setWalletChoices([]); setWalletMenu(false);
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

  async function connect(choice?: WalletOption) {
    const choices = choice ? [choice] : await discoverWallets();
    if (!choices.length) throw noWalletError();
    if (choices.length > 1) {
      setWalletChoices(choices);
      setWalletMenu(true);
      return;
    }
    const option = choices[0];
    const [address] = await option.provider.request({ method: "eth_requestAccounts" });
    if (!address) throw new Error("The wallet did not return an address.");
    await loadWallet(getAddress(address), option);
  }

  async function loadWallet(active: Address, option: WalletOption) {
    const previous = connection.current;
    const changed = previous && (previous.address !== active || previous.option.id !== option.id);
    const revision = ++walletRevision.current;
    const stillActive = () => revision === walletRevision.current;
    connection.current = { address: active, option };
    window.sessionStorage.setItem(WALLET_KEY, option.id);
    setWallet(active); setWalletOption(option); setWalletChoices([]); setWalletMenu(false);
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
    } else if (changed || demoMode) {
      navigate("Account");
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
    if (!walletMenu) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !walletMenuRoot.current?.contains(event.target)) setWalletMenu(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setWalletMenu(false);
        walletButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [walletMenu]);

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
          <button type="button" className="icon-button top-search" aria-label="Search Xing" onClick={() => { setError(""); search.current?.showModal(); }}><Icon name="search" /></button>
          {demoMode ? <a className="wallet" href="/app"><Icon name="wallet" />My workspace</a>
            : <div className="wallet-control" ref={walletMenuRoot}>
              <button type="button" ref={walletButton} className="wallet" disabled={!!busy} aria-expanded={walletMenu}
                aria-controls="wallet-actions" onClick={() => wallet ? setWalletMenu(!walletMenu) : void run("Connecting wallet", () => connect())}>
                <Icon name="wallet" />{wallet ? short(wallet) : "Connect wallet"}
              </button>
              {walletMenu && <div className="wallet-actions" id="wallet-actions" aria-label="Wallet actions">
                {wallet && <><div className="wallet-current"><strong>{walletOption?.name}</strong><span className="mono">{short(wallet)}</span></div>
                  <button type="button" disabled={!!busy} onClick={() => void run("Switching wallet account", switchWalletAccount)}>Switch account</button>
                  <button type="button" disabled={!!busy} onClick={() => void run("Finding wallets", async () => {
                    const choices = await discoverWallets();
                    if (choices.length < 2) throw new Error("Only one browser wallet is available. Switch accounts in that wallet or enable another extension.");
                    setWalletChoices(choices.filter((option) => option.id !== walletOption?.id));
                  })}>Use another wallet</button>
                  <button type="button" className="wallet-disconnect" disabled={!!busy} onClick={disconnectWallet}>Disconnect wallet</button></>}
                {walletChoices.map((option) => <button type="button" key={option.id} disabled={!!busy}
                  onClick={() => void run("Connecting wallet", () => connect(option))}>{option.name}</button>)}
              </div>}
            </div>}</div>
      </header>
      {view === "Overview" && <section className="account-masthead" aria-labelledby="account-title">
        <div className="account-cover">
          <span className="cover-cut" aria-hidden="true" />
          <div className="cover-meta"><Badge><Icon name="shield" />{deployment.circuits.length} on-chain circuits</Badge><Badge>X Layer</Badge></div>
        </div>
        <div className="identity-wrap">
          <div className="identity-avatar" aria-hidden="true"><span className="identity-mark" /><span className="identity-lock"><Icon name="shield" /></span></div>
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
                <i />{demoMode ? "Live mainnet demo" : snapshot?.frozen ? "Frozen" : account ? "Account active" : "Account setup"}
              </Badge>
              <span><Icon name="shield" />{demoMode ? "Read-only · no wallet required" : "Owner-controlled funds"}</span>
            </div>
          </div>
        </div>
      </section>}
      <div className="workspace">
        {view !== "Overview" && <div className="chead">
          <div className="chead-id"><span className="identity-mark" aria-hidden="true" /><div>
            <div className="name"><h1>Xing payments</h1><span className="covenant-label">USDT0</span></div>
            <p className="covenant-note">{demoMode ? "Read-only mainnet demo" : account ? short(account) : "Account setup"}</p>
          </div></div>
          {view === "Requests" && snapshot && account && <button className="secondary" disabled={!!busy}
            onClick={() => void run("Refreshing requests", () => openAccount(account, demoMode))}>Refresh requests</button>}
        </div>}
        <nav className="worktabs" aria-label="Xing account pages">
          {views.map((tab) => <button key={tab} aria-current={view === tab ? "page" : undefined} onClick={() => navigate(tab)}>
            <Icon name={tab} />{tab}
          </button>)}
        </nav>

        {busy && <p className="notice" role="status">{busy}…</p>}
        {error && <p className="notice danger" role="alert">{error}</p>}
        {transaction && <p className="notice split" role="status">Transaction confirmed <Link type="tx" value={transaction} /></p>}

        {view === "Overview" && (snapshot && account ? <Overview account={account} agent={snapshot.agent}
          balance={snapshot.balance} count={snapshot.count} daily={snapshot.limits[1]} spentToday={snapshot.spentToday}
          perPayment={snapshot.limits[0]} automatic={snapshot.limits[2]} requests={rows}
          circuitCount={deployment.circuits.length} accountLink={<Link type="address" value={account} />}
          agentLink={<Link type="address" value={snapshot.agent} />}
          registryLink={<Link type="address" value={deployment.registry}>Circuit registry</Link>}
          onRequests={() => navigate("Requests")}
          beforeGrid={<div className={`strip ${snapshot.frozen ? "bad" : "good"}`}>
            <span className="strip-ic"><Icon name="shield" /></span>
            <div className="strip-txt"><b>{snapshot.frozen ? "Payments are frozen" : demoMode ? `Rules verified · ${demo.replayed} decisions matched` : "Rules armed · TapeOut screening active"}</b>
              <span>{snapshot.frozen ? "The owner can unfreeze the account to resume settlement." : demoMode
                ? "Mainnet requests, settlements, and replayable decisions."
                : "Requests are screened on chain before they can be settled."}</span></div>
            {demoMode && <div className="actions"><a className="secondary" href={`?tx=${demo.manual}`}>Manual settlement</a>
              <a className="primary" href={`?tx=${demo.automatic}`}>Mandate auto-pay</a></div>}
          </div>}
        /> : <Panel title={demoMode ? "Mainnet account" : "Set up your Xing account"}>
          <div className="empty"><span className="empty-icon"><Icon name="Account" /></span>
            <strong>{demoMode ? "Live account data" : "Open a Xing account"}</strong>
            <p>{demoMode ? busy ? "Reading the account from X Layer." : "The demo account could not be loaded."
              : "Connect the owner wallet or open an existing account by its public address."}</p>
            {demoMode && !busy && <button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>Retry</button>}
            {!demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
              <Field name="account" label="Xing account address" placeholder="0x…" /><button className="secondary" disabled={!!busy}>Open</button>
            </form>}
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
                <p>{snapshot ? "Requests from the authorized agent will appear here." : demoMode ? busy ? "Loading the demo account on X Layer." : "The demo account could not be loaded." : "Connect the owner wallet or enter a public account address to view its queue."}</p>
                {!snapshot && demoMode && !busy && <button className="secondary" onClick={() => void run("Loading mainnet demo", () => openAccount(getAddress(demo.account), true))}>Retry</button>}
                {!snapshot && !demoMode && <form className="inline-form" onSubmit={(event) => submit(event, "Reading account", (form) => openAccount(addressOf(String(form.get("account")))))}>
                  <Field name="account" label="Xing account address" placeholder="0x…" /><button className="secondary" disabled={!!busy}>Open</button></form>}
              </div>}
            </Panel>
            {selected && <Panel title={`Request #${String(selected.id)}`} aside={<Badge tone={statusTone(selected.status)}>{statuses[selected.status]}</Badge>}>
              {selected ? <div className="detail" id="request-details"><p className="payment-amount">{money(selected.amount)} <small>USDT0</small></p>
                <dl className="kv"><dt>Recipient</dt><dd className="mono">{selected.payee}</dd><dt>Expires</dt><dd>{new Date(Number(selected.expiry) * 1000).toLocaleString()}</dd></dl>
                {selected.status === 2 && isOwner && !snapshot?.frozen && <div className="actions">
                  <button className="primary" disabled={!!busy} onClick={() => setConfirm("settle")}>Approve and settle</button>
                  <button className="secondary" disabled={!!busy} onClick={() => setConfirm("reject")}>Reject</button>
                </div>}
                {confirm && <div className="confirm" role="group" aria-label="Confirm payment decision"><p>{confirm === "settle" ? `Send ${money(selected.amount)} USDT0 to the recipient shown above?` : "Reject this request on X Layer?"}</p>
                  <div className="actions"><button className="primary" disabled={!!busy} onClick={() => account && void run("Confirm in wallet", async () => {
                    const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: confirm, args: [selected.id] }));
                    await openAccount(account);
                    if (confirm === "settle") { setProof(await readProof(hash)); setView("Decision log"); }
                  })}>Confirm</button><button className="quiet" onClick={() => setConfirm(undefined)}>Cancel</button></div></div>}
                <div className="actions"><button className="secondary" disabled={!!busy}
                  onClick={() => void run("Finding request receipt", () => findDecision(selected, searchBlock))}>{searchBlock !== undefined ? "Search earlier blocks" : "Read screening decisions"}</button></div>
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

        {view === "Account" && <div className="columns">
          <Panel title={account || demoMode ? "Account details" : "Create an account"} aside={snapshot && <Badge tone={snapshot.frozen ? "bad" : "good"}>{snapshot.frozen ? "Frozen" : "Active"}</Badge>}>
            {demoMode && !account ? <div className="empty">Open the mainnet demo to load its account details.</div>
              : !account ? <form className="form" onSubmit={(event) => submit(event, "Create account in wallet", create)}>
              <Field name="agent" label="Request-only agent address" placeholder="0x…" />
              <div className="field-grid"><Field name="deposit" label="Initial deposit (USDT0)" defaultValue="0" numeric />
                <Field name="single" label="Per-payment limit (USDT0)" defaultValue="1" numeric />
                <Field name="daily" label="Daily limit (USDT0)" defaultValue="5" numeric />
                <Field name="autoPay" label="Automatic limit (USDT0)" defaultValue="0" numeric /></div>
              <p className="muted">The contract fixes these limits at creation. A nonzero deposit may require a separate token approval.</p>
              <button className="primary" disabled={!wallet || !!busy}>Create Xing account</button>
              {!wallet && <small className="muted">Connect the owner wallet to continue.</small>}
            </form> : snapshot && <div className="detail"><dl className="kv"><dt>Account</dt><dd><Link type="address" value={account} /></dd>
              <dt>Owner</dt><dd><Link type="address" value={snapshot.owner} /></dd><dt>Agent</dt><dd><Link type="address" value={snapshot.agent} /></dd>
              <dt>Balance</dt><dd className="mono">{money(snapshot.balance)} USDT0</dd>
              <dt>Daily limit</dt><dd className="mono">{money(snapshot.limits[1])} USDT0</dd></dl>
              {isOwner && <button className="secondary" disabled={!!busy} onClick={() => void run("Confirm account status in wallet", async () => {
                await send(account, encodeFunctionData({ abi: accountAbi, functionName: snapshot.frozen ? "unfreeze" : "freeze" }));
                await openAccount(account);
              })}>{snapshot.frozen ? "Unfreeze account" : "Freeze account"}</button>}
            </div>}
          </Panel>
          {account && isOwner && <div className="stack">
            <Panel title="Move funds"><form className="form" onSubmit={(event) => submit(event, "Confirm USDT0 transfer in wallet", async (form) => {
              const value = amount(String(form.get("amount")));
              if (value === 0n) throw new Error("Enter an amount above zero.");
              const withdraw = form.get("direction") === "withdraw";
              await send(withdraw ? account : token, withdraw
                ? encodeFunctionData({ abi: accountAbi, functionName: "withdraw", args: [value] })
                : encodeFunctionData({ abi: tokenAbi, functionName: "transfer", args: [account, value] }));
              await openAccount(account);
            })}><label className="field"><span>Action</span><select name="direction"><option value="deposit">Deposit to Xing</option><option value="withdraw">Withdraw to owner</option></select></label>
              <Field name="amount" label="Amount (USDT0)" numeric /><button className="primary" disabled={!!busy}>Continue in wallet</button></form></Panel>
            <Panel title="Payee book"><form className="form" onSubmit={(event) => submit(event, "Confirm payee update in wallet", async (form) => {
              const payee = addressOf(String(form.get("payee")));
              const status = Number(form.get("status"));
              await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setPayee", args: [payee, status] }));
              if (status === 2) await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setRisk",
                args: [payee, amount(String(form.get("typical"))), amount(String(form.get("cap")))] }));
            })}><Field name="payee" label="Recipient address" placeholder="0x…" />
              <label className="field"><span>Payee status</span><select name="status"><option value="2">Saved</option><option value="1">Cooling off</option><option value="3">Blocked</option><option value="0">Remove</option></select></label>
              <div className="field-grid"><Field name="typical" label="Typical amount (USDT0)" defaultValue="0" numeric />
                <Field name="cap" label="Trust cap (USDT0)" defaultValue="0" numeric /></div>
              <small className="muted">Saving a payee asks for a second confirmation to set its risk limits.</small>
              <button className="secondary" disabled={!!busy}>Update payee</button></form></Panel>
            <Panel title="Auto-pay mandate"><form className="form" onSubmit={(event) => submit(event, "Confirm mandate in wallet", async (form) => {
              const payee = addressOf(String(form.get("payee")));
              if (form.get("action") === "revoke") {
                await send(account, encodeFunctionData({ abi: accountAbi, functionName: "revokeMandate", args: [payee] }));
                return;
              }
              const expiry = (await reader.getBlock({ blockTag: "latest" })).timestamp + 86400n;
              await send(account, encodeFunctionData({ abi: accountAbi, functionName: "setMandate",
                args: [payee, amount(String(form.get("cap"))), amount(String(form.get("budget"))), expiry] }));
            })}><Field name="payee" label="Saved recipient address" placeholder="0x…" />
              <label className="field"><span>Action</span><select name="action"><option value="set">Set a 24-hour mandate</option><option value="revoke">Revoke mandate</option></select></label>
              <div className="field-grid"><Field name="cap" label="Per-payment cap (USDT0)" defaultValue="0" numeric />
                <Field name="budget" label="Total budget (USDT0)" defaultValue="0" numeric /></div>
              <button className="secondary" disabled={!!busy}>Confirm in wallet</button></form></Panel>
          </div>}
          {account && isAgent && <Panel title="Submit a request"><form className="form" onSubmit={(event) => submit(event, "Confirm agent request in wallet", async (form) => {
            const recipient = addressOf(String(form.get("recipient")));
            const reference = String(form.get("reference"));
            const hash = await send(account, encodeFunctionData({ abi: accountAbi, functionName: "request",
              args: [recipient, amount(String(form.get("amount"))), reference ? keccak256(stringToHex(reference)) : zeroHash, zeroHash] }));
            await openAccount(account); setProof(await readProof(hash)); setView("Decision log");
          })}><Field name="recipient" label="Recipient address" placeholder="0x…" /><Field name="amount" label="Amount (USDT0)" numeric />
            <Field name="reference" label="Invoice reference (hashed on submission)" /><button className="primary" disabled={!!busy}>Submit for screening</button></form></Panel>}
        </div>}
        <footer className="footer"><span>Xing on X Layer</span><Link type="address" value={deployment.registry}>Circuit registry</Link></footer>
      </div>
    </main>
  </div>;
}
