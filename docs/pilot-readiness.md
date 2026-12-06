# Prepare a Xing pilot

## Owner setup

Use a fresh owner wallet and a separate request-only agent wallet. Start with manual approval, low limits, and a small balance. Both signers need OKB for gas. Connect the owner, create and fund the Xing account, then connect the registered agent in the Agent tab and submit one intended request. Reconnect the owner, inspect the stored amount and recipient, sign approval, and verify the transaction receipt and TapeSend inbox entry. Record the creation, request, settlement, and alert hashes.

For a real pilot, record one consenting outside owner and the invoice workflow they tried. Count distinct outside owner addresses and one screening per account and request ID. Exclude team and test wallets. Ask which actions they would repeat, which exceptions they want reviewed, and whether the proposed team plan fits. Keep invoice data and user feedback private unless they agree to share it. Track RPC fees, alert delivery cost, onboarding effort, and support separately from projected revenue. [Pilot targets and measurement](BUSINESS.md#pilot-targets)

### Outside-user counter

Add consenting pilot owners’ public wallet addresses to the web deployment’s `XING_OUTSIDE_OWNERS` setting after they agree to be counted. Use a comma-separated list and exclude all team and test wallets. The status page verifies each owner’s account against the deployed factory and counts distinct screened requests over the latest 500 blocks. It displays totals. To verify the first pilot, check that the owner total rises after account creation and that the screening total rises after their first request. An unconfigured cohort means no outside-user count has been established. [Public counter](https://xing-psi-blond.vercel.app/api/usage) · [Status page](https://xing-psi-blond.vercel.app/status)

### Mainnet pilot handoff

No independent second-owner mainnet onboarding is recorded. Request #11 used the existing demo owner. The browser fork rehearsal used team-created test wallets. For any second-wallet run, label the participant as team-created or independent and record who controlled the owner wallet and who completed the hosted UI steps. To verify self-serve mainnet onboarding, collect public receipts for account creation, funding, agent screening, and owner approval. [Customer evidence log](customer-log.md)

The participant controls both wallets. The owner wallet needs USDT0 for the agreed small payment and OKB for account setup, deposit, payee setup and approval. The agent wallet only needs OKB for request gas. Use the wallet’s gas estimates before funding. The recipient does not need funding to receive USDT0.

1. From the hosted UI, create a new Xing account with the agent address and manual approval. Fund the account for the agreed test amount and save the intended payee.
2. Connect the registered agent and submit the request through the Agent screen. Switch back to the owner and verify the recipient and amount before signing settlement.
3. Keep the creation, deposit, payee update, request and settlement hashes. With permission, record whether they completed the steps independently and whether they want their owner address included in the public counter.

### Browser rehearsal

On 5 December 2026, a Chromium rehearsal with team-created test wallets and a test wallet adapter completed the owner and agent journey on a disposable Anvil fork of X Layer at block 77598440. The browser created a fresh account, deposited 1 USDT0, switched to the registered agent, submitted a 0.01 USDT0 request, then switched back to the owner and approved it. The settlement receipt and token transfer matched the request and credited the separate recipient exactly 10,000 base units.

The rehearsal caught an account-switch listener retaining an earlier workspace state. The wallet events now use the current account and role. Local fork settlement hash: `0x8b7e0c03101828d0cc619ab3a43088c8a50ec82f36094460e9cd5d5e56b5404d`. This hash belongs to the disposable fork. Separately on mainnet, the owner confirmed approving request #11 through Xing and signing in their browser wallet. Its receipt and USDT0 transfer matched the request. [Verification scope](VERIFY.md) · [Request #11 evidence](separate-recipient.md#request-11-and-automatic-telegram-alerts)

## Replace a request-only key

The updated account source adds owner-only `rotateAgent`. The owner freezes the account first, rotates to a different agent address, reviews the policy, and then explicitly unfreezes. The old key loses request authority. Existing pending requests from before the rotation can be rejected, and their IDs cannot be settled. The owner can withdraw during a freeze.

The mainnet demo predates rotation. Freeze and withdraw through its owner controls if recovery is needed, then plan a migration to a newly deployed compatible factory. The current factory permits one account per owner address. Re-create payee settings and mandates deliberately and leave historical receipts at the old account. A new deployment and a signed owner migration are separate from the recorded demo. [Account source](../src/XingAccount.sol) · [Rotation test](../test/XingAccount.t.sol)

For the compromised-agent rehearsal, submit a pending request with the original demo agent on a rotation-enabled test account. As owner, freeze the account, rotate to a replacement key, review the settings, and unfreeze. Verify that the original key’s new request is refused and that the pending request created before rotation cannot settle. Then show one replacement-agent request completing with a matching receipt. Capture those outcomes before onboarding teams for recurring payments.

## Replay a compiled policy

Open `/policies` in English or `/zh-CN/policies` in Simplified Chinese. The catalog shows the deployed suite and four compiled previews for the Anomaly Guard slot. You can select whether routine invoices require review and whether invoices without a baseline are blocked. The displayed values come from the generated certificate.

```sh
python3 -B circuits/compile_policy.py --review-routine
python3 -B circuits/compile_policy.py --check-catalog
```

The verifier evaluates the encoded NAND records independently of the builder across all eight possible pin patterns per profile. It checks the reference truth table and confirms each candidate is at least as restrictive as the pinned Anomaly Guard. Each report contains the netlist and its Keccak-256 hash. The catalog shows candidates for review. Mainnet activation requires publishing compatible circuit bytes, account-level testing, and explicit owner selection during account creation with a compatible registry. No marketplace purchase or fee transfer is enabled. [Catalog artifact](../deployments/xing-policies.json) · [Compiler](../circuits/compile_policy.py)

To reproduce the account-level rehearsal with an X Layer RPC and Foundry on PATH, run this in an environment with port 18545 free. The script signs against local Anvil only and uses a test token by default.

```sh
XING_REVIEW_POLICY_REHEARSAL=1 XING_SETTLEMENT_REHEARSAL=1 \
XLAYER_FORK_BLOCK=77598440 python3 -B circuits/rehearse.py
```

On the fork of block 77598440, the owner selected the policy by creating each account through its own factory. The two registries pinned the same eight other entries and differed in the Anomaly Guard slot. Both guards matched all eight expected TapeOut processor outputs. Both accounts screened a routine invoice with the same amount, balance, baseline and mandate terms.

- The baseline guard returned `0x00` and the request paid the recipient 5,000,000 test-token base units in the screening transaction.
- The compiled review guard returned `0x02` and the recipient received zero units during screening. The owner settled all 5,000,000 base units in a separate transaction. The agent's attempt at manual settlement was refused.

All 120 decisions matched when replayed at the recorded fork blocks, 60 for each policy. The published candidate bytes in this run matched netlist hash `0x2b9b0814ab8ac02b859eb7b3e9a99cba85b773825a27aea67f9245e565173ecb`. The accounts and transactions belong to the disposable fork. [Rehearsal source](../circuits/rehearse.py)

## Telegram phone alerts

The notification worker reads confirmed delivery events from the deployed demo herald. It asks Xing to verify the TapeSend payload and digest against the stored on-chain inbox before formatting a notification. Each message contains a status, request number, and exact alert link. All approval authority stays with the Xing owner wallet.

With the updated console running locally on port 3189, use the recorded block for request #7 to preview the pending notification without contacting Telegram.

```sh
python3 -B relay/telegram_alerts.py --origin http://127.0.0.1:3189 \
  --from-block 77563246 --state /tmp/xing-alert-demo.sqlite3
```

The dry run on 5 December 2026 verified request #7 and formatted a pending-review notification with its exact proof URL. The demo owner later triggered a live test from the deployed web inbox and confirmed that the hosted worker’s Telegram message reached their phone. The test message linked directly to the recorded TapeSend alert for payment #10. When request #11 was created and settled, the demo owner confirmed receiving both automatic Telegram messages. Both linked TapeSend digests were verified on X Layer. [Web test proof](https://xing-psi-blond.vercel.app/inbox#settled-alert) · [Request #11 and automatic alerts](separate-recipient.md#request-11-and-automatic-telegram-alerts)

Create a bot through [BotFather](https://t.me/BotFather) and start a private conversation with it from the phone you want to test. Configure `XING_TELEGRAM_BOT_TOKEN` and `XING_TELEGRAM_CHAT_ID` through the worker host’s secret settings. Telegram’s [getUpdates method](https://core.telegram.org/bots/api#getupdates) returns the private chat ID in the bot's incoming message. Keep bot secrets outside the repo and chat transcript.

To test from the deployed website, open the [Telegram section of the inbox](https://xing-psi-blond.vercel.app/inbox#telegram) and select **Send live Telegram test** with the demo owner wallet. The wallet signs a short-lived message. The hosted worker verifies the signer against `XING_TELEGRAM_TEST_OWNER`, checks the recorded TapeSend alert for payment #10, then sends a labeled message to the configured private chat. This exercises hosted delivery and the payment proof link. A new TapeSend event is a separate test of automatic delivery.

For a single sample after the updated site is deployed, use the same command with its public HTTPS origin and opt in with `--send`. The SQLite state records completed transactions and binds them to the configured chat. Use an empty state file only for an intentional replay or a different subscription. A Telegram timeout or process crash between delivery and the durable write can yield a duplicate on retry. Phone lock-screen delivery also depends on the device’s Telegram notification settings.

To host continuous delivery separately from the TapeSend crier, use the relay image with `XING_RELAY_MODE=telegram-send`, `XING_PUBLIC_ORIGIN`, `XING_TELEGRAM_FROM_BLOCK`, and a mounted `/var/data` volume. Use `telegram-preview` to leave delivery disabled. An optional `XING_TELEGRAM_HEALTH_PORT` serves only the worker mode, last successful poll and last scanned block at `/health`. The [production heartbeat](https://xing-telegram-alerts-production.up.railway.app/health) is displayed separately from on-chain TapeSend delivery on the status page. Set `XING_NOTIFICATION_HEALTH_URL` to override the endpoint for another deployment. [Relay source](../relay/telegram_alerts.py)
