# Additional TapeOut ecosystem tools

Xing uses TapeOut for payment decisions, TapeSend for alerts, and DeWEB plus TapeKit for wallet-free replay. I reviewed FabX and TapeCode against the current payment workflow. [DeWEB implementation](../deweb/README.md) · [TapeSend workaround](tapesend.md#official-client-compatibility-report)

## FabX

FabX documents circuit design tasks, reference vectors, on-chain tapeout, and circuit trading. Obtaining an independently authored payment-policy circuit would benefit Xing. A mining task or market listing alone does not establish that the circuit understands a Xing slot or can preserve its spend limits. The evaluated external deployment below shows why a compatibility check is required before adoption. [FabX documentation](https://fabx.tech/en/about#netlist-encoding)

## TapeCode

TapeCode offers an app builder and on-chain publishing flow. Xing already publishes the 7,350-byte replay document through the DeWEB registry and verifies its bytes and recorded decisions. A second publication surface does not remove a payment or replay step from that workflow. There is no verified TapeCode integration in the current product. [TapeCode product page](https://tapecode.ai/) · [Existing DeWEB publication](../deweb/README.md#live-replay-edition)

## Checked third-party circuit

BBBFi documents TapeGuard as a circuit for swap conditions. Its public processor is `0x9de448A1CE9537d24199B3b5355239d73aA6F591`, circuit ID `1` on X Layer. A read-only mainnet call returned four inputs, one output, zero state bits, and six gates. Its netlist hash is `0x7ec481d9e1a141296c006944c8099fef21e747fb08c632bda2f5c7805b50b29c`. [Author’s deployment](https://www.bbbfi.com/xlayer/about) · [Processor](https://www.oklink.com/x-layer/address/0x9de448A1CE9537d24199B3b5355239d73aA6F591)

```sh
cast call --rpc-url https://rpc.xlayer.tech 0x9de448A1CE9537d24199B3b5355239d73aA6F591 'circuitInfo(uint256)(uint32,uint32,uint32,uint32)' 1
```

Xing’s registry requires two output bits in every slot. The four-input Mandate slot expects a two-bit decision over mandate existence, budget and expiry. TapeGuard has a different input meaning and a single output. The registry would reject this entry. A conforming candidate needs compatible widths and semantics, provenance, and a proof that it preserves the payment guarantees before an owner can activate it through a compatible factory. The existing fork comparison uses Xing-authored candidates. [Registry checks](../src/CircuitRegistry.sol) · [Fork rehearsal](pilot-readiness.md#replay-a-compiled-policy)
