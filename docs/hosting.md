# Web deployment

The Web UI is a Next.js app with an X Layer read-only RPC route. It imports the mainnet deployment and demo manifests from the repository root.

1. Push the current `main` branch to `datharnu/xing`.
2. Import the repository into Vercel with the **Next.js** framework preset and **web** as Root Directory.
3. Enable **Include source files outside of the Root Directory**, so Next.js can see `deployments/`. [Vercel monorepo settings](https://vercel.com/docs/monorepos/monorepo-faq)
4. Set `XLAYER_RPC_URL` as a server environment variable when using a dedicated X Layer RPC. The app defaults to `https://rpc.xlayer.tech`. Keep RPC credentials out of client environment variables and deployment logs.
5. Deploy and open the production URL in a private window and on a real phone. The judge flow should require no wallet: **Open app → Open live demo → Replay trust reset**. Run the replay and check that all eight evaluations match.
6. Add the verified production URL to the README and submission form. If a host requires visitor login, update deployment protection before sharing the judge link.

The app signs owner actions in the connected browser wallet. No owner key is needed on the host.
