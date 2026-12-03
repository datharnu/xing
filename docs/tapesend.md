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

- Herald: `0xe784a435f3b2da5a3c633b44c271a299499fdf4d`.
- Circuit #1 sent a public “Settled request #1” alert to the unopened circuit #2 inbox at `0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed`. [Delivery transaction](https://www.oklink.com/x-layer/tx/0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9).
- The Hub returned inbox count 1 and the expected sender at index 0. Independently computing `keccak256(ref || keccak256(payload))` from the 123-byte public payload matched `inboxAt`: `0x1c78e5f88c92b52ba68def9574ed5a3ff494a462c46d0d6d9a366c1ed6637e3d`. The Xing console includes a read-only proof view at `/inbox`. Official TapeSend inbox UI display and continuous relaying are pending.

Protocol reference. [TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)

### Planned restricted relay

The restricted herald exposes `post(to, ref, payload)`. It checks the crier, destination, current request status, and exact payload generated from the Xing account. Only the owner can rotate the crier, pause alerts, or reclaim the circuit. The public message includes the request ID, status, amount in USDT0 base units, and the last eight hex characters of the payee address.

`circuits/watch_alerts.py` preflights each eligible state and uses the dedicated crier keystore for optional broadcast. The polling relay can only see states that still exist when it polls. A pending request that settles or expires between polls may only produce the later alert. The restricted herald and relay are not deployed. Local authorization tests pass. The mainnet fork rehearsal is required before migration.
