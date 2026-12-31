'use strict';

const { randomBytes } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');
const { ChannelType, MessageFlags, PermissionFlagsBits: P } = require('discord.js');
const { statKind } = require('../utils/server-stats');
const { doorType } = require('../voice-rooms/rules');
const { createCoachQuota } = require('../scrim/coach');
const media = require('./media');

const PREFIX = 'hengs-talk:';
const NO_PINGS = { parse: [] };
const MAX_TURNS = 6;
const CONSENT_MS = 120_000;
const SESSION_MS = 300_000;
const EXPIRED = 'Sesi ini sudah ditutup. Mulai lagi dengan /voice ngobrol.';
const STATUS = {
  waiting: 'Semua peserta perlu menyetujui dulu. Belum ada suara yang diambil.',
  ready: 'Tekan Bicara lalu tunggu tanda 🎙. Hanya suara penekan tombol yang diproses.',
  listening: '🎙 Silakan bicara sekarang, maksimal 10 detik. Jeda satu detik untuk selesai.',
  thinking: 'Pengambilan suara sudah berhenti. Pembicara bisa menekan Potong untuk membatalkan jawaban ini.',
  interrupted: 'Jawaban dipotong. Tekan Bicara lagi dan tunggu tanda 🎙 sebelum melanjutkan.',
  failed: 'Giliran gagal atau tidak terdengar jelas. Coba lagi dengan kalimat pendek.',
};

function roster(guild, room, connection, voice) {
  const me = guild.members.me;
  if (!room || !me || room.guildId !== guild.id || room.type !== ChannelType.GuildVoice
      || statKind(room.name) || doorType(room.name) || room.id === guild.afkChannelId
      || !connection || connection !== voice.getVoiceConnection(guild.id)
      || connection.state.status !== voice.VoiceConnectionStatus.Ready
      || connection.joinConfig.channelId !== room.id || me.voice.channelId !== room.id
      || me.voice.serverMute || me.voice.serverDeaf
      || !room.permissionsFor(me)?.has([P.ViewChannel, P.Connect, P.Speak, P.SendMessages])) return null;
  const ids = new Set();
  let own = false;
  for (const state of guild.voiceStates.cache.values()) {
    if (state.channelId !== room.id) continue;
    if (state.id === me.id) { own = true; continue; }
    const member = state.member;
    if (!member?.user || member.user.bot || member.id !== state.id
        || !room.permissionsFor(member)?.has([P.ViewChannel, P.Connect])) return null;
    ids.add(state.id);
  }
  return own && ids.size && ids.size <= 8 ? ids : null;
}

function render(session) {
  if (session.closed) return { content: EXPIRED, components: [], allowedMentions: NO_PINGS };
  const button = (action, label, style, disabled = false) => ({
    type: 2, custom_id: PREFIX + session.nonce + ':' + action, label, style, disabled,
  });
  const buttons = session.active
    ? [button('talk-' + session.turns, '🎙 Bicara', 1, session.busy)]
    : [button('agree', 'Saya setuju', 3)];
  if (session.interrupt) buttons.push(button('cut-' + session.turns, 'Potong', 2));
  buttons.push(button('stop', session.active ? 'Stop' : 'Tolak dan tutup', 4));
  return {
    content: [
      '**Ngobrol dengan Hengs** · ' + session.consent.size + '/' + session.ids.size + ' setuju · '
        + (session.active ? 'berakhir' : 'batas persetujuan') + ' <t:' + Math.floor(session.until / 1000) + ':R>',
      'Maksimal 5 menit, 6 giliran. Tombol Bicara mengirim maksimal 10 detik suaramu ke Groq untuk transkripsi dan jawaban. Gemini menerima teks jawaban dan arahan nada untuk dibacakan ke seluruh VC.',
      'Data yang sudah dikirim mengikuti kebijakan penyedia dan tidak bisa ditarik lewat Stop.',
      'Saat Hengs bersuara, pembicara yang tadi bisa menyela dengan bicara lagi. Hanya tanda aktivitas suara Discord yang dipakai. Untuk merekam pertanyaan baru, tekan Bicara lagi.',
      'Konteks sementara terpisah per pembicara. Jangan sebut informasi pribadi. Siapa pun di sesi boleh menghentikannya.',
      STATUS[session.status],
    ].join('\n'),
    components: [{ type: 1, components: buttons }], allowedMentions: NO_PINGS,
  };
}

function createVoiceSessions({ home, voice, providers, chatQuota, now = Date.now, io = media,
  logger = code => console.warn('[voice-turn] ' + code) }) {
  const daily = createCoachQuota({ limit: 12, now });
  const openings = createCoachQuota({ limit: 5, now });
  let live;

  function refresh(s) {
    if (!s.panel) return Promise.resolve();
    s.pending = s.pending.then(() => s.panel.edit(render(s))).catch(() => {
      logger('PANEL_FAILED');
      if (!s.closed) stop(s);
    });
    return s.pending;
  }

  function silence(s) {
    const connection = s.connection;
    if (voice.getVoiceConnection(s.guild.id) !== connection || connection.state.status === voice.VoiceConnectionStatus.Destroyed) return;
    if (!s.openMic) return;
    s.openMic = false;
    try {
      if (connection.joinConfig.channelId === s.room.id && connection.state.status === voice.VoiceConnectionStatus.Ready
          && connection.rejoin({ channelId: s.room.id, selfMute: true, selfDeaf: true })) return;
    } catch { logger('SILENCE_FAILED'); }
    connection.destroy();
  }

  function stop(s) {
    if (!s || s.closed) return;
    s.closed = true;
    if (live === s) live = null;
    clearTimeout(s.timer);
    s.connection.off('stateChange', s.stateChange);
    s.controller.abort();
    s.history.clear();
    silence(s);
    void refresh(s);
  }

  function arm(s, ms) {
    clearTimeout(s.timer);
    s.started = now();
    s.until = s.started + ms;
    s.timer = setTimeout(() => stop(s), ms);
    s.timer.unref();
  }

  function valid(s) {
    if (live !== s || s.closed) return false;
    const current = roster(s.guild, s.room, s.connection, voice);
    const speaker = s.speaker && s.guild.members.cache.get(s.speaker);
    if (now() < s.started || now() >= s.until || !current || current.size !== s.ids.size
        || (s.speaker && (!speaker || !s.room.permissionsFor(speaker)?.has(P.Speak)))
        || [...current].some(id => !s.ids.has(id))) {
      stop(s);
      return false;
    }
    return true;
  }

  async function start(i) {
    if (!home || i.guildId !== home || i.guild?.id !== home || i.user.bot || !providers) return 'Ngobrol suara belum aktif di sini.';
    if (live && valid(live)) return 'Sudah ada sesi. Lihat panel di chat VC yang sedang dipakai.';
    const room = i.guild.members.cache.get(i.user.id)?.voice?.channel;
    const connection = voice.getVoiceConnection(home);
    const ids = roster(i.guild, room, connection, voice);
    if (!ids?.has(i.user.id) || !connection.joinConfig.selfDeaf || !connection.joinConfig.selfMute
        || !i.guild.members.me.voice.selfDeaf || !i.guild.members.me.voice.selfMute || connection.receiver.subscriptions.size) {
      return 'Pakai /voice join dulu di VC biasa bersama 1 sampai 8 orang. Pastikan tidak ada bot lain dan Hengs bisa bicara serta menulis di chat VC.';
    }
    if (!openings.allows(i.user.id) || !daily.allows(home)) return 'Batas sesi suara hari ini sudah tercapai.';
    openings.spend(i.user.id);
    const s = live = { guild: i.guild, room, connection, ids, consent: new Set(), nonce: randomBytes(12).toString('hex'),
      active: false, closed: false, busy: false, turns: 0, status: 'waiting', history: new Map(),
      controller: new AbortController(), pending: Promise.resolve() };
    s.stateChange = (_, state) => { if (state.status !== voice.VoiceConnectionStatus.Ready) stop(s); };
    connection.on('stateChange', s.stateChange);
    arm(s, CONSENT_MS);
    try {
      s.panel = await room.send(render(s));
      if (!valid(s)) { await refresh(s); return EXPIRED; }
      return 'Buka chat VC kamu. Semua peserta, termasuk kamu, perlu menekan Saya setuju.';
    } catch {
      stop(s);
      return 'Panel belum terkirim. Cek izin chat Hengs di VC.';
    }
  }

  async function turn(s, id) {
    const turnController = new AbortController();
    const signal = AbortSignal.any([s.controller.signal, turnController.signal, AbortSignal.timeout(65_000)]);
    let interrupted = false;
    function interrupt() {
      if (signal.aborted || s.interrupt !== interrupt || s.speaker !== id || !s.consent.has(id) || !valid(s)) return false;
      interrupted = true;
      turnController.abort();
      return true;
    }
    function check() {
      signal.throwIfAborted();
      if (!valid(s) || !s.active || !s.consent.has(id)) throw new Error('VOICE_ENDED');
    }
    try {
      check();
      s.openMic = true;
      if (!s.connection.rejoin({ channelId: s.room.id, selfMute: false, selfDeaf: false })) throw new Error('VOICE_CONNECT');
      const me = s.guild.members.me;
      for (let i = 0; i < 50 && (me.voice.selfMute || me.voice.selfDeaf); i++) {
        await wait(60, undefined, { signal });
      }
      check();
      if (me.voice.selfMute !== false || me.voice.selfDeaf !== false) throw new Error('VOICE_CONNECT');
      s.status = 'listening';
      await refresh(s);
      check();
      const audio = await io.capture(s.connection, id, signal);
      check();
      s.interrupt = interrupt;
      s.status = 'thinking';
      void refresh(s);
      const question = await providers.transcribe(audio, signal);
      check();
      const history = s.history.get(id) || [];
      const answer = await providers.answer(question, history, signal);
      check();
      const body = await providers.stream(answer, signal);
      check();
      await io.playStream(voice, s.connection, body, signal, check, {
        speakerId: id,
        onSpeech() {
          const member = s.guild.members.cache.get(id);
          if (member && !member.voice.mute && !member.voice.deaf) interrupt();
        },
      });
      check();
      s.history.set(id, [...history, { role: 'user', content: question }, { role: 'assistant', content: answer.text }].slice(-6));
      s.status = 'ready';
    } catch {
      if (!s.closed && interrupted) s.status = 'interrupted';
      else if (!s.closed) { s.status = 'failed'; logger('TURN_FAILED'); }
    } finally {
      s.interrupt = null;
      turnController.abort();
      silence(s);
      s.busy = false;
      s.speaker = null;
      if (s.turns >= MAX_TURNS || !daily.allows(home)) stop(s);
      else if (valid(s)) await refresh(s);
    }
  }

  async function button(i) {
    const reply = content => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: NO_PINGS });
    const s = live;
    const id = i.user.id;
    if (!s?.panel || i.guildId !== home || i.channelId !== s.room.id || i.message.id !== s.panel.id
        || i.user.bot || !s.ids.has(id) || !i.customId.startsWith(PREFIX + s.nonce + ':') || !valid(s)) return reply(EXPIRED);
    const action = i.customId.split(':')[2];
    if (i.customId !== PREFIX + s.nonce + ':' + action) return reply(EXPIRED);
    if (action === 'stop') { stop(s); return i.deferUpdate(); }
    if (action === 'cut-' + s.turns) {
      if (s.active && s.busy && s.speaker === id && s.interrupt?.()) return i.deferUpdate();
      return reply('Hanya pembicara pada giliran ini yang bisa memotong jawaban. Stop menutup seluruh sesi.');
    }
    if (action === 'agree' && !s.active) {
      if (s.consent.has(id)) return i.deferUpdate();
      s.consent.add(id);
      if (s.consent.size === s.ids.size) {
        s.active = true;
        s.status = 'ready';
        arm(s, SESSION_MS);
      }
      void refresh(s);
      return i.deferUpdate();
    }
    if (action !== 'talk-' + s.turns || !s.active || s.busy) return reply('Belum bisa bicara. Cek status panel di VC.');
    if (!daily.allows(home) || !chatQuota.allows(id)) return reply('Kuota hari ini sudah habis.');
    const speaker = s.guild.members.cache.get(id);
    if (!speaker || speaker.voice.mute || speaker.voice.deaf || !s.room.permissionsFor(speaker)?.has(P.Speak)) {
      return reply('Aktifkan mic dan periksa izin Speak di VC ini dulu.');
    }
    s.busy = true;
    try { await i.deferUpdate(); } catch { s.busy = false; return; }
    if (!valid(s)) return;
    if (speaker.voice.mute || speaker.voice.deaf || !s.room.permissionsFor(speaker)?.has(P.Speak)
        || !chatQuota.allows(id)) {
      s.busy = false;
      return;
    }
    s.speaker = id;
    s.turns++;
    daily.spend(home);
    chatQuota.spend(id);
    await turn(s, id);
  }

  function voiceState(oldState, newState) {
    const s = live;
    if (!s || newState.guild.id !== home) return;
    if (oldState.channelId !== newState.channelId && [oldState.channelId, newState.channelId].includes(s.room.id)) stop(s);
    else valid(s);
  }

  function reset(guildId, id) {
    if (guildId === home && live?.ids.has(id)) stop(live);
  }

  function removed(message) {
    if (live?.panel && message.id === live.panel.id) stop(live);
  }

  function recheck(resource) {
    if (live && resource.guild?.id === home) valid(live);
  }

  return { start, button, voiceState, reset, recheck, removed, cancel: () => stop(live) };
}

module.exports = { createVoiceSessions, PREFIX, SESSION_MS, CONSENT_MS };
