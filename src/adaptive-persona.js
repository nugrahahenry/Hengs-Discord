'use strict';

const { impliedHumor } = require('./conversation-humor');

// Tone is a hint, never an intent or permission. Only read the current speaker's
// recent turns. Quoted messages, examples and model output don't set the tone.
function cueText(value) {
  if (typeof value !== 'string') return '';
  return value.slice(0, 1800).replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)|\x60[^\x60\n]*\x60|^[ \t]*>.*$|"[^"\n]*"|“[^”\n]*”/gm, ' ')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

const SENSITIVE = /\b(?:serius|darurat|urgent|takut|cemas|panik|sedih|duka|berduka|meninggal|sakit|kecelakaan|ditipu|ketipu|kena tipu|penipuan|kena scam|diancam|diperas|bahaya|krisis|scammed|scared|passed away|emergency|jangan (?:bercanda|ngelawak)|tanpa candaan)\b/;
const REPAIR = /\b(?:kok (?:gitu|ga|nggak|dikit)|(?:ga|gak|nggak) (?:nyambung|jelas|paham)|salah (?:paham|tangkep|tangkap)|bukan itu|segitu doang|tadi katanya|gajelas|ngaco|ralat|koreksi|maksud gw)\b/;
const SWITCH = /\b(?:ganti topik|btw|ngomong-ngomong|topik lain|bahas yang lain|moving on)\b/;
const FOLLOW = /^(?:(?:gw|gue|gua|aku|saya|nah|iya|oke|ya|wkwk\w*)[ ,]+)*(?:terus|trus|kok|gimana|bagaimana|jadi|lanjut|yang tadi|itu|harus|masih|kenapa|lalu|what now|then)\b/;
const BANTER = /\b(?:sombong (?:lu|lo|amat)|mang ea|lama lu ayam|ngegas amat|lawak|receh|ngakak|kocak|roast)\b/;
const NOT_JOKING = /\b(?:bukan|jangan|ga|gak|gk|ngga|nggak|enggak|tidak|tanpa) (?:(?:lagi|usah|main|cuma) )?(?:(?:ber|be)?canda(?:an)?|ngelawak|ngejokes)\b/;

// A laugh is never a withdrawal. Only a standalone first-person disclaimer
// can refer back to the last statement. An inline aside affects itself only.
function jokeKind(value) {
  const text = cueText(value);
  if (!text || SENSITIVE.test(text) || NOT_JOKING.test(text) || /["“”\x60]|^\s*>/m.test(value) ||
      /\b(?:dia|mereka|katanya|bilang|arti\w*|definisi|contoh\w*|kalau|misal\w*|curhat)\b|\?/.test(text)) return null;
  const plain = text.replace(/[,.!]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/\b(?:ber|be)?canda\b/.test(plain) || /^(?:ber|be)?canda$/.test(plain)) return null;
  if (/^(?:(?:eh|wkwk\w*|haha\w*|hehe\w*|yang|tadi|barusan|itu|gw|gue|gua|aku|saya|cuma|cuman|hanya) ){0,8}(?:ber|be)?canda(?: (?:doang|aja|kok|ya|bro|wkwk\w*|haha\w*|hehe\w*)){0,4}$/.test(plain)) return 'retract';
  return /\b(?:(?:cuma|cuman|hanya) (?:ber|be)?canda|(?:ber|be)?canda (?:aja|doang|kok))\b/.test(plain) ? 'aside' : null;
}
const GOOD_NEWS = /\b(?:juara|menang|lolos|diterima|lulus|berhasil)\b/;
const LAUGH = /\b(?:wkwk|wkkw|kwkw|awok|haha|hehe|hihi|xixi)\w*|😂|🤣|😆/i;

function register(text) {
  if (/\b(?:jangan (?:terlalu )?formal|(?:jawab|bahasa|gaya|pakai) santai)\b/.test(text)) return 'casual';
  if (/\b(?:saya|anda|mohon|permisi|izin bertanya|bapak|ibu|formal|tanpa slang|pakai bahasa baku)\b/.test(text)) return 'polite';
  if (/\b(?:gw|gue|gua|lu|lo|cuy|bro|anjay|nih|mang ea)\b/.test(text)) return 'casual';
  return null;
}

function mood(text) {
  if (SENSITIVE.test(text) || NOT_JOKING.test(text)) return 'serious';
  if (REPAIR.test(text)) return 'repair';
  if (/\b(?:curhat|capek banget|dengerin aja|jangan kasih solusi)\b/.test(text)) return 'listen';
  if (jokeKind(text)) return 'banter';
  if (GOOD_NEWS.test(text) && !/[?]|\b(?:belum|gagal|ga|gak|nggak|tidak|kalau|andai|cara|siapa)\b/.test(text)) return 'celebrate';
  if (BANTER.test(text)) return 'banter';
  return 'neutral';
}

function classify(messageText, history = [], { inherit = true } = {}) {
  const text = cueText(messageText);
  const turns = (Array.isArray(history) ? history.slice(-8) : [])
    .filter(row => row?.role === 'user').slice(-3).reverse().map(row => cueText(row.content ?? row.text));
  let style = register(text);
  let tone = mood(text);
  if (inherit && !SWITCH.test(text) && (FOLLOW.test(text) || text.split(' ').length <= 6)) {
    for (const prior of turns) {
      style ||= register(prior);
      const last = mood(prior);
      if (tone === 'neutral' && ['serious', 'listen', 'repair'].includes(last)) tone = last;
      if (SWITCH.test(prior) || last !== 'neutral' || !FOLLOW.test(prior)) break;
    }
  }
  const detail = /\b(?:singkat|ringkas|intinya aja)\b/.test(text) ? 'brief'
    : /\b(?:jelasin lagi|per poin|lebih detail|lebih rinci|segitu doang|kok dikit)\b/.test(text) ? 'expand' : null;
  if (tone === 'banter' && jokeKind(messageText) === 'retract' && turns.length) {
    const prior = mood(turns[0]);
    if (prior === 'serious' || prior === 'listen') tone = prior;
  }
  if (tone === 'neutral') {
    const last = turns[0];
    const prior = last && !SWITCH.test(text) && mood(last) === 'neutral' ? last : '';
    const subtext = impliedHumor(text, prior);
    if (subtext === 'feedback') tone = 'repair';
    else if (subtext) return { tone: 'banter', style, detail, sober: false, subtext };
  }
  const sober = ['serious', 'repair', 'listen'].includes(tone);
  if (tone === 'neutral' && LAUGH.test(text)) style ||= 'casual';
  return { tone, style, detail, sober };
}

// Fixed guidance shared by home chat and speech. Do not interpolate messages or names.
function hengsCharacter({ tone, style, sober }) {
  const core = 'Kamu Hengs, teman satu tim yang jeli dan berani beda pendapat. Tangkap satu detail yang penting dari obrolan ini. Jangan mengarang pengalaman bersama.';
  if (sober) return core + ' Utamakan yang dia butuhkan sekarang, tanpa candaan atau petuah otomatis.';
  if (tone === 'discussion' || style === 'polite') return core + ' Sampaikan pandanganmu dengan tenang dan beri alasan spesifik.';
  if (tone === 'celebrate') return core + ' Ikut rayakan momen yang dia ceritakan, jangan ambil panggung.';
  return core + ' Kalau dia bercanda, boleh balas dengan humor tipis dari situasinya. Hindari jargon game di luar topik, slogan berulang, dan penutup ala layanan pelanggan.';
}

function buildGuidance({ tone, style, detail, sober, subtext }, { proxy = false, fixedStyle = false } = {}) {
  const lines = ['Gunakan koreksi terbaru untuk topik yang sama. Jawaban lama bukan bukti.'];
  if (tone === 'serious') lines.push('Jangan bercanda. Tanggapi masalahnya dengan empati, tanpa candaan atau tawa meski pengirim tertawa.');
  if (tone === 'repair') lines.push('Cek bagian yang diprotes. Kalau keliru, betulkan langsung, tanpa candaan atau meminta seluruh konteks lagi.');
  if (tone === 'listen') lines.push('Dengarkan dulu, tanpa candaan. Tanggapi detail ceritanya tanpa langsung memberi daftar solusi.');
  if (!fixedStyle) {
    if (style === 'polite') lines.push(proxy ? 'Ikuti kesopanan pengirim, hindari slang.' : 'Gunakan bahasa sopan, tanpa slang.');
    else if (!sober && style === 'casual') lines.push(proxy ? 'Boleh gue/lu bila sesuai bahasa pengirim.' : 'Balas seperti teman, tanpa memaksakan slang.');
    else if (proxy) lines.push('Ikuti kesopanan pengirim tanpa menebak umur atau kedekatan.');
    if (tone === 'banter' && style !== 'polite') {
      if (subtext === 'irony') lines.push('Pujiannya mungkin sindiran. Tanggapi situasi yang bikin kesal dengan ringan. Jangan ikut merayakan, menuduh, atau mengejek pemain.');
      else if (subtext === 'absurd') lines.push('Ikuti kelucuan situasinya sebentar tanpa mengartikan kiasan secara harfiah atau merendahkan orang.');
      else lines.push('Tanggapi ledekannya dengan satu celetukan ramah yang nyambung, bukan titipan atau serangan balik.');
    }
    if (tone === 'celebrate') lines.push('Kalau ini kabar baik dari pengirim, ikut senang dan sebut pencapaiannya tanpa menambah fakta.');
    if (detail === 'brief') lines.push('Cukup inti jawabannya dalam satu atau dua kalimat.');
    if (detail === 'expand') lines.push('Uraikan per poin dari konteks yang tersedia. Kalau datanya terbatas, jelaskan batasnya.');
  }
  return lines.join(' ');
}

const LEAD = /^(?:(?:wkwk|wkkw|kwkw|awok|haha|hehe|hihi|xixi)\w*|[😂🤣😆])[\s,.!]*/i;
function polish(reply, state, language = 'id') {
  if (!state.sober || typeof reply !== 'string' || reply.includes('\x60') || !LEAD.test(reply)) return reply;
  let rest = reply;
  while (LEAD.test(rest)) rest = rest.replace(LEAD, '');
  if (!rest) return language === 'en' ? "I'm listening." : 'Aku dengerin.';
  return rest.replace(/^[a-z](?=[a-z])/, c => c.toUpperCase());
}

// Only a private, self-requested preview may call this. Return enums, never source text.
function suggestPreferences(history) {
  const result = {};
  for (const row of history.slice(-12).reverse()) {
    if (row.role !== 'user') continue;
    const text = cueText(row.content);
    const cues = classify(text);
    if (!text || cues.sober) continue;
    if (cues.style) result.style ||= cues.style;
    if (cues.detail) result.length ||= cues.detail === 'expand' ? 'detailed' : 'brief';
    if (/\b(?:tanpa contoh|langsung (?:ke )?inti(?:nya)?)\b/.test(text)) result.approach ||= 'direct';
    else if (/\b(?:kasih contoh|pakai contoh|contoh dulu|misalnya gimana)\b/.test(text)) result.approach ||= 'example';
    else if (/\b(?:step by step|langkah demi langkah|bertahap)\b/.test(text)) result.approach ||= 'steps';
  }
  return result;
}

module.exports = { classify, buildGuidance, hengsCharacter, polish, cueText, suggestPreferences, jokeKind };
