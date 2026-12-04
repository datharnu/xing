# Web deployment

The Web UI is a Next.js app with an X Layer read-only RPC route. It imports the mainnet deployment and demo manifests from the repository root.

1. Push the current `main` branch to `datharnu/xing`.
2. Import the repository into Vercel with the **Next.js** framework preset and **web** as Root Directory.
3. Enable **Include source files outside of the Root Directory**, so Next.js can see `deployments/`. [Vercel monorepo settings](https://vercel.com/docs/monorepos/monorepo-faq)
4. Set `XLAYER_RPC_URL` as a server environment variable when using a dedicated X Layer RPC. The web RPC proxy falls back to the two public X Layer endpoints, `https://rpc.xlayer.tech` and `https://xlayerrpc.okx.com`. Keep RPC credentials out of client environment variables and deployment logs.
5. Deploy and open the production URL in a private window and on a real phone. The judge flow should require no wallet: **Open app → Open live demo → Replay trust reset**. Confirm the recorded trust reset appears immediately, replay it and check that all eight evaluations match. Open **TapeSend alerts** and verify the pending, blocked, and settled receipts. Recorded proofs should remain available if a live read fails.
6. Add the verified production URL to the README and submission form. If a host requires visitor login, update deployment protection before sharing the judge link.

The app signs owner actions in the connected browser wallet. No owner key is needed on the host.


## Browser settlement evidence

Use the owner wallet in the workspace. A fresh, unexpired request from the authorized agent must appear under **Requests → Pending**. Open it, compare the on-screen recipient and amount with the agent request, click **Approve and settle**, and review the same request in the wallet before signing. Capture the agent request hash, the browser-signed settlement hash, the matching on-chain receipt and USDT0 transfer, and the completed decision replay. A previously settled or expired request cannot provide this proof.

### Edge-state check

On desktop and mobile, open the read-only demo with the browser offline after loading the page. The signed-out dashboard should still show recorded evidence, and live replay should report that the read failed. Try a malformed hash in Decision log and confirm that the form explains it needs a complete transaction hash. The JSON endpoint returns HTTP 400 for a malformed hash, 404 for missing evidence, and 502 for an unavailable verification path. **TODO:** verify the mobile owner flow against a real demo owner wallet, including deposit, approve, reject and mandate creation.
