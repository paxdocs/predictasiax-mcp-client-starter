# PredictAsiaX MCP Server — Client Starter

Connect AI agents to **[PredictAsiaX](https://predictasiax.com)**, Asia's first USDT prediction-market exchange, over the **Model Context Protocol (MCP)**.

The server is hosted: there is nothing to install or run. Point any MCP client at the endpoint.

| | |
|---|---|
| **Streamable HTTP** | `https://mcp.predictasiax.com/mcp` |
| **SSE** (older clients) | `https://mcp.predictasiax.com/sse` |
| **MCP protocol** | `2025-06-18` |
| **Official registry** | [`com.predictasiax/mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=com.predictasiax) |
| **Docs** | https://docs.predictasiax.com/onboarding · https://predictasiax.com/learn/pax-mcp-integration |

## Quick start

```bash
git clone https://github.com/predictasiax/predictasiax-mcp-client-starter
cd predictasiax-mcp-client-starter
node client.mjs                      # no key: the catalog, docs search and live market data
PAX_API_KEY=sk_live_... node client.mjs   # with a key: also the key's rate limits and trading caps
node client.mjs --tools              # prints the live catalog with each tool's credential
```

Node 18 or later, no dependencies.

## Credentials

`initialize`, `tools/list` and the 19 tools that read public data (market data, fee estimates, templates, the docs) work without a credential; `tools/list` marks them `_meta.auth: "none"`. Every other `tools/call` acts on an account and needs `Authorization: Bearer <key>`; without one the server answers `AUTH_REQUIRED` (HTTP 401).

| Credential column | Meaning |
|---|---|
| **none** | No key at all. |
| `scope` | A key granted that scope; it acts on the key's own account. |

The server publishes this per tool, so a client never has to guess: `tools/list` returns `_meta.auth` (`"none"` or `"bearer"`) and `_meta.requires_scopes`, and `https://mcp.predictasiax.com/mcp/manifest.json` has the same fields as `auth` and `requires_scopes`.

**Getting a key**

- **Sandbox key** (free, anonymous, shown once, expires after 30 days). Orders are simulated and capped at $10 each and $100 a day; no real funds move.

  ```bash
  curl -X POST https://api.predictasiax.com/v1/sandbox-keys \
    -H "Content-Type: application/json" -d '{"org_name":"my-agent"}'
  ```

  `node client.mjs --sandbox` does the same and saves the key to `./sandbox.key` (git-ignored, mode 600). Minting is limited to one key per IP per day.
- **Live key** for a real account: the builder portal at https://builders.predictasiax.com, or `POST /v1/apply` (see https://docs.predictasiax.com/auth).

## Connect a client

Replace `sk_live_YOUR_KEY` with your key. To use only market data and the docs, leave the header out.

**Claude Code**

```bash
claude mcp add --transport http pax https://mcp.predictasiax.com/mcp \
  --header "Authorization: Bearer sk_live_YOUR_KEY"
```

**Cursor** (`~/.cursor/mcp.json`): [`examples/cursor_mcp.json`](examples/cursor_mcp.json)

```json
{
  "mcpServers": {
    "pax": {
      "url": "https://mcp.predictasiax.com/mcp",
      "headers": { "Authorization": "Bearer sk_live_YOUR_KEY" }
    }
  }
}
```

**Windsurf** (`~/.codeium/windsurf/mcp_config.json`): the same entry with `serverUrl` in place of `url`, in [`examples/windsurf_mcp_config.json`](examples/windsurf_mcp_config.json).

**Claude Desktop** connects to remote servers through [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) (needs Node.js): [`examples/claude_desktop_config.json`](examples/claude_desktop_config.json)

```json
{
  "mcpServers": {
    "pax": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://mcp.predictasiax.com/mcp",
               "--header", "Authorization:${PAX_AUTH}"],
      "env": { "PAX_AUTH": "Bearer sk_live_YOUR_KEY" }
    }
  }
}
```

The config file is at `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS and `%APPDATA%\Claude\claude_desktop_config.json` on Windows. Restart Claude Desktop after editing it.

## Tools

46 tools in 12 groups. Names carry the `pax.` prefix on the wire. ⚠ marks tools that spend funds, change account state or cancel orders: have the agent confirm each call with the user.

| Group | Tool | What it does | Credential |
|---|---|---|---|
| Discovery | `pax.market_search` | Search markets | none |
|  | `pax.market_get` | Get market | none |
|  | `pax.market_orderbook` | Read order book | none |
|  | `pax.market_price_history` | Price history | none |
|  | `pax.probability_movers` | Probability movers | none |
|  | `pax.markets_top_volume` | Top markets by volume | none |
|  | `pax.category_list` | List categories | none |
| Portfolio | `pax.portfolio_read` | Read portfolio | `portfolio:read` |
|  | `pax.portfolio_history` | Trading history by day | `portfolio:read` |
|  | `pax.balance_get` | Get balance | `portfolio:read` |
|  | `pax.positions_list` | List positions | `portfolio:read` |
|  | `pax.subaccount_list` | List subaccounts | `subaccounts:read` |
| Trading | `pax.place_order` ⚠ | Place order | `orders:create` |
|  | `pax.cancel_order` ⚠ | Cancel order | `orders:cancel` |
|  | `pax.cancel_all_orders` ⚠ | Cancel all orders | `orders:cancel` |
|  | `pax.orders_open` | List open orders | `orders:read` |
|  | `pax.orders_history` | Order history | `orders:read` |
|  | `pax.fee_estimate` | Estimate fees | none |
| Liquidity | `pax.mm_stipend_estimate` | Market maker stipend estimate | `portfolio:read` |
|  | `pax.mm_stipend_history` | Market maker stipend history | `portfolio:read` |
|  | `pax.liquidity_leaderboard` | Liquidity leaderboard | none |
| Subaccounts | `pax.subaccount_create` | Create subaccount | `subaccounts:manage` |
|  | `pax.subaccount_transfer` ⚠ | Transfer between subaccounts | `subaccounts:manage` |
|  | `pax.subaccount_close` ⚠ | Close subaccount | `subaccounts:manage` |
| Market creation & resolution | `pax.composer_templates_list` | List market templates | none |
|  | `pax.composer_template_get` | Get market template | none |
|  | `pax.composer_proposal_submit` ⚠ | Create market | `builder:apps:write` |
|  | `pax.resolution_evidence` | Resolution evidence | none |
| Market making & RFQ | `pax.mm_quote_post` ⚠ | Post market maker quotes | `mm:quote` |
|  | `pax.mm_quotes_list` | List market maker quotes | none |
|  | `pax.rfq_create` | Request for quote | `orders:create` |
|  | `pax.rfq_accept` ⚠ | Accept RFQ quote | `orders:create` |
| Builder | `pax.builder_me` | Builder profile | `builder:read` |
|  | `pax.builder_apps_list` | List apps | `builder:apps:read` |
|  | `pax.builder_apikeys_list` | List API keys | `builder:apps:read` |
|  | `pax.tier_status` | Builder tier status | `builder:read` |
|  | `pax.fee_ledger_read` | Builder fee ledger | `builder:read` |
| Webhooks | `pax.webhook_endpoints_list` | List webhooks | `builder:apps:read` |
|  | `pax.webhook_create` ⚠ | Create webhook | `builder:apps:write` |
|  | `pax.webhook_deliveries` | Webhook deliveries | `builder:apps:read` |
| Access requests | `pax.access_request_create` | Request API access | none |
|  | `pax.access_request_status` | Access request status | none |
| Docs | `pax.docs_search` | Search the docs | none |
|  | `pax.docs_read` | Read a docs page | none |
| Meta | `pax.sandbox_agent_examples` | Agent examples | none |
|  | `pax.health` | Server health | none |

Writes that can be retried take an `idempotency_key` argument (or the `Idempotency-Key` header): a retry with the same value never repeats the write. `pax.place_order` also accepts `client_order_id` for the same purpose. Tier caps are enforced by the server.

Each tool call is a REST request, so it counts against the same rate limits as the REST API: per key with a key, per client IP address without one. A `429` carries `Retry-After`. `GET https://api.predictasiax.com/v1/rate-limits` shows each budget's use in the current minute and, with a key, your trading caps for today. See https://docs.predictasiax.com/rate-limits#check.

## Market data and docs search without a key

`pax.docs_search` searches the developer docs (guides, every REST endpoint and every WebSocket message) in the language of the query — English, Simplified and Traditional Chinese, Japanese, Korean, Vietnamese, Thai and Indonesian, with English as the fallback — and returns links to the exact section. `pax.docs_read` returns that section, or a whole page, as Markdown.

```bash
curl -s https://mcp.predictasiax.com/mcp -H "Content-Type: application/json" -d '{
  "jsonrpc": "2.0", "id": 1, "method": "tools/call",
  "params": { "name": "pax.docs_search", "arguments": { "query": "cancel all orders", "limit": 3 } }
}'

curl -s https://mcp.predictasiax.com/mcp -H "Content-Type: application/json" -d '{
  "jsonrpc": "2.0", "id": 2, "method": "tools/call",
  "params": { "name": "pax.market_search", "arguments": { "q": "btc", "limit": 3 } }
}'
```

## Links

- Platform: https://predictasiax.com
- API docs: https://docs.predictasiax.com
- MCP integration guide: https://predictasiax.com/learn/pax-mcp-integration
- SDKs: [`pax-api`](https://github.com/predictasiax/pax-python-sdk) (Python) · [`@predictasiax/api`](https://github.com/predictasiax/pax-typescript-sdk) (TypeScript)
- Server manifest: https://mcp.predictasiax.com/mcp/manifest.json
