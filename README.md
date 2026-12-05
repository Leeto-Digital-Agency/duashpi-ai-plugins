# DuaShpi for ChatGPT, Claude and Gemini

Search homes, land and commercial property for sale and rent in Albania from inside ChatGPT, Claude and Gemini.
Every package points at the same remote MCP server, `https://duashpi.al/en/mcp` (no sign-in, read-only), which
lives in the listings portal (`Controller\Api\Chat\McpController`). Its tools and widget change with the site's
deploys; this repository only holds what each platform needs to list and install it.

| Platform | Package | How people get it |
|---|---|---|
| ChatGPT (and Codex) | `openai/` (`plugin.json`, `mcp.json`, `assets/`), released as `duashpi-chatgpt-<version>.zip` | The Plugins directory, once OpenAI approves the zip |
| Claude Code | `claude/` plugin, listed by `.claude-plugin/marketplace.json` | `/plugin marketplace add Leeto-Digital-Agency/duashpi-ai-plugins`, then `/plugin install duashpi@duashpi` |
| Claude (claude.ai, desktop, mobile) | none: the connector is the MCP URL | The Connectors directory, once Anthropic approves it |
| Gemini CLI | `gemini-extension.json` and `GEMINI.md` at the root | `gemini extensions install https://github.com/Leeto-Digital-Agency/duashpi-ai-plugins`, and the extensions gallery |

## Releasing

1. Change what you need, then raise `version` in all four places: `openai/plugin.json`,
   `claude/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `gemini-extension.json`.
2. Push to `main`. The workflow checks the manifests, checks that the live server answers `initialize`,
   `tools/list` and a search, builds the ChatGPT zip and publishes the GitHub release `v<version>` with it attached.
   A push that does not change the version releases nothing.
3. Claude Code and Gemini CLI users get the new version from GitHub (`/plugin marketplace update`,
   `gemini extensions update`). ChatGPT needs the new zip uploaded by hand (step 3 below): OpenAI has no upload API.

A change to the MCP server's tools needs no release here: OpenAI rescans the server daily, and Claude and Gemini
read the tools on every connection.

Check locally before pushing:

```bash
node scripts/check.mjs
```

```bash
NODE_EXTRA_CA_CERTS="$(mkcert -CAROOT)/rootCA.pem" MCP_URL=https://listings.test/en/mcp node scripts/check.mjs --live
```

## One-time listings (by hand)

Each store reviews a listing the first time, and after that only for metadata changes.

1. **The server must be live.** Deploy the listings portal with `/mcp`, and exempt `/mcp` from Cloudflare's bot
   challenge (see "ChatGPT and Claude apps" in the portal's `AGENTS.md`). The release workflow fails until it answers.
2. **Gemini gallery:** add the `gemini-cli-extension` topic to this repository. The gallery crawls public
   repositories with that topic and a root `gemini-extension.json` daily; there is no form.
3. **ChatGPT:** at platform.openai.com/plugins, choose the verified developer identity, upload the zip from the
   latest release, then connect the MCP server under MCPs. Domain verification asks for a token to be served as
   plain text at `https://duashpi.al/.well-known/openai-apps-challenge`, which the portal does not serve yet. Fill in
   Review details (test cases below, a demo video and the support email) and submit; publish after approval. Check
   the `category` the portal offers: `Lifestyle` is a guess.
4. **Claude:** at claude.ai/directory/manage, choose Submit new, then MCP connector, with
   `https://duashpi.al/en/mcp`. Submitting the Claude Code plugin from this repository is a separate option on the
   same page.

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
