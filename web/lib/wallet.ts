import type { EIP1193Provider } from "viem";

type Listener = (...args: unknown[]) => void;

export type InjectedWallet = EIP1193Provider & {
  on?: (event: string, listener: Listener) => void;
  removeListener?: (event: string, listener: Listener) => void;
};

export type WalletOption = { id: string; name: string; provider: InjectedWallet; icon?: string };

export const WALLET_KEY = "xing-wallet-provider";
export const DISCONNECTED = "disconnected";

export async function discoverWallets(): Promise<WalletOption[]> {
  const browser = window as Window & {
    ethereum?: InjectedWallet & { isMetaMask?: boolean };
    okxwallet?: InjectedWallet;
  };
  const options: WalletOption[] = [];
  const add = (option: WalletOption) => {
    if (typeof option.provider?.request !== "function") return;
    if (options.some((item) => item.provider === option.provider || item.id === option.id)) return;
    options.push(option);
  };
  const announce = (event: Event) => {
    const detail = (event as CustomEvent<{
      info?: { rdns?: string; name?: string; icon?: string }; provider?: InjectedWallet;
    }>).detail;
    if (detail?.provider && detail.info?.rdns && detail.info.name) {
      const icon = detail.info.icon;
      add({
        id: detail.info.rdns, name: detail.info.name, provider: detail.provider,
        icon: typeof icon === "string" && icon.length <= 128_000
          && /^data:image\/(?:png|jpeg|webp|svg\+xml)(?:;[^,]*)?,/i.test(icon) ? icon : undefined,
      });
    }
  };
  browser.addEventListener("eip6963:announceProvider", announce);
  try {
    browser.dispatchEvent(new Event("eip6963:requestProvider"));
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  } finally {
    browser.removeEventListener("eip6963:announceProvider", announce);
  }
  if (browser.okxwallet) add({ id: "browser.okx", name: "OKX Wallet", provider: browser.okxwallet });
  if (browser.ethereum) add({ id: "browser.ethereum", name: browser.ethereum.isMetaMask ? "MetaMask" : "Browser wallet", provider: browser.ethereum });
  return options;
}

export async function requestWalletAddress(option: WalletOption): Promise<string> {
  let accounts: unknown;
  try {
    accounts = await option.provider.request({ method: "eth_requestAccounts" });
  } catch (error) {
    const failure = typeof error === "object" && error !== null
      ? error as { code?: unknown; message?: unknown }
      : undefined;
    const code = String(failure?.code ?? "");
    if (code === "4001") throw new Error("Connection was declined. Click Connect wallet to try again.");
    if (code === "-32002") throw new Error("A connection request is already open. Unlock your wallet and open the extension to respond.");
    if (code === "4100") throw new Error("The wallet hasn’t authorized Xing. Unlock it and approve the site connection.");
    if (code === "4900" || code === "4901") throw new Error("The wallet is disconnected. Unlock it and switch to X Layer Mainnet, then try again.");
    const message = failure?.message ?? error;
    if (typeof message === "string" && message.trim()) throw new Error(message.trim().split("\n\n")[0]);
    throw new Error("The wallet could not connect. Unlock the extension and click Connect wallet again.");
  }
  if (!Array.isArray(accounts) || typeof accounts[0] !== "string" || !accounts[0]) {
    throw new Error("The wallet returned no account. Unlock it and select an account to connect.");
  }
  return accounts[0];
}
