# Agent integration

Install both public packages with Node.js 20 or later.

```sh
npm install xing-sdk@0.1.0 xing-mcp@0.1.0
```

From a repository checkout, run `npm --prefix agent install` followed by `npm --prefix agent test` to test the source.

The TypeScript SDK is in `agent/src/sdk.ts`. Use an existing Xing account on X Layer and pass USDT0 amounts as decimal strings.

```ts
import { createXingClient } from "xing-sdk";

const xing = createXingClient({ account: process.env.XING_ACCOUNT! });
const current = await xing.getStatus(1n);
```

The SDK and MCP server are available on npm. [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0)

To submit requests, provide a `XingSigner` for the account’s registered agent address. Pass the request block to `waitForReceipt`, or omit it to look up the request event. Searches are limited to 12,000 blocks from the current head. A receipt exists only after settlement.

## 60-second quickstart

Start the published MCP server in your stdio client with `npx --yes xing-mcp@0.1.0`. The default configuration uses the public demo account in read-only mode. It needs Node.js 20 or later and a network connection to npm and X Layer.

1. Call `xing_status` with `{"id":"1"}` to read a settled demo request.
2. Call `xing_receipt` with `{"id":"1","settlementHash":"0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc"}` to verify its settlement.

[Verified public install and tool outcomes](PUBLISH.md#verified-public-install)

## MCP

Add this server to a client that supports stdio MCP. With no Xing environment variables set, the server uses the public demo account in read-only mode. Call `xing_status` with `{"id":"1"}`. Set `XLAYER_RPC_URL` to override the default public RPC.

```json
{
  "mcpServers": {
    "xing": {
      "command": "npx",
      "args": ["--yes", "xing-mcp@0.1.0"]
    }
  }
}
```

- `xing_status` reads a request ID.
- `xing_preflight` simulates the request without broadcasting. See the outcomes below.
- `xing_request` submits the request using the configured agent signer. This spends agent OKB for gas and may trigger owner-authorized auto-pay.
- `xing_receipt` takes a decimal request ID and optional decimal `requestBlock`. It looks up the request event when the block is omitted. The search is limited to 12,000 blocks from the current head. Pass `settlementHash` to verify a known settlement transaction directly, including older settlements.

The example is read-only. For local request signing, set `XING_ACCOUNT` explicitly to the account you control, `XING_AGENT_KEYSTORE` to the Foundry agent keystore name and `XING_AGENT_PASSWORD_FILE` to a protected file outside the repo with the keystore password. The MCP client must be able to run `cast`. Use the dedicated request-only agent keystore. The web host requires no signing credentials.

### Preflight outcomes

- `blocked` — the simulated request was blocked by the account rules.
- `pending` — the simulated request is waiting for owner review.
- `settled` — the simulated request paid automatically.
- `expired` — the simulated request is past its review deadline.
- `unlisted_payee` — the payee book reports no configured entry, and the RPC could not confirm the simulated decision.
- `outcome_unavailable` — the payee has a configured entry, but the RPC could not confirm the simulated decision.

Preflight broadcasts no transaction. Neither fallback confirms that the request would be paid, held, or blocked.
