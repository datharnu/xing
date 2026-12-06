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

Requests #9–#11 were team-run tests using the existing demo owner and agent. They demonstrate payments to distinct recipient addresses. Independent second-owner onboarding remains unverified. [Pilot evidence](pilot-readiness.md#mainnet-pilot-handoff)

Request #9 recorded 0.01 USDT0 for the separate recipient, and Railway delivered its pending alert. The later settlement reverted with no token transfer. A historical read at block 77597047 showed status 2 (pending), but the request's expiry timestamp, 1796346001, was already below the block timestamp, 1796366083. The contract rejects settlement once that window closes. [Request #9](https://www.oklink.com/x-layer/tx/0xd415c5569062950a991c17ad08eb33145d7fff741e4e60d2e2103f80cede2b14) · [Pending alert](https://www.oklink.com/x-layer/tx/0x8efe30bce567b8d2f679608863372cfaeb411ce170f1cc9cc41c922e034fb98b) · [Reverted settlement](https://www.oklink.com/x-layer/tx/0x5ff902a595535771ad895fd026b7a3373ace1ba2c71bb058017808b0a35b2056).

Request #10 settled on X Layer at block 77598440. The transaction settled a recorded request using the owner’s authority. Request #11 below provides the browser-wallet approval evidence. Xing's `Receipt` and the USDT0 `Transfer` both identify `0x5953fa04f87f68282555a9e7a927a5a8102905cc`, which differs from the owner, agent, Xing account, and earlier demo recipient. The recipient went from 0 to 0.01 USDT0, and the Xing account went from 4.80 to 4.79 USDT0. The recorded processor evaluations matched when replayed at their original blocks. [Agent request](https://www.oklink.com/x-layer/tx/0x620879f285d850e3444a28b70df45ec1bfce1ddcc4165a532ea29dc6c2ac4686) · [Owner settlement](https://www.oklink.com/x-layer/tx/0x746956919f408ef123ada256be9cdd27eea9eb5a5eab80ab6e489d966985e922).

TapeSend delivered the settled alert for request #10 to the owner’s inbox at index 7. [Delivery transaction](https://www.oklink.com/x-layer/tx/0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85) · [Inbox digest evidence](tapesend.md#hosted-relay-cutover).

## Request #11 and automatic Telegram alerts

On 5 December 2026 the registered agent submitted request #11 for 0.01 USDT0 to `0x708ad0629a57d05670a3d5950b1dbe5a5f6e5c18`. At block 77708721 the demo owner called `settle(11)` successfully. The Xing `Receipt` and the USDT0 `Transfer` match the requested recipient and 10,000 base units. The chain identifies the owner as the signer. The owner confirmed selecting **Approve and settle** in the Xing workspace and approving the transaction in their browser wallet. [Agent request](https://www.oklink.com/x-layer/tx/0x8db0ae527fd614d4f42080ab44228523f41f9070a0a21440ceb51ac385b1e5dc) · [Settlement receipt](https://www.oklink.com/x-layer/tx/0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930)

The recipient confirmed that the live worker sent both the pending and settled messages to their private Telegram chat. Their links verify the two TapeSend digests at inbox indices 8 and 9. [Pending alert proof](https://xing-psi-blond.vercel.app/inbox?tx=0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11) · [Settled alert proof](https://xing-psi-blond.vercel.app/inbox?tx=0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da)
