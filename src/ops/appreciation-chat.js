'use strict';

const { escapeMarkdown } = require('discord.js');
const { isChatChannelName } = require('../chat-mode');
const { isEditor } = require('./permissions');
const { validateAppreciation, missingDetails } = require('./appreciation');
const { appreciationAskRow } = require('./appreciation-form');
const pending = require('./appreciation-pending');
const { suggest } = require('../semantic/suggest');
const { slugOf } = require('../guilds/channel-style');
// Hold only message IDs, so a redelivery cannot reopen a cancelled or revised form.
const seen = new Map();
function claim(id, now) {
  if (!id) return;
  seen.set(id, now + pending.TTL);
  if (seen.size > 256) seen.delete(seen.keys().next().value);
}

const questions = {
  recipient: 'Siapa yang mau diapresiasi? Tulis nama orang atau timnya aja.',
  achievement: 'Juara berapa atau apa pencapaiannya? Misalnya “Juara 2 MLBB”.',
  occasion: 'Nama turnamennya apa? Kalau belum tahu, balas “lewati”.',
  date: 'Kapan menangnya? Contoh 14 November 2026.',
  players: 'Siapa aja pemainnya? Maksimal 8, satu per baris. Nama game opsional, misalnya Raka (Sky). Tag Discord bisa dipilih saat review.',
};
const labels = { recipient: 'Penerima', achievement: 'Pencapaian', occasion: 'Momen', date: 'Tanggal', players: 'Pemain' };
const correction = /^(?:(?:tolong|coba|mau|eh)[, ]+)*(?:ralat|revisi|betulkan|perbaiki|ubah|koreksi|ganti)\s+/i;
const fields = [
  ['occasion', /^(?:nama turnamen|turnamen|momen|event)(?:nya)?\b/i],
  ['recipient', /^(?:(?:ejaan )?nama(?: tim| penerima| skuad)?|tim|penerima|skuad)(?:nya)?\b/i],
  ['achievement', /^(?:pencapaian|prestasi|hasil)(?:nya)?\b/i],
  ['date', /^(?:tanggal|tgl)(?:nya)?\b/i],
  ['players', /^(?:(?:daftar |susunan )?pemain|anggota|roster)(?:nya)?\b/i],
];
function nextField(data, skipped = []) {
  if (!data.recipient) return 'recipient';
  if (!data.achievement) return 'achievement';
  return missingDetails(data).find(key => !skipped.includes(key));
}

// Never let a loose mention fill a blank with unrelated chat. Bare answers require
// Discord's reply reference to this exact revision, not just a mention of the bot.
function update(data, input, directReply, requested) {
  if (/^(?:jangan|kalau|kalo|contoh|gimana|bisa|tolong kirim|publish|umumkan|bikin(?:in)?|buat(?:kan)?|status|help)\b|\?$|^["“>]/i.test(input)) return null;
  const text = input.replace(correction, '').replace(/^eh[,\s]+/i, '');
  const named = fields.find(([, pattern]) => pattern.test(text));
  if (correction.test(input) && !named && !/^juara\s+\d/i.test(text)) return null;
  const field = named?.[0] || (/^juara\s+\d/i.test(text) ? 'achievement' : directReply && (requested || nextField(data)));
  if (!field) return null;
  let value = named ? text.replace(named[1], '').replace(/^\s*(?::|jadi\b|menjadi\b|ke\b)?\s*/i, '') : text;
  if (directReply && field === 'achievement' && /^[1-9]\d{0,2}$/.test(value)) value = 'Juara ' + value;
  if (/^(?:jangan|bukan|kalau|gak jadi|nggak jadi|belum tahu)\b/i.test(value)) return null;
  if (!value) throw new Error('APPRECIATION_INVALID');
  const partial = { ...data, [field]: value };
  const valid = validateAppreciation({ recipient: '-', achievement: '-', ...partial });
  return Object.fromEntries(Object.keys(partial).map(key => [key, valid[key]]));
}

const noPing = { parse: [], repliedUser: false };
async function ask(msg, scope, data, now) {
  claim(msg.id, now);
  const key = pending.remember(scope.requesterId, data, now, scope);
  const field = scope.requested || nextField(data, scope.skipped);
  scope.requested = field;
  const summary = Object.entries(data).map(([k, v]) => '• ' + labels[k] + ' ' + escapeMarkdown(v.replace(/; /g, ', ')));
  const content = ['🏆 **Kartu apresiasi**', ...summary, '',
    field ? questions[field] : 'Cek detailnya dulu. Klik **Bikin sekarang** untuk membuat draf.',
    ['date', 'players'].includes(field) ? 'Opsional. Balas “lewati” kalau mau dikosongkan.' : '',
    'Reply di sini untuk melengkapi atau mengoreksi. Ketik “batal” untuk berhenti.',
    'Sesi 5 menit. Draf masuk ke ruang review prestasi, belum diumumkan.'].join('\n');
  try {
    const result = await msg.reply({ content: content.length <= 2000 ? content : 'Detail panjang. Cek semuanya lewat tombol Lengkapi detail sebelum bikin draf.', allowedMentions: noPing,
      components: appreciationAskRow(scope.requesterId, key, Boolean(data.recipient && data.achievement)) });
    scope.promptId = result.id;
  } catch {
    pending.forget(key);
    console.warn('[ops] APPRECIATION_QUESTION_FAILED');
    await msg.reply({ content: 'Pertanyaan gagal dikirim. Mulai kartu baru ya.', allowedMentions: noPing })
      .catch(() => console.warn('[ops] APPRECIATION_NOTICE_FAILED'));
  }
  return true;
}

function answersQuestion(msg, now = Date.now()) {
  const ref = msg.reference?.messageId;
  return !!ref && pending.current({ guildId: msg.guildId, channelId: msg.channelId,
    requesterId: msg.author?.id }, now)?.scope.promptId === ref;
}

function roomKind(msg) {
  return slugOf(msg.channel?.isThread?.() ? msg.channel.parent?.name : msg.channel?.name);
}

// Only after explicit operations and an existing conversation got first refusal.
// Never infer team details, overwrite a draft or turn a guess into a publication.
async function offer(msg, botId, now = Date.now()) {
  const { guildId, channelId, author, mentions } = msg;
  if (!botId || !msg.id || !guildId || guildId !== process.env.DISCORD_GUILD_ID || !channelId
      || !author?.id || author.bot || mentions?.everyone || !isEditor({ user: author, member: msg.member })) return false;
  const reply = mentions?.repliedUser?.id === botId;
  if (!reply && !mentions?.users?.has(botId)) return false;
  if (seen.get(msg.id) > now) return true;
  const scope = { guildId, channelId, requesterId: author.id };
  if (pending.current(scope, now)) return false;
  const text = msg.content.replace(new RegExp('^<@!?' + botId + '>[,\\s]*'), '').trim();
  if (/\b(?:vc|voice|suara)\b/i.test(text)) return false;
  const hint = suggest({ text, home: true, guild: guildId, editor: true,
    address: reply ? 'reply' : 'mention', roomKind: roomKind(msg) });
  if (hint === 'award_preview') return ask(msg, scope, {}, now);
  if (hint !== 'uncertain') return false;
  claim(msg.id, now);
  await msg.reply({ content: 'Mau bikin kartu apresiasi? Balas “bikin kartu apresiasi” biar kita isi bareng.', allowedMentions: noPing })
    .catch(() => console.warn('[ops] APPRECIATION_HINT_FAILED'));
  return true;
}

async function handle(msg, botId, route = null, now = Date.now()) {
  const { guildId, channelId, author, channel } = msg;
  if (!guildId || guildId !== process.env.DISCORD_GUILD_ID || !channelId || !author?.id || author.bot
      || !isChatChannelName(channel?.isThread?.() ? channel.parent?.name : channel?.name)
      || !botId || !(msg.mentions?.repliedUser?.id === botId || msg.mentions?.users?.has(botId) || answersQuestion(msg, now))) return false;
  if (seen.get(msg.id) > now) return true;
  const scope = { guildId, channelId, requesterId: author.id };
  const previous = pending.current(scope, now);
  if (!isEditor({ user: author, member: msg.member })) {
    if (previous) pending.forget(previous.key);
    return false;
  }
  if (route) {
    if (route.kind === 'appreciation_missing' || (route.kind === 'operation_questions' && route.operation === 'appreciation')) {
      return ask(msg, scope, route.data || {}, now);
    }
    if (previous && route.preparedDraft) pending.forget(previous.key);
    return false;
  }
  if (!previous) return false;
  const ref = msg.reference?.messageId;
  const direct = Boolean(ref && ref === previous.scope.promptId);
  const text = msg.content.replace(new RegExp('<@!?' + botId + '>', 'g'), '').trim();
  if (!text || (ref && !direct)) return false;
  if (/^(?:batal(?:kan)?(?: apresiasi)?|cancel|stop)[.!]?$/i.test(text)) {
    claim(msg.id, now);
    pending.forget(previous.key);
    await msg.reply({ content: 'Oke, kartu ini dibatalkan. Belum ada yang diumumkan.', allowedMentions: noPing });
    return true;
  }
  if (!previous.scope.promptId) return false;
  const continued = { ...scope, expires: previous.expires, skipped: previous.scope.skipped || [] };
  if (/^(?:lewati|skip)[.!]?$/i.test(text)) {
    if (!direct || !['occasion', 'date', 'players'].includes(previous.scope.requested)) return true;
    return ask(msg, { ...continued, skipped: [...continued.skipped, previous.scope.requested] }, previous.data, now);
  }
  // A request to correct a field isn't an answer to the previous question.
  // Keep the original expiry. Only a reply to this new prompt can fill it bare.
  if (direct && correction.test(text)
      && !/\s(?:jadi|ke|menjadi)\s|:/i.test(text)) {
    const hint = suggest({ text, home: true, guild: guildId, address: 'reply',
      editor: true, roomKind: roomKind(msg), task: { kind: 'award' } });
    if (hint === 'award_edit') {
      const matches = [
        ['players', /\b(?:pemain|roster)\b/i], ['occasion', /\bturnamen\b/i],
        ['recipient', /\b(?:nama tim|skuad|nama penerima)\b/i],
        ['date', /\btanggal\b/i], ['achievement', /\bgelar\b/i],
      ].filter(([, pattern]) => pattern.test(text));
      if (matches.length === 1) return ask(msg, { ...continued,
        requested: matches[0][0] }, previous.data, now);
    }
    if (hint) {
      claim(msg.id, now);
      await msg.reply({ content: 'Bagian mana yang mau diganti? Balas pertanyaan kartu tadi, misalnya “ganti nama tim jadi Orion”.',
        allowedMentions: noPing }).catch(() => console.warn('[ops] APPRECIATION_HINT_FAILED'));
      return true;
    }
  }
  let data;
  try { data = update(previous.data, text, direct && Boolean(previous.scope.requested), previous.scope.requested); }
  catch {
    await msg.reply({ content: 'Detail belum berubah. Pakai nama biasa tanpa mention atau link. Coba lagi di pertanyaan tadi ya.', allowedMentions: noPing });
    return true;
  }
  if (!data) return false;
  return ask(msg, continued, data, now);
}

module.exports = { handle, answersQuestion, offer };
