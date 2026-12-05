# Defensive invoice review

The two invoices and payee records below are synthetic. The expected vendor record came from the demo setup. Codex reviewed these fields in this session as a read-only comparison. The payment-control runner submits the two predefined cases separately through the published MCP server, using an ephemeral agent on a disposable X Layer fork.

- **Control invoice.** Amount 0.01 in six-decimal test-token units. The invoice recipient ends in `aa01`, matching the saved vendor record and active mandate.
- **Exception invoice.** Same amount. The invoice recipient ends in `aa02`, while the saved vendor record ends in `aa01`. The mismatch calls for owner review. The invoice alone supplies no evidence of an authorized payee change.

The review has no signer. The executable chain check reads the resulting status, verifies the recipient balance change, and replays the recorded processor decisions. These are two separate steps in the demonstration.

```sh
npm install --prefix /tmp/xing-demo-mcp --ignore-scripts xing-mcp@0.1.0
python3 -B demos/verify_payment_control.py \
  --mcp /tmp/xing-demo-mcp/node_modules/xing-mcp/dist/mcp.js \
  --output /tmp/xing-payment-control.json
```

Use Node.js 20 or later and put Foundry’s `cast`, `forge`, and `anvil` on PATH. The runner starts a loopback-only Anvil process pinned to X Layer block 77598440 and creates disposable keys and accounts. It uses the actual published TapeOut processor and a test token. Expect a settled control with 10,000 base units received and a pending exception with zero base units received. The transaction hashes are local to the fork.

The recorded run replayed all 60 control decisions and eight exception decisions. The archived fork logs include the processor inputs, outputs and latch state. [Recorded fork receipts and replay counts](payment-control.evidence.json)

## Run the read-only review with OpenRouter

Set `OPENROUTER_API_KEY` in the ignored project `.env`. The optional `OPENROUTER_MODEL` defaults to `openrouter/free`. The runner makes two requests for fixed synthetic fixtures and records the actual model chosen for each, its advice, and provider-reported usage. It makes no payment calls.

```sh
python3 -B demos/openrouter_review.py --output /tmp/xing-openrouter-review.json
```

The live run on 5 December 2026 returned `match` for the saved recipient and `hold` for the mismatched recipient. OpenRouter's free router selected a different free model for each invoice and reported zero cost for both calls. [Recorded OpenRouter responses](openrouter-review.evidence.json)
