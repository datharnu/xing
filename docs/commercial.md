# Commercial assumptions and alternatives

## Proposed pricing example

**ASSUMPTIONS — proposed and untested.** Assume a team runs 5 agents at 200 screened requests per agent each month for 12 months. Assume the team pays both a per-request fee `f` and a monthly team subscription `m`, in the same currency. **TODO:** choose and test the fee `f` and subscription price `m`. The current demo collects no Xing fees.

- Monthly volume = 5 × 200 = **1,000 screened requests**.
- Annual volume = 1,000 × 12 = **12,000 screened requests**.
- Monthly fees = `1,000 × f + m`. Annual fees = `12,000 × f + 12 × m`.

**One bad payment versus a year of fees.** Use the recorded **0.16 USDT0** invoice as the amount in a hypothetical loss to the wrong recipient. If pricing is denominated in USDT0, avoiding that loss would cover one year of fees only if `12,000 × f + 12 × m ≤ 0.16 USDT0`. The recorded invoice was held for review and did not become a loss. **TODO:** use a prospect’s actual loss exposure and test willingness to pay. [Recorded trust-reset request](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

## Competition

These are different layers of the payment stack. The comparison describes the linked examples and specifications. Individual deployments can add policies or approval flows.

| Approach | Who holds funds | Static or stateful rules | Replayable audit trail | Owner approval flow |
| --- | --- | --- | --- | --- |
| Xing | Owner-controlled Xing contract | Limits plus on-chain trust and freeze state | Decision inputs, outputs and latch state support replay at the receipt block | Pending requests enter the owner queue |
| [Safe modules](https://docs.safe.global/advanced/smart-account-overview) | Safe smart account | Depends on the enabled module or guard. Allowance modules can track limits over time | On-chain execution is inspectable. Rule event coverage depends on the module | Owners approve Safe transactions. Enabled modules can execute under their own permissions |
| [ERC-4337 smart accounts with session permissions](https://eips.ethereum.org/EIPS/eip-7715) | User’s smart account | The account and permission implementation define constraints and state | User operation and execution can be inspected. Policy reconstruction depends on implementation and logged data | Owner grants scoped permission. Per-payment approval depends on account logic |
| [x402-style spend limits](https://github.com/x402-foundation/x402/blob/main/specs/x402-specification-v2.md) | Payer’s configured wallet or smart account | Protocol authorizes a payment against resource requirements. Cumulative limits depend on payer tooling | Settlement can be inspected on the relevant chain. Off-chain policy events depend on the integration | Payer authorizes the payment payload. Shared owner queues are implementation-specific |
| [Pre-sign checkers](https://tenderly.co/blog/changelog/read-write-simulate-in-tenderly-explorer/) | Existing signer’s wallet or contract | Simulation can read chain state. Enforcement depends on the signer or account policy | A simulation can be reproduced with its inputs and state. It is separate from the final execution receipt | The signer reviews the preview and decides whether to sign |
| [Fusebox, TapeOut on X Layer](https://github.com/0xdopewilly/fusebox) | Funded Fusebox agent wallet contract | On-chain circuit fuses include a daily limit. Fusebox also documents a preflight option | Fuse checks run in the payment transaction. See project docs for available proof output | Supports multiple signers for large payments through a fuse |

**TODO:** add additional TapeOut agent-payment entries once their public source and behavior can be verified.

## Demand evidence

- **TODO:** add a real, attributed user quote with permission.
- **TODO:** add survey results with dates, recruiting method, and sample size.
- **TODO:** add confirmed pilot interest and the use case being evaluated.

## Go-to-market

Proposed channels are developer communities, the wallet-free demo, and an npm distribution containing the TypeScript SDK and MCP server. Use the [source package and quickstart](agent-integration.md) today. **TODO:** confirm the npm scope, publish the package, and verify the public install command.
