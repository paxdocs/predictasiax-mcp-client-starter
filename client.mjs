#!/usr/bin/env node
/**
 * Minimal MCP client for PredictAsiaX: https://mcp.predictasiax.com
 *
 *   node client.mjs             initialize, tools/list, pax.docs_search (no key needed)
 *                               + live market reads when PAX_API_KEY is set or ./sandbox.key exists
 *   node client.mjs --tools     print the live catalog with each tool's credential requirement
 *   node client.mjs --sandbox   mint a free sandbox key first (saved to ./sandbox.key, mode 600)
 *
 * Zero dependencies, Node 18+ (global fetch). Never calls a tool that spends funds or changes
 * account state.
 */
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';

const MCP = process.env.PAX_MCP_URL ?? 'https://mcp.predictasiax.com/mcp';
const API = process.env.PAX_API_URL ?? 'https://api.predictasiax.com/v1';
const PROTOCOL = '2025-06-18';
const args = new Set(process.argv.slice(2));

let rpcId = 0;
async function rpc(method, params, key) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': PROTOCOL,
  };
  if (key) headers.Authorization = `Bearer ${key}`;
  const r = await fetch(MCP, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  });
  const ct = r.headers.get('content-type') ?? '';
  let msg;
  if (ct.includes('text/event-stream')) {
    // Streamable HTTP may answer as SSE: take the first data: frame
    const frame = (await r.text()).split('\n').find((l) => l.startsWith('data:'));
    msg = JSON.parse(frame.slice(5).trim());
  } else {
    msg = await r.json();
  }
  if (msg.error) {
    const e = new Error(`${method}: ${msg.error.message ?? JSON.stringify(msg.error)}`);
    e.status = r.status;
    throw e;
  }
  return msg.result;
}

// tools/call returns the tool's JSON as text content; isError marks a tool-level failure
async function callTool(name, toolArgs, key) {
  const result = await rpc('tools/call', { name, arguments: toolArgs }, key);
  const text = result?.content?.find((c) => c.type === 'text')?.text ?? '';
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  if (result?.isError) throw new Error(`${name}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  return data;
}

async function mintSandboxKey() {
  const r = await fetch(`${API}/sandbox-keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ org_name: 'mcp-client-starter' }),
  });
  const j = await r.json();
  const sk = j?.data?.sk;
  if (!sk) throw new Error(`sandbox key not issued (HTTP ${r.status}): ${JSON.stringify(j?.error ?? j)}`);
  writeFileSync('./sandbox.key', sk + '\n', { mode: 0o600 }); // *.key is git-ignored
  chmodSync('./sandbox.key', 0o600);
  console.log(`sandbox key saved to ./sandbox.key (tier ${j.data.tier}, max order ${j.data.caps?.max_order_usdt} USDT, ` +
    `${j.data.caps?.daily_notional_usdt} USDT a day, orders simulated)`);
  return sk;
}

function existingKey() {
  if (process.env.PAX_API_KEY) return process.env.PAX_API_KEY.trim();
  if (existsSync('./sandbox.key')) return readFileSync('./sandbox.key', 'utf-8').trim();
  return null;
}

// 1) Discover: no credential needed
const info = await rpc('initialize', {
  protocolVersion: PROTOCOL,
  capabilities: {},
  clientInfo: { name: 'pax-mcp-client-starter', version: '1.1.0' },
});
console.log(`connected: ${info.serverInfo.title ?? info.serverInfo.name} ${info.serverInfo.version}, protocol ${info.protocolVersion}`);

const { tools } = await rpc('tools/list', {});
const credential = (t) =>
  t._meta?.auth === 'none' ? 'none' : t._meta?.requires_scopes?.length ? t._meta.requires_scopes.join(' ') : 'any key';
const counts = tools.reduce((m, t) => {
  const c = credential(t);
  const k = c === 'none' || c === 'any key' ? c : 'scoped';
  m[k] = (m[k] ?? 0) + 1;
  return m;
}, {});
console.log(`${tools.length} tools: ${counts.none ?? 0} need no key, ${counts['any key'] ?? 0} take any key, ${counts.scoped ?? 0} need a scope`);

if (args.has('--tools')) {
  for (const t of tools) {
    const warn = t.annotations?.readOnlyHint === false && (t.annotations?.destructiveHint || t._meta?.safety_notes) ? ' (confirm with the user)' : '';
    console.log(`  ${t.name.padEnd(28)} ${credential(t).padEnd(20)} ${t.title}${warn}`);
  }
  process.exit(0);
}

// 2) Docs search: no credential needed
const docs = await callTool('pax.docs_search', { query: 'cancel all open orders', limit: 3 });
console.log(`\npax.docs_search "cancel all open orders" (${docs.lang}):`);
for (const r of docs.results) console.log(`  ${r.score.toFixed(2)}  ${r.section ?? r.title}\n        ${r.url}`);
const section = await callTool('pax.docs_read', { url: docs.results[0].url, max_chars: 1200 });
console.log(`\npax.docs_read ${docs.results[0].url}\n${section.markdown.slice(0, 600)}${section.markdown.length > 600 ? '\n  ...' : ''}`);

// 3) Live data: needs a key
let key = existingKey();
if (!key && args.has('--sandbox')) key = await mintSandboxKey();
if (!key) {
  console.log('\nNo key: stopping after the docs tools. Set PAX_API_KEY, or run `node client.mjs --sandbox` for a free sandbox key.');
  process.exit(0);
}

try {
  const top = await callTool('pax.markets_top_volume', { top_n: 3 }, key);
  console.log('\npax.markets_top_volume:');
  console.log(JSON.stringify(top, null, 2).slice(0, 800));
  const health = await callTool('pax.health', {}, key);
  console.log(`\npax.health: ${JSON.stringify(health).slice(0, 300)}`);
} catch (e) {
  if (e.status === 401) {
    console.error(`\nThe key was rejected (${e.message}). Sandbox keys expire after 30 days: delete ./sandbox.key and run with --sandbox.`);
    process.exit(1);
  }
  throw e;
}

// Tools that spend funds or change account state are deliberately not called here. To place an
// order, the key needs the orders:create scope, and the agent should confirm with the user first:
//
//   await callTool('pax.place_order', {
//     market_id: '<from pax.market_search>', side: 'yes', price: '0.55', size: '2',
//     client_order_id: `coid-${Date.now()}`,   // a retry with the same id never places a second order
//   }, key);
