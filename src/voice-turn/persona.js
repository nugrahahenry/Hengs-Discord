'use strict';

const { cueText, buildGuidance, hengsCharacter, polish } = require('../adaptive-persona');
const { guidance: preferenceGuidance, validPreferences } = require('../smart-memory/preferences');
const { startsTopic, voiceCues } = require('./cues');
const { spokenContent } = require('./audience');
const { cleanText, dialogueKind, followUpGuidance, selectHistory } = require('../conversation-context');

// Never interpolate a transcript, member name or model output into speech instructions.
const STYLES = Object.freeze({
  neutral: 'Hangat dan jelas, seperti ngobrol dengan teman. Beri jeda alami di akhir kalimat.',
  casual: 'Akrab dan santai, dengan tempo percakapan sehari-hari. Hindari tawa yang dibuat-buat.',
  playful: 'Ringan dan akrab, seperti menggoda teman baik. Beri jeda kecil sebelum bagian lucu. Hindari teriakan atau tawa buatan.',
  discussion: 'Tenang, tegas dan netral. Tekankan kesimpulan, lalu beri jeda sebelum alasannya. Hindari nada bercanda atau menggurui.',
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

const NO_EXAMPLE = /\b(?:tanpa|jangan|(?:ga|gak|nggak|enggak|tidak) (?:usah|perlu)) (?:pakai |pake |kasih )?(?:contoh|analogi)\b/;
const EXAMPLE = /\b(?:pakai contoh|pake contoh|kasih contoh|contohnya|contoh lain|contoh dulu|analogi)\b/;
const ADVICE = /\b(?:(?:kasih|beri|minta|butuh) (?:solusi|saran|nasihat)|harus (?:apa|gimana|ngapain)|apa (?:saran|solusi)(?:mu|nya)?)\b/;

function structure(text, { cues, topic, hint, noAdvice }, saved) {
  const brief = cues.detail === 'brief' || (!cues.detail && saved?.length === 'brief');
  const expand = cues.detail === 'expand' || (!cues.detail && saved?.length === 'detailed');
  const lines = [];
  if (cues.tone === 'banter') {
    lines.push('Satu celetukan ringan yang nyambung dengan situasinya. Hindari ejekan personal, tawa tertulis dan menjelaskan lelucon.');
  } else if (cues.tone === 'listen' || cues.tone === 'serious') {
    lines.push('Tanggapi satu detail yang ia ceritakan dengan hangat. Hindari basa-basi, diagnosis dan mengaku tahu perasaannya.');
    if (noAdvice) lines.push('Hormati permintaan untuk didengar. Jangan beri saran atau pertanyaan lanjutan.');
    else if (ADVICE.test(text)) lines.push('Ia meminta saran. Tawarkan satu langkah kecil yang relevan setelah mengakui ceritanya.');
    else if (cues.tone === 'listen') lines.push('Beri ruang bercerita. Jangan buru-buru menawarkan solusi atau menutup dengan pertanyaan rutin.');
  } else if (hint) {
    lines.push('Beri satu petunjuk agar ia bisa mencoba sendiri. Tahan hasil akhir dan jawaban lengkapnya.');
  } else if (cues.tone === 'discussion') {
    lines.push('Sampaikan kesimpulan beserta alasan terkuat. Bedakan fakta dan asumsi. Untuk pilihan, sebutkan konsekuensi penting tanpa mengarang data.');
  } else if (cues.tone !== 'repair' && cues.tone !== 'celebrate') {
    const noExample = NO_EXAMPLE.test(text);
    const example = !noExample && EXAMPLE.test(text);
    if (example) {
      lines.push('Pakai satu contoh konkret yang pendek untuk menjelaskan maksudnya.');
    } else {
      const useSaved = saved && !(noExample && saved.approach === 'example');
      if (useSaved) lines.push(preferenceGuidance(saved, cues, { voice: true }));
      if (topic === 'study' && (!useSaved || saved.approach === 'auto')) {
        lines.push('Jelaskan satu konsep dengan bahasa sehari-hari.');
        if (!brief && !noExample) lines.push('Hubungkan dengan satu contoh konkret yang mudah dibayangkan.');
      }
      if (topic === 'game') lines.push('Berikan satu saran praktis bila diminta. Jangan menebak posisi pemain atau keadaan pertandingan.');
    }
    if (noExample) lines.push('Langsung jelaskan idenya tanpa contoh atau analogi.');
  }

  if (brief || cues.tone === 'banter' || (hint && !cues.sober)) lines.push('Target satu kalimat pendek. Pertahankan batasan penting.');
  else if (expand || (topic === 'study' && !cues.sober) || cues.tone === 'discussion') lines.push('Gunakan dua kalimat pendek bila membantu. Hindari daftar panjang.');
  return lines.filter(Boolean).join(' ');
}

function voicePlan(transcript, recent, preferences, { afterListening = false } = {}) {
  const question = spokenContent(transcript);
  const text = cueText(question);
  const pairs = recent.slice(-6);
  // The answer adapter also accepts a final speaker cue without a reply.
  // Preserve it for ordinary turns, never as evidence for a named return.
  const pending = pairs.at(-1);
  const cue = pending?.role === 'user' && cleanText(pending.content, 600);
  const history = cue && startsTopic(cue) ? [] : selectHistory(pairs, question, 'shared');
  if (cue && !['switch', 'resume'].includes(dialogueKind(question)) &&
      !['aside', 'retract'].includes(dialogueKind(cue))) history.push({ role: 'user', content: cue });
  const turn = voiceCues(text, history, afterListening);
  const { cues, topic } = turn;
  const saved = preferences?.voice === true && validPreferences(preferences) && !cues.sober ? preferences : null;
  if (saved && !cues.style && saved.style !== 'auto') cues.style = saved.style;

  let delivery = 'neutral';
  if (cues.tone === 'repair') delivery = 'repair';
  else if (cues.tone === 'discussion') delivery = 'discussion';
  else if (cues.sober) delivery = 'calm';
  else if (cues.tone === 'celebrate') delivery = 'celebrate';
  else if (cues.tone === 'banter') delivery = 'playful';
  else if (cues.style === 'polite') delivery = 'polite';
  else if (topic) delivery = topic;
  else if (cues.style === 'casual') delivery = 'casual';

  const guide = [hengsCharacter(cues), buildGuidance({ ...cues, detail: null }), followUpGuidance(question, history), structure(text, turn, saved)];
  return { history, cues, delivery, guidance: guide.filter(Boolean).join(' ') };
}

function naturalReply(text, cues) {
  // Only paired emphasis is removable. Never erase operators or read stage directions.
  const bare = text.replace(/(?<!\S)\*\*([^*]+)\*\*(?=[\s,.!?]|$)/g, '$1').replace(/\p{RGI_Emoji}/gv, ' ')
    .replace(/\s+/g, ' ').replace(/ +([,.!?])/g, '$1').trim();
  if (!/[\p{L}\p{N}]/u.test(bare) || /[\x60\[\]{}*|]|:\/\/|\b[\w-]+\.(?:com|net|org|id|gg|io|me)\b/i.test(bare)) {
    throw Error('VOICE_REPLY_INVALID');
  }
  // Do not pronounce chat laughter as individual letters. Keep quoted words and math intact.
  const spoken = polish(bare, cues)
    .replace(/^(?:wkwk[wk]*|awok(?:awok)*)[,.!]+\s+([a-z])/i, (_, first) => first.toUpperCase())
    .replace(/([.!?])\s+(?:wkwk[wk]*|awok(?:awok)*)[.!]*$/i, '$1');
  return spoken.replace(/\bgw\b/gi, 'gue').replace(/\byg\b/gi, 'yang').replace(/\bdgn\b/gi, 'dengan');
}

module.exports = { voicePlan, speechStyle, naturalReply, startsTopic };
