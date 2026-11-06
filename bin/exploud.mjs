#!/usr/bin/env node
// Exploud client for agents and scripts. No dependencies; Node 18+.
//
//   exploud pair --name "Claude Code on MacBook"   ask to pair; approve on your phone
//   exploud ping "Build failed" --body "…" --url https://…
//   exploud status | unpair
//
// The token is saved to ~/.config/exploud/credentials.json (mode 600), so agents run the command
// and never handle the token themselves. EXPLOUD_URL overrides the function address.
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_URL = 'https://exploud-notify.appwrite.network/';
const dir = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'exploud');
const file = join(dir, 'credentials.json');

const [cmd, ...rest] = process.argv.slice(2);
const { positional, flags } = parse(rest);
const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
const base = (process.env.EXPLOUD_URL || saved?.url || DEFAULT_URL).replace(/\/+$/, '');

const commands = { pair, ping, status, unpair };
if (!commands[cmd]) {
  console.error('usage: exploud pair --name <name> | ping <title> [--body …] [--url …] | status | unpair');
  process.exit(2);
}
await commands[cmd]().catch((e) => fail(e.message));

async function pair() {
  const name = flags.name || positional[0];
  if (!name) fail('pair needs --name, e.g. --name "Claude Code on MacBook"');
  const start = await post('/pair', { name });
  console.log(`Pair request sent to your phone as "${name}".`);
  console.log(`Code: ${start.userCode}  (approve in Exploud only if it shows this code)`);
  const until = Date.now() + start.expiresIn * 1000;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, start.interval * 1000));
    const { status, body } = await request('/pair/poll', { deviceCode: start.deviceCode });
    if (status === 202) continue;
    if (status === 200 && body.token) {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      writeFileSync(file, JSON.stringify({ url: base + '/', name: body.name, token: body.token }, null, 2) + '\n', { mode: 0o600 });
      chmodSync(file, 0o600);
      return console.log(`Paired. Saved to ${file}. Try: exploud ping "Hello from ${name}"`);
    }
    fail(body.error || `pairing ended (${body.status ?? status})`);
  }
  fail('Not approved in time. Run pair again.');
}

async function ping() {
  if (!saved?.token) fail('Not paired. Run: exploud pair --name "<who is this>"');
  const title = flags.title || positional.join(' ');
  if (!title) fail('ping needs a title');
  const out = await post('/', { title, body: flags.body, url: flags.url }, saved.token);
  console.log(`Sent (${out.id}).`);
}

async function status() {
  console.log(saved?.token ? `Paired as "${saved.name}" with ${base}/` : `Not paired (${base}/)`);
}

async function unpair() {
  rmSync(file, { force: true });
  console.log('Removed the local token. Revoke it in Exploud > Settings > Agents to disable it.');
}

async function request(path, body, token) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function post(path, body, token) {
  const { status, body: out } = await request(path, body, token);
  if (status >= 300) throw new Error(out.error || `HTTP ${status}`);
  return out;
}

function parse(args) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) flags[args[i].slice(2)] = args[++i];
    else positional.push(args[i]);
  }
  return { positional, flags };
}

function fail(msg) {
  console.error(`exploud: ${msg}`);
  process.exit(1);
}
