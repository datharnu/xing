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
