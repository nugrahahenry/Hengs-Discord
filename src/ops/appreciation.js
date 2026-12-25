'use strict';

// This is a display template inside an ordinary Ops announcement, not an award record.
const PREFIX = '🏆 Apresiasi Hengs: ';
const CLOSING = 'Kerja bagus! Terima kasih sudah bikin komunitas makin bangga.';
const LIMITS = Object.freeze({ recipient: 80, achievement: 220, occasion: 100, date: 48, players: 480 });
const LABELS = Object.freeze({ recipient: 'Penerima', achievement: 'Pencapaian', occasion: 'Momen', date: 'Tanggal', players: 'Pemain' });
const UNSAFE = /[@<>`\r\n\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|https?:\/\/|discord\.gg/iu;

function display(value) {
  const { escapeMarkdown } = require('discord.js');
  return escapeMarkdown(value.replace(/[\u2013\u2014]/g, '-').replace(/;/g, ','));
}

function formatRoster(players, byPlayer = new Map()) {
  const lines = players.split('; ').map((name, index) =>
    '• ' + display(name) + (byPlayer.has(index) ? ' | <@' + byPlayer.get(index) + '>' : ''));
  return ['Pemain', ...lines].join('\n');
}

function formatAppreciation(data, byPlayer) {
  return Object.keys(LABELS).filter(key => data[key]).map(key => key === 'players'
    ? '\n' + formatRoster(data.players, byPlayer)
    : `• ${LABELS[key]} ${display(data[key])}`).join('\n') + '\n\nSelamat buat kalian! 🏆';
}

function validateAppreciation(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some(key => !Object.hasOwn(LIMITS, key))) {
    throw new Error('APPRECIATION_INVALID');
  }
  const output = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    let raw = input[key];
    if (key !== 'recipient' && key !== 'achievement' && (raw === undefined || (typeof raw === 'string' && !raw.trim()))) continue;
    if (key === 'players' && typeof raw === 'string') {
      if (raw.length > max) throw new Error('APPRECIATION_INVALID');
      const players = raw.split(/[\r\n;,]+/).map(value => value.trim()).filter(Boolean);
      if (!players.length || players.length > 8 || players.some(value => value.length > 60)) throw new Error('APPRECIATION_INVALID');
      raw = players.join('; ');
    }
    if (typeof raw !== 'string' || UNSAFE.test(raw)) throw new Error('APPRECIATION_INVALID');
    const value = raw.replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
    if (!value || value.length > max) throw new Error('APPRECIATION_INVALID');
    output[key] = value;
  }
  return output;
}

function buildAppreciationDraft(input) {
  const data = validateAppreciation(input);
  return {
    title: `${PREFIX}${data.recipient}`,
    body: `${Object.keys(LABELS).filter(key => data[key])
      .map(key => `${LABELS[key]}: ${data[key]}`).join('\n')}\n\n${CLOSING}`,
  };
}

function isAppreciationDraft(draft) {
  return draft?.kind !== 'project' && typeof draft?.title === 'string' && draft.title.startsWith(PREFIX);
}

function readAppreciationDraft(draft) {
  if (!isAppreciationDraft(draft) || typeof draft.body !== 'string' || draft.body.length > 1200) return null;
  const lines = draft.body.split('\n');
  if (lines.pop() !== CLOSING || lines.pop() !== '') return null;
  const data = {};
  for (const line of lines) {
    const entry = Object.entries(LABELS).find(([, label]) => line.startsWith(`${label}: `));
    if (!entry || Object.hasOwn(data, entry[0])) return null;
    data[entry[0]] = line.slice(entry[1].length + 2);
  }
  try {
    const normalized = validateAppreciation(data);
    const canonical = buildAppreciationDraft(normalized);
    return canonical.title === draft.title && canonical.body === draft.body ? normalized : null;
  } catch {
    return null;
  }
}

// Henry, 2026-10-25: a win announced without its tournament, date or players should make Hengs ask, not draft a thin
// card. Only competition results; a tournament named inside the achievement ("juara 1 turnamen kampus") counts.
const COMPETITION = /\b(juara|menang|champion|runner[\s-]?up|mvp|finalis|peringkat)\b/i;
const NAMED_EVENT = /\b(turnamen|tournament|cup|piala|liga|league|kejuaraan|championship|series|mpl|mdl|msc)\b/i;
const ASK = Object.freeze({ occasion: 'Nama turnamen atau acaranya apa?', date: 'Tanggalnya kapan?',
  players: 'Siapa aja pemainnya? Satu nama per baris, maksimal 8. Nickname boleh ditulis dalam kurung.' });
const TAG_TIP = 'Pilih **Tag anggota** untuk memasangkan akun Discord per pemain. Boleh dikosongkan. Notifikasi hanya saat Publish.';

function missingDetails(data) {
  if (!COMPETITION.test(data.achievement)) return [];
  return [!data.occasion && !NAMED_EVENT.test(data.achievement) && 'occasion', !data.date && 'date', !data.players && 'players']
    .filter(Boolean);
}

function missingQuestion(data, missing) {
  const { escapeMarkdown } = require('discord.js');
  return [`🏆 Siap bikin kartu apresiasi buat **${escapeMarkdown(data.recipient)}** (${escapeMarkdown(data.achievement)})!`,
    '', ...missing.map(key => `• ${ASK[key]}`), '',
    'Status: detail awal ini hanya diingat sementara selama 5 menit. Draft belum dibuat.',
    'Klik **Lengkapi detail** untuk mengisi sisanya. Nama dan pencapaian sudah kuisi.',
    'Kalau belum tahu, pilih **Bikin sekarang**. Nanti masih bisa diedit.', '',
    '• Pilih Lengkapi detail untuk melampirkan sertifikat opsional.', `• ${TAG_TIP}`].join('\n');
}

// These short requests can only open a form. Never parse a destination or a
// publication decision from prose, and leave unrelated certificate uploads alone.
const INTRO = /^(?:hengs[,!]? )?(?:(?:gw|gue|gua|aku|saya|kita|kami) )?(?:(?:mau|pengen|pingin|ingin|tolong|bantu|bantuin) ){0,2}/i;
const REQUEST = /^(?:upload|unggah|masuk{1,2}in|masukkan|nambahin|tambah(?:kan|in)?|ajukan|kirim|submit|share|bagikan|daftar(?:kan|in)?) (?:kartu )?/i;
const DESTINATION = / (?:ke|di) (?:hengs )?(?:hall *of *fame|member achievements)(?: hengs)?$/i;

function appreciationIntent(text) {
  const value = String(text || '').trim().replace(/\s+/g, ' ');
  if (!value || value.length > 240) return null;
  const request = value.replace(INTRO, '').replace(/(?: (?:dong|nih|ya))?[!.]*$/i, '');
  if (REQUEST.test(request)) {
    const subject = request.replace(REQUEST, '').replace(DESTINATION, '')
      .replace(/(?: (?:gw|gue|gua|aku|saya|kita|kami|tim(?:ku)?|ini)){1,2}$/i, '');
    if (/^(?:achievement|prestasi|pencapaian|apresiasi)$/i.test(subject)
      || /^(?:sertifikat|certificate) (?:juara(?: \d{1,3})?|turnamen|kemenangan|prestasi)$/i.test(subject)
      || (/^(?:sertifikat|certificate)$/i.test(subject) && DESTINATION.test(request))) return 'start';
  }
  if (/^!halloffame\b/i.test(value)
    || (/^(?:gimana|bagaimana|cara(?:nya)?|di mana|dimana|bisa|boleh|apa (?:command|perintah))\b/i.test(value)
      && /\b(?:hall\s*of\s*fame|member achievements|(?:upload|masuk{1,2}in|ajukan|kirim|tambah(?:in)?) (?:achievement|prestasi|pencapaian))\b/i.test(value))) return 'guide';
  return null;
}

function parseAppreciationPrompt(prompt) {
  if (appreciationIntent(prompt) === 'start') return { kind: 'operation_questions', operation: 'appreciation' };
  const match = prompt.match(/^(?:tolong\s+)?(?:buat(?:kan)?|bikin(?:in|kan)?|siapkan|susun)\s+(?:(?:draft|kartu|pengumuman)\s+)?(?:apresiasi|achievement|hall\s+of\s+fame)\b\s*(.*)$/i);
  if (!match) return null;
  const question = { kind: 'operation_questions', operation: 'appreciation' };
  const [main, ...extras] = match[1].replace(/^(?:untuk|buat)\s+/i, '').split(/\s*;\s*/);
  const parts = main.match(/^(.+?)(?:\s+(?:karena|atas|yang)\s+|:\s*)(.+)$/i)
    || main.match(/^(.+?)\s+((?:juara\s+\d+|menang\b|berhasil\b|jadi\s+mvp\b).+)$/i);
  if (!parts || extras.length > 3) return question;
  const data = { recipient: parts[1], achievement: parts[2] };
  for (const extra of extras) {
    const field = extra.match(/^(tanggal|momen|turnamen|acara|pemain)\s*:?\s+(.+)$/i);
    if (!field) return question;
    const key = { tanggal: 'date', pemain: 'players' }[field[1].toLowerCase()] || 'occasion';
    if (Object.hasOwn(data, key)) return question;
    data[key] = field[2];
  }
  try {
    const valid = validateAppreciation(data);
    const missing = missingDetails(valid);
    if (missing.length) {
      return { kind: 'appreciation_missing', operation: 'appreciation', data: valid, missing, content: missingQuestion(valid, missing) };
    }
    return {
      kind: 'ops_draft', operation: 'announcement',
      brief: prompt, titleOverride: null,
      preparedDraft: buildAppreciationDraft(valid),
    };
  } catch {
    return question;
  }
}

module.exports = { formatAppreciation, formatRoster, buildAppreciationDraft, isAppreciationDraft, parseAppreciationPrompt, readAppreciationDraft,
  validateAppreciation, missingDetails, appreciationIntent, TAG_TIP };
