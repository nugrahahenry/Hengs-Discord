'use strict';

// Reviewed pins. Only change these after comparing synthetic turns. Catalog input is never configuration.
const GROQ = Object.freeze(['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
const FREE = Object.freeze([
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'openai/gpt-oss-120b:free',
  'google/gemma-4-26b-a4b-it:free',
  'openai/gpt-oss-20b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'meta-llama/llama-3.2-3b-instruct:free',
]);

function chatPins(primary) {
  return { groq: [...new Set([primary || GROQ[0], GROQ[1]])], openrouter: [...FREE] };
}

function turnStyle(text, { visibility, replyStyle } = {}) {
  if (visibility === 'coach') return 'coach';
  if (replyStyle === 'concise' || /\b(?:singkat(?:in)?|ringkas|tldr|pendek aja|satu kalimat|jawab cepat)\b/i.test(text)) return 'brief';
  if (text.length > 550 || /\b(?:banding(?:kan|in)|analisis|analisa|bedah|debug|hitung|trade-?off|step by step|langkah demi langkah|secara detail)\b/i.test(text)) return 'analysis';
  return 'chat';
}

const DIRECTIONS = {
  brief: 'Jawab dalam satu sampai tiga kalimat. Pertahankan batasan penting.',
  analysis: 'Pisahkan fakta dari asumsi. Gunakan kriteria yang sama untuk tiap pilihan. Cek perhitungan dan beri contoh konkret bila membantu.',
  chat: 'Beri jawaban langsung yang bisa dipakai. Ikuti koreksi terbaru walau membatalkan jawabanmu sebelumnya.',
  coach: 'Bedakan data pertandingan yang diberikan dari saranmu.',
};

function answerGuidance(style, home) {
  return [
    DIRECTIONS[style],
    'Batasi jawaban sampai 1800 karakter. Jangan tampilkan proses berpikir internal.',
    'Tidak ada akses web atau status live pada giliran ini. Untuk data yang mudah berubah, jelaskan apa yang perlu dicek. Jangan mengarang sumber, versi, harga, atau perintah Discord.',
    home ? 'Di server utama, pengajuan achievement dimulai dengan mention Hengs di bot-commands lalu isi formulir. Owner yang meninjau. /voice join menemani dalam keadaan diam. Jika fitur suara diaktifkan, /voice ngobrol perlu persetujuan semua peserta dan tombol Bicara per giliran. /voice leave untuk keluar. /hengs ask untuk bertanya privat.' : '',
  ].filter(Boolean).join('\n');
}

const BUDGET_MS = 18_000;
const MAX_ATTEMPTS = 3;

async function timedCompletion(client, params, timeout) {
  const ctrl = new AbortController();
  let timer;
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => { ctrl.abort(); reject(new Error('CHAT_TIMEOUT')); }, timeout);
    });
    return await Promise.race([
      client.chat.completions.create(params, { signal: ctrl.signal, timeout, maxRetries: 0 }),
      deadline,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function createChatRouter({ groq, openrouter, primary, now = Date.now, log = () => {} }) {
  const clients = { groq, openrouter };
  const pins = chatPins(primary);
  const blocked = new Map();
  const cooling = new Map();
  const routes = Object.entries(pins).flatMap(([provider, models]) =>
    clients[provider] ? models.map(model => ({ provider, model })) : []);

  async function complete(params, { current, style }) {
    const started = now();
    let attempts = 0;
    let incomplete = false;
    for (const route of routes) {
      const { provider, model } = route;
      const time = now();
      if (!current()) return { code: 'STALE' };
      const remaining = BUDGET_MS - (time - started);
      if (attempts >= MAX_ATTEMPTS || remaining <= 0 || time < started) break;
      if (blocked.get(provider) > time || cooling.get(route) > time) continue;
      const extra = provider === 'groq' && GROQ.includes(model)
        ? { reasoning_effort: style === 'analysis' ? 'medium' : 'low', include_reasoning: false } : {};
      const timeout = Math.min(remaining, provider === 'groq' ? 7000 : 9000);
      attempts++;
      let response;
      try {
        response = await timedCompletion(clients[provider], { ...params, model, ...extra }, timeout);
      } catch (error) {
        const missing = ['model_decommissioned', 'model_not_found'].includes(error?.code);
        const status = missing ? 404 : error?.status;
        if (status === 400 || status === 422) return { code: 'REJECTED' };
        if ([401, 402, 403].includes(status)) blocked.set(provider, now() + 60_000);
        else if (status === 404 || status === 429 || status >= 500) {
          cooling.set(route, now() + (status === 404 ? 300_000 : 30_000));
        }
        log('AI_CHAT_PROVIDER_FAILED provider=' + provider);
        continue;
      }
      if (!current()) return { code: 'STALE' };
      if (now() - started >= BUDGET_MS || now() < started) break;
      const choice = response?.choices?.[0];
      if (choice?.finish_reason === 'content_filter' || choice?.message?.refusal) return { code: 'REFUSED' };
      const text = choice?.message?.content;
      if (choice?.finish_reason === 'stop' && typeof text === 'string' && text.trim()
          && text.trim().length <= 2000 && !choice.message.tool_calls?.length
          && !/<\/?(?:think|analysis|reasoning)\b/i.test(text)) {
        return { code: 'OK', text };
      }
      incomplete = true;
      log('AI_CHAT_INCOMPLETE provider=' + provider);
    }
    return { code: current() ? (incomplete ? 'INCOMPLETE' : 'UNAVAILABLE') : 'STALE' };
  }

  return { complete };
}

module.exports = { chatPins, turnStyle, answerGuidance, createChatRouter, BUDGET_MS, MAX_ATTEMPTS };
