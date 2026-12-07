# Xing MCP server

Run the installed `xing-mcp` command with Node.js 20 or later. The stdio server defaults to the public demo account in read-only mode. Call `xing_status` with `{"id":"1"}` to get started.

The server also exposes `xing_receipt` and `xing_preflight`. To enable `xing_request`, explicitly configure your own Xing account and its registered request-only agent.

[Client configuration and signing setup](https://github.com/datharnu/xing/blob/main/docs/agent-integration.md#mcp)

### Preflight outcomes

- `blocked` — the simulated request was blocked by the account rules.
- `pending` — the simulated request is waiting for owner review.
- `settled` — the simulated request paid automatically.
- `expired` — the simulated request is past its review deadline.
- `unlisted_payee` — the payee book reports no configured entry, and the RPC could not confirm the simulated decision.
- `outcome_unavailable` — the payee has a configured entry, but the RPC could not confirm the simulated decision.

Preflight broadcasts no transaction. Neither fallback confirms that the request would be paid, held, or blocked.
