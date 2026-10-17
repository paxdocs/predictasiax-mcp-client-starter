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

**44 tools across 11 groups.** Discovery and read tools are open; account, trading, builder and market‑making tools require a scoped API key (see [Authentication](#authentication)). The authoritative, always‑current list is served by the server itself:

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

- **Discovery / read tools** — no key required.
- **Account, trading, builder, market‑making tools** — pass a scoped PredictAsiaX API key:

  ```
  Authorization: Bearer sk_live_...
  ```

  Each tool declares the scope it needs (see the table above and `manifest.json`). Request access via the `access_request_create` tool or at https://docs.predictasiax.com.

## Links

- Platform — https://predictasiax.com
- API docs — https://docs.predictasiax.com
- MCP docs — https://docs.predictasiax.com/mcp
- Official MCP registry — [`com.predictasiax/mcp`](https://registry.modelcontextprotocol.io/v0/servers?search=com.predictasiax&version=latest)
