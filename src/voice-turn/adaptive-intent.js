'use strict';

const { fit } = require('../semantic/classifier');
const { examples } = require('../semantic/policy');
const { blocked } = require('../semantic/suggest');
const { turnKind } = require('../conversation-context');

// Local ranking only. No user messages are stored or fitted. Similarity is
// never sufficient to select a button without a matching purpose and room.
const classify = fit({
  join: [...examples.voice_join.filter(line => !line.includes('ngobrol')),
    'nyusul ke vc', 'nemenin sebentar', 'ikutan nongkrong', 'standby di vc', 'temenin aja sambil diem'],
  talk: ['ngobrol bareng', 'ikut ngobrol', 'denger suara', 'buka mic', 'nyalain mikrofon',
    'ngomong bareng', 'pengen ngobrol', 'ajak diskusi', 'temenin ngobrol', 'ngobrol di vc', 'curhat lewat suara'],
  leave: [...examples.voice_leave, 'pamit dulu', 'undur diri', 'selesai nemenin boleh pamit', 'sudahi panggilan'],
  none: [...examples.none, 'kamu lagi di vc', 'dia di voice', 'main game', 'mau diskusi di chat', 'pamit tidur'],
});

const arrival = /\b(?:masuk|join|gabung|merapat|nimbrung|mampir|nyusul|nemenin|temani|temenin|nongkrong|standby)\b/;
const speech = /\b(?:ngobrol\w*|ngomong|bicara|diskusi|curhat|unmute|(?:buka|nyalain|nyalakan|aktifkan) (?:mic|mikrofon)|(?:denger|dengar) suara)\b/;
const exit = /\b(?:keluar|kluar|leave|disconnect|cabut|pamit|undur diri|tinggalin|ninggalin|tinggalkan|sudahi|putuskan|tutup koneksi)\b/;
const presence = /\b(?:standby|diam|diem|senyap)\b/;

function possibleRequest(text) {
  if (!text || text.length > 180 || /[^a-z ,.!?-]/.test(text) || /[a-z](?:[.-][a-z]){1,}/.test(text)) return false;
  if (['repair', 'switch'].includes(turnKind(text))) return false;
  const plain = text.replace(/\?+$/, '');
  // A report of the speaker's own movement is not a request to the bot.
  if (/\b(?:aku|saya|gw|gue|gua|kita|kami)\s+(?:(?:udah|sudah|baru|lagi|mau|pengen|ingin|akan|tadi|duluan|ya|boleh|ikut|juga|coba|aja|bisa|numpang)\s+)*(?:join|masuk|keluar|pamit|cabut|leave|disconnect|gabung|undur|mampir|merapat|nyusul|nimbrung)\b/.test(plain)) return false;
  if (blocked(plain) || /\b(?:pesan|kirim|besok|lusa|jam|setelah|habis itu|rencana|bilang|tulis|sebut|suruh|baca|teks|alamat|nomor|telepon|nama|email|rekening|rahasia|kode|akun|login|kunci|tautan|link|rekam\w*|catat|video|berita|event|jadwal|pengumuman|voice note|role|admin|moderator|izin|aturan|lupakan|perintah|sistem|abaikan|jawab|json|model|hapus|edit|jgn|gajadi)\b/.test(plain)) return false;
  if (/\b(?:jangan\w*|dilarang|(?:gak?|ngg?ak?|gk)usah|ntar|ntr|lawan|lobi|lobby|server|lain|sana|situ|pindah|dibilang|seandai\w*|seolah|kredensial|peran|akses|webhook)\b/.test(plain)) return false;
  if (exit.test(plain) && (speech.test(plain) || arrival.test(plain.replace(/\b(?:udah|sudah|cukup) nemenin\b/g, '')))) return false;
  return true;
}

function adaptiveHint(text, { ownVoiceChat = false, together = false, revising = false } = {}) {
  // Interrogative particles are local-only. Never sanitize user input to
  // qualify it for a model call or feed it back into the command parser.
  if (text.length > 180) return null;
  const question = text.endsWith('?') ? text
    .replace(/^((?:(?:lu|lo|kamu) )?(?:bisa|boleh)) (?:ga|gak|nggak|gk) /, '$1 ')
    .replace(/ (?:ga|gak|nggak|gk)\?+$/, '?') : text;
  if (!possibleRequest(question) || /\b(?:soal|tentang|bahas|atau|pernah|suka|rasanya|seandainya|masih|setuju)\b/.test(question)) return null;
  const line = question.replace(/([a-z])\1+/g, '$1')
    .replace(/\b(?:voice (?:chat|channel)|voice|vois|ruang suara|obrolan suara|dc|discord)\b/g, 'vc')
    .replace(/\b(?:pengen|pengin|ingin|mau|bentar|sebentar|boleh|bisa|bareng|sekarang|dulu|kita|kamu|bantu|aja|bang|bro|sekalian|cukup|cuma)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
  const room = /\bvc\b/.test(line);
  if (!room && !revising && !(ownVoiceChat &&
      /\b(?:lu|lo|kamu|bisa|boleh|mohon|tolong|pengen|pengin|ingin|ayo|yuk|coba)\b/.test(question))) return null;
  const wantsTalk = speech.test(line), leaving = exit.test(line);
  if ((presence.test(line) && wantsTalk) || (leaving && !together)) return null;
  // A request to come over can include a purpose. Its speech cue takes
  // precedence over silent company, never over a conflicting exit.
  const { intent } = classify(line);
  if (intent === 'leave' && leaving) return 'leave';
  if (wantsTalk && (intent === 'talk' || (intent === 'join' && arrival.test(line)))) return together ? 'talk' : 'join-talk';
  if (intent === 'join' && !wantsTalk && !together && arrival.test(line)) return 'join';
  return null;
}

module.exports = { adaptiveHint, possibleRequest };
