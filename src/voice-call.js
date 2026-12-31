'use strict';

const { ChannelType, GatewayOpcodes, PermissionFlagsBits: P } = require('discord.js');
const { isOwner } = require('./ops/permissions');
const { setTimeout: wait } = require('node:timers/promises');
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

// A natural request opens a panel. Only the per-member buttons grant consent.
function conversationRequest(text, together) {
  const words = text.replace(/[!.]+$/, '').replace(/[,!]\s*/g, ' ').replace(/\s+/g, ' ')
    .replace(/^(?:(?:hengs|bro|yuk|ayo|tolong|coba|sini|dong|sekarang) ){1,3}/, '')
    .replace(/(?: (?:dong|yuk|ya|nih|dulu|aja|deh|sekarang|bentar|tolong)){1,3}$/, '');
  if (/^(?:join|masuk|gabung) (?:ke )?(?:vc|voice)(?: (?:buat|untuk|terus|dan|yuk|sambil))? ngobrol$/.test(words)) return 'join-talk';
  const intro = words.replace(/^(?:(?:gw|gue|gua|aku|saya|kita) )?(?:mau|pengen|ingin) /, '');
  if (/^(?:ngobrol|ngomong|bicara)(?: bareng| sama (?:lu|lo|kamu|hengs))? (?:di |lewat )?(?:vc|voice|voice channel)$/.test(intro)) return 'talk';
  if (!together) return null;
  if (/^(?:(?:ngobrol|ngomong|bicara) (?:coba |tolong )?)?(?:unmute|un mute|stop mute|buka (?:mic|mik|microphone)|(?:nyalain|aktifkan|hidupkan) (?:mic|mik|suara))(?:nya| kamu| lu| lo)?$/.test(intro)) return 'talk';
  if (/^(?:ngobrol|ngomong|bicara)(?: bareng| sama (?:lu|lo|kamu|hengs))?$|^(?:aktifkan|nyalain|mulai) (?:hands ?free|mode ngobrol)$/.test(intro)) return 'talk';
  return null;
}

function voiceDecision(msg, botId, allowQuestion = false) {
  if (!botId || !msg.guild || msg.author?.bot || msg.mentions?.everyone) return null;
  const here = msg.channel;
  if (!(here?.type === ChannelType.GuildText && ['bot-commands', 'tanya-hengs'].includes(slugOf(here.name)))
      && !(here?.type === ChannelType.GuildVoice && here.id
        && (here.id === msg.member?.voice?.channelId || here.id === msg.guild.members?.me?.voice?.channelId))) return null;
  const raw = String(msg.content || '').trim();
  const mention = raw.match(/^<@!?(\d+)>[,\s]+/);
  const ref = msg.reference;
  const cachedReply = !msg.mentions?.repliedUser && ref?.messageId && ref.channelId === here.id
    && here.messages?.cache?.get(ref.messageId)?.author?.id === botId;
  if (mention ? mention[1] !== botId : msg.mentions?.repliedUser?.id !== botId && !cachedReply) return null;
  const text = raw.slice(mention?.[0].length || 0).toLowerCase().replace(/\s+/g, ' ').trim();
  if (text.length > 320 || /[<>@]/.test(text)) return null;
  const own = msg.member?.voice?.channelId;
  const remoteRoom = here.type === ChannelType.GuildVoice && here.id !== own;
  const talk = conversationRequest(text, own && own === msg.guild.members?.me?.voice?.channelId);
  if (talk && !remoteRoom) return { action: talk };
  if (/^(?:(?:tolong|coba|silakan|silahkan|hengs|sekarang) ){0,2}(?:disconnect|dc|keluar|leave|cabut)(?: (?:dari )?(?:vc|voice|voice channel)(?: (?:itu|sana|lain|sekarang))?)?(?: (?:dong|dulu|ya|aja|sekarang)){0,2}[!.]*$/.test(text)
      && (msg.guild.members?.me?.voice?.channelId || /\b(?:vc|voice)\b/.test(text))) return { action: 'leave' };
  if (remoteRoom) return null;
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

function createVoiceResponder(call, sessions) {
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
    let content = request.reply;
    if (request.action === 'talk' || request.action === 'join-talk') {
      if (request.action === 'join-talk' && msg.member?.voice?.channelId !== msg.guild.members?.me?.voice?.channelId) {
        content = await call({ guild: msg.guild, member: msg.member, action: 'join' });
      }
      if (!content || (msg.member?.voice?.channelId && msg.member.voice.channelId === msg.guild.members?.me?.voice?.channelId)) {
        content = await sessions.start({ guild: msg.guild, guildId: msg.guildId, user: msg.author }, true);
      }
    } else if (!content) content = await call({ guild: msg.guild, member: msg.member, action: request.action });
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
  function dropOrphan(guild) {
    // Only the bot's own gateway voice state. Never move another member.
    guild.shard.send({ op: GatewayOpcodes.VoiceStateUpdate, d: {
      guild_id: guild.id, channel_id: null, self_deaf: true, self_mute: true,
    } });
  }
  function forget(guild) {
    if (store.getVoiceChannel?.(guild.id)) store.clearVoiceChannel(guild.id);
  }
  function startup(guild) {
    forget(guild);
    if (guild.members.me?.voice?.channelId && !voice.getVoiceConnection(guild.id)) dropOrphan(guild);
  }
  function voiceState(oldState, state) {
    const { guild } = state;
    if (!state.id || state.id !== guild.members.me?.id || oldState.channelId === state.channelId) return;
    const current = voice.getVoiceConnection(guild.id);
    if (!state.channelId) {
      if (current && oldState.channelId === current.joinConfig.channelId) close(current);
      forget(guild);
    } else if (!current) {
      // A late server update must not revive a kicked or cancelled connection.
      dropOrphan(guild);
    }
  }
  const hint = 'Mau ngobrol? Balas **mau ngobrol di VC** atau pakai `/voice ngobrol handsfree:true`, lalu semua peserta tekan **Setuju Hands-Free** di chat VC.';
  async function call({ guild, member, action, target }) {
    if (!guild || !member || member.user?.bot || !['join', 'leave'].includes(action)) return 'Aku belum bisa cek posisi VC kamu.';
    const admin = member.permissions?.has(P.Administrator);
    const own = member.voice?.channel;
    if (action === 'leave') {
      const current = voice.getVoiceConnection(guild.id);
      const present = () => guild.members.me?.voice?.channelId;
      const roomId = present() || current?.joinConfig.channelId;
      const owner = member.id && (member.id === guild.ownerId
        || (guild.id === process.env.DISCORD_GUILD_ID && isOwner(member.id)));
      if (!roomId) { forget(guild); return 'Aku lagi nggak di VC.'; }
      if (!admin && !owner && (roomId !== own?.id || (current && current.joinConfig.channelId !== own.id))) {
        return 'Hanya owner, admin atau teman satu VC yang bisa minta aku keluar.';
      }
      try {
        if (current) close(current);
        else dropOrphan(guild);
        forget(guild);
        for (let n = 0; n < 20 && present() === roomId && !voice.getVoiceConnection(guild.id); n++) {
          await wait(100);
          if (n === 9 && current && present() === roomId && !voice.getVoiceConnection(guild.id)) dropOrphan(guild);
        }
        if (present() || voice.getVoiceConnection(guild.id)) return 'Discord belum mengonfirmasi aku keluar. Cek daftar VC atau pilih Disconnect.';
        return '👋 Aku keluar dulu. Panggil lagi kalau butuh teman!';
      } catch {
        console.warn('[voice] LEAVE_FAILED');
        return 'Aku belum bisa keluar. Coba Disconnect dari menu VC.';
      }
    }
    if (busy.has(guild.id)) return 'Sebentar, aku lagi nyambung ke VC.';
    busy.add(guild.id);
    let connection;
    try {
      const current = voice.getVoiceConnection(guild.id);
      const channel = target || own;
      if (!channel) return 'Masuk VC dulu, terus panggil aku lagi pakai `@Hengs Bot join vc`.';
      if (channel.guildId !== guild.id || channel.type !== ChannelType.GuildVoice || statKind(channel.name)
        || doorType(channel.name) || channel.id === guild.afkChannelId) return 'Pilih ruang ngobrol biasa, bukan pintu room, statistik, atau AFK.';
      if (!admin && channel.id !== own?.id) return 'Aku cuma bisa masuk ke VC yang sedang kamu pakai.';
      const canJoin = who => who && channel.permissionsFor(who)?.has([P.ViewChannel, P.Connect]);
      if (!canJoin(member)) return 'Kamu belum punya akses ke VC itu.';
      if (!canJoin(guild.members.me)) return 'Aku perlu izin View Channel dan Connect di VC itu.';
      const before = occupants(guild, channel);
      if (before.error) return before.error;
      if (current?.joinConfig.channelId === channel.id && current.state.status === status.Ready) return 'Aku sudah di VC itu 🎧 ' + hint;
      if (current && current.joinConfig.channelId !== channel.id && !admin) return 'Aku lagi nemenin VC lain. Minta admin pindahin atau tunggu aku keluar dulu ya.';
      if (channel.full) return 'VC itu penuh, belum ada kursi buatku 😅';
      if (current) close(current);
      connection = voice.joinVoiceChannel({ channelId: channel.id, guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator, selfDeaf: true, selfMute: true });
      connection.on('error', () => console.warn('[voice] CONNECTION_ERROR'));
      connection.once(status.Disconnected, () => {
        if (voice.getVoiceConnection(guild.id) !== connection) return;
        close(connection);
        forget(guild);
      });
      await voice.entersState(connection, status.Ready, 15_000);
      if (voice.getVoiceConnection(guild.id) !== connection || connection.state.status === status.Destroyed) return 'Koneksi VC sudah ditutup.';
      const after = occupants(guild, channel);
      if (after.error) {
        close(connection);
        return after.error;
      }
      if (!admin && member.voice?.channelId !== channel.id) {
        close(connection);
        return 'Kamu sudah pindah VC. Panggil lagi dari ruang yang baru ya.';
      }
      return '🎧 Aku udah masuk. Mic masih mati sampai ada persetujuan. ' + hint;
    } catch {
      close(connection);
      console.warn('[voice] JOIN_OR_LEAVE_FAILED');
      return 'Aku belum bisa menyambung ke VC. Cek izin Connect dan coba lagi sebentar ya.';
    } finally {
      busy.delete(guild.id);
    }
  }
  return Object.assign(call, { voiceState, startup });
}

module.exports = { voiceIntent, createVoiceResponder, createVoiceCalls };
