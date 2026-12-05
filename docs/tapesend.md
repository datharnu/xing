# TapeSend alerts

XingHerald relays pending, blocked, and settled request states to an owner-held TapeSend endpoint. The contract works alongside the deployed payment account. Delivery is a separate transaction and can be sponsored by a dedicated gas payer. It checks the request on chain and sends each state at most once. A pending state must be relayed before the request expires or changes state.

The first version sends public TAP-10 messages to a public inbox selected by the owner. The payload includes a request ID and status. It omits the amount, payee, and memo. A recipient with a usable encryption key requires a sealed-message implementation.

1. Open the sender circuit's X Layer container. Keep a separate inbox circuit in the Xing owner's wallet. Its container can stay unopened for public alerts. Verify that the chosen inbox client can display alerts at the unopened endpoint.
2. Check the X Layer Hub address, the active implementation, and both circuit endpoints against TAP-10. Deploy `XingHerald` with the Xing owner wallet and configure the two processor addresses and circuit IDs in sender, inbox order.
3. Transfer the sender circuit to the herald. The owner can disable alerts and reclaim that circuit. Keep the inbox circuit in the owner's wallet.
4. Preflight one eligible request ID with the command below. To deliver, repeat with `--broadcast`. Check for `AlertDelivered`, the Hub's `Sent` event, and the message in the recipient inbox.

```sh
python3 -B circuits/relay_alerts.py --herald HERALD_ADDRESS --account RELAY_KEYSTORE REQUEST_ID
```

## Mainnet evidence

The X Layer opener from [TAP-10 Deployments](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md#deployments) returned `FEE() = 80000000000000000` wei (0.08 OKB) at the block before each opening. Both successful transactions sent exactly that value to the opener, and `isOpened` changed from false to true for each ID on processor `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a`. These were retrospective chain reads. No record has been located showing the fee was displayed to the signer before signing.

- Circuit #1: fee read at block 77545899, opened at block 77545900. [Opening receipt](https://www.oklink.com/x-layer/tx/0xfa4be734c150ae19a3c62189506da9669d966a849deb84a1d41d16c2bf25a745).
- Circuit #2: fee read at block 77546557, opened at block 77546558. [Opening receipt](https://www.oklink.com/x-layer/tx/0x33059071ebf5fd62256d8245beb38ff2b4a235d64d33395acef1488d31c7ffe8).

- Original herald: `0xe784a435f3b2da5a3c633b44c271a299499fdf4d`. [Deployment](https://www.oklink.com/x-layer/tx/0xab13e726c3f0e8850e8113b3667bc8d1ce62c900d230b6e01f119ec454065501) · [Initial circuit #1 transfer](https://www.oklink.com/x-layer/tx/0x5c5aeb0c25f8c01696ca34e6332fb247a3e96f60e37c670a2e049c1657e5e49a).
- Circuit #1 sent a public “Settled request #1” alert to the unopened circuit #2 inbox at `0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`. [Delivery transaction](https://www.oklink.com/x-layer/tx/0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9).
- The Hub returned inbox count 1 and the expected sender at index 0. Independently computing `keccak256(ref || keccak256(payload))` from the 123-byte public payload matched `inboxAt`: `0x1c78e5f88c92b52ba68def9574ed5a3ff494a462c46d0d6d9a366c1ed6637e3d`. The Xing console includes a read-only proof view at `/inbox`.

Protocol reference. [TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)

### Restricted herald migration

The restricted herald exposes `post(to, ref, payload)`. It checks the crier, destination, current request status, and exact payload generated from the Xing account. Only the owner can rotate the crier, pause alerts, or reclaim the circuit. The public message includes the request ID, status, amount in USDT0 base units, and the last eight hex characters of the payee address.

`circuits/watch_alerts.py` preflights each eligible state and uses the dedicated crier keystore for optional broadcast. The polling relay can only see states that still exist when it polls. A pending request that settles or expires between polls may only produce the later alert. Local authorization tests passed. The X Layer fork rehearsal passed at block 77546258. The migration reused circuit #1 and paid 0.000021270241063512 OKB across three successful transactions.

- Deployed restricted herald `0x240dE4C112A23E206C41a2b805F12D9AE4B85599` with crier `0x295E4685ca82a320C493BD06e0A3457Dc4859f98`. [Deployment receipt](https://www.oklink.com/x-layer/tx/0x21cc8c7f1dfa68271b921db5ea6f45346a9c0a05883340bbc9c8db8610106bbf).
- Returned circuit #1 to the owner. [Reclaim receipt](https://www.oklink.com/x-layer/tx/0xaeb906c03dda4c470a3221fbfd46a9f147aacafd923eed312175a6adfe55fb38).
- Transferred circuit #1 from the owner to the restricted herald. [Transfer receipt](https://www.oklink.com/x-layer/tx/0x0f224a2301a6aa463739d880931f2b10710272104208d72cd59465797e7f5533).

The crier received 0.00003 OKB for alert gas. The funding fee was 0.000000420000021 OKB. [Funding receipt](https://www.oklink.com/x-layer/tx/0xc4a35e9d912732bcaf3c6be1e4c22943fd4a055df1763c698ce7cd9a6d17d10c).

The one-time crier run delivered three settled alerts. Each successful receipt contains the Hub send and the herald delivery event for the same inbox endpoint. Execution gas cost 0.000012997453426146 OKB total.

- Request #2, inbox index 1. [Receipt](https://www.oklink.com/x-layer/tx/0xbc989b3dc7a99933f2e53918bfa685854d661144cfb94b8afeab18fec57fc7c2).
- Request #3, inbox index 2. [Receipt](https://www.oklink.com/x-layer/tx/0x2668213c180508819f5383536fb8fd7a660e29d84f76008da96ef5c545641bc7).
- Request #5, inbox index 3. [Receipt](https://www.oklink.com/x-layer/tx/0x29020a2b648a2f35a01d2633cdf78f8feb447743d6bba011555bbc228af86ef1).

A direct Hub read confirmed four total inbox messages after the one-time run. Continuous read-only polling ran successfully. It found no eligible alerts, quoted 0 OKB for each poll, and showed a crier balance of 0.000017002546573854 OKB. The unattended relay first started on the Mac and was then moved to Railway. The first hosted delivery is verified below. Start it at request ID 2 to avoid repeating the confirmed settled alert for request #1. The hosted fallback viewer verified the original alert digest without a wallet. It displayed four inbox entries after the one-time run and six after the two Railway test deliveries. [Fallback inbox viewer](https://xing-psi-blond.vercel.app/inbox). TapeSend delivery is verified on chain; the official client does not yet display X Layer messages because it does not recognise the live hub implementation; Xing's inbox view reads the same hub and verifies digests. The official source client at commit `ebf861b` read five entries from circuit #2 at block `0x49f9111` and passed its circuit check. It hid the entries because the live Hub implementation `0xf6b86f44bd039bacc8d3670971d556202d579261` differs from the only allow-listed X Layer implementation, `0xdcc57797089ebd9f26e686379a4323f353a3f9c6`. The verified DeWEB upload and activation receipts are recorded in the [DeWEB notes](../deweb/README.md).


### Unattended judging limits

The local relay can sign only the X Layer `post` call to the deployed Xing herald using the dedicated crier keystore. It simulates and estimates each alert before sending. The deployed contract enforces the crier role, canonical public payload, and one delivery per request and status. The public body contains request ID, status, amount, and payee suffix.

The local process allows 230,000 gas and 40,000,001 wei per gas per attempt, up to 0.00000920000023 OKB in execution gas. The same local ledger allows ten attempts per day in Africa/Lagos time, including attempts with uncertain outcomes. The process requires enough crier balance for the full cap and refuses a balance above 0.02 OKB. Approval expires at the end of December 17, 2026 in Lagos. The operator confirmed the updated Railway deployment started. The gas limits, daily counter, and expiry apply to the local relay. Anyone with the crier key could bypass those local limits and spend its balance, but the contract still limits its herald permissions. After judging, stop the relay and separately simulate and approve sweeping any remaining OKB.

### Hosted relay cutover

The Docker worker uses the Xing repository root as its build context and `relay/Dockerfile` as its Dockerfile. It starts in read-only mode and prints the X Layer crier balance and fee estimate on each poll. Run one background worker with a 1 GB persistent disk mounted at `/var/data`. No public port is needed.

Before enabling broadcast, verify the hosted read-only logs, stop the local relay, and preserve the local daily counter in `/var/data/xing/crier-daily.sqlite3`. Check for any transaction with an uncertain outcome before switching hosts. If the ledger cannot be migrated, keep the host read-only until the next Lagos calendar day so the switch cannot reset that day's cap.

On Render, configure the encrypted crier keystore as the host secret file `xing-crier` and its unlock password as the host secret file `xing-crier-password`. Set `XING_RELAY_MODE=broadcast`. The worker requires the persistent disk and uses the existing gas caps and expiry. Remove both host secrets and suspend the worker after judging.

Railway deployed the worker in read-only mode and completed two X Layer polls. Both showed a crier balance of 0.000017002546573854 OKB and no eligible alerts. [Railway deployment](https://railway.com/project/62735f0f-648d-487b-8678-edc99eae14be/service/1bc720e8-6f02-434d-93fe-2294f90cb83d?id=60a73235-df33-403d-9e79-dd832d608ada).

On Railway, use a volume mounted at `/var/data` and sealed service variables named `XING_CRIER_KEYSTORE_JSON` and `XING_CRIER_PASSWORD` when ready to switch to broadcast. The Mac relay was stopped with zero attempts in its daily ledger. Railway mounted the persistent volume and entered broadcast mode after validating the dedicated crier keystore. The first hosted alert was delivered successfully. The agent created pending request #7 at block 77563234 without transferring USDT0. Railway simulated the alert and posted it 12 seconds later at block 77563246. The Hub and herald logs agree on the owner endpoint and zero-based inbox index 4. The public message reads “Pending request #7 | amount: 1 USDT0 base units | payee ending 0000dead”. The hosted alert used 212,012 gas and paid 0.000004240240212012 OKB, with zero L1 fee. [Agent request](https://www.oklink.com/x-layer/tx/0xb601f0ed59f642dfdbad3d12a25550e056a6c6d31445deef6aa9bcea0037bb44) · [Railway alert receipt](https://www.oklink.com/x-layer/tx/0x44c17a039e4c0d474e9afe00615be465984dcdce7c8f34fc5228a2561530ebc7).


### Inbox digest readback

A direct Hub read at X Layer block 77568669 returned five entries. The successful `Sent` events decoded as settled requests #1, #2, #3 and #5 and pending request #7. Each event matched the stored sender, block, and `keccak256(ref || keccak256(payload))` digest.

- Index 0, settled #1: `0x1c78e5f88c92b52ba68def9574ed5a3ff494a462c46d0d6d9a366c1ed6637e3d`
- Index 1, settled #2: `0x77f00ddfebeb82da254b21ff1a73a9d1d010988623f485201207bb65767c6ca3`
- Index 2, settled #3: `0xf145d9793c943482e9407aff2ca8a3c2abd6c1e56ec9c34886e177930002fc51`
- Index 3, settled #5: `0x49d23b7915d7e670c7e2f159cab7a6bef4d1e32ad9f36c6a2712d1603f40693e`
- Index 4, pending #7: `0x84ac6bcf625a5e70d98c3e9fff8ab0a9033e76cbb90a6326bdecbc0626a85d36`

No blocked request existed at that readback block. A later test submitted 250,001 USDT0 base units, one unit above the single-payment cap, and Xing blocked request #8 without transferring USDT0. Railway posted the public blocked alert 16 seconds later, at inbox index 5. It used 213,300 gas and paid 0.000004266000213300 OKB in execution gas. At block 77569096, a direct read confirmed six inbox entries and `delivered(8, 1) = true`. The blocked alert’s `Sent` digest matched `inboxAt` at index 5: `0x37e6c32d8a76990b8f9b459dc4040cb761304f897ce300c35d4f96a23d2700a1`. Pending, blocked and settled alerts now all have successful mainnet receipts and matching stored digests. [Blocked request](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [Railway blocked alert](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee).

The owner subsequently topped up the crier by 0.00003 OKB at block 77573026. Execution gas for the top-up was 0.000000420000021 OKB. Railway then delivered pending request #9 at inbox index 6. At block 77573468, the Hub count was seven, and `inboxAt` matched the decoded `Sent` digest `0xdaf778f1e9ad9e12b99b68a0d0fa0ef55dbf016c492c216a1e0636e25be60a0f`. The crier balance after delivery was 0.000034234545935454 OKB. [Agent request](https://www.oklink.com/x-layer/tx/0xd415c5569062950a991c17ad08eb33145d7fff741e4e60d2e2103f80cede2b14) · [Fresh alert receipt](https://www.oklink.com/x-layer/tx/0x8efe30bce567b8d2f679608863372cfaeb411ce170f1cc9cc41c922e034fb98b). [Top-up receipt](https://www.oklink.com/x-layer/tx/0x705b1218d5f20a95696f9a61f6f802767ce38196124b04a7bd902633232addf7).

For the separate-recipient payment, Railway delivered the settled alert for request #10 at inbox index 7. The decoded `Sent` event matched the stored `inboxAt` digest `0x1907f16b21aa7baaaf0e3f53962f460f21474e14188cbcf0643f35acf8820fe2`. The readback found the settled alert for #10. The fresh pending-delivery proof remains request #9. [Settled alert receipt](https://www.oklink.com/x-layer/tx/0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85) · [Payment proof](separate-recipient.md).

### Xing’s digest-verifying reader

The public reader covers the display gap in the official client. For each recorded delivery, it decodes `Sent`, checks the endpoint and index, computes `keccak256(ref || keccak256(payload))`, and checks digest, sender and block against `inboxAt`. The reader reports a match only after a live read succeeds. [Verification implementation](../web/app/inbox/screen.tsx) · [Public inbox](https://xing-psi-blond.vercel.app/inbox)

### Official client compatibility report

At X Layer block 77708734, the Hub proxy’s ERC-1967 implementation slot pointed to `0xf6b86f44bd039bacc8d3670971d556202d579261`. Its 12,890-byte runtime hashed to `0x3857c713f83a7659641fffa2e5f10d1e43962954115773d49b01eb815f524b9e`. TapeKit commit `ebf861b` pins `0xdcc57797089ebd9f26e686379a4323f353a3f9c6` for X Layer. At the same block, that address had 12,700 runtime bytes with hash `0xf97f9432aefd6f305f610fbe6c789a8f4facfc251fcaf39e06d8c1f2c2881b61`. An implementation review is needed before the official client can accept the deployed bytes. [TapeKit pin](https://github.com/TapeOutProtocol/TapeKit/blob/ebf861b/send/module/src/chain.js) · [Live alert at that block](https://www.oklink.com/x-layer/tx/0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)

The [diagnostic patch](evidence/tapekit-hub-compatibility.patch) adds the observed implementation and the client’s pinned addresses to the existing warning. It keeps the implementation check, message filtering and send protection in place. The upstream maintainers still need to review the implementation before correcting the pin. The patch passed its regression test, TapeSend’s production build, the TapeKit kernel tests and the TapeSend module tests.

To reproduce in a TapeKit checkout at `ebf861b`, use `git apply --unidiff-zero /absolute/path/to/tapekit-hub-compatibility.patch` and run `npm --prefix apps/tapesend test`.
