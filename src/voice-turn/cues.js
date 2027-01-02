'use strict';

const { classify, cueText } = require('../adaptive-persona');

const { turnKind, dialogueKind } = require('../conversation-context');
const FOLLOW_UP = /^(?:(?:nah|oke|iya|ya|wkwk\w*|haha\w*)[ ,]+)*(?:terus|trus|lalu|lanjut|yang tadi|contohnya|contoh lain|habis itu|kenapa begitu|gimana lagi|jadi gimana|jelasin lagi|lebih (?:detail|rinci)|minta saran|kasih saran|menurut (?:lu|lo|kamu) gimana)\b/;
const GAME = /\b(?:mabar|ranked?|push rank|scrim|jungler|jungling|roam|ganking|draft pick|team fight|war|lord|turtle)\b/;
const STUDY = /\b(?:kuliah|tugas|belajar|ujian|skripsi|presentasi|diskusi|jelaskan|jelasin|rumus|ajarin|ajari|latihan soal|materi|contoh soal|gimana cara kerja|apa bedanya)\b/;
const DISCUSS = /\b(?:serius|objektif|analisis|analisa|evaluasi|bandingkan|bandingin|pertimbangan|risikonya|pro (?:dan )?kontra|trade[ -]?off|plus minus|ambil keputusan)\b/;
const SUPPORT = /\b(?:curhat|butuh teman cerita|(?:lagi|gue|gua|gw|aku|saya) (?:down|capek?|lelah|kecewa|galau|stress?|banyak pikiran)|ngerasa (?:sendiri|gagal)|kewalahan|kepikiran terus|berat banget|patah hati|burnout|dicuekin)\b/;
const NO_JOKES = /\b(?:jangan|tanpa|bukan|(?:ga|gak|nggak|enggak|tidak) (?:usah|perlu|lagi)) (?:pakai |pake |sok )?(?:bercanda|becanda|ngelawak|ngejokes|lucu|ngakak|lelucon|candaan|jokes?|roast(?:ing)?|ketawa)\b/;
const HUMOR = /\b(?:lelucon|jokes?|ngejokes|ngelawak|lucu dong|roast(?:ing)?|hibur (?:gw|gue|gua|aku)|tebak[- ]tebakan)\b/;
const CORRECTION = /\b(?:maksud (?:gw|gue|gua|aku|saya)|salah denger|yang benar itu|ralat|koreksi|bukan itu)\b/;
const CONFUSED = /\b(?:ga|gak|nggak|enggak|belum|tidak) (?:paham|ngerti|mudeng)\b/;
const HINT = /\b(?:petunjuk|hint)\b/;
const WITHHOLD = /\bjangan (?:langsung )?(?:kasih|beri|sebut(?:kan)?) (?:jawaban|hasil)(?:nya)?\b/;
const END_HINT = /\b(?:(?:tanpa|jangan|(?:ga|gak|nggak|enggak|tidak) (?:usah|perlu)) (?:kasih |beri )?(?:hint|petunjuk)|(?:kasih|beri|sebutkan|berapa|apa) (?:jawaban|hasil)(?:nya)?)\b/;
const NO_ADVICE = /\b(?:tanpa|jangan|(?:ga|gak|nggak|enggak|tidak) (?:usah|perlu)) (?:kasih |beri )?(?:solusi|saran|nasihat)\b/;

function startsTopic(text) {
  return turnKind(text) === 'switch';
}

// Keep voice-specific Indonesian ASR variants out of the text chat classifier.
function readTurn(text, history) {
  // Voice inherits topic and tone below. Only use history here for subtext.
  const cues = classify(text, history, { inherit: false });
  const hint = WITHHOLD.test(text) || (HINT.test(text) && !END_HINT.test(text));
  const noAdvice = NO_ADVICE.test(text);
  const study = STUDY.test(text) || CONFUSED.test(text) || hint;
  const discussion = DISCUSS.test(text);
  const teaching = /\b(?:jelaskan|jelasin|arti|kenapa|apa itu|belajar)\b/.test(text);
  const noJokes = NO_JOKES.test(text);
  // A request to discuss a decision seriously is different from being in distress.
  const distressed = cues.tone === 'serious' && classify(text.replace(/\bserius\b/g, '')).tone === 'serious';
  if (distressed) cues.tone = 'serious';
  else if (CORRECTION.test(text) || ['repair', 'change'].includes(dialogueKind(text))) cues.tone = 'repair';
  else if (noAdvice || SUPPORT.test(text) || cues.tone === 'listen') cues.tone = 'listen';
  else if (noJokes) cues.tone = 'serious';
  else if (discussion) cues.tone = 'discussion';
  else if (CONFUSED.test(text)) cues.tone = 'neutral';
  else if (cues.tone === 'celebrate' && /\b(?:kapan|gimana|bagaimana|pengen|ingin|semoga|supaya|agar|andaikan|bisa|enggak|jangan)\b/.test(text)) {
    cues.tone = 'neutral';
  } else if (cues.tone !== 'repair' && (HUMOR.test(text) || cues.tone === 'banter')) {
    cues.tone = teaching || hint ? 'neutral' : 'banter';
  }

  if (/\b(?:pendek aja|satu kalimat|jawab cepat|langsung (?:ke )?inti(?:nya)?)\b/.test(text)) cues.detail = 'brief';
  else if (/\b(?:lebih lengkap|pelan[- ]pelan|step by step|langkah demi langkah)\b/.test(text)) cues.detail ||= 'expand';
  const topic = study ? 'study' : GAME.test(text) ? 'game' : null;
  return { cues, topic, hint, noAdvice };
}

function voiceCues(text, history, afterListening) {
  const current = readTurn(text, history);
  const { cues } = current;
  const kind = dialogueKind(text);
  if (kind === 'retract') {
    const last = history.findLast(row => row.role === 'user');
    const tone = last && readTurn(cueText(last.content)).cues.tone;
    if (tone === 'listen' || tone === 'serious') cues.tone = tone;
  }
  if (afterListening === true && !['serious', 'repair', 'discussion'].includes(cues.tone)) {
    cues.tone = 'listen';
  }
  // Follow short continuations back to their last substantive user turn only.
  if ((FOLLOW_UP.test(text) || kind === 'resume') && cues.tone === 'neutral' && !current.topic) {
    for (const row of history.slice().reverse()) {
      if (row.role !== 'user') continue;
      const earlier = cueText(row.content);
      const prior = readTurn(earlier);
      cues.style ||= prior.cues.style;
      if (!prior.topic && ['neutral', 'repair'].includes(prior.cues.tone) &&
          ['resume', 'repair', 'change'].includes(dialogueKind(earlier))) continue;
      if (prior.cues.tone !== 'neutral' || prior.topic || !FOLLOW_UP.test(earlier)) {
        if (!prior.cues.subtext && ['serious', 'listen', 'discussion', 'repair', 'banter'].includes(prior.cues.tone)) {
          cues.tone = prior.cues.tone;
        }
        current.topic = prior.topic;
        current.hint = prior.hint && !END_HINT.test(text);
        break;
      }
    }
  }
  cues.sober = ['serious', 'discussion', 'listen', 'repair'].includes(cues.tone);
  return current;
}

module.exports = { startsTopic, voiceCues };
