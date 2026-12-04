# Agent integration

Build with Node.js 22 or later from the repository root.

```sh
npm --prefix agent install
npm --prefix agent test
```

The TypeScript SDK is in `agent/src/sdk.ts`. Use an existing Xing account on X Layer and pass USDT0 amounts as decimal strings.

```ts
import { createXingClient } from "@xing/agent";

const xing = createXingClient({ account: process.env.XING_ACCOUNT! });
const current = await xing.getStatus(1n);
```

The package is available from this repository. Install the local `agent` package as a project dependency after building it. To submit requests, provide a `XingSigner` for the account’s registered agent address. Pass the request's block to `waitForReceipt` to verify the indexed receipt. A receipt exists only after settlement.

## 60-second quickstart

Start with Node 22, Foundry `cast`, an existing Xing account, and its registered agent keystore. This is the shortest setup once those prerequisites are ready.

1. From the repo root, build and pack a local npm tarball, then install it in your agent project. `npm pack ./agent --pack-destination /tmp` → `npm install /tmp/xing-agent-0.1.0.tgz`. **Planned public install** · `npm install @xing/agent` after publication. **TODO:** verify the npm scope and publish.
2. In your MCP client, run the installed `xing-mcp` binary. Set `XING_ACCOUNT`, `XING_AGENT_KEYSTORE`, and `XING_AGENT_PASSWORD_FILE`. The last value is the path to a protected password file. The SDK is exported from the same package.
3. Call `xing_request` with the recipient `payee` and an `usdt0` decimal string. Submit only a payment you intend to authorize. The request spends agent gas and can trigger policy-authorized auto-pay.
4. Pass the returned request ID and block to `xing_wait_for_receipt`. A paid request returns the verified settlement receipt. A pending request may need the owner to approve it first.

## MCP

Add this server to a client that supports stdio MCP. Set an absolute path for both Node, if required by the client, and the built server.

```json
{
  "mcpServers": {
    "xing": {
      "command": "node",
      "args": ["/absolute/path/to/xing/agent/dist/mcp.js"],
      "env": {
        "XING_ACCOUNT": "0xc4caddfec442d6de398e54edebd43c22cef02a5b"
      }
    }
  }
}
```

- `xing_status` reads a request ID.
- `xing_preflight` simulates the request without broadcasting. When the RPC supports only `eth_call`, Xing reports an unknown outcome because the call only returns the provisional request ID.
- `xing_request` submits the request using the configured agent signer. This spends agent OKB for gas and may trigger owner-authorized auto-pay.
- `xing_wait_for_receipt` takes the request ID and its block, both as decimal strings, and returns a verified settlement receipt or a terminal status.

The example is read-only. For local request signing, set `XING_AGENT_KEYSTORE` to the Foundry agent keystore name and `XING_AGENT_PASSWORD_FILE` to a protected file outside the repo with the keystore password. The MCP client must be able to run `cast`. Use the dedicated request-only agent keystore. The web host requires no signing credentials.
