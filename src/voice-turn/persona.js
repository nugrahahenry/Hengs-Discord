'use strict';

const { classify, cueText, buildGuidance, polish } = require('../adaptive-persona');
const { guidance: preferenceGuidance, validPreferences } = require('../smart-memory/preferences');

const NEW_TOPIC = /^(?:oke[ ,]+|eh[ ,]+)?(?:btw|ganti topik|ngomong[- ]ngomong|topik (?:lain|baru)|bahas yang lain)\b/;
const GAME = /\b(?:mabar|ranked?|push rank|scrim|jungler|jungling|roam|ganking|draft pick|team fight|war|lord|turtle)\b/;
const STUDY = /\b(?:kuliah|tugas|belajar|ujian|skripsi|presentasi|diskusi|jelaskan|jelasin|rumus)\b/;
const FOLLOW_UP = /^(?:terus|trus|lalu|lanjut|yang tadi|contohnya|gimana lagi|habis itu|kenapa begitu)\b/;

// Never interpolate a transcript, member name or model output into speech instructions.
const STYLES = Object.freeze({
  neutral: 'Hangat dan jelas, seperti ngobrol dengan teman. Beri jeda alami di akhir kalimat.',
  casual: 'Akrab dan santai, dengan tempo percakapan sehari-hari. Hindari tawa yang dibuat-buat.',
  calm: 'Lembut dan tenang. Perlambat sedikit, beri ruang untuk mendengar. Tanpa tawa.',
  repair: 'Tenang dan langsung. Tekankan bagian yang dibetulkan, tanpa bercanda.',
  celebrate: 'Ikut senang dengan hangat. Tekankan pencapaian secara wajar, tanpa berteriak.',
  polite: 'Ramah dan sopan. Ucapkan kata dengan jelas dan tempo sedang.',
  game: 'Akrab seperti rekan setim. Sedikit lebih cepat, artikulasi tetap jelas, tanpa teriak.',
  study: 'Seperti teman belajar. Beri jeda singkat sebelum contoh dan ucapkan angka dengan jelas.',
});

function speechStyle(key) {
  if (typeof key !== 'string' || !Object.hasOwn(STYLES, key)) throw Error('VOICE_STYLE_INVALID');
  return 'Gunakan bahasa Indonesia. ' + STYLES[key];
}

function startsTopic(text) {
  return NEW_TOPIC.test(cueText(text));
}

function voicePlan(question, recent, preferences) {
  const text = cueText(question);
  const pairs = recent.slice(-6);
  const boundary = pairs.findLastIndex(m => m.role === 'user' && startsTopic(m.content));
  const history = NEW_TOPIC.test(text) ? [] : pairs.slice(Math.max(0, boundary));
  const cues = classify(question, history);
  let topic = text;
  if (FOLLOW_UP.test(text) && !GAME.test(text) && !STUDY.test(text)) {
    const prior = history.findLast(m => m.role === 'user' && !FOLLOW_UP.test(cueText(m.content)));
    topic = cueText(prior?.content);
  }
  // Informal Indonesian ASR typically spells out "gue" and can omit question marks.
  if (/\b(?:ga|gak|nggak|enggak|tidak) usah (?:bercanda|ngelawak)\b/.test(text)) cues.tone = 'serious';
  if (cues.tone !== 'serious' && /\b(?:maksud (?:gue|gua|aku|saya)|salah denger|yang benar itu)\b/.test(text)) cues.tone = 'repair';
  if (cues.tone === 'celebrate' && /\b(?:kapan|gimana|bagaimana|pengen|ingin|semoga|supaya|agar|andaikan|bisa|enggak|jangan)\b/.test(text)) {
    cues.tone = 'neutral';
  }
  cues.sober = ['serious', 'listen', 'repair'].includes(cues.tone);
  const saved = preferences?.voice === true && validPreferences(preferences) && !cues.sober ? preferences : null;
  if (saved && !cues.style && saved.style !== 'auto') cues.style = saved.style;

  let delivery = 'neutral';
  if (cues.tone === 'repair') delivery = 'repair';
  else if (cues.sober) delivery = 'calm';
  else if (cues.tone === 'celebrate') delivery = 'celebrate';
  else if (cues.style === 'polite') delivery = 'polite';
  else if (STUDY.test(topic)) delivery = 'study';
  else if (GAME.test(topic)) delivery = 'game';
  else if (cues.style === 'casual' || cues.tone === 'banter') delivery = 'casual';

  const guide = [buildGuidance({ ...cues, detail: null })];
  if (saved) guide.push(preferenceGuidance(saved, cues, { voice: true }));
  if (delivery === 'game') guide.push('Mulai dari satu saran praktis bila diminta. Jangan menebak posisi pemain atau keadaan pertandingan.');
  if (delivery === 'study' || (cues.detail === 'expand' && !cues.sober)) guide.push('Pilih satu contoh konkret bila perlu penjelasan. Hindari daftar panjang.');
  if (cues.detail === 'brief') guide.push('Langsung ke inti dalam satu kalimat.');
  return { history, cues, delivery, guidance: guide.join(' ') };
}

function naturalReply(text, cues) {
  // Only paired emphasis is removable. Never erase operators or read stage directions.
  const bare = text.replace(/(?<!\S)\*\*([^*]+)\*\*(?=[\s,.!?]|$)/g, '$1').replace(/\p{RGI_Emoji}/gv, ' ')
    .replace(/\s+/g, ' ').replace(/ +([,.!?])/g, '$1').trim();
  if (!/[\p{L}\p{N}]/u.test(bare) || /[\x60\[\]{}*|]|:\/\/|\b[\w-]+\.(?:com|net|org|id|gg|io|me)\b/i.test(bare)) {
    throw Error('VOICE_REPLY_INVALID');
  }
  return polish(bare, cues).replace(/\bgw\b/gi, 'gue').replace(/\byg\b/gi, 'yang').replace(/\bdgn\b/gi, 'dengan');
}

module.exports = { voicePlan, speechStyle, naturalReply, startsTopic };
