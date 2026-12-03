# TapeOut verification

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

OrderGuard factory() returned 0x1f09DAeFA827f02CBb40967cc91b259763760761, matching the factory address listed in TAP-02 for X Layer. The live factory deployFee() returned 10000000 wei (0.00000000001 OKB), payable separately from gas, transistor minting and circuit publication.
