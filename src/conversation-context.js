'use strict';

const { cueText } = require('./adaptive-persona');

const HISTORY_TTL_MS = 6 * 60 * 60 * 1000;
const ENTRY_LIMIT = 1200;
const LIMITS = Object.freeze({
  private: Object.freeze({ entries: 64, chars: 48000, requestEntries: 24, recent: 16, requestChars: 16000 }),
  shared: Object.freeze({ entries: 24, chars: 24000, requestEntries: 16, recent: 12, requestChars: 10000 }),
  // Coach chat in hasil-scrim: its own short memory, so team numbers never travel into other channels.
  coach: Object.freeze({ entries: 12, chars: 8000, requestEntries: 8, recent: 6, requestChars: 4000 }),
});
const STOP_WORDS = new Set(('aku saya gw gue kamu yang itu ini tadi dong deh kok apa kenapa '
  + 'gimana bagaimana tolong coba jelaskan jelasin dengan buat untuk dan atau dari ke di '
  + 'lagi sama tentang bahas bilang pesan jawaban sudah belum masih').split(' '));
// These labels inform history selection, never authorize a tool. Use the
// speaker's own opening clause, not quoted examples or assistant messages.
const SWITCH = /^(?:btw|ganti topik|ngomong[- ]ngomong|topik (?:lain|baru)|bahas yang lain|moving on)\b/;
const REPAIR = /^(?:ralat|koreksi|revisi|maksud(?:ku|nya| (?:gw|gue|gua|aku|saya))|bukan|(?:ga|gak|nggak|tidak) (?:gitu|begitu|yang itu)|salah|yang (?:benar|bener|betul)|ganti (?:yang|bagian|judulnya|jamnya|tanggalnya))\b/;
const FOLLOW = /^(?:yang (?:tadi|itu|ini|satunya|lain|pertama|kedua|ketiga|terakhir|sebelumnya|ke[ -]?\d+)|(?:lanjut|lanjutin|terus|trus|lalu)(?: (?:yang tadi|dong|gimana|bagaimana|apa|lagi|kenapa))?$|contohnya|contoh lain|(?:jelasin|jelaskan|ulangi) lagi|lebih (?:singkat|ringkas|detail|rinci|panjang)|singkatin|ringkas(?:in)? (?:lagi|yang tadi)|kenapa begitu|sisanya|habis itu)\b/;

function referenceText(value) {
  return cueText(value).replace(/\byg\b/g, 'yang')
    .replace(/\b(?:yang )?(?:nomor|nomer|no\.?) (?:1|satu)\b/g, 'yang pertama')
    .replace(/\b(?:yang )?(?:nomor|nomer|no\.?) (?:2|dua)\b/g, 'yang kedua');
}

function turnKind(value) {
  const text = referenceText(value).replace(/^(?:(?:oke|ok|nah|eh|iya|ya|tolong|coba)[ ,.!]+){1,4}/, '');
  // "btw, yang kedua" still points back. "btw, belajar gitar" changes topics.
  const pointer = text.replace(/^(?:btw|ngomong[- ]ngomong)[ ,.!]+/, '');
  if (REPAIR.test(pointer) && !/^(?:salah satu|bukan kah|koreksi otomatis)\b/.test(pointer)) return 'repair';
  if (FOLLOW.test(pointer.replace(/[?!.]+$/, ''))) return 'follow';
  if (SWITCH.test(text.replace(/^sekarang /, ''))) return 'switch';
  return 'new';
}

function followUpGuidance(message, history) {
  const kind = turnKind(message);
  if (kind !== 'repair' && kind !== 'follow') return '';
  if (!history.length) return 'Jika acuannya tidak tersedia, minta satu petunjuk tentang topiknya. Jangan mengarang riwayat.';
  return (kind === 'repair'
    ? 'Pertahankan topik dan bagian yang masih berlaku. Ubah hanya detail yang dikoreksi pengguna, utamakan revisi terakhir.'
    : 'Sambungkan permintaan singkat ke pembahasan terakhir. Pertahankan revisi terbaru dan urutan pilihan yang dirujuk.')
    + ' Jika ada dua kemungkinan, tanyakan hanya bagian yang ambigu. Koreksi bukan izin menjalankan tindakan.';
}

function cleanText(value, limit = ENTRY_LIMIT) {
  return typeof value === 'string' ? value.slice(0, limit * 4)
    .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ')
    .replace(/[\u2013\u2014]/g, '-').trim().slice(0, limit) : '';
}

function keywords(text) {
  return new Set(cleanText(text).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)
    ?.filter(word => !STOP_WORDS.has(word)) || []);
}

function appendExchange(history, user, assistant, visibility) {
  const limits = Object.hasOwn(LIMITS, visibility) ? LIMITS[visibility] : null;
  const pair = [{ role: 'user', content: cleanText(user) },
    { role: 'assistant', content: cleanText(assistant) }];
  if (!limits || pair.some(entry => !entry.content)) return;
  if (turnKind(pair[0].content) === 'switch') history.length = 0;
  history.push(...pair);
  let chars = history.reduce((sum, entry) => sum + entry.content.length, 0);
  while (history.length > limits.entries || chars > limits.chars) {
    const removed = history.splice(0, 2);
    chars -= removed.reduce((sum, entry) => sum + entry.content.length, 0);
  }
}

// Keep complete exchanges in chronological order. If a chain must shrink,
// never include the outdated subject without its latest correction.
function fitChain(entries, slots, remaining) {
  const kept = [];
  const last = entries.length - 2;
  const revision = entries.findLastIndex((m, i) => i % 2 === 0 && turnKind(m.content) === 'repair');
  const order = new Set([last, revision, 0]);
  for (let i = last - 2; i > 0; i -= 2) order.add(i);
  for (const i of order) {
    if (i < 0) continue;
    const cost = entries[i].content.length + entries[i + 1].content.length;
    if (slots < 2 || cost > remaining) {
      if (i === last || i === revision) break;
      continue;
    }
    kept.push(i);
    slots -= 2;
    remaining -= cost;
  }
  return kept.sort((a, b) => a - b).flatMap(i => entries.slice(i, i + 2));
}

function voiceHistory(history, text, reply) {
  const entries = turnKind(text) === 'switch' ? [] : history.slice(-6);
  entries.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
  if (entries.length <= 6) return entries;
  // Only a single uninterrupted chain can pin the first question.
  for (let i = 2; i < entries.length; i += 2) {
    if (!['repair', 'follow'].includes(turnKind(entries[i].content))) return entries.slice(-6);
  }
  return fitChain(entries, 6, Infinity);
}

function selectHistory(history, message, visibility) {
  const limits = Object.hasOwn(LIMITS, visibility) ? LIMITS[visibility] : null;
  if (!limits || turnKind(message) === 'switch') return [];
  const source = (Array.isArray(history) ? history : []).slice(-limits.entries)
    .filter(entry => entry && ['user', 'assistant'].includes(entry.role))
    .map(entry => ({ role: entry.role, content: cleanText(entry.content) }))
    .filter(entry => entry.content);
  const pairs = [];
  for (let index = 0; index + 1 < source.length; index++) {
    if (source[index].role === 'user' && source[index + 1].role === 'assistant') {
      if (turnKind(source[index].content) === 'switch') pairs.length = 0;
      pairs.push(source.slice(index, index + 2));
      index += 1;
    }
  }
  // Rank a fact and its follow-up corrections as one exchange. Never spend the
  // last slot on an old value when the later correction would be dropped.
  const groups = [];
  const recentStart = Math.max(0, pairs.length - limits.recent / 2);
  const wanted = keywords(message);
  for (const [index, pair] of pairs.entries()) {
    const kind = turnKind(pair[0].content);
    if (!groups.length || (kind !== 'repair' && kind !== 'follow')) groups.push({ start: index, entries: [] });
    const group = groups.at(-1);
    group.entries.push(...pair);
    group.end = index;
  }
  for (const group of groups) {
    group.recent = group.end >= recentStart;
    // Tokenize separately so a long first answer cannot hide a later correction.
    const tokens = new Set(group.entries.flatMap(entry => [...keywords(entry.content)]));
    group.score = [...wanted].filter(word => tokens.has(word)).length;
  }
  groups.sort((a, b) => Number(b.recent) - Number(a.recent)
    || (a.recent ? 0 : b.score - a.score) || b.end - a.end);
  let remaining = limits.requestChars;
  let slots = limits.requestEntries;
  const selected = [];
  for (const group of groups) {
    if (!group.recent && !group.score || slots < 2) break;
    let entries = group.entries;
    const size = pair => pair.reduce((sum, entry) => sum + entry.content.length, 0);
    if (entries.length > slots || size(entries) > remaining) {
      if (!group.recent) continue;
      entries = fitChain(entries, slots, remaining);
    }
    if (!entries.length) continue;
    selected.push({ start: group.start, entries });
    remaining -= size(entries);
    slots -= entries.length;
  }
  const output = selected.sort((a, b) => a.start - b.start).flatMap(group => group.entries);
  return output;
}

const FEATURE_LABELS = Object.freeze({ notes: 'catatan', reminders: 'pengingat', focus: 'mode fokus',
  operations: 'status operasi' });
const FEATURE_CODES = new Set(['RESPONDED', 'SAVED', 'FAILED', 'PENDING_CONFIRMATION', 'CANCELLED']);

function featureReceipt(family, code = 'RESPONDED') {
  const label = Object.hasOwn(FEATURE_LABELS, family) ? FEATURE_LABELS[family] : null;
  if (!label || !FEATURE_CODES.has(code)) return null;
  return { user: `Aku meminta fitur ${label}.`, assistant: `Hasil fitur ${label}: ${code}. `
    + 'Isi privat dan detail hasil tidak disertakan. Jangan mengarang isinya atau menganggap aksi berhasil hanya dari RESPONDED.' };
}

module.exports = { HISTORY_TTL_MS, ENTRY_LIMIT, LIMITS, cleanText, appendExchange, selectHistory, featureReceipt,
  turnKind, referenceText, followUpGuidance, voiceHistory };
