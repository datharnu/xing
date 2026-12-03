import type { EIP1193Provider } from "viem";

type Listener = (...args: unknown[]) => void;

export type InjectedWallet = EIP1193Provider & {
  on?: (event: string, listener: Listener) => void;
  removeListener?: (event: string, listener: Listener) => void;
};

export type WalletOption = { id: string; name: string; provider: InjectedWallet };

export const WALLET_KEY = "xing-wallet-provider";
export const DISCONNECTED = "disconnected";

export async function discoverWallets(): Promise<WalletOption[]> {
  const browser = window as Window & {
    ethereum?: InjectedWallet;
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
      info?: { rdns?: string; name?: string }; provider?: InjectedWallet;
    }>).detail;
    if (detail?.provider && detail.info?.rdns && detail.info.name) {
      add({ id: detail.info.rdns, name: detail.info.name, provider: detail.provider });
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
  if (browser.ethereum) add({ id: "browser.ethereum", name: "Browser wallet", provider: browser.ethereum });
  return options;
}

export function noWalletError() {
  return new Error("Open Xing in your wallet’s browser or enable a browser wallet extension.");
}
