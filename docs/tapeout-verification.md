# TapeOut verification

## Replay terminology

- **Request** is one agent submission.
- **Decision** is one recorded `Decision` event.
- **Evaluation** is one circuit run on the processor. Replay repeats it at the transaction’s original block and compares the result with the decision.

## Initial protocol notes

- OKX lists the submission deadline as 7 December 2026 at 23:59 UTC. [Event page](https://web3.okx.com/xlayer/build-x-series)
- TAP-02 documents eval(uint256,bytes), step(uint256,bytes,bytes) returning (newState, outputs), and tapeout(bytes,uint32,uint32). Input and output widths in the draft allow up to 65,536 bits, including two-bit outputs. Pack LSB first. The draft's reported ABI and behavior verification is on BNB Smart Chain. Its publication fee is implementation-specific. [TAP-02](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md)
- Fusebox's public README identifies OrderGuard on X Layer at 0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355. OKX lists USDT0 at 0x779Ded0c9e1022225f8E0630b35a9b54bE713736. These are the candidates for direct RPC checks. [Fusebox README](https://github.com/0xdopewilly/fusebox) · [OKX contracts](https://web3.okx.com/pt/onchainos/dev-docs/xlayer/developer/build-on-xlayer/contracts)
- Read-only Cast calls to rpc.xlayer.tech and xlayerrpc.okx.com both failed at DNS resolution from the workspace. The chain ID, bytecode, token metadata, and target processor behavior remain unverified.

## Before phase 2

1. On a reachable chain-196 RPC, verify both contracts' bytecode and read USDT0 decimals. Resolve the processor's beacon and check its verified implementation ABI.
2. Fetch the netlist and circuitInfo for a known OrderGuard circuit. Confirm the deployed processor's two-bit output and packing with eval, then compare a known latch circuit via step with two supplied pre-states.
3. Confirm the target processor's tape-out fee, transistor requirements, permissions and listing steps. Dry-run publication before broadcasting. Measure evaluation gas with Xing's circuits before choosing Match Verifier slice width or short-circuiting policy.

## Mainnet reads from the user's terminal

The public RPC at rpc.xlayer.tech returned chain ID 196 and USDT0 decimals 6. OrderGuard circuitInfo returned (24, 1, 0, 108) for circuit 15 and (19, 1, 0, 46) for circuit 18, in input/output/state/gate order. Both samples are combinational and have one output bit.

OrderGuard eval(15, 0x000000) returned 0x01. Circuit 24 returned circuitInfo (4, 1, 2, 18). For input 0x00, step returned (0x00, 0x01) from pre-state 0x00 and (0x01, 0x01) from pre-state 0x01. This confirms that the deployed method takes supplied latch state and returns next state before output. These were external ABI smoke tests. Xing will publish and use original netlists.

OrderGuard TAPEOUT_FEE() returned 1300000000000000 wei (0.0013 OKB per circuit, before gas and transistors). Nine publications at that rate total 0.0117 OKB in processor fees. The choice of publishing processor is still pending.

A zero-input, two-output probe used the original netlist 0x0000000000000000000001000001 (NAND(0,0), NAND(1,1)). With the exact fee and a simulated native balance, OrderGuard reached ERC1155InsufficientBalance for token ID 0, quantity 2, and balance 0. This verifies acceptance of two output pins through netlist validation and confirms the burn requirement for two NAND gates. The simulated call published no circuit. An earlier malformed probe had a missing byte and is superseded by the corrected 14-byte probe.

OrderGuard factory() returned 0x1f09DAeFA827f02CBb40967cc91b259763760761, matching the factory address listed in TAP-02 for X Layer. The live factory deployFee() returned 10000000 base units. The zero-value creation simulation reached an ERC-20 allowance check for that amount, superseding the earlier interpretation as a native OKB fee.

## Historical fork rehearsal

The user's Anvil rehearsal at X Layer block 72375308 created a Xing processor, minted 100 NAND transistors for 660000000000000 wei, and published five original netlists. Each published netlist matched its local bytes. All 44 processor evaluations matched the independently checked local simulator. IDs in this run belong to the disposable fork.

- Payee Book, ID 1, all 8 inputs, hash `0x1494f1822dfdd27a10bf7c9d01d98d3de78c233303c0337b75ec286b12f8050a`
- Spend Window, ID 2, all 8 inputs, hash `0x98062eaa040dd811d53f7d86f659d1997049d236fb4198e716344ced971ce5d1`
- Duplicate Guard, ID 3, all 4 inputs, hash `0x3677d5a91b9a40cee9e4715742961a6c188f64d87171306fc7a1e363c4363fd6`
- Mandate Check, ID 4, all 16 inputs, hash `0x06373317391f88a2fe14f81905e12e65c0eb9611ac83b3bec64ffd4c8b19d3aa`
- Match Verifier byte slice, ID 5, 8 sampled inputs on the processor and all 65,536 inputs locally, hash `0x843a05966941b97323b4d0ba1957231ef0be12d86ec5a026758471f08a77d56b`

An earlier latest-block factory simulation reverted with empty data while using the standard Anvil sender. The current script uses a fresh fork account. The successful latest-block rehearsal is recorded below.

A second latest-block rehearsal with a fresh code-free sender also reverted during factory creation. A direct mainnet eth_call using the historical createCPU signature and the live deployFee likewise reverted. The live proxy implementation was 0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a, distinct from the documented historical implementation 0x74956236Ab64eD143933040B4137E8A352e4d17b. This establishes an implementation change but does not establish the new signature or cause of the revert.

The user's selector inspection found the historical createCPU selector (0x47f9b5fd) in the live implementation and classified its dispatcher as nonpayable. The rehearsal now simulates zero value first and uses deployFee only if zero value fails and the paid call simulates successfully. The subsequent runs established the ERC-20 fee requirements below.

The latest fork zero-value simulation reverted with ERC20InsufficientAllowance(factory, 0, 10000000). The factory is the spender. The fee token address and decimals remain to be confirmed from the transferFrom call. The fee-paying native call still reverted with empty data.

A direct call trace identified the fee asset as BEM at 0x60e62Efa9405d6873C5deaBD4E6CC91c25363952. The factory attempted transferFrom(sender, 0x571d447f4f24688eC35Ccf07f1D6993655F6aF15, 10000000). The rehearsal now funds and approves the exact fee on the local fork when the factory reports insufficient allowance. The end-to-end latest-block result is recorded below.

## Latest-block fork rehearsal

The user's latest-block Anvil run succeeded end to end with the upgraded factory. Processor creation consumed 10000000 BEM base units. One mint of 100 NAND transistors consumed 1000000 BEM base units. Five publications attached 1300000000000000 wei of native OKB each, for 0.0065 OKB in publication fees. Gas is separate. All five stored netlists matched their local bytes, all 44 processor evaluations matched the simulator, and all five hashes matched the historical fork run above. These transactions and circuit IDs are fork-only. The exact fork block was not captured in the output.

## Account settlement on the latest-block fork

The user's extended rehearsal published the first five circuits, checked all 44 processor evaluations, deployed the Xing registry and account, and funded it with a test ERC-20. Agent settlement simulation returned Unauthorized. The owner settled request 1. The receipt identified the stored request and recipient, and the recipient balance was 5000000 base units. Observed gas was 420426 for request and 8267323 for settlement. This settlement used 52 one-byte Match Verifier calls to cover the full 20-byte address and 32-byte amount. The actual USDT0 settlement path and optimized slice width remain to be measured. No mainnet transaction was sent.

## Phase 4 settlement and state replay on the latest-block fork

The user's latest-block extended rehearsal published all nine original circuits and matched 92 processor evaluations against the local simulator. It then replayed 60 processor evaluations at their original fork blocks using the account’s recorded decisions, including stateful calls with the emitted latch pre-state and next state. The agent's settlement attempt was rejected. Owner settlement of request 1 paid the stored recipient exactly 5000000 test-token base units and emitted a matching receipt. Observed request gas was 808093 and settlement gas was 8276962.

The rehearsal minted 167 NAND and 5 LATCH transistors. Creation and the two mint calls used 12000000 BEM base units in total. Nine publications attached 0.0117 OKB in total before gas. The first five circuit hashes matched the earlier rehearsal. The additional fork IDs and hashes were:

- Anomaly Guard, ID 6, 8 evaluations, hash `0xb98197099d158044be442c345f78580111cda9e8d217c3eeba27b06aca12b966`
- Velocity Guard, ID 7, 8 evaluations, hash `0x78157e02d874c3a304e504a2d389b70b68a18e29c809d145745d847de7f7cde9`
- Trust Ladder, ID 8, 16 evaluations, hash `0xb91d9a7993c7a4b36f533f794fedb199c8460fdadfbe0d005d5d71b1ee1bf422`
- Panic Latch, ID 9, 16 evaluations, hash `0x04c8eeceed446026d02122ef178695a738477d7fcb74a29db1bdd4aa96cb3499`

The run used a disposable fork and a test ERC-20.

## Phase 5 USDT0 rehearsal

The user's latest-block X Layer fork rehearsal used the real USDT0 contract at 0x779Ded0c9e1022225f8E0630b35a9b54bE713736. The factory funded the new account with 5000000 USDT0 base units, the agent's settlement simulation reverted with Unauthorized, and owner settlement paid the stored recipient exactly 5000000 base units. The run matched 92 circuit evaluations and replayed 60 processor evaluations at their original fork blocks using the account’s recorded decisions. Observed gas was 808093 for request and 8291094 for settlement. All nine circuit hashes matched the Phase 4 run. The run was confined to Anvil.

## X Layer mainnet deployment

The completed chain-196 deployment recorded processor `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a`, registry `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`, and Xing factory `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`. Circuit IDs 1 through 9 were published and their stored bytes were checked against Xing's original netlists. See the [deployment manifest](../deployments/xlayer.json) for the transaction hashes and netlist hashes. The demo account and live settlement scenarios are recorded below.

## Mainnet demo scenarios

The deployed account received 5 USDT0. Its separate agent received at most
0.001 OKB for transaction gas and held zero USDT0. The owner wallet also served
as the demo recipient. The six request transactions and three manual settlements
in the [mainnet demo journal](../deployments/xlayer-demo.json) reproduced the
manual review, trust promotion and anomaly reset, mandate auto-payment, and
above-cap fallback cases. All 255 circuit evaluations matched during
historical replay. A second replay in the Web UI matched all eight evaluations
from the live anomaly request.

## Live wallet signing through the Web UI

The owner used Account → Funds to sign a 0.01 USDT0 deposit on X Layer
mainnet. The receipt succeeded in block 77535091 with 43,800 gas used.
The USDT0 Transfer log identifies the funded owner as sender, the demo
Xing account as recipient, and 10,000 token base units. Historical balance
reads at the prior block and the receipt block showed 4.79 and 4.80 USDT0.
[Deposit receipt](https://www.oklink.com/x-layer/tx/0x38f44e9ddda168e715cf2525a1aae4e6a171f4f5f16d5aeead1a2999f21bfe7a)
