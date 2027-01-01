'use strict';

const { ChannelType, GatewayOpcodes, PermissionFlagsBits: P } = require('discord.js');
const { isOwner } = require('./ops/permissions');
const { setTimeout: wait } = require('node:timers/promises');
const { slugOf } = require('./guilds/channel-style');
const { statKind } = require('./utils/server-stats');
const { doorType } = require('./voice-rooms/rules');
const { suggest } = require('./semantic/suggest');
const { occupants } = require('./voice-turn/roster');
const { parseVoiceRequest, hasVoiceDestination, localVoiceCue } = require('./voice-turn/request');
const { createChoices, eligibleText } = require('./voice-turn/choices');
const { adaptiveHint } = require('./voice-turn/adaptive-intent');
const { dialogueKind } = require('./conversation-context');

function refersToDiscussion(text) {
  return ['aside', 'retract', 'resume', 'change'].includes(dialogueKind(text));
}

const silentHint = 'Mic masih mati. Pakai `/voice ngobrol` lalu pilih **Cuma aku** untuk manual atau Hands-Free sendiri. Untuk grup otomatis, semua klik **Setuju Hands-Free**.';
const talkHint = 'Aku udah di sini 🎧 Klik **Mulai ngobrol**, lalu **Cuma aku** untuk manual atau Hands-Free sendiri. Untuk grup, semua klik **Setuju Hands-Free**. Ketik “setuju” aja belum cukup.';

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


function voiceDecision(msg, botId, allowQuestion = false, choices) {
  if (!botId || !msg.guild || msg.author?.bot || msg.mentions?.everyone) return null;
  const here = msg.channel;
  if (!(here?.type === ChannelType.GuildText && ['bot-commands', 'tanya-hengs'].includes(slugOf(here.name)))
      && !(here?.type === ChannelType.GuildVoice && here.id && here.guildId === msg.guild.id)) return null;
  const raw = String(msg.content || '').trim();
  if (/[\x00-\x1f\x7f]/.test(raw)) return null;
  const mention = raw.match(/^<@!?(\d+)>[,\s]+/) || raw.match(/[,\s]+<@!?(\d+)>[!.]*$/);
  const ref = msg.reference;
  const cachedReply = !msg.mentions?.repliedUser && ref?.messageId && ref.channelId === here.id
    && here.messages?.cache?.get(ref.messageId)?.author?.id === botId;
  if (mention ? mention[1] !== botId : msg.mentions?.repliedUser?.id !== botId && !cachedReply) return null;
  const text = (mention ? raw.replace(mention[0], '') : raw).toLowerCase().replace(/\s+/g, ' ').trim();
  if (text.length > 320 || /[<>@]/.test(text)) return null;
  const own = msg.member?.voice?.channelId;
  const botRoom = msg.guild.members?.me?.voice?.channelId;
  const voiceChat = here.type === ChannelType.GuildVoice;
  const together = Boolean(own && own === botRoom);
  const followUp = choices?.followUp(msg, text);
  if (followUp) return followUp;
  if (refersToDiscussion(text)) return null;
  const direct = parseVoiceRequest(text, { together, connected: Boolean(botRoom), ownVoiceChat: voiceChat && here.id === own });
  const cue = choices && (voiceChat || slugOf(here.name) === 'bot-commands') && localVoiceCue(text, voiceChat);
  if (cue === 'consent' && (!together || here.id !== own)) return null;
  if (voiceChat && here.id !== own) {
    if (direct === 'leave' && here.id === botRoom) return { action: direct };
    // The open text pane is independent of the live VC. Only a directed,
    // unambiguous exit can follow the shared call. The executor rechecks it.
    if (direct === 'leave' && together && msg.guildId === msg.guild.id && msg.channelId === here.id &&
        msg.author?.id && msg.author.id === msg.member?.id &&
        (!ref || (ref.channelId === here.id && (cachedReply || msg.mentions?.repliedUser?.id === botId))) &&
        /\b(?:keluar|kluar|leave|cabut|disconnect)\b/.test(text) &&
        !/\b(?:ini|sini|disini|situ|sana|lain)\b/.test(text)) return { action: direct };
    if (allowQuestion && direct === 'leave') {
      return { reply: 'Untuk keluar, panggil aku di chat VC yang kita pakai atau gunakan `/voice leave`.' };
    }
    if (allowQuestion && (direct === 'join' || direct === 'join-talk' || cue)) {
      return { reply: own ? 'Panggil aku di chat VC yang sedang kamu pakai ya.' : 'Masuk ke VC ini dulu, lalu panggil aku lagi ya.' };
    }
    return null;
  }
  if (direct) return { action: direct };
  if (!allowQuestion) return null;
  const hint = choices && cue !== 'invite' && adaptiveHint(text, { ownVoiceChat: voiceChat, together });
  if (hint) return { proposal: hint };
  const classic = hasVoiceDestination(text) && /\b(?:join|masuk|gabung|temenin|temani|keluar|kluar|leave|cabut)\b/.test(text);
  if (classic && /\b(?:jangan|jgn|gausah|batal)\b/.test(text)) return { reply: 'Oke, aku nggak mengubah apa pun di VC.' };
  if (cue) return { cue };
  const reply = classic ? { reply: 'Mau aku masuk, ngobrol, atau keluar dari VC?' }
    : voiceQuestion(msg, text, mention ? 'mention' : 'reply');
  if (eligibleText(text, together)) {
    return { ...reply, candidate: text };
  }
  return reply;
}

function voiceIntent(msg, botId) {
  return voiceDecision(msg, botId)?.action ?? null;
}

function createVoiceResponder(call, sessions, options) {
  const handled = new Map();
  async function execute(guild, member, user, action, onSilentJoin) {
    if (action !== 'talk' && action !== 'join-talk') return call({ guild, member, action, onSilentJoin });
    const target = member?.voice?.channelId;
    if (!target) return 'Masuk VC dulu ya, biar aku tahu kamu ada di mana.';
    if (action === 'join-talk' && target !== guild.members?.me?.voice?.channelId) {
      const result = await call({ guild, member, action: 'join' });
      if (target !== guild.members?.me?.voice?.channelId || target !== member.voice.channelId) return result;
    }
    return sessions.start({ guild, guildId: guild.id, user }, true);
  }
  const choices = options && createChoices(options, execute);
  // Fragments are never a command or consent. Only offer locally parsed
  // suggestions for the current room, with the normal requester-only buttons.
  async function suggestBurst(msg, text) {
    if (!choices || msg.guildId !== options.home || msg.author.id !== msg.member?.id) return false;
    const own = msg.member.voice?.channelId;
    const botRoom = msg.guild.members?.me?.voice?.channelId;
    const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
    if (refersToDiscussion(normalized)) return false;
    const voiceChat = msg.channel.type === ChannelType.GuildVoice;
    if (!own || (voiceChat && msg.channelId !== own)) return false;
    const context = { together: own === botRoom, connected: Boolean(botRoom), ownVoiceChat: voiceChat };
    const action = parseVoiceRequest(normalized, context) || adaptiveHint(normalized, context);
    if (!action) return false;
    choices.cancel(msg.author.id);
    return choices.offer(msg, null, null, { hint: action });
  }
  async function respond(msg, botId) {
    if (msg.id && Date.now() - handled.get(msg.id) < 300_000) return true;
    if (options?.home && (msg.guildId !== options.home || msg.guild?.id !== options.home ||
        !msg.author?.id || msg.author.id !== msg.member?.id || !msg.channelId || msg.channelId !== msg.channel?.id ||
        msg.webhookId || msg.system || msg.messageSnapshots?.size || msg.mentions?.roles?.size ||
        msg.attachments?.size || msg.poll || msg.stickers?.size ||
        (msg.reference && (msg.reference.channelId !== msg.channelId ||
          (msg.mentions?.repliedUser && msg.mentions.repliedUser.id !== botId))))) return false;
    const local = options?.home ? choices : null;
    const request = voiceDecision(msg, botId, true, local);
    if (request?.reset) {
      local.cancel(msg.author.id);
      return false;
    }
    if (!request || (!request.action && !request.reply && !choices)) return false;
    // Discord snowflakes identify deliveries. Claim before awaiting the VC or reply.
    if (msg.id) {
      const now = Date.now();
      handled.set(msg.id, now);
      if (handled.size > 256) handled.delete(handled.keys().next().value);
    }
    if (!request.keep && msg.guildId === options?.home && msg.author?.id) choices?.cancel(msg.author.id);
    if (request.proposal) {
      if (await local.offer(msg, null, null, { hint: request.proposal })) return true;
      request.reply = msg.member.voice?.channelId
        ? 'Aku belum bisa buka pilihan di VC kamu. Cek posisi kita dan izin VC dulu ya.'
        : 'Masuk VC dulu ya, biar aku tahu kamu di mana.';
    }
    if (request.revision) {
      if (await local.offer(msg, null, null, request.revision)) return true;
      request.reply = 'Pilihan VC tadi sudah tidak tersedia. Panggil aku lagi dari chat VC kamu ya.';
    }
    if (request.cue) {
      const me = msg.guild.members?.me?.voice;
      const room = msg.member.voice?.channelId;
      if (!room) request.reply = 'Masuk VC dulu ya. Panggil aku dari chat VC itu supaya aku tahu kamu di mana.';
      else if (msg.channel.type !== ChannelType.GuildVoice) request.reply = 'Cek panel di chat VC kamu. Kalau belum ada, panggil aku di sana dan bilang mau ngobrol.';
      else if (me?.channelId && me.channelId !== room) request.reply = 'Aku belum ada di VC kamu. Kalau aku masih di ruang lain, minta admin bantu pindahkan dulu.';
      else if (me?.serverMute || me?.serverDeaf) request.reply = 'Aku dibisukan atau ditulikan oleh server. Minta moderator membukanya dulu.';
      else {
        request.reply = sessions?.guidance?.(msg.guild, room, msg.author.id);
        if (!request.reply) {
          const explanation = me?.channelId
            ? talkHint
            : 'Aku belum masuk. Mau aku temenin aja atau sekalian ngobrol?';
          if (await local.offer(msg, null, explanation, me?.channelId ? { hint: 'talk' } : undefined)) return true;
          request.reply = occupants(msg.guild, msg.member.voice.channel).error ||
            'Aku belum bisa buka pilihan di sini. Cek izin VC, kapasitas ruangan, lalu coba lagi ya.';
        }
      }
    }
    if (request.candidate && choices && await choices.offer(msg, request.candidate)) return true;
    if (!request.action && !request.reply) return false;
    let joinedRoom;
    let content = request.reply ?? await execute(msg.guild, msg.member, msg.author, request.action, id => { joinedRoom = id; });
    // Only a successful silent join can offer the next step. Never infer it
    // from a response string, a stale voice state, or the word "setuju".
    if (local && joinedRoom && joinedRoom === msg.channelId && msg.channel.type === ChannelType.GuildVoice &&
        msg.member.voice?.channelId === joinedRoom && msg.guild.members.me?.voice?.channelId === joinedRoom) {
      const me = msg.guild.members.me.voice;
      const progress = sessions?.guidance?.(msg.guild, joinedRoom, msg.author.id);
      if (me.serverMute || me.serverDeaf) content = 'Aku dibisukan atau ditulikan oleh server. Minta moderator membukanya dulu.';
      else if (progress) content = progress;
      else if (await local.offer(msg, null, talkHint, { hint: 'talk' })) return true;
    }
    await msg.reply({ content, allowedMentions: { parse: [], repliedUser: false } })
      .catch(() => console.warn('[voice] REPLY_FAILED'));
    return true;
  }
  function reset(guildId, actor) {
    if (guildId === options?.home) choices?.cancel(actor);
  }
  return Object.assign(respond, { button: choices?.button, voiceState: choices?.voiceState, reset, suggestBurst });
}

const EMPTY_VC_MS = 15 * 60_000;

function createVoiceCalls(voice, store, logger = code => console.warn('[voice] ' + code)) {
  const busy = new Set();
  const status = voice.VoiceConnectionStatus;
  const emptyTimers = new WeakMap();
  function cancelEmpty(connection) {
    const pending = emptyTimers.get(connection);
    if (!pending) return;
    clearTimeout(pending.timer);
    emptyTimers.delete(connection);
  }
  function close(connection) {
    cancelEmpty(connection);
    if (connection && connection.state.status !== status.Destroyed) connection.destroy();
  }

  function disconnectCode(state) {
    const reasons = voice.VoiceConnectionDisconnectReason;
    if (state?.closeCode === 4014) return 'LEFT_WS_4014';
    if (reasons && state?.reason != null) {
      if (state.reason === reasons.AdapterUnavailable) return 'LEFT_ADAPTER_UNAVAILABLE';
      if (state.reason === reasons.EndpointRemoved) return 'LEFT_ENDPOINT_REMOVED';
      if (state.reason === reasons.Manual) return 'LEFT_LOCAL_DISCONNECT';
    }
    return 'LEFT_DISCONNECTED';
  }

  function empty(guild, connection, channelId) {
    if (!channelId || voice.getVoiceConnection(guild.id) !== connection
        || connection.state.status !== status.Ready || connection.joinConfig.channelId !== channelId
        || guild.members.me?.voice?.channelId !== channelId) return false;
    const people = occupants(guild, { id: channelId, guildId: guild.id });
    return !people.error && people.bots.has(guild.members.me.id) && people.humans.size === 0;
  }

  // Count people, including muted members, never speaking activity or time since a command.
  function checkEmpty(guild, connection) {
    const channelId = connection.joinConfig.channelId;
    if (!empty(guild, connection, channelId)) return cancelEmpty(connection);
    if (emptyTimers.get(connection)?.channelId === channelId) return;
    cancelEmpty(connection);
    const timer = setTimeout(() => {
      if (emptyTimers.get(connection)?.timer !== timer) return;
      emptyTimers.delete(connection);
      try {
        if (!empty(guild, connection, channelId)) return;
        close(connection);
        logger('LEFT_EMPTY');
      } catch { logger('EMPTY_LEAVE_FAILED'); }
    }, EMPTY_VC_MS);
    timer.unref();
    emptyTimers.set(connection, { channelId, timer });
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
    if (!state.id || oldState.channelId === state.channelId) return;
    const current = voice.getVoiceConnection(guild.id);
    if (state.id !== guild.members.me?.id) {
      if (current && [oldState.channelId, state.channelId].includes(current.joinConfig.channelId)) {
        checkEmpty(guild, current);
      }
      return;
    }
    if (!state.channelId) {
      if (current && oldState.channelId === current.joinConfig.channelId) {
        close(current);
        logger('LEFT_REMOVED');
      }
      forget(guild);
    } else if (!current) {
      // A late server update must not revive a kicked or cancelled connection.
      dropOrphan(guild);
    } else {
      cancelEmpty(current);
      checkEmpty(guild, current);
    }
  }
  async function call({ guild, member, action, target, onSilentJoin }) {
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
        logger('LEFT_REQUEST');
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
      if (current?.joinConfig.channelId === channel.id && current.state.status === status.Ready) {
        if (!current.joinConfig.selfDeaf) return 'Aku masih di sini. Cek giliran di chat VC ya.';
        onSilentJoin?.(channel.id);
        return 'Aku udah di sini 🎧 ' + silentHint;
      }
      if (current && current.joinConfig.channelId !== channel.id && !admin) return 'Aku lagi nemenin VC lain. Minta admin pindahin atau tunggu aku keluar dulu ya.';
      if (channel.full) return 'VC itu penuh, belum ada kursi buatku 😅';
      if (current) close(current);
      connection = voice.joinVoiceChannel({ channelId: channel.id, guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator, selfDeaf: true, selfMute: true });
      connection.on('error', () => console.warn('[voice] CONNECTION_ERROR'));
      connection.once(status.Destroyed, () => cancelEmpty(connection));
      // The library emits stateChange before disconnected. The session may
      // destroy an unsafe connection in between, so capture the reason first.
      let recorded = false;
      connection.on('stateChange', (_, state) => {
        if (state.status !== status.Disconnected || recorded || voice.getVoiceConnection(guild.id) !== connection) return;
        recorded = true;
        logger(disconnectCode(state));
      });
      connection.once(status.Disconnected, (_, state) => {
        if (voice.getVoiceConnection(guild.id) !== connection) return;
        close(connection);
        if (!recorded) logger(disconnectCode(state));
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
      checkEmpty(guild, connection);
      onSilentJoin?.(channel.id);
      return '🎧 Udah masuk. ' + silentHint;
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
