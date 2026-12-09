# Connect the Weftra MCP (optional)

The skills work on their own — no connection needed. Connecting Weftra's **MCP** is an *optional*
upgrade: once your agent has the tools, the `enrol` and `governed-review-handoff` skills use the
typed tools (`submit_feature`, `get_feature_status`, `await_feature`, …) instead of `curl`. The
governance is identical either way — Weftra's MCP is a 1:1 adapter over the same project-key REST
routes — so this is purely about ergonomics.

Do this **after** you've enrolled and have a **project key** (a tenant credential). You never need it
to try the methodology.

## What you need

- Your **instance URL** (e.g. `https://weftra.example.com`).
- A **project key** (`wf_…` or `fa_…`) — mint it on your instance (Projects → enrol). Keep it out of
  commits, URLs, and logs.
- The instance must have the remote MCP front door enabled: **`FA_MCP_HTTP_ENABLED=true`**. The
  endpoint is `POST <instance>/api/mcp` (Streamable HTTP), authenticated with
  `Authorization: Bearer <project key>`.

In every client below, keep the key in an environment variable (`WEFTRA_PROJECT_KEY`) and reference
it from the config so the secret is never written to disk.

## Claude Code

The installer does it for you:

```
npx github:Weftra/weftra-skills install --with-mcp --mcp-url https://weftra.example.com
export WEFTRA_PROJECT_KEY=<your project key>
```

That writes (or merges into) `./.mcp.json`:

```json
{
  "mcpServers": {
    "weftra": {
      "type": "http",
      "url": "https://weftra.example.com/api/mcp",
      "headers": { "Authorization": "Bearer ${WEFTRA_PROJECT_KEY}" }
    }
  }
}
```

Reconnect the session and the `weftra` tools appear. (Add it by hand to any other Claude Code config
scope the same way.)

## Cursor

Add the same server to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "weftra": {
      "url": "https://weftra.example.com/api/mcp",
      "headers": { "Authorization": "Bearer ${WEFTRA_PROJECT_KEY}" }
    }
  }
}
```

## Codex

Add an HTTP MCP server in `~/.codex/config.toml`:

```toml
[mcp_servers.weftra]
url = "https://weftra.example.com/api/mcp"
# Supply the bearer token from your environment per your Codex version's MCP header/auth setting.
```

Codex's exact key for an HTTP auth header varies by version — set the `Authorization: Bearer
<project key>` header however your version configures remote-MCP headers, and check `codex mcp --help`.

## Any other MCP client

Weftra speaks **Streamable HTTP MCP**. Point your client at:

- **URL:** `<instance>/api/mcp`
- **Header:** `Authorization: Bearer <project key>`

The remote front door exposes the same tool set as the local stdio server. Consult your client's MCP
documentation for where its HTTP-server + header settings live.

---

A connected MCP is a convenience, not a requirement. The skills' conventions — author the spec once,
carry it verbatim at submission, read the recorded verdict, never trigger the review — hold whether
you call Weftra over MCP or over `curl`. **Run the work governed, with evidence, in Weftra.**
