# Separate-recipient payment

Use a public X Layer recipient address you control, distinct from the demo owner and agent. It can start with a zero balance. Run from the repository root with the existing `xing-agent` keystore. The request costs agent gas and targets a 0.01 USDT0 transfer.

```sh
python3 -B circuits/demo.py recipient-request --recipient YOUR_PUBLIC_RECIPIENT_ADDRESS
```

Open the workspace for the demo account at `/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b&workspace=1`. Connect the owner wallet, open Requests, and select the ID printed by the script. Compare the recipient and amount before clicking **Approve and settle** and signing in your wallet.

Verify the successful wallet transaction from the repository root.

```sh
python3 -B circuits/demo.py recipient-verify --settlement YOUR_SETTLEMENT_TRANSACTION_HASH
```

The verifier checks the Xing receipt, actual USDT0 transfer, and historical replay. The original [mainnet demo journal](../deployments/xlayer-demo.json) covers requests #1–#6. The later separate-recipient receipts are linked below.


## Mainnet rehearsal

Request #9 recorded 0.01 USDT0 for the separate recipient, and Railway delivered its pending alert. The later settlement reverted with no token transfer. A historical read at block 77597047 showed status 2 (pending), but the request's expiry timestamp, 1796346001, was already below the block timestamp, 1796366083. The contract rejects settlement once that window closes. [Request #9](https://www.oklink.com/x-layer/tx/0xd415c5569062950a991c17ad08eb33145d7fff741e4e60d2e2103f80cede2b14) · [Pending alert](https://www.oklink.com/x-layer/tx/0x8efe30bce567b8d2f679608863372cfaeb411ce170f1cc9cc41c922e034fb98b) · [Reverted settlement](https://www.oklink.com/x-layer/tx/0x5ff902a595535771ad895fd026b7a3373ace1ba2c71bb058017808b0a35b2056).

Request #10 settled on X Layer at block 77598440. The transaction settled a recorded request using the owner’s authority. A verified browser-approval recording is still a TODO. Xing's `Receipt` and the USDT0 `Transfer` both identify `0x5953fa04f87f68282555a9e7a927a5a8102905cc`, which differs from the owner, agent, Xing account, and earlier demo recipient. The recipient went from 0 to 0.01 USDT0, and the Xing account went from 4.80 to 4.79 USDT0. The recorded processor evaluations matched when replayed at their original blocks. [Agent request](https://www.oklink.com/x-layer/tx/0x620879f285d850e3444a28b70df45ec1bfce1ddcc4165a532ea29dc6c2ac4686) · [Owner settlement](https://www.oklink.com/x-layer/tx/0x746956919f408ef123ada256be9cdd27eea9eb5a5eab80ab6e489d966985e922).

TapeSend delivered the settled alert for request #10 to the owner’s inbox at index 7. [Delivery transaction](https://www.oklink.com/x-layer/tx/0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85) · [Inbox digest evidence](tapesend.md#hosted-relay-cutover).
