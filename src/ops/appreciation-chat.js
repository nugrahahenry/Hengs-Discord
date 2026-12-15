'use strict';

const { escapeMarkdown } = require('discord.js');
const { isChatChannelName } = require('../chat-mode');
const { isEditor } = require('./permissions');
const { validateAppreciation, missingDetails } = require('./appreciation');
const { appreciationAskRow } = require('./appreciation-form');
const pending = require('./appreciation-pending');
// Hold only message IDs, so a redelivery cannot reopen a cancelled or revised form.
const seen = new Map();
function claim(id, now) {
  if (!id) return;
  seen.set(id, now + pending.TTL);
  if (seen.size > 256) seen.delete(seen.keys().next().value);
}

const questions = {
  recipient: 'Siapa yang mau diapresiasi? Tulis nama orang atau timnya aja.',
  achievement: 'Apa pencapaiannya? Misalnya “Juara 2 MLBB”.',
  occasion: 'Nama turnamennya apa?',
  date: 'Kapan menangnya? Contoh 14 November 2026.',
  players: 'Siapa aja pemainnya? Pisahkan dengan koma atau baris baru. Maksimal 8 orang.',
};
const labels = { recipient: 'Penerima', achievement: 'Pencapaian', occasion: 'Momen', date: 'Tanggal', players: 'Pemain' };
const fields = [
  ['occasion', /^(?:nama turnamen|turnamen|momen|event)(?:nya)?\b/i],
  ['recipient', /^(?:nama(?: tim)?|tim|penerima)(?:nya)?\b/i],
  ['achievement', /^(?:pencapaian|prestasi|hasil)(?:nya)?\b/i],
  ['date', /^(?:tanggal|tgl)(?:nya)?\b/i],
  ['players', /^(?:pemain|anggota|roster)(?:nya)?\b/i],
];
function nextField(data) {
  if (!data.recipient) return 'recipient';
  if (!data.achievement) return 'achievement';
  return missingDetails(data)[0];
}

// Never let a loose mention fill a blank with unrelated chat. Bare answers require
// Discord's reply reference to this exact revision, not just a mention of the bot.
function update(data, input, directReply) {
  if (/^(?:jangan|kalau|kalo|contoh|gimana|bisa|tolong kirim|publish|umumkan|bikin(?:in)?|buat(?:kan)?|status|help)\b|\?$|^["“>]/i.test(input)) return null;
  const text = input.replace(/^(?:eh[,\s]+)?(?:(?:ubah|ganti|koreksi)\s+)?/i, '');
  const named = fields.find(([, pattern]) => pattern.test(text));
  const field = named?.[0] || (/^juara\s+\d/i.test(text) ? 'achievement' : directReply && nextField(data));
  if (!field) return null;
  const value = named ? text.replace(named[1], '').replace(/^\s*(?::|jadi\b|ke\b)?\s*/i, '') : text;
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
  const field = nextField(data);
  const summary = Object.entries(data).map(([k, v]) => '• ' + labels[k] + ' ' + escapeMarkdown(v.replace(/; /g, ', ')));
  const content = ['🏆 **Kartu apresiasi**', ...summary, '',
    field ? questions[field] : 'Detailnya sudah lengkap. Cek dulu sebelum bikin draf ya.',
    'Reply di sini untuk melengkapi atau mengoreksi. Ketik “batal” untuk berhenti.',
    'Sesi 5 menit. Draf masuk ke bot-settings, belum diumumkan.'].join('\n');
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
  let data;
  try { data = update(previous.data, text, direct); }
  catch {
    await msg.reply({ content: 'Detail belum berubah. Pakai nama biasa tanpa mention atau link. Coba lagi di pertanyaan tadi ya.', allowedMentions: noPing });
    return true;
  }
  if (!data) return false;
  return ask(msg, { ...scope, expires: previous.expires }, data, now);
}

module.exports = { handle, answersQuestion };
