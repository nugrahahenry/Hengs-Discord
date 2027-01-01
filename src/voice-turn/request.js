'use strict';

// A request may have some context, but every clause must be accounted for.
// Never search for an executable substring inside an arbitrary statement.
const BACKGROUND = [
  /^(?:tugas(?:nya|ku)?|kerjaan|meeting|rapat|kelas|game|match|sesi)(?: (?:gw|gue|gua|aku|kita|saya))? (?:udah |sudah |dah )?(?:kelar|selesai|beres|selese|usai)$/,
  /^(?:(?:gw|gue|gua|aku|saya|kita) )?(?:udah|sudah|dah) (?:kelar|selesai|beres|selese)(?: (?:nugas|belajar|main|kerja|meeting))?$/,
  /^(?:gw|gue|gua|aku|saya) (?:(?:mau|lagi) (?:nugas|belajar|tidur|main|kerja)|sendirian)$/,
  /^(?:lagi|udah|sudah|masih) (?:rame|ramai|sepi)$/,
  /^(?:makasih|terima kasih|thanks)(?: (?:udah|sudah) (?:nemenin|menemani)(?: (?:gw|gue|aku))?)?$/,
  /^(?:oke|ok|sip|yuk|halo|hai)(?: hengs)?$|^hengs$/,
];

// Interpret the whole request. The position of the room, invitation and purpose
// is flexible. Unknown words prevent direct execution, even after a valid verb.
const join = new Set(['masuk', 'join', 'gabung', 'temenin', 'temani', 'nemenin', 'masuklah']);
const leave = new Set(['keluar', 'kluar', 'leave', 'cabut', 'disconnect']);
const talk = new Set(['ngobrol', 'mengobrol', 'ngobrolin', 'ngomong', 'bicara', 'ngobrol-ngobrol', 'unmute', 'handsfree', 'diskusi']);
const soft = new Set(('hengs bot bro bang min hai halo woi oi hey eh heh please pls ' +
  'sini kesini disini situ sana yuk kuy ayo ayok ayuk gas gaskeun yuklah tolong coba silakan silahkan mohon ' +
  'dong ya yah nih deh aja dulu sekarang langsung bentar sebentar sekalian bareng barengan bersama ' +
  'lu lo kamu gw gue gua aku saya kita di ke dari itu ini lain nya sama dan terus buat untuk sambil biar').split(' '));
const self = /^(?:gw|gue|gua|aku|saya|kita)$/;
const goal = /^(?:buat|untuk|biar|dan|terus|sambil)$/;
const location = /\b(?:vc|voice|vois|v c|ruang suara|obrolan suara)\b/;
const invitation = /\b(?:masuk|join|gabung|temenin|temani|merapat|nimbrung|mampir|ngobrol|bicara|ngomong|diskusi)\b/;
const wants = new Set(['mau', 'pengen', 'ingin']);
const repeated = /\b(?:sini+|do+ng+|do+nk+|yuk+|ayu+k+|gu[eaw]+|ni+h+|ya+h*|masuk+|join+|gabu+ng+|ngobro+l+|bro+|vc+)\b/g;

function hasVoiceDestination(text) {
  return location.test(text) || (/\b(?:dc|discord)\b/.test(text) && invitation.test(text));
}

function tokens(text) {
  return text
    .replace(repeated, word => word.replace(/(.)\1+/g, '$1').replace('donk', 'dong'))
    .replace(/\b(?:voice (?:channel|chat|call|room)|ruang suara|obrolan suara|voice|vois|v c|vc)(?:nya|ku|mu)?\b/g, 'vc')
    .replace(/\b(?:(?:stop|un) mute|(?:buka|open|nyalain|nyalakan|aktifkan|hidupkan) (?:mic|mik|microphone|mikrofon|suara)(?:nya)?)\b/g, 'unmute')
    .replace(/\b(?:aktifkan|nyalain|mulai) (?:hands ?free|mode ngobrol)\b/g, 'handsfree')
    .replace(/\b(?:ngobrol|ngomong|bicara) (?:sama|bareng) (?:lu|lo|kamu|hengs)\b/g, 'ngobrol')
    .replace(/\b(?:[,!.]+)\s*/g, ' ').trim().split(/\s+/);
}

function parseVoiceRequest(text, { together = false, connected = false, ownVoiceChat = false } = {}) {
  if (!text || text.length > 320 || !/^[a-z ,.!-]+$/.test(text)) return null;
  const clauses = text.replace(/[!.]+$/, '').split(/\s*[,!.]+\s*| (?:jadi|makanya) | (?=(?:silakan|silahkan|tolong|mohon) )/);
  if (clauses.length > 6) return null;
  const requests = clauses.map(part => part.replace(/^(?:jadi|makanya) /, '')).filter(part => {
    const plain = part.replace(/(?: (?:dong|yuk|ya|nih|dulu|aja|deh|sekarang|bentar|tolong)){1,3}$/, '');
    return !BACKGROUND.some(pattern => pattern.test(plain));
  });
  const words = tokens(requests.join(' '));
  if (!words.length || words.length > 28) return null;
  // "DC" can name Discord or abbreviate disconnect. Only a standalone
  // disconnect request can use the latter meaning. Never infer leave from a noun.
  const destination = words.some(word => join.has(word) || talk.has(word));
  if (destination) {
    for (const [i, word] of words.entries()) if (word === 'dc' || word === 'discord') words[i] = 'vc';
  } else if (connected && words.some(word => leave.has(word)) && words.includes('dc')) {
    words[words.indexOf('dc')] = 'vc';
  } else if (connected && /^(?:(?:tolong|coba|silakan|silahkan|hengs) )?dc(?: dari vc| vc)?(?: (?:dong|ya|dulu|aja|sekarang)){0,2}$/.test(words.join(' '))) {
    return 'leave';
  }
  const asked = words.findIndex(word => join.has(word) || leave.has(word) || talk.has(word));
  if (asked < 0) return null;
  const first = words[asked];
  let room = false, incoming = false, outgoing = false, conversation = false;
  for (const [i, word] of words.entries()) {
    if (word === 'vc') {
      if (room) return null;
      room = true;
    } else if (join.has(word)) {
      if (incoming) return null;
      incoming = true;
    } else if (leave.has(word)) {
      if (outgoing) return null;
      outgoing = true;
    } else if (talk.has(word)) conversation = true;
    else if (self.test(word) && i < asked && !(talk.has(first) &&
        (word === 'kita' || wants.has(words[i + 1])))) return null;
    else if (word === 'bisa' && incoming && talk.has(words[i + 1])) continue;
    else if (wants.has(word) && ((i < asked && talk.has(first)) || (incoming && talk.has(words[i + 1])))) continue;
    else if (!soft.has(word)) return null;
    if (goal.test(word) && (!words.slice(i + 1).some(w => talk.has(w)) || outgoing)) return null;
  }
  if (outgoing) return !incoming && !conversation && (room || connected) ? 'leave' : null;
  if (words.some(word => ['lain', 'sana', 'situ', 'itu'].includes(word))) return null;
  if (incoming) return room || ownVoiceChat ? (conversation ? 'join-talk' : 'join') : null;
  if (!conversation || (!room && !together)) return null;
  return room && !together && !connected ? 'join-talk' : 'talk';
}

// These cues can only prompt a question. A short invitation in the caller's
// own VC needs neither a channel name nor disclosure to a classifier.
function localVoiceCue(text, voiceChat) {
  // Addressing and same-room checks live in voiceDecision. Text only asks
  // where to give consent, even if the person writes "I agree".
  if (voiceChat && /\b(?:setuju|persetujuan|menyetujui)/.test(text)) {
    const question = text.replace(/[?!.]+$/, '').replace(/^(?:(?:gimana|gmn|bagaimana) )?(?:cara(?:nya)? )?/, '')
      .replace(/^(?:gw|gue|gua|aku|saya) /, '').replace(/^(?:ngasih|kasih|klik|pencet|tombol) /, '');
    if (/^(?:persetujuan|setuju(?:in)?|menyetujui)(?: ?nya)?(?: (?:gimana|mana|di mana|dimana|nih|ya|dong|sih|tuh)){0,2}$/.test(question)) return 'consent';
  }
  if (/\b(?:jangan|jgn|gausah|batal\w*|(?:gak?|nggak|tidak) (?:usah|perlu|jadi)|dia|contoh\w*|bilang|misal\w*|besok|nanti)\b|["\x60“”]/.test(text)) return null;
  const audio = /\b(?:mic|mik|mikrofon|mute|unmute|deaf|suara(?:nya|mu)?|kedeng[ae]ran|kedenger|denger|ngomong|bicara|hands ?free)\b/.test(text);
  const silence = /\b(?:di[ae]m|melambai|lambai|bisu|senyap|nyaut|respon|responnya|jawab|ngebales)\b/.test(text);
  const problem = /\b(?:kok|knp|kenapa|gimana|masih|terus|belum|blm|cuma|ga|gak|ngga|nggak|gk|tidak|status|kapan)\b/.test(text);
  const scoped = voiceChat || hasVoiceDestination(text) || /\b(?:mute|unmute|mic|hands ?free)\b/.test(text);
  if (scoped && (audio || silence || hasVoiceDestination(text)) && problem &&
      !/\b(?:video|lagu|musik|teks|rekam\w*|file|catat|event|pengumuman|berita|voice note)\b/.test(text)) return 'status';
  if (!voiceChat || !/^[a-z ,.?!]+$/.test(text)) return null;
  const words = text.replace(/[,.?!]+/g, ' ').trim().split(/\s+/);
  const cues = ['sini', 'merapat', 'nimbrung', 'mampir', 'ikutan', 'ikut', 'temenin', 'ngobrol', 'ngomong', 'bicara', 'unmute'];
  return words.length <= 12 && words.some(word => cues.includes(word)) &&
    words.every(word => cues.includes(word) || soft.has(word) || wants.has(word) || word === 'bisa' || word === 'boleh')
    ? 'invite' : null;
}

module.exports = { parseVoiceRequest, hasVoiceDestination, localVoiceCue };
