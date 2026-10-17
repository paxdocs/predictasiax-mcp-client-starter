#!/usr/bin/env node
/**
 * Minimal MCP client for PredictAsiaX — https://mcp.predictasiax.com
 *
 *   1. initialize + tools/list        (open, no auth — discovers the catalog)
 *   2. get a key                      (PAX_API_KEY env, else mints a free sandbox key)
 *   3. tools/call a few read tools    (every tools/call needs a Bearer token)
 *
 * Zero dependencies. Node 18+ (global fetch). Run: `node client.mjs`
 */
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';

const MCP = process.env.PAX_MCP_URL ?? 'https://mcp.predictasiax.com/mcp';
const API = process.env.PAX_API_URL ?? 'https://api.predictasiax.com/v1';

let _id = 0;
async function rpc(method, params, bearer) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': '2025-06-18',
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const r = await fetch(MCP, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: ++_id, method, params }),
  });
  const ct = r.headers.get('content-type') ?? '';
  let msg;
  if (ct.includes('text/event-stream')) {
    // streamable-http may answer as SSE; take the first data: frame
    const frame = (await r.text()).split('\n').find((l) => l.startsWith('data:'));
    msg = JSON.parse(frame.slice(5).trim());
  } else {
    msg = await r.json();
  }
  if (msg.error) throw new Error(`${method} -> ${JSON.stringify(msg.error)}`);
  return msg.result;
}

async function getKey() {
  if (process.env.PAX_API_KEY) return process.env.PAX_API_KEY.trim();
  if (existsSync('./sandbox.key')) return readFileSync('./sandbox.key', 'utf-8').trim();
  const r = await fetch(`${API}/sandbox-keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ org_name: 'mcp-client-starter' }),
  });
  const j = await r.json();
  const sk = j?.data?.sk;
  if (!sk) throw new Error(`sandbox mint failed: ${JSON.stringify(j)}`);
  writeFileSync('./sandbox.key', sk); // gitignored via *.key
  chmodSync('./sandbox.key', 0o600);
  console.log(`minted sandbox key (tier=${j.data.tier}, caps=${JSON.stringify(j.data.caps)})`);
  return sk;
}

function render(result) {
  const c = result?.content?.[0];
  if (!c) return JSON.stringify(result);
  const body = c.type === 'text' ? c.text : JSON.stringify(c.value);
  return (result.isError ? '[isError] ' : '') + body;
}

// 1) Discover the catalog — no auth required
const info = await rpc('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'pax-mcp-client-starter', version: '1.0.0' },
});
console.log(`connected: ${info.serverInfo.name} v${info.serverInfo.version}, protocol ${info.protocolVersion}`);

const { tools } = await rpc('tools/list', {});
console.log(`${tools.length} tools; first 5: ${tools.slice(0, 5).map((t) => t.name).join(', ')}`);

// 2) Key — env override, otherwise a free sandbox key (cached to ./sandbox.key)
const sk = await getKey();

// 3) Call a few read-only tools. Tool names are prefixed `pax.` on the wire.
const calls = [
  ['pax.market_search', { q: 'btc', limit: 3 }],
  ['pax.markets_top_volume', { top_n: 3 }],
  ['pax.sandbox_agent_examples', {}],
];
for (const [name, args] of calls) {
  const out = await rpc('tools/call', { name, arguments: args }, sk);
  console.log(`\n== ${name} ->`);
  console.log(render(out).slice(0, 500));
}

// NOTE: fund-spending / mutating tools are intentionally NOT called here.
// pax.place_order needs the `orders:create` scope and an Idempotency-Key on the
// transport — only call it after confirming with the user:
//
//   const out = await rpc('tools/call', {
//     name: 'pax.place_order',
//     arguments: { market_id: 'm_...', side: 'yes', price: '0.55', size: '2',
//                  client_order_id: `coid-${Date.now()}` },
//   }, sk);
