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

The contract and payload have local tests. Mainnet deployment, inbox delivery, and continuous relaying are pending. [TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)
