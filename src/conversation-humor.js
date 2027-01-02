'use strict';

// A delivery hint only. Never retract facts or infer a command from a joke.
// Both strings have already been stripped of quotes and model messages.
const PRAISE = /\b(?:mant[ae]p|bagus|hebat|keren|jago|pint[ae]r|cerdas|lancar|cep[ae]t|rapi|kompak)\b/;
const SETBACK = /\b(?:(?:kalah|lag|ngelag|disconnect|putus|ketinggalan|gagal|afk|telat|blunder|turun rank) (?:lagi|terus|melulu|mulu|beruntun)|(?:lose|loss) streak|kalah (?:\d+|dua|tiga|empat|lima) kali|(?:ping|latensi)(?: nya|nya| gue| gw| gua| kita)? (?:[2-9]\d\d|\d{4}) ?(?:ms|milidetik))\b/;
const SLOW = /\bcep[ae]t (?:banget|sekali|amat|bener)\b.{0,55}\b(?:nunggu|tunggu|telat) (?:sejam|(?:\d+|satu|dua|tiga) jam)\b/;
const DRY_REPLY = /^(?:wah |wah, |ya |wih )?(?:mant[ae]p|bagus|hebat|keren|kompak|lancar) (?:banget|bener|betul|sekali)(?: (?:ya|nih|tuh|deh))?[.!]*$/;
const MISSED_POINT = /\b(?:(?:tanya|nanya|minta)\b.{1,64}\b(?:malah|justru) (?:di)?(?:jawab|bahas|ngejawab)|(?:tanya|nanya|minta) ([a-z])[, ]+(?:lu|lo|kamu) jawab (?!\1\b)[a-z]|(?:jawaban(?:mu|nya)?|lu|lo|kamu) (?:malah )?(?:meleset|salah lagi|ngaco|ngawur|ngarang))\b/;
const PERSONIFIED = /\b(?:aim|refleks|skill|ping|wifi|wi-fi|sinyal|internet|otak|laptop|hp|kuota|dompet)(?:ku| (?:gw|gue|gua|aku|kita)) (?:lagi |sedang |ikutan )?(?:cuti|liburan|ngambek|mogok kerja|pensiun|tidur|butuh liburan|minta resign)\b/;
const LITERAL = /[?]|\b(?:dia|mereka|katanya|bilang|menurut|contoh\w*|arti\w*|maksud\w*|kalau|kalo|misal\w*|seandainya|jelas\w*|tolong|bantu\w*|saran|solusi|kenapa|gimana|bagaimana|cara|analisis|serius|curhat|kecewa|panik|sedih|stres\w*|capek|takut|jangan|tanpa|ga|gak|gk|nggak|enggak|tidak|bukan|belum|menang|berhasil|akhirnya|meski|walau\w*|sudah|udah beres)\b/;

function impliedHumor(text, previous) {
  if (!text || text.length > 240 || LITERAL.test(text)) return null;
  if (PRAISE.test(text)) {
    if (MISSED_POINT.test(text)) return 'feedback';
    if (SETBACK.test(text) || SLOW.test(text)) return 'irony';
    if (DRY_REPLY.test(text) && previous && previous.length <= 240 &&
        !LITERAL.test(previous) && SETBACK.test(previous)) return 'irony';
  }
  return PERSONIFIED.test(text) ? 'absurd' : null;
}

module.exports = { impliedHumor, isDryReply: text => DRY_REPLY.test(text) };
