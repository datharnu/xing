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

The verifier checks the Xing receipt, actual USDT0 transfer, and historical replay. It records the evidence in `deployments/xlayer-demo.json`.
