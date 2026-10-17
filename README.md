# PredictAsiaX MCP Server — Client Starter

Connect AI agents to **[PredictAsiaX](https://predictasiax.com)** — the Asia-native USDT prediction‑market exchange — over the **Model Context Protocol (MCP)**.

This is a **hosted (remote) MCP server**. There is nothing to install or run — point any MCP‑capable client at the endpoint below.

| | |
|---|---|
| **Streamable HTTP** | `https://mcp.predictasiax.com/mcp` |
| **SSE** (legacy clients) | `https://mcp.predictasiax.com/sse` |
| **MCP protocol** | `2025-06-18` |
| **Official registry** | [`com.predictasiax/mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=com.predictasiax&version=latest) |
| **Docs** | https://docs.predictasiax.com/mcp |

## Tools

**44 tools across 11 groups.** Every `tools/call` requires a Bearer token. Tools marked **open** below accept any valid key — including a free sandbox key; the rest require the scope listed (see [Authentication](#authentication)). The authoritative, always‑current list (with each tool's `requires_scopes`) is served by the server itself:

```bash
curl https://mcp.predictasiax.com/mcp/manifest.json
```

| Group | Tools | Scope |
|-------|-------|-------|
| **Discovery** | `market_search` · `market_get` · `market_orderbook` · `market_price_history` · `probability_movers` · `markets_top_volume` · `category_list` | open |
| **Portfolio** | `portfolio_read` · `portfolio_history` · `balance_get` · `positions_list` | `portfolio:read` |
| **Trading** | `place_order` ⚠ · `cancel_order` · `cancel_all_orders` ⚠ · `orders_open` · `orders_history` · `fee_estimate` | `orders:*` |
| **Liquidity** | `mm_stipend_estimate` · `mm_stipend_history` · `liquidity_leaderboard` | `portfolio:read` / open |
| **Subaccount** | `subaccount_list` · `subaccount_create` · `subaccount_transfer` · `subaccount_close` | `subaccounts:*` |
| **Composer / Resolution** | `composer_templates_list` · `composer_template_get` · `composer_proposal_submit` · `resolution_evidence` | `composer:write` / open |
| **Market‑making / RFQ** | `mm_quote_post` · `mm_quotes_list` · `rfq_create` · `rfq_accept` ⚠ | `mm:write` / `orders:create` |
| **Builder** | `builder_me` · `builder_apps_list` · `builder_apikeys_list` · `tier_status` · `fee_ledger_read` | `builder:*` |
| **Webhook** | `webhook_endpoints_list` · `webhook_create` ⚠ · `webhook_deliveries` | `builder:apps:*` |
| **Access request** | `access_request_create` · `access_request_status` | open |
| **Meta** | `sandbox_agent_examples` · `health` | open |

> ⚠ **Spends real funds or mutates account state.** `place_order` requires the `orders:create` scope and an idempotency key. Treat `cancel_all_orders`, `rfq_accept` and `webhook_create` with the same care.

`open` in the table means "no special scope" — any valid key works, and a free sandbox key is enough. It does **not** mean anonymous: the server returns `AUTH_REQUIRED` for every tool call without a Bearer token.

All tool names are prefixed `pax.` on the wire (e.g. `pax.market_search`).

## Connect

### Claude Desktop (via `mcp-remote`)

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "predictasiax": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://mcp.predictasiax.com/mcp"]
    }
  }
}
```

### Direct Streamable HTTP

```
POST https://mcp.predictasiax.com/mcp
Content-Type: application/json
```

Speak JSON‑RPC 2.0: `initialize` → `tools/list` → `tools/call`. See [`examples/claude_desktop_config.json`](examples/claude_desktop_config.json).

## Authentication

`initialize` and `tools/list` are open (no auth) so you can discover the catalog. **Every `tools/call` requires a Bearer token** — the server returns `AUTH_REQUIRED` otherwise. Pass it on the transport:

```
Authorization: Bearer sk_live_...
```

- **`open` tools** (see the table) — any valid key works, no special scope. A free sandbox key is enough.
- **Scoped tools** (trading, portfolio, builder, market‑making, …) — need a key granted the scope each tool declares. Check `requires_scopes` in `manifest.json`.

Request access via the `access_request_create` tool or at https://docs.predictasiax.com. The included [`client.mjs`](client.mjs) shows the sandbox onboarding flow end‑to‑end.

## Links

- Platform — https://predictasiax.com
- API docs — https://docs.predictasiax.com
- MCP docs — https://docs.predictasiax.com/mcp
- Official MCP registry — [`com.predictasiax/mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=com.predictasiax&version=latest)
