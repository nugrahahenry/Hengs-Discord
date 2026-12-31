'use strict';

// Reviewed pins. Only change these after comparing synthetic turns. Catalog input is never configuration.
const FAST = 'qwen/qwen3.8-27b';
const REASONING = 'openai/gpt-oss-120b';
const RESERVE = 'openai/gpt-oss-20b';
const FREE = Object.freeze(['google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free']);

function chatPins(primary) {
  return { groq: primary ? [...new Set([primary, RESERVE])] : [FAST, REASONING, RESERVE], openrouter: [...FREE] };
}

const ANALYSIS = /\b(?:banding(?:kan|in)|analisis|analisa|bedah|debug|hitung(?:in|kan)?|trade-?off|step by step|langkah demi langkah|secara detail|kenapa error|strategi|evaluasi|berapa (?:match|pertandingan|kombinasi)|calculate|compare|diagnose)\b|\d\s*[-+/*×÷]\s*\d/i;
const FOLLOW = /^(?:terus|trus|lanjut|lalu|yang tadi|kenapa begitu|gimana kalau|kalau begitu|jadi gimana)\b/i;

function turnStyle(text, { visibility, replyStyle } = {}) {
  if (visibility === 'coach') return 'coach';
  if (replyStyle === 'concise' || /\b(?:singkat(?:in)?|ringkas|tldr|pendek aja|satu kalimat|jawab cepat)\b/i.test(text)) return 'brief';
  if (text.length > 550 || ANALYSIS.test(text)) return 'analysis';
  return 'chat';
}

// Response length and problem difficulty are separate. A one-line calculation can still need reasoning.
function needsReasoning(text, style, cues, history = []) {
  if (style === 'coach' || style === 'analysis' || cues?.sober || text.length > 550 || ANALYSIS.test(text)) return true;
  if (!FOLLOW.test(text.trim()) || /\b(?:ganti topik|btw|topik lain)\b/i.test(text)) return false;
  const previous = history.findLast(entry => entry.role === 'user');
  return previous ? turnStyle(previous.content) === 'analysis' || ANALYSIS.test(previous.content) : false;
}

const DIRECTIONS = {
  voice: 'Jawab lisan dalam satu atau dua kalimat, maksimal 240 karakter. Tanpa format chat, emoji, arahan panggung atau baris baru.',
  brief: 'Jawab dalam satu sampai tiga kalimat. Pertahankan batasan penting.',
  analysis: 'Pisahkan fakta dari asumsi. Gunakan kriteria yang sama untuk tiap pilihan. Cek perhitungan dan beri contoh konkret bila membantu.',
  chat: 'Beri jawaban langsung yang bisa dipakai. Ikuti koreksi terbaru walau membatalkan jawabanmu sebelumnya.',
  coach: 'Bedakan data pertandingan yang diberikan dari saranmu.',
};

function answerGuidance(style, home) {
  return [
    DIRECTIONS[style],
    style === 'voice' ? 'Jangan bacakan proses berpikir internal.' : 'Batasi jawaban sampai 1800 karakter. Jangan tampilkan proses berpikir internal.',
    'Tidak ada akses web atau status live pada giliran ini. Untuk data yang mudah berubah, jelaskan apa yang perlu dicek. Jangan mengarang sumber, versi, harga, atau perintah Discord.',
    home ? 'Di server utama, pengajuan achievement dimulai dengan mention Hengs di bot-commands lalu isi formulir. Owner yang meninjau. /voice join menemani dalam keadaan diam. Di panel /voice ngobrol, pilih Cuma aku dulu, lalu Setuju untuk tombol Bicara atau Setuju Hands-Free jika tersedia untuk otomatis. Hanya mic pemanggil diproses, suara sekitar bisa ikut, semua tetap dengar. Grup manual dan grup Hands-Free perlu persetujuan semua peserta. /voice leave untuk keluar. /hengs ask untuk bertanya privat.' : '',
  ].filter(Boolean).join('\n');
}

const BUDGET_MS = 18_000;
const MAX_ATTEMPTS = 3;

async function timedCompletion(client, params, timeout, parent) {
  const ctrl = new AbortController();
  const signal = parent ? AbortSignal.any([parent, ctrl.signal]) : ctrl.signal;
  let timer;
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => { ctrl.abort(); reject(new Error('CHAT_TIMEOUT')); }, timeout);
    });
    return await Promise.race([
      client.chat.completions.create(params, { signal, timeout, maxRetries: 0 }),
      deadline,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function createChatRouter({ groq, openrouter, primary, voice = false, now = Date.now, log = () => {} }) {
  const clients = { groq, openrouter };
  const pins = chatPins(primary);
  const blocked = new Map();
  const cooling = new Map();
  const local = groq ? pins.groq.map(model => ({ provider: 'groq', model })) : [];
  const external = !voice && openrouter ? pins.openrouter.map(model => ({ provider: 'openrouter', model })) : [];
  const routine = [...local.slice(0, 2), ...external, ...local.slice(2)];
  const deep = primary || !groq ? routine : [local[1], local[0], ...routine.slice(2)];

  async function complete(params, { current, style, reasoning = style === 'analysis' || style === 'coach', signal }) {
    const started = now();
    let attempts = 0;
    let incomplete = false;
    for (const route of reasoning ? deep : routine) {
      const { provider, model } = route;
      const time = now();
      if (signal?.aborted || !current()) return { code: 'STALE' };
      const remaining = BUDGET_MS - (time - started);
      if (attempts >= (voice ? 1 : MAX_ATTEMPTS) || remaining <= 0 || time < started) break;
      if (blocked.get(provider) > time || cooling.get(route) > time) continue;
      const extra = provider === 'openrouter'
        ? { provider: { max_price: { prompt: 0, completion: 0, request: 0 }, allow_fallbacks: false } }
        : [REASONING, RESERVE].includes(model)
          ? { reasoning_effort: reasoning && !voice ? 'medium' : 'low', include_reasoning: false } : {};
      const timeout = Math.min(remaining, provider === 'groq' ? 7000 : 9000);
      attempts++;
      let response;
      try {
        response = await timedCompletion(clients[provider], { ...params, model, ...extra }, timeout, signal);
      } catch (error) {
        if (signal?.aborted || !current()) return { code: 'STALE' };
        const missing = ['model_decommissioned', 'model_not_found'].includes(error?.code);
        const status = missing ? 404 : error?.status;
        if (status === 400 || status === 422) return { code: 'REJECTED' };
        if ([401, 402, 403].includes(status)) blocked.set(provider, now() + 60_000);
        else if (status === 404 || status === 429 || status >= 500 || error?.message === 'CHAT_TIMEOUT'
            || error?.name === 'APIConnectionTimeoutError') {
          cooling.set(route, now() + (status === 404 ? 300_000 : 30_000));
        }
        log('AI_CHAT_PROVIDER_FAILED provider=' + provider);
        continue;
      }
      if (signal?.aborted || !current()) return { code: 'STALE' };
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

module.exports = { chatPins, turnStyle, needsReasoning, answerGuidance, createChatRouter, BUDGET_MS, MAX_ATTEMPTS };
