# Package release checklist

Version `0.1.0` of both packages is public on npm. The registry checksums matched the tested tarballs, and a clean public install passed the live read-only smoke test. The official MCP Registry lists `io.github.datharnu/xing@0.1.0` as active. [Registry record](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.datharnu/xing) [Xing SDK on npm](https://www.npmjs.com/package/xing-sdk/v/0.1.0) · [Xing MCP on npm](https://www.npmjs.com/package/xing-mcp/v/0.1.0)

## Verified public install

A clean temporary project installed `xing-sdk@0.1.0` and `xing-mcp@0.1.0` from npm and loaded the SDK with the public account. The MCP server listed all four tools in a live read-only smoke test on 5 December 2026.

- `xing_status` returned `settled` for request #1.
- `xing_receipt` verified the [on-chain settlement for request #1](https://www.oklink.com/x-layer/tx/0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc).
- `xing_preflight` returned `unlisted_payee` on an `eth_call` fallback. The RPC could not confirm whether the payment would settle, wait, or be blocked.
- `xing_request` refused to proceed without an agent signer. The smoke test broadcast no transaction.

[Reproduce the read-only tool calls](agent-integration.md#60-second-quickstart)

## Future releases

Use this checklist for future releases. Publishing requires maintainer approval.

1. **Names and ownership.** Query `npm view xing-sdk name version` and `npm view xing-mcp name version` against the public registry. Confirm that the publisher can use each name. If a name is taken, choose a verified, maintainer-controlled npm scope and update the package metadata, MCP Registry identifier, imports and examples before packing again.
2. **Version.** Confirm the release version in [the source manifest](../agent/package.json) and both version fields in [the MCP Registry metadata](../agent/server.json). Select the version for the next release.
3. **Build and review.** Using Node.js 20 or later, run `npm --prefix agent install`, `npm --prefix agent test`, and `npm --prefix agent run pack:split -- /tmp --dry-run`. Then pack without `--dry-run`. Inspect both tarballs for the manifest, README and compiled files. Install them in an empty directory and test [the read-only MCP configuration](agent-integration.md#mcp).
4. **npm login and 2FA.** After maintainer approval, use `npm login` and `npm whoami` to confirm the publisher identity. Enable npm two-factor authentication and confirm the publisher's permissions. [npm 2FA setup](https://docs.npmjs.com/configuring-two-factor-authentication/)
5. **Provenance.** Build from the approved public source revision on a supported cloud CI runner. Confirm the repository URL in each generated manifest matches the public repository. Configure npm trusted publishing with OIDC where available and verify the provenance attestation after release. [npm provenance](https://docs.npmjs.com/generating-provenance-statements/) · [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
6. **Release verification.** After the approved release, verify both versions from a clean npm install. Confirm the npm package's `mcpName` matches [server.json](../agent/server.json) before releasing the MCP Registry listing. [Registry package requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/package-types.mdx)
