# MCP Package Verification
**Action required before first deployment.**

MCP servers are npm packages. The package name in `args[]` inside `.claude/settings.json` must exactly match what is published on npm — otherwise the server will not install and the MCP connection will fail silently.

---

## What determines a package name

1. The publisher chooses the name when they push to npmjs.com
2. Names follow the format `@scope/package-name` (scoped) or `package-name` (unscoped)
3. There is no enforced naming convention across MCP servers — each publisher decides

## Where to find verified package names

Check in this order:
1. **modelcontextprotocol.io/servers** — the official MCP servers directory maintained by Anthropic. Best first stop.
2. **npmjs.com** — search directly. Filter by downloads and publish date to find maintained packages.
3. **Vendor documentation** — if the vendor (Notion, Google) has published an official MCP, it will be in their developer docs.
4. **Claude documentation** — docs.anthropic.com/claude-code/mcp

---

## Package status

| MCP | Package name | Status | Source |
|---|---|---|---|
| Notion | `@notionhq/notion-mcp-server` | Confirmed | Official — published by Notion |

**Google (Calendar, Gmail, Drive) is no longer an npm package in this repo.** It previously had
`UNVERIFIED-google-calendar-mcp-package` / `UNVERIFIED-gmail-mcp-package` placeholders here, which
were never resolved to a working npm package name — a prior session instead stood up self-hosted
`google-workspace` and `gmail-attachment-reader` servers as a substitute (see
`setup/changelog.md`). Both have since been retired. Google access now goes entirely through
**Claude Desktop's managed connector directory** — the client connects Calendar, Gmail, and Drive
themselves with their own account (Settings → Connectors), the same way Notion can optionally be
connected via its managed connector instead of the npm package above. There is nothing to verify
here for Google: no package name, no GCP project, no credentials.

Email attachment retrieval — the one capability the managed Gmail connector doesn't cover — is
handled by a client-owned Google Apps Script (`tools/gmail-to-drive/`), not an MCP server. It has
no package name either; it's pasted directly into the client's script.google.com account. See
`tools/gmail-to-drive/README.md`.

---

## How to verify and update (Notion, or any future self-hosted addition)

1. Go to modelcontextprotocol.io/servers
2. Search for the package
3. Note the exact package name listed
4. Open `.claude/settings.json`
5. Add or update the entry under `mcpServers` with the confirmed name
6. Set `"_verified": true` for the entry
7. Commit the update

---

## How to test a package name before deploying to a client

```bash
# Dry run — installs the package without running it
npx -y [package-name] --help

# If the package exists and is an MCP server, it will output usage info
# If it fails with "package not found", the name is wrong
```

Run this before any client onboarding where the MCP has not been previously confirmed working.

---

## If no suitable package exists

Some MCP servers are not yet published on npm. In that case:
- Check if the vendor offers an alternative connection method (OAuth app, Zapier, direct API)
- Confirm the alternative is available before proposing it to a client (per CLAUDE.md rules)
- Update this file with the confirmed alternative and note why the npm package route was not used
