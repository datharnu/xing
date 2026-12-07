# Xing SDK

Read payment status and verify settlement receipts on X Layer using Node.js 20 or later.

```js
import { createXingClient } from "xing-sdk";

const xing = createXingClient({ account: "0xc4caddfec442d6de398e54edebd43c22cef02a5b" });
console.log(await xing.getStatus(1n));
```

Reading and preflight simulation work without a signer. Submitting a request requires a signer registered as the account's agent.

[Integration guide](https://github.com/datharnu/xing/blob/main/docs/agent-integration.md)

### Preflight outcomes

- `blocked` — the simulated request was blocked by the account rules.
- `pending` — the simulated request is waiting for owner review.
- `settled` — the simulated request paid automatically.
- `expired` — the simulated request is past its review deadline.
- `unlisted_payee` — the payee book reports no configured entry, and the RPC could not confirm the simulated decision.
- `outcome_unavailable` — the payee has a configured entry, but the RPC could not confirm the simulated decision.

Preflight broadcasts no transaction. Neither fallback confirms that the request would be paid, held, or blocked.
