# Package release checklist

The source repo builds `xing-sdk` and `xing-mcp` installable tarballs. Public npm and MCP Registry publication are outside this submission until the maintainer confirms npm name ownership and credentials. The local tarballs are available from this clone and contain no credentials.

1. Run `npm --prefix agent install`, `npm --prefix agent test`, and `npm --prefix agent run pack:split -- /tmp` using Node.js 22.
2. Inspect both tarballs and run the read-only MCP tool listing with a public Xing account. Confirm the four tools are `xing_request`, `xing_status`, `xing_receipt`, and `xing_preflight`.
3. **TODO (maintainer):** confirm the two npm names, the release version, and who is authorized to publish. Publish the checked tarballs only after that review.
4. **TODO (maintainer):** verify npm installs with no local checkout and publish [server.json](../agent/server.json) to the MCP Registry under the project’s GitHub identity. Its server name must match the npm package’s `mcpName`. [Registry package requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/package-types.mdx)
