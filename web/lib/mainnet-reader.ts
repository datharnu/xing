import { createPublicClient, fallback, http } from "viem";
import { xLayer } from "./chain";

export function mainnetReader() {
  const urls = [...new Set([
    process.env.XLAYER_RPC_URL,
    "https://rpc.xlayer.tech",
    "https://xlayerrpc.okx.com",
  ].filter((value): value is string => !!value))];
  return createPublicClient({
    chain: xLayer,
    transport: fallback(urls.map((url) => http(url, { timeout: 4000, retryCount: 0 })), { retryCount: 0 }),
  });
}
