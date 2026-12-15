'use strict';

const { voiceIntent } = require('../voice-call');
const { parseOperationPrompt } = require('../prompt-operations');

const examples = {
  voice_join: [
    'merapat ke voice', 'sini nimbrung di ruang suara', 'ikut nongkrong di vc',
    'sepi banget temani di voice', 'tolong mampir ke vc sebentar', 'ikutan ngobrol di voice',
    'temenin di ruang suara', 'ayo gabung di obrolan suara', 'masuk vc yuk',
    'yuk nimbrung ngobrol di vc', 'mampir ke vc',
  ],
  voice_leave: [
    'undur diri dari voice', 'pamit dari vc', 'silakan tinggalkan ruang suara',
    'beres makasih cabut dari voice', 'tutup koneksi vc', 'putuskan koneksi suara',
    'cukup nemeninnya keluar dari vc', 'boleh turun dari vc sekarang', 'disconnect dari voice',
  ],
  award_preview: [
    'abadikan kemenangan tim', 'buat poster juara', 'siapkan kartu penghargaan',
    'buat ucapan selamat buat pemenang', 'bikin piagam buat squad', 'bikinin poster prestasi',
    'dokumentasikan gelar juara', 'abadikan gelar untuk tim',
    'siapkan draf apresiasi', 'bantu rayakan gelar juara dalam poster',
  ],
  award_edit: [
    'ralat nama skuad', 'revisi daftar pemain', 'betulkan ejaan nama tim',
    'revisi tanggal lombanya', 'perbaiki nama turnamen', 'ubah susunan pemain',
    'koreksi gelar juara', 'ganti roster di kartu',
  ],
  none: [
    'vc sepi banget', 'suka ngobrol di voice', 'aku keluar dari vc',
    'aku baru masuk voice', 'tim kita juara', 'lihat poster juara',
    'nama tim keren', 'kartu penghargaan bagus', 'aku suka main game',
  ],
};

const voice = /\b(?:vc|voice|suara)\b/i;
const join = /\b(?:merapat|nimbrung|ikut\w*|temani|temenin|mampirr?|gabung|masuk|join)\b/i;
const leave = /\b(?:undur|pamit|tinggalkan|cabut|tutup|putuskan|keluar|turun|disconnect|leave|kluar)\b/i;
const award = /\b(?:apresiasi|achievement|hall of fame|penghargaan|piagam|kemenangan|pemenang|juara|prestasi|gelar)\b/i;
const edit = /\b(?:ralat|revisi|betulkan|perbaiki|ubah|koreksi|ganti)\b/i;
const request = /\b(?:abadikan|dokumentasikan|buat\w*|bikin\w*|siapkan|rayakan|susun)\b/i;

// Only synthetic, already-addressed home turns. The room is a canonical slug,
// not a user-supplied identifier. No Discord client is constructed.
function admitted(t) {
  return t.home === true && !!t.guild && ['mention', 'reply'].includes(t.address)
    && ['bot-commands', 'tanya-hengs', 'bot-settings'].includes(t.roomKind);
}

function baseline(t) {
  const msg = { guild: {}, channel: { type: 0, name: t.roomKind }, content: '<@123> ' + t.text };
  const action = voiceIntent(msg, '123');
  if (action) return 'voice_' + action;
  const route = parseOperationPrompt(t.text);
  if (!route) return 'none';
  return route.operation === 'appreciation' || route.preparedDraft ? 'award_preview' : null;
}

function candidates(t) {
  const { text } = t;
  if (/\b(?:besok|lusa|andai|jam|setelah|habis itu|berencana|rencana|pesan|kirim)\b/i.test(text)) return [];
  if (t.task) {
    return t.editor === true && t.task.kind === 'award' && t.address === 'reply' && !voice.test(text)
      && edit.test(text) && /\b(?:nama|pemain|tanggal|turnamen|skuad|roster|gelar)\b/i.test(text) ? ['award_edit'] : [];
  }
  if (voice.test(text)) {
    if (t.roomKind === 'bot-settings' || t.inVoice !== true || !['same', 'empty'].includes(t.connection)) return [];
    if (award.test(text) || (join.test(text) && leave.test(text))) return null;
    if (/\b(?:gw|gue|gua|aku|saya|kami|kita|izin|permisi|ijin|bilang|katanya)\b[^,!.]*\b(?:masuk|keluar|gabung|join|cabut|pamit|merapat|mampirr?|leave|ikut\w*|nimbrung|undur|tinggalkan|disconnect|turun)\b/i.test(text)) return [];
    if (join.test(text) && t.connection === 'empty' && t.canConnect === true) return ['voice_join'];
    if (leave.test(text) && t.connection === 'same') return ['voice_leave'];
    return [];
  }
  return t.editor === true && award.test(text) && request.test(text) ? ['award_preview'] : [];
}

function supports(t, intent) {
  if (intent === 'voice_leave') return t.connection === 'same' && leave.test(t.text);
  if (intent === 'voice_join') return t.connection === 'empty' && t.canConnect === true && join.test(t.text);
  return t.editor === true && ['award_preview', 'award_edit'].includes(intent);
}

function localAllowed(t, intent) {
  return candidates(t)?.includes(intent) && supports(t, intent);
}

module.exports = { examples, admitted, baseline, candidates, supports, localAllowed };
