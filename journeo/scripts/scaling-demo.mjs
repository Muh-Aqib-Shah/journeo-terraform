// Load generator for the auto-scaling demo.
//
//   node scripts/scaling-demo.mjs [users] [minutes] [--url https://xxxx.cloudfront.net]
//
// Each simulated user signs in, waits a short think time, and signs in again,
// for the given number of minutes. Users start gradually over the first minute.
// Errors are counted and reported, never fatal. Every 15 s it prints the
// throughput and latency and appends the same numbers to a CSV file for charts.
// Ctrl+C stops early and still prints the summary.
//
// Load it puts on the laptop: one Node process holding `users` open HTTP
// connections; the CPU work happens on the servers.
import { randomUUID } from 'node:crypto';
import { mkdirSync, appendFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const args = process.argv.slice(2);
const urlFlag = args.indexOf('--url');
const origin = (urlFlag >= 0 ? args.splice(urlFlag, 2)[1] : process.env.JOURNEO_URL) ?? 'http://127.0.0.1:3000';
const users = Number(args[0] ?? 100);
const minutes = Number(args[1] ?? 12);
if (!Number.isInteger(users) || users < 1 || users > 200) throw new Error('Choose 1–200 users.');
if (!(minutes > 0 && minutes <= 30)) throw new Error('Choose a duration of up to 30 minutes.');

const RAMP_MS = 60_000;
const THINK_MS = 250;
const TIMEOUT_MS = 30_000;
const WINDOW_MS = 15_000;
const ACCOUNTS = Math.min(users, 10);

const controller = new AbortController();
process.once('SIGINT', () => controller.abort());

async function post(path, payload) {
  const t = performance.now();
  const response = await fetch(origin + path, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  await response.arrayBuffer();
  return { status: response.status, ms: performance.now() - t };
}

// A small pool of real accounts, shared by the simulated users.
const accounts = [];
for (let i = 0; i < ACCOUNTS; i++) {
  const username = 'load-' + randomUUID();
  const account = { email: username + '@example.invalid', password: randomUUID() };
  const r = await post('/api/auth/register', { username, ...account });
  if (r.status !== 201) throw new Error(`Registering test account failed with HTTP ${r.status} at ${origin}`);
  accounts.push(account);
}

const started = Date.now();
const deadline = started + minutes * 60_000;
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
mkdirSync('scripts/results', { recursive: true });
const csv = `scripts/results/load-${stamp}.csv`;
appendFileSync(csv, 'utc_time,elapsed_s,active_users,ok,errors,logins_per_s,p50_ms,p95_ms,max_ms,error_types\n');

let active = 0;
let window = { ok: 0, lat: [], errors: {} };
const total = { ok: 0, errors: 0, lat: [] };

function pct(sorted, p) {
  return sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]) : 0;
}

function flush() {
  const w = window;
  window = { ok: 0, lat: [], errors: {} };
  const s = w.lat.sort((a, b) => a - b);
  const errs = Object.values(w.errors).reduce((a, b) => a + b, 0);
  const types = Object.entries(w.errors).map(([k, v]) => `${k}:${v}`).join(' ');
  const elapsed = Math.round((Date.now() - started) / 1000);
  const rps = (w.ok / (WINDOW_MS / 1000)).toFixed(1);
  console.log(
    `${String(elapsed).padStart(4)}s  users ${String(active).padStart(3)}  ` +
    `${rps.padStart(6)} logins/s  p50 ${String(pct(s, 0.5)).padStart(5)} ms  p95 ${String(pct(s, 0.95)).padStart(5)} ms` +
    (errs ? `  errors ${errs} (${types})` : ''),
  );
  appendFileSync(csv, [new Date().toISOString(), elapsed, active, w.ok, errs, rps, pct(s, 0.5), pct(s, 0.95), Math.round(s.at(-1) ?? 0), types].join(',') + '\n');
}

async function user(n) {
  await delay((RAMP_MS / users) * n, undefined, { signal: controller.signal }).catch(() => {});
  const account = accounts[n % accounts.length];
  active++;
  while (!controller.signal.aborted && Date.now() < deadline) {
    try {
      const r = await post('/api/auth/login', account);
      if (r.status === 200) {
        window.ok++; total.ok++; window.lat.push(r.ms); total.lat.push(r.ms);
      } else {
        window.errors[r.status] = (window.errors[r.status] ?? 0) + 1; total.errors++;
        await delay(1000);
      }
    } catch (e) {
      if (controller.signal.aborted) break;
      const kind = e.name === 'TimeoutError' ? 'timeout' : 'network';
      window.errors[kind] = (window.errors[kind] ?? 0) + 1; total.errors++;
      await delay(1000);
    }
    await delay(THINK_MS * (0.5 + Math.random()));
  }
  active--;
}

console.log(`Target ${origin}: ${users} users for ${minutes} min (ramp-up 60 s, ${ACCOUNTS} test accounts). Log: ${csv}`);
const ticker = setInterval(flush, WINDOW_MS);
await Promise.all(Array.from({ length: users }, (_, n) => user(n)));
clearInterval(ticker);
flush();

const s = total.lat.sort((a, b) => a - b);
const secs = (Date.now() - started) / 1000;
console.log(
  `${controller.signal.aborted ? 'Interrupted' : 'Finished'} after ${Math.round(secs)} s: ` +
  `${total.ok} successful logins (${(total.ok / secs).toFixed(1)}/s), ${total.errors} errors, ` +
  `p50 ${pct(s, 0.5)} ms, p95 ${pct(s, 0.95)} ms.`,
);
process.exitCode = total.errors && !total.ok ? 1 : 0;
