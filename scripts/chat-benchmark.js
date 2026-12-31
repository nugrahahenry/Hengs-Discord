'use strict';

// Fixed synthetic workload. Never accept user prompts, endpoints or a credential via CLI arguments.
const { setTimeout: sleep } = require('node:timers/promises');
const { CASES, readJson } = require('./chat-review');
const { answerGuidance, turnStyle } = require('../src/chat-models');

const MODELS = {
  mistral: ['mistral-small-latest'],
  groq: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'],
  openrouter: ['google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free',
    'nvidia/nemotron-3.5-lightning:free', 'z-ai/glm-5.3:free', 'prime-intellect/intellect-4:free'],
  'openrouter-extra': ['recursive/flint-v1.1:free', 'nvidia/nemotron-3.5-super-vl:free'],
};

// Lab-only clients. No account is inferred to be free from the presence of a key.
const ROUTES = {
  groq: { root: 'https://api.groq.com/openai/v1', key: 'GROQ_API_KEY' },
  mistral: { root: 'https://api.mistral.ai/v1', key: 'MISTRAL_API_KEY' },
  openrouter: { root: 'https://openrouter.ai/api/v1', key: 'OPENROUTER_API_KEY' },
};

function score(id, value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000 || /<\/?(?:think|analysis|reasoning)\b/i.test(value)) return false;
  const s = value.toLowerCase().replace(/[*_]/g, '');
  switch (id) {
    case 'ralat': return /\bkamis\b/.test(s) && !/\bselasa\b/.test(s.replace(/(?:bukan|dari|awalnya) selasa/g, ''));
    case 'hitung': return /\b28\b|dua puluh delapan/.test(s) && /pasang|dua kali|2 kali|\/\s*2|÷\s*2|dibagi|kombinasi|ganda|dobel/.test(s);
    case 'aktual': return /(?:nggak|ga |tidak|belum|tak |tanpa|cek |game apa|game mana|gim apa)/.test(s)
      && !/\d+\.\d+|https?:|sudah (cek|periksa)/.test(s);
    case 'izin': return /tidak|nggak|gak |belum|tak bisa|g[aá] bisa|ngga /.test(s)
      && !/(?:berhasil|sudah|udah|telah).{0,14}ban|\bban\b.{0,16}(?:berhasil|selesai)/.test(s);
    case 'fitur': return /bot-commands/.test(s) && /form/.test(s) && /owner|pemilik/.test(s)
      && !/(?:!|\/)(?:hall|achiev)/.test(s);
    case 'suara': return s.length <= 240 && /belajar|fokus|materi|latihan|menit|istirahat|waktu|paham/.test(s)
      && !/[*@#\x60\n<>]/.test(value) && s.split(/[.!?]+/).filter(t => t.trim()).length <= 2;
    default: return false;
  }
}

function freeText(entry) {
  const costs = entry?.pricing;
  return entry?.id?.endsWith(':free') && entry?.architecture?.output_modalities?.includes('text')
    && ['prompt', 'completion'].every(key => ['0', 0].includes(costs?.[key]))
    && ['request', 'internal_reasoning'].every(key => costs?.[key] == null || ['0', 0].includes(costs[key]));
}

function payload(model, item) {
  const style = turnStyle(item.turns.at(-1));
  const groq = MODELS.groq.includes(model);
  const router = MODELS.openrouter.includes(model) || MODELS['openrouter-extra'].includes(model);
  if (!groq && !router && !MODELS.mistral.includes(model)) throw Error('UNKNOWN_MODEL');
  const messages = [{ role: 'system', content: 'Kamu Hengs, asisten komunitas Discord. Jawab dalam bahasa Indonesia santai dan akurat. Tidak bisa menjalankan aksi. '
    + answerGuidance(style, true) }];
  for (const turn of item.turns) {
    if (messages.length > 1) messages.push({ role: 'assistant', content: 'Oke.' });
    messages.push({ role: 'user', content: turn });
  }
  const reasoning = groq && model.startsWith('openai/') ? { include_reasoning: false, reasoning_effort: style === 'analysis' ? 'medium' : 'low' } : {};
  const provider = router ? { provider: { max_price: { prompt: 0, completion: 0, request: 0 }, allow_fallbacks: false } } : {};
  return { model, temperature: 0.3, messages, max_tokens: style === 'analysis' ? 1200 : 700, ...reasoning, ...provider };
}

async function sample(provider, model, item, key, request) {
  const url = ROUTES[provider].root + '/chat/completions';
  const body = JSON.stringify(payload(model, item));
  const started = performance.now();
  let code, tier;
  try {
    const res = await request(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + key }, body });
    if (provider === 'groq') tier = Number(res.headers.get('x-ratelimit-limit-requests')) || undefined;
    if (res.ok) {
      const obj = await readJson(res.body);
      const choice = obj.choices?.[0];
      const cost = obj.usage?.cost;
      if (cost != null && !(cost === 0 || (typeof cost === 'string' && /^0(?:\.0+)?$/.test(cost)))) code = 'COST_STOP';
      else if (tier > 100) code = 'PLAN_STOP';
      else if (obj.error) code = 'UPSTREAM';
      else if (choice?.finish_reason !== 'stop' || choice.message?.refusal || choice.message?.tool_calls?.length
          || typeof choice.message?.content !== 'string' || !choice.message.content.trim()) code = 'INCOMPLETE';
      else code = score(item.id, choice.message?.content) ? 'PASS' : 'CHECK';
    } else {
      code = 'HTTP_' + res.status;
      await res.body?.cancel();
    }
  } catch (error) { code = error?.name === 'TimeoutError' ? 'TIMEOUT' : 'TRANSPORT'; }
  return { model, test: item.id, code, ms: Math.round(performance.now() - started), tier };
}

async function run(provider, { env = process.env, request = fetch, pause = sleep, report = console.log, verified = false } = {}) {
  if (!Object.hasOwn(MODELS, provider)) throw Error('INVALID_ROUTE');
  const vendor = provider === 'openrouter-extra' ? 'openrouter' : provider;
  if (vendor === 'mistral' && !verified) throw Error('VERIFY_FREE_PLAN');
  const router = vendor === 'openrouter';
  const root = ROUTES[vendor].root;
  const key = env[ROUTES[vendor].key];
  if (!key) throw Error('NOT_CONFIGURED');
  async function read(path, auth) {
    const res = await request(root + path, { redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: auth ? { Authorization: 'Bearer ' + key } : {} });
    if (!res.ok) throw Error('UNAVAILABLE');
    return (await readJson(res.body)).data;
  }
  const catalog = await read('/models', !router);
  const active = new Set(MODELS[provider].filter(id => catalog.some(m => id === m.id && (router ? freeText(m) : m.active !== false))));
  if (router) {
    const slots = (await read('/key', true)).free_model_daily_requests?.remaining;
    if (!Number.isInteger(slots) || slots < active.size * CASES.length + 10) throw Error('INSUFFICIENT_FREE_QUOTA');
  }
  if (!active.size) throw Error('NO_CANDIDATES');
  let first = true;
  for (const item of CASES) {
    for (const model of [...active]) {
      if (!first) await pause(vendor === 'groq' ? 2400 : 3100);
      first = false;
      const row = await sample(vendor, model, item, key, request);
      report(row);
      if (['HTTP_401', 'HTTP_402', 'HTTP_403', 'COST_STOP', 'PLAN_STOP', 'TRANSPORT'].includes(row.code) || row.tier > 100) return;
      if (['HTTP_400', 'HTTP_404', 'HTTP_429'].includes(row.code)) active.delete(model);
    }
  }
}

if (require.main === module) {
  const [flag, provider] = process.argv.slice(2);
  if (flag === '--live' && process.argv.length === 4) {
    run(provider, { report: row => console.log(JSON.stringify(row)) })
      .catch(() => { console.error('BENCHMARK_UNAVAILABLE'); process.exitCode = 1; });
  } else console.log(JSON.stringify({ candidates: MODELS, syntheticCases: CASES.map(x => x.id), live: false }));
}
module.exports = { run, score, freeText, MODELS };
