# DuaShpi for ChatGPT and Claude

Search homes, land and commercial property for sale and rent in Albania from inside ChatGPT and Claude chats.
Both use the same remote MCP server, `https://duashpi.al/mcp` (no sign-in, read-only), which lives in the
listings portal (`Controller\Api\Chat\McpController`). The model passes the user's language (`sq`, `en`, `it`) to
every call, so titles, labels and links come back in it; without one the server answers in Albanian. Its tools and
widget change with the site's deploys; this repository only holds what the stores need to list it. The server's documentation is [docs/mcp.md](docs/mcp.md).

`/mcp` answers only OpenAI's and Anthropic's servers: Cloudflare blocks every other address (see "ChatGPT and Claude
apps" in the portal's `AGENTS.md`). So the apps work in ChatGPT and Claude chats only. Clients that connect from the
user's own computer — Claude Code, Codex CLI, Gemini CLI, MCP Inspector — are blocked, and so are GitHub's runners,
which is why CI does not test the live server.

| Platform | Package | How people get it |
|---|---|---|
| ChatGPT | `openai/` (`plugin.json`, `mcp.json`, `assets/`), released as `duashpi-chatgpt-<version>.zip` | The Plugins directory, once OpenAI approves the zip |
| Claude (claude.ai, desktop, mobile) | `claude/` (`.claude-plugin/plugin.json`, `.mcp.json`, `README.md`; no images, which the directory refuses), released as `duashpi-claude-<version>.zip` | Upload plugin, or the directory once Anthropic approves it |

## Releasing

1. Change what you need and raise `version` in `openai/plugin.json` and `claude/.claude-plugin/plugin.json` (the
   check fails when they differ).
2. Push to `main`. The workflow checks the manifest and publishes the GitHub release `v<version>` with the ChatGPT
   and Claude zips attached. A push that does not change the version releases nothing.
3. Upload the ChatGPT zip at platform.openai.com/plugins (OpenAI has no upload API) and the Claude zip at
   claude.ai/customize/plugins.

A change to the MCP server's tools needs no release: OpenAI rescans the server daily and Claude reads the tools on
every connection.

Check before pushing:

```bash
node scripts/check.mjs
```

The live check runs against the local portal (production refuses this machine):

```bash
NODE_EXTRA_CA_CERTS="$(mkcert -CAROOT)/rootCA.pem" MCP_URL=https://listings.test/mcp node scripts/check.mjs --live
```

## One-time listings (by hand)

1. **The server must be live:** deploy the listings portal with `/mcp`, set up the Cloudflare list and rules from
   its `AGENTS.md`, and run `php bin/console security:sync-mcp-clients` once.
2. **ChatGPT:** at platform.openai.com/plugins, choose the verified developer identity, upload the zip from the
   latest release, then connect the MCP server under MCPs. Domain verification asks for a token to be served as
   plain text at `https://duashpi.al/.well-known/openai-apps-challenge`, which the portal does not serve yet. Fill in
   Review details (test cases below, a demo video and the support email) and submit; publish after approval. Check
   the `category` the portal offers: `Lifestyle` is a guess.
3. **Claude:** to use it yourself, upload `duashpi-claude-<version>.zip` from the latest release at
   claude.ai/customize/plugins (Add, then Upload plugin), then connect DuaShpi under the plugin's Connectors. To list
   it, go to claude.ai/directory/manage, choose Submit new, then Plugin bundle, with this repository and the
   `claude/` folder; it is reviewed before it goes live (set the plugin path to `claude`).

### Review test cases

Should use DuaShpi:

1. Find 2-bedroom apartments for rent in Tirana under €700.
2. Show houses for sale in Durrës under €150,000.
3. What 1-bedroom apartments are for sale in Blloku, Tirana?
4. I need an office for rent in Tirana of at least 80 m².
5. Tell me more about the first listing (after a search): description and photos.

Should not use DuaShpi:

1. Find me an apartment to rent in Rome.
2. How much mortgage can I get on a €100,000 flat?
3. What is the average price per m² in Tirana this year?
