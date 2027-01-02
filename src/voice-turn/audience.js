'use strict';

const { cueText } = require('../adaptive-persona');
const { isDryReply } = require('../conversation-humor');

// Operate on this turn's transcript only. Never inspect names, other audio
// streams, another person's history or generated text to infer an addressee.
const ADDRESS = /^(?:(?:eh|hey|hei|halo|hai|oi|oy|oii|oke|ya|tolong|coba|bro)[ ,.!]+){0,3}hengs(?: bot)?\b(?! (?:itu|ini|katanya|bilang|kemarin bilang|yang|kan)\b)[ ,.!]*/i;
const OPINION = /^(?:(?:gimana|kalau|kalo) )?menurut hengs\b/;
const END_ADDRESS = /[, ]hengs(?: bot)?(?: (?:dong|deh|ya))?[?!.]*$/;
const REPORT = /\b(?:dia|bilang|katanya|panggil|manggil|ngomongin|dengerin|bahas|namanya|nama|botnya|si|kata|ke|sama|tentang) hengs\b/;
const FRIENDS = /\b(?:guys|gaes|ges|tem[ae]n[ -]tem[ae]n|kalian|anak[ -]anak|semuanya)\b/;
const PEER = /\b(?:bang|bro|cuy|bos|bestie)\b/;
const TEAM = /^(?:(?:ayo|yuk|eh|woi|tolong|cepet|buruan|coba|kita|lu|lo|kamu|jungler|roam|mid|gold|tank)[ ,.!]+){0,4}(?:cover|push|mundur|maju|gas|rotasi|backup|back up|ambil buff|ambil lord|ambil turtle|fokus lord|recall|defend|jaga tower|open war)\b/;
const REACTION = /^(?:wkwk\w*|kwkw\w*|(?:ha|he|hi){2,}|anj(?:ir|ay)|buset|waduh|astaga|gila|gg|nice|yah|anjrit|aduh|duh|mantap|lol|[😂🤣]+)$/u;
const RHETORICAL = /^(?:ya kali|siapa juga yang|emang ada yang|masa iya|masa sih)\b/;
const SIDE = /\b(?:(?:lagi )?(?:ngomong|ngobrol|bicara) (?:ke|sama|dengan) (?:tem[ae]n|dia|yang lain)|bukan (?:buat|ke|sama|ngomong sama) (?:hengs|lu|lo|kamu))\b/;
const REQUEST_PREFIX = /^(?:(?:eh|oke|coba|tolong|bisa|boleh|dong|minta|mau|aku|gw|gue|gua|kamu)[ ,.!]+){0,5}/;
const EXPLAIN = /^(?:jelasin|jelaskan|terangin|rangkum(?:in|kan)?|ringkas(?:in|kan)?|hitung(?:in|kan)?|ajarin|ajari|terjemah(?:in|kan)|banding(?:in|kan)|analisis|bantu(?:in)? (?:susun|buat|bikin|pilih|jelas\w*|cari|hitung\w*)|kasih (?:saran|ide|rekomendasi))\b/;
const QUESTION = /^(?:apa (?:itu|arti\w*|beda\w*|fungsi\w*)|berapa (?:hasil\w*|\d+|satu|dua|tiga|empat|lima)|(?:gimana|bagaimana) cara\w*|(?:boleh |silakan )?(?:ikut )?nimbrung)\b/;
const VOCATIVE = /, +(?!dong\b|deh\b|ya\b|gimana\b|kenapa\b|tolong\b|sekarang\b)[\p{L}]{2,24}[?!.]*$/u;
const SHORT = /^(?:kenapa|kok gitu|gimana|terus gimana|jadi gimana|bisa diulang|menurut lu gimana|maksudnya apa|habis itu apa)[?!.]*$/;

// Keep the original transcription for the current question and controls.
// Exclude a vocative from topic selection and the speaker's answer history.
function spokenContent(value) {
  return value.replace(ADDRESS, '').replace(/, +hengs(?: bot)?[.!]*$/i, '').trim() || value;
}

// This filter can only suppress an answer. It never releases listening mode,
// authorizes capture, or makes ordinary speech a control command.
function shouldStandBy(value, { group, continuing, others = group }, { kind, goal, pending, listening, bare }) {
  const text = cueText(value);
  if (!text || SIDE.test(text) || text.split(/[ ,.!…]+/).every(word => !word || REACTION.test(word))) return true;
  if (ADDRESS.test(text) || OPINION.test(text)) return false;
  if (FRIENDS.test(text) || (others && PEER.test(text)) || TEAM.test(text) || RHETORICAL.test(text)) return true;
  if (END_ADDRESS.test(text) && !REPORT.test(text)) return false;
  if (['skip', 'discard', 'wait', 'listen'].includes(kind)) return false;
  if (others && (VOCATIVE.test(text) || (listening && kind === 'invite' && !bare))) return true;
  if (!group || listening || pending) return false;
  if (continuing && (['repair', 'follow', 'resume', 'change', 'retract'].includes(goal)
      || SHORT.test(text) || isDryReply(text))) return false;
  const request = text.replace(REQUEST_PREFIX, '');
  return !EXPLAIN.test(request) && !QUESTION.test(request);
}

module.exports = { shouldStandBy, spokenContent };
