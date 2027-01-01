'use strict';

const { cueText, classify, jokeKind } = require('./adaptive-persona');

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
  const text = opening(value);
  // "btw, yang kedua" still points back. "btw, belajar gitar" changes topics.
  const pointer = text.replace(/^(?:btw|ngomong[- ]ngomong)[ ,.!]+/, '');
  if (REPAIR.test(pointer) && !/^(?:salah satu|bukan kah|koreksi otomatis)\b/.test(pointer)) return 'repair';
  if (FOLLOW.test(pointer.replace(/[?!.]+$/, ''))) return 'follow';
  if (SWITCH.test(text.replace(/^sekarang /, ''))) return 'switch';
  return 'new';
}

// Only for dialogue context. Do not use these to admit plain burst messages,
// authorize a tool or infer consent.
const RETURN = /^(?:(?:balik|kembali)(?: lagi)? ke|(?:lanjut(?:in|kan)?|sambung(?:in)?) (?:bahas|soal|tentang|topik)|bahas lagi)(?: (?:obrolan|topik|soal|bahasan))? (.+)$/;
const RETURN_BY_NAME = /^(?:lanjut(?:in|kan)?|sambung(?:in)?) (?!yang (?:tadi|barusan)\b)(.+?) (?:yang )?(?:tadi|barusan)\b/;
const CHANGE = /^(?:(?:gw|gue|gua|aku|saya) )?(?:berubah pikiran|ganti pikiran|(?:ga|gak|gk|ngga|nggak|enggak|tidak) ?jadi|batal(?:in)? yang tadi|mending(?:an)? .+ aja)\b/;

function topicReference(text) {
  if (/^(?:balik|kembali)(?: lagi)? ke (?:rumah|kampus|kantor|lobi|lobby|sekolah|kos)\b/.test(text)) return null;
  return RETURN.exec(text)?.[1] || RETURN_BY_NAME.exec(text)?.[1];
}

function opening(value) {
  return referenceText(value).replace(/^(?:(?:oke|ok|nah|eh|iya|ya|tolong|coba)[ ,.!]+){1,4}/, '');
}

function dialogueKind(value) {
  const basic = turnKind(value);
  if (basic === 'switch') return basic;
  const joke = jokeKind(value);
  if (joke) return joke;
  const text = opening(value);
  if (CHANGE.test(text) && !/\b(?:contoh|bilang|katanya|dia|mereka|kalau|misal)\b|\?$/.test(text)) return 'change';
  if (topicReference(text)) return 'resume';
  return basic;
}

function followUpGuidance(message, history) {
  const kind = dialogueKind(message);
  if (kind === 'retract' || kind === 'aside') {
    return (kind === 'retract' ? 'Pengguna menarik ucapan terakhir sebagai candaan.' : 'Pengguna menyelipkan candaan.')
      + ' Jangan anggap candaan sebagai keputusan, fakta, atau izin. Tetap tanggapi masalah serius dengan hati-hati.';
  }
  if (kind === 'change') return 'Pengguna berubah pikiran. Utamakan pilihan baru dan tinggalkan bagian yang dibatalkan. '
    + 'Kalau belum jelas, tanya satu detail. Jangan mengaku menjalankan atau membatalkan tindakan.';
  if (kind === 'resume' && history.length) return 'Kembali ke topik yang dirujuk. Ikuti koreksi terbarunya dan abaikan selingan. Jangan menjalankan tindakan.';
  if (kind === 'resume' && !history.length) return 'Topik lama tidak ditemukan atau ada lebih dari satu kemungkinan. Minta satu petunjuk tanpa menebak isi percakapan.';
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
  const revision = entries.findLastIndex((m, i) => i % 2 === 0 && ['change', 'repair'].includes(dialogueKind(m.content)));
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
  // If returning to an older thread, spend the three pairs on that thread
  // first. A detour must not evict the original subject or its revision.
  const pairs = [];
  for (let i = 0; i < entries.length; i += 2) pairs.push(entries.slice(i, i + 2));
  const { groups } = discussion(pairs, '');
  const active = groups.find(group => group.end === pairs.length - 1);
  if (!active || active.entries.length < 4) return entries.slice(-6);
  const keep = new Set(fitChain(active.entries, 6, Infinity));
  if (keep.size < 6) {
    const other = pairs.findLast(pair => !keep.has(pair[0]) && groups.some(g => g.entries.includes(pair[0])));
    if (other) for (const row of other) keep.add(row);
  }
  return entries.filter(row => keep.has(row));
}

// Resolve explicit references only from the speaker's own words. Do not use
// answers, quoted examples, or recency to break a tie between two subjects.
function referencedGroup(groups, message) {
  const reference = topicReference(opening(message));
  const subject = reference.split(/[,!?.]|\b(?:tadi|barusan|kemarin)\b/)[0];
  const wanted = [...keywords(subject)].filter(w => !['topik', 'proyek', 'rencana', 'obrolan', 'bahasan'].includes(w));
  if (!wanted.length) return /^(?:yang )?(?:tadi|barusan|sebelumnya)\b/.test(reference)
    ? groups.reduce((last, group) => !last || group.end > last.end ? group : last, null) : null;
  const matches = groups.filter(group => wanted.every(word => group.subject.has(word)));
  return matches.length === 1 ? matches[0] : null;
}

function discussion(pairs, message) {
  const turns = [];
  for (const [index, pair] of pairs.entries()) {
    const kind = dialogueKind(pair[0].content);
    if (kind === 'retract') {
      const prior = turns.at(-1);
      const tone = prior && classify(prior.pair[0].content).tone;
      if (prior?.index === index - 1 && !['listen', 'serious'].includes(tone) &&
          !prior.pair[1].content.startsWith('Hasil fitur ')) turns.pop();
    } else if (kind !== 'aside') turns.push({ index, pair, kind });
  }
  const groups = [];
  let active;
  for (const { index, pair, kind } of turns) {
    if (kind === 'resume') active = referencedGroup(groups, pair[0].content);
    else if (!['repair', 'follow', 'change'].includes(kind)) active = null;
    if (!active) {
      active = { entries: [], subject: new Set() };
      groups.push(active);
    }
    if (kind === 'resume') active.resumed = true;
    else for (const word of keywords(cueText(pair[0].content))) active.subject.add(word);
    active.entries.push(...pair);
    active.end = index;
  }
  const kind = dialogueKind(message);
  if (kind === 'resume') return { groups, focus: referencedGroup(groups, message) ?? null };
  if (active?.resumed && ['follow', 'repair', 'change'].includes(kind)) return { groups, focus: active };
  return { groups };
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
  const { groups, focus } = discussion(pairs, message);
  if (focus !== undefined) return focus ? fitChain(focus.entries, limits.requestEntries, limits.requestChars) : [];
  const recentStart = Math.max(0, pairs.length - limits.recent / 2);
  const wanted = keywords(message);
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
  const included = new Set();
  for (const group of groups) {
    if (!group.recent && !group.score || slots < 2) break;
    let entries = group.entries;
    const size = pair => pair.reduce((sum, entry) => sum + entry.content.length, 0);
    if (entries.length > slots || size(entries) > remaining) {
      if (!group.recent) continue;
      entries = fitChain(entries, slots, remaining);
    }
    if (!entries.length) continue;
    for (const entry of entries) included.add(entry);
    remaining -= size(entries);
    slots -= entries.length;
  }
  // Resumed groups can span other topics. Restore original pair order.
  return pairs.flat().filter(entry => included.has(entry));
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
  turnKind, dialogueKind, referenceText, followUpGuidance, voiceHistory };
