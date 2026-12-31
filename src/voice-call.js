'use strict';

const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
const { slugOf } = require('./guilds/channel-style');
const { statKind } = require('./utils/server-stats');
const { doorType } = require('./voice-rooms/rules');
const { suggest } = require('./semantic/suggest');
const { occupants } = require('./voice-turn/roster');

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
const REQUEST = /^(?:(?:tolong|coba|yuk|silakan|silahkan|sekarang|sini|mohon|hengs) ){0,3}(?:(keluar|kluar|leave|cabut) (?:dari )?|(?:join|masuk|gabung|(?:temenin|temani)(?: (?:gw|gue|gua|aku|saya|kita))?) (?:(?:ke|di) )?)(?:vc|voice|voice channel)(?: (?:gw|gue|gua|aku|kita|saya))?$/;

function voiceQuestion(msg, text, address) {
  if (!msg.id || !msg.author?.id || !msg.guildId || msg.guildId !== process.env.DISCORD_GUILD_ID
      || msg.channel.type !== ChannelType.GuildText || !/\b(?:vc|voice|(?:ruang|obrolan|koneksi) suara)\b/.test(text)
      || /\b(?:pengumuman|event|berita|catat|rekam|rekaman|video|voice note)\b/.test(text)) return null;
  const own = msg.member?.voice?.channel;
  const me = msg.guild.members?.me;
  if (!own || !me?.voice || own.guildId !== msg.guildId || own.type !== ChannelType.GuildVoice
      || statKind(own.name) || doorType(own.name) || own.id === msg.guild.afkChannelId) return null;
  const connected = me.voice.channelId;
  if (connected && connected !== own.id) return null;
  const canConnect = !own.full && [msg.member, me].every(member =>
    own.permissionsFor(member)?.has([P.ViewChannel, P.Connect]));
  const hint = suggest({ text, home: true, guild: msg.guildId, address,
    roomKind: slugOf(msg.channel.name), inVoice: true, canConnect, connection: connected ? 'same' : 'empty' });
  if (hint === 'voice_join') return { reply: occupants(msg.guild, own).error
    || 'Mau aku nemenin di VC kamu? Balas dengan "join vc" ya. Mic dan pendengaranku tetap mati.' };
  if (hint === 'voice_leave') return { reply: 'Mau aku keluar dari VC sekarang? Balas dengan "keluar vc" ya.' };
  if (hint === 'clarify' || hint === 'uncertain') return { reply: 'Aku belum ngubah apa pun. Maksudmu "join vc" atau "keluar vc"?' };
  return null;
}

function voiceDecision(msg, botId, allowQuestion = false) {
  if (!botId || !msg.guild || msg.author?.bot || msg.mentions?.everyone) return null;
  const here = msg.channel;
  if (!(here?.type === ChannelType.GuildText && ['bot-commands', 'tanya-hengs'].includes(slugOf(here.name)))
      && !(here?.type === ChannelType.GuildVoice && here.id === msg.member?.voice?.channelId)) return null;
  const raw = String(msg.content || '').trim();
  const mention = raw.match(/^<@!?(\d+)>[,\s]+/);
  if (mention ? mention[1] !== botId : msg.mentions?.repliedUser?.id !== botId) return null;
  const text = raw.slice(mention?.[0].length || 0).toLowerCase().replace(/\s+/g, ' ').trim();
  if (text.length > 320 || /[<>@]/.test(text)) return null;
  if (!/\b(?:vc|voice)\b/.test(text) || !/\b(?:join|masuk|gabung|temenin|temani|keluar|kluar|leave|cabut)\b/.test(text)) {
    return allowQuestion ? voiceQuestion(msg, text, mention ? 'mention' : 'reply') : null;
  }
  if (/\b(?:jangan|jgn|gausah|batal)\b/.test(text)) return { reply: 'Oke, aku nggak mengubah apa pun di VC.' };
  const clarify = { reply: 'Belum ada yang berubah. Mau aku masuk atau keluar? Balas dengan "join vc" atau "keluar vc".' };
  const parts = text.replace(/[!.]+$/, '').split(/\s*[,!.]+\s*| (?:jadi|makanya) | (?=(?:silakan|silahkan|tolong|mohon) )/);
  if (parts.length > 4) return clarify;
  let action;
  for (const part of parts) {
    const clause = part.replace(/^(?:jadi|makanya) /, '').replace(/(?: (?:dong|yuk|ya|nih|dulu|aja|deh|sekarang|bentar|tolong)){1,3}$/, '');
    if (BACKGROUND.some(pattern => pattern.test(clause))) continue;
    const request = clause.match(REQUEST);
    if (!request || action) return clarify;
    action = request[1] ? 'leave' : 'join';
  }
  return action ? { action } : clarify;
}

function voiceIntent(msg, botId) {
  return voiceDecision(msg, botId)?.action ?? null;
}

function createVoiceResponder(call) {
  const handled = new Map();
  return async (msg, botId) => {
    if (msg.id && Date.now() - handled.get(msg.id) < 300_000) return true;
    const request = voiceDecision(msg, botId, true);
    if (!request) return false;
    // Discord snowflakes identify deliveries. Claim before awaiting the VC or reply.
    if (msg.id) {
      const now = Date.now();
      handled.set(msg.id, now);
      if (handled.size > 256) handled.delete(handled.keys().next().value);
    }
    const content = request.reply ?? await call({ guild: msg.guild, member: msg.member, action: request.action });
    await msg.reply({ content, allowedMentions: { parse: [], repliedUser: false } })
      .catch(() => console.warn('[voice] REPLY_FAILED'));
    return true;
  };
}

function createVoiceCalls(voice, store) {
  const busy = new Set();
  const status = voice.VoiceConnectionStatus;
  function close(connection) {
    if (connection && connection.state.status !== status.Destroyed) connection.destroy();
  }
  async function call({ guild, member, action, target, restore = false }) {
    if (!guild || (!restore && !member)) return 'Aku belum bisa cek posisi VC kamu.';
    if (busy.has(guild.id)) return 'Sebentar, aku lagi nyambung ke VC.';
    busy.add(guild.id);
    let connection;
    try {
      const current = voice.getVoiceConnection(guild.id);
      const admin = member?.permissions?.has(P.Administrator);
      const own = member?.voice?.channel;
      if (action === 'leave') {
        if (!current) return 'Aku lagi nggak di VC.';
        if (!admin && current.joinConfig.channelId !== own?.id) return 'Yang bisa minta aku keluar cuma admin atau teman satu VC.';
        close(current);
        store.clearVoiceChannel(guild.id);
        return '👋 Aku keluar dulu. Panggil lagi kalau butuh teman!';
      }
      const channel = target || own;
      if (!channel) return 'Masuk VC dulu, terus panggil aku lagi pakai `@Hengs Bot join vc`.';
      if (channel.guildId !== guild.id || channel.type !== ChannelType.GuildVoice || statKind(channel.name)
        || doorType(channel.name) || channel.id === guild.afkChannelId) return 'Pilih ruang ngobrol biasa, bukan pintu room, statistik, atau AFK.';
      if (!restore && !admin && channel.id !== own?.id) return 'Aku cuma bisa masuk ke VC yang sedang kamu pakai.';
      const canJoin = who => who && channel.permissionsFor(who)?.has([P.ViewChannel, P.Connect]);
      if (!restore && !canJoin(member)) return 'Kamu belum punya akses ke VC itu.';
      if (!canJoin(guild.members.me)) return 'Aku perlu izin View Channel dan Connect di VC itu.';
      const before = occupants(guild, channel);
      if (before.error) return before.error;
      if (current?.joinConfig.channelId === channel.id && current.state.status === status.Ready) return 'Aku sudah di VC itu kok 🎧';
      if (current && current.joinConfig.channelId !== channel.id && (!admin || restore)) return 'Aku lagi nemenin VC lain. Minta admin pindahin atau tunggu aku keluar dulu ya.';
      if (channel.full) return 'VC itu penuh, belum ada kursi buatku 😅';
      if (current) {
        close(current);
        store.clearVoiceChannel(guild.id);
      }
      connection = voice.joinVoiceChannel({ channelId: channel.id, guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator, selfDeaf: true, selfMute: true });
      connection.on('error', () => console.warn('[voice] CONNECTION_ERROR'));
      await voice.entersState(connection, status.Ready, 15_000);
      const after = occupants(guild, channel);
      if (after.error) {
        close(connection);
        return after.error;
      }
      if (!admin && !restore && member.voice?.channelId !== channel.id) {
        close(connection);
        return 'Kamu sudah pindah VC. Panggil lagi dari ruang yang baru ya.';
      }
      store.setVoiceChannel(guild.id, channel.id);
      connection.on(status.Disconnected, async () => {
        try { await voice.entersState(connection, status.Ready, 15_000); }
        catch {
          if (voice.getVoiceConnection(guild.id) !== connection) return;
          close(connection);
          store.clearVoiceChannel(guild.id);
        }
      });
      return '🎧 Aku udah masuk! Mic dan pendengaranku mati, jadi aku cuma nemenin. Panggil `@Hengs Bot keluar vc` kalau sudah selesai.';
    } catch {
      close(connection);
      console.warn('[voice] JOIN_OR_LEAVE_FAILED');
      return 'Aku belum bisa menyambung ke VC. Cek izin Connect dan coba lagi sebentar ya.';
    } finally {
      busy.delete(guild.id);
    }
  }
  return call;
}

module.exports = { voiceIntent, createVoiceResponder, createVoiceCalls };
