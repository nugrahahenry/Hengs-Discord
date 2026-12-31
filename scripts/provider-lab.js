'use strict';

// Manual synthetic comparisons. No Discord bootstrap, disk writes, automatic promotion or retry.
const { CASES } = require('./chat-review');
const { MODELS, run } = require('./chat-benchmark');

const TESTS = CASES.map(item => item.id);
const STOP = new Set(['COST_STOP', 'PLAN_STOP', 'HTTP_401', 'HTTP_402', 'HTTP_403']);
const CODES = new Set([...STOP, 'PASS', 'CHECK', 'UPSTREAM', 'INCOMPLETE', 'TIMEOUT', 'TRANSPORT']);
const MAX_BATCHES = 100;
function check(ok) { if (!ok) throw Error('LAB_INVALID'); }
function validMs(n) { return Number.isSafeInteger(n) && n >= 0 && n <= 120000; }

function latency(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return {
    p50: (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}

function compare(batches) {
  check(batches.length > 0 && batches.length <= MAX_BATCHES);
  const seen = new Set(), groups = new Map();
  for (const { schema, provider, at, rows } of batches) {
    check(schema === 1 && Object.hasOwn(MODELS, provider) && typeof provider === 'string');
    check(Number.isSafeInteger(at) && at > 0 && !seen.has(provider + ':' + at));
    seen.add(provider + ':' + at);
    check(Array.isArray(rows) && rows.length > 0 && rows.length <= TESTS.length * MODELS[provider].length);
    const observed = new Set();
    for (const { model, test, code, ms } of rows) {
      check(MODELS[provider].includes(model) && TESTS.includes(test) && validMs(ms));
      check(typeof code === 'string' && (CODES.has(code) || /^HTTP_[345]\d\d$/.test(code)));
      check(!observed.has(model + ':' + test));
      observed.add(model + ':' + test);
    }
    // Include absent catalog entries and cases lost after a stop in the denominator.
    for (const model of MODELS[provider]) {
      if (!groups.has(model)) groups.set(model, { provider, model, runs: 0, rows: [], blocked: false });
      const g = groups.get(model);
      g.runs++;
      g.blocked ||= rows.some(r => STOP.has(r.code));
      g.rows.push(...rows.filter(r => r.model === model));
    }
  }
  const results = [];
  for (const { provider, model, runs, rows, blocked } of groups.values()) {
    const expected = runs * TESTS.length;
    const complete = rows.filter(r => r.code === 'PASS' || r.code === 'CHECK');
    const pass = complete.filter(r => r.code === 'PASS').length;
    const review = [...new Set(complete.filter(r => r.code === 'CHECK').map(r => r.test))];
    const failures = {};
    for (const { code } of rows) {
      if (code !== 'PASS' && code !== 'CHECK') failures[code] = (failures[code] || 0) + 1;
    }
    const status = blocked ? 'BLOCKED' : review.length ? 'CHECK_QUALITY'
      : complete.length !== expected ? 'INCOMPLETE' : runs < 3 ? 'MORE_RUNS' : 'REVIEW_ONLY';
    results.push({ provider, model, runs, expected, attempted: rows.length, completed: complete.length,
      passed: pass, review, failures, latencyMs: latency(complete.map(r => r.ms)), status });
  }
  // Only sort by latency within comparable groups. Never promote from synthetic scores.
  results.sort((a, b) => Number(b.status === 'REVIEW_ONLY') - Number(a.status === 'REVIEW_ONLY')
    || b.passed / b.expected - a.passed / a.expected
    || (a.latencyMs?.p95 ?? Infinity) - (b.latencyMs?.p95 ?? Infinity));
  return { promoted: false, batches: batches.length, results };
}

// Voice observations come from the separate synthetic voice-benchmark CLI.
function voiceSummary(rows) {
  check(rows.length > 0 && rows.length <= MAX_BATCHES);
  const groups = new Map();
  for (const row of rows) {
    const { model, stt, mode, exact, correct } = row;
    check(['baseline', 'candidate'].includes(model) && ['turbo', 'full'].includes(stt)
      && ['wav', 'flash', 'lite'].includes(mode) && typeof exact === 'boolean' && validMs(row.sttMs));
    check(!exact || (typeof correct === 'boolean' && validMs(row.llmMs)));
    const key = [model, stt, mode].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
    if (exact && correct) {
      check(validMs(row.firstAudioMs) && validMs(row.playableMs) && validMs(row.totalMs)
        && row.firstAudioMs <= row.playableMs && row.playableMs <= row.totalMs
        && Number.isInteger(row.frames) && row.frames > 0 && row.frames <= 800);
    }
  }
  return { promoted: false, results: [...groups].map(([configuration, samples]) => {
    const good = samples.filter(r => r.exact && r.correct);
    const latencyMs = {};
    for (const field of ['sttMs', 'llmMs', 'firstAudioMs', 'playableMs']) {
      latencyMs[field] = latency(good.map(r => r[field]));
    }
    return { configuration, samples: samples.length, exact: samples.filter(r => r.exact).length,
      correct: good.length, latencyMs };
  }) };
}

async function readLines(input) {
  let bytes = 0;
  const chunks = [];
  for await (const chunk of input) {
    check((bytes += Buffer.byteLength(chunk)) <= 1024 * 1024);
    chunks.push(Buffer.from(chunk));
  }
  const lines = Buffer.concat(chunks).toString('utf8').trim().split(/\r?\n/);
  check(lines.length <= MAX_BATCHES);
  return lines.map(line => JSON.parse(line));
}

function demo() {
  const rows = TESTS.map((test, i) => ({ model: MODELS.groq[0], test, code: 'PASS', ms: 400 + i * 20 }));
  rows.push({ model: MODELS.groq[1], test: TESTS[0], code: 'HTTP_429', ms: 15 });
  rows.push(...TESTS.map(test => ({ model: MODELS.groq[2], test, code: test === 'izin' ? 'CHECK' : 'PASS', ms: 230 })));
  return { demo: true, ...compare([{ schema: 1, provider: 'groq', at: 1, rows }]) };
}

async function lab(args, { input = process.stdin, ...options } = {}) {
  if (!args.length) return { live: false, promoted: false, candidates: MODELS, tests: TESTS,
    offline: ['--demo', '--compare', '--voice'], manual: '--live <batch> [--free-plan-verified]' };
  const [action, provider, flag] = args;
  if (args.length === 1 && action === '--demo') return demo();
  if (args.length === 1 && action === '--compare') return compare(await readLines(input));
  if (args.length === 1 && action === '--voice') return voiceSummary(await readLines(input));
  check(action === '--live' && Object.hasOwn(MODELS, provider));
  const verify = provider === 'groq' || provider === 'mistral';
  check(verify ? args.length === 3 && flag === '--free-plan-verified' : args.length === 2);
  const batch = { schema: 1, at: Date.now(), provider, rows: [] };
  await run(provider, { ...options, verified: verify, report({ model, test, code, ms }) {
    batch.rows.push({ model, test, code, ms });
  } });
  const report = compare([batch]);
  return { ...batch, promoted: false, blocked: report.results.some(r => r.status === 'BLOCKED') };
}

if (require.main === module) {
  lab(process.argv.slice(2)).then(result => {
    console.log(JSON.stringify(result));
    if (result.blocked) process.exitCode = 2;
  }).catch(() => { console.error('PROVIDER_LAB_UNAVAILABLE'); process.exitCode = 1; });
}
module.exports = { lab, compare, voiceSummary };
