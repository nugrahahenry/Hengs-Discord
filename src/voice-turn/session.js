'use strict';

const { randomBytes } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');
const { ChannelType, MessageFlags, PermissionFlagsBits: P } = require('discord.js');
const { statKind } = require('../utils/server-stats');
const { doorType } = require('../voice-rooms/rules');
const { createCoachQuota } = require('../scrim/coach');
const media = require('./media');
const { watchStarts } = require('./hands-free');
const { occupants } = require('./roster');
const { createConversation } = require('./conversation');
const { voiceHistory } = require('../conversation-context');
const { watchSpeaker } = require('./stream');

const PREFIX = 'hengs-talk:';
const NO_PINGS = { parse: [] };
const MAX_TURNS = 6;
const CONSENT_MS = 120_000;
const SESSION_MS = 300_000;
const EXPIRED = 'Sesi ini sudah ditutup. Mulai lagi dengan /voice ngobrol.';
const STATUS = {
  waiting: 'Klik tombol persetujuan di bawah kalau kamu setuju. Balasan teks tidak dihitung. Belum ada suara yang diambil.',
  ready: 'Tekan Bicara lalu tunggu tanda 🎙. Hanya suara penekan tombol yang diproses.',
  listening: '🎙 Silakan bicara sekarang, maksimal 10 detik. Jeda 1 sampai 1,6 detik untuk selesai.',
  waitingMore: 'Aku tunggu lanjutannya. Tekan Bicara lagi kalau sudah siap.',
  quiet: 'Aku dengerin dulu. Tekan Bicara lalu bilang “sekarang jawab” untuk minta tanggapan.',
  acknowledged: 'Tekan Bicara kalau mau lanjut.',
  repeat: 'Aku sudah siap menjawab. Ceritanya belum ada atau sudah lewat. Tekan Bicara untuk mengulang intinya.',
  thinking: 'Pengambilan suara sudah berhenti. Pembicara bisa menekan Potong untuk membatalkan jawaban ini.',
  interrupted: 'Jawaban dipotong. Tekan Bicara lagi dan tunggu tanda 🎙 sebelum melanjutkan.',
  failed: 'Giliran gagal atau tidak terdengar jelas. Coba lagi dengan kalimat pendek.',
};
const AUTO_STATUS = {
  arming: 'Menyiapkan sesi. Tunggu tanda 🎙.',
  ready: '🎙 Siap. Mulai bicara satu per satu. Stop menutup sesi.',
  listening: '🎙 Satu pembicara sedang direkam. Tunggu sampai Hengs selesai.',
  waitingMore: '🎙 Aku tunggu lanjutannya. Silakan sambung kalimatmu.',
  quiet: '🎙 Aku dengerin dulu. Bilang “sekarang jawab” untuk minta tanggapan.',
  acknowledged: '🎙 Lanjut kalau sudah siap.',
  repeat: '🎙 Aku sudah siap menjawab. Ceritanya belum ada atau sudah lewat. Ulangi intinya ya.',
  interrupted: 'Jawaban dipotong. 🎙 Beri jeda lalu mulai bicara lagi.',
  failed: 'Giliran gagal atau suara terlalu singkat. 🎙 Beri jeda lalu coba lagi.',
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
  const { error, humans, bots } = occupants(guild, room);
  if (error || !bots.has(me.id) || !humans.size) return null;
  for (const id of humans) {
    const member = guild.members.cache.get(id);
    if (!member || !room.permissionsFor(member)?.has([P.ViewChannel, P.Connect])) return null;
  }
  return humans;
}

const statusText = s => (s.auto && AUTO_STATUS[s.status]) || STATUS[s.status];

function render(session) {
  if (session.closed) return { content: session.closedMessage || EXPIRED, components: [], allowedMentions: NO_PINGS };
  const button = (action, label, style, disabled = false) => ({
    type: 2, custom_id: PREFIX + session.nonce + ':' + action, label, style, disabled,
  });
  const auto = session.auto;
  const buttons = [];
  if (!session.active) buttons.push(auto ? button('autoagree', 'Setuju Hands-Free', 3) : button('agree', 'Saya setuju', 3));
  else if (!auto) buttons.push(button('talk-' + session.turns, '🎙 Bicara', 1, session.busy));
  if (session.interrupt) buttons.push(button('cut-' + session.turns, 'Potong', 2));
  buttons.push(button('stop', session.active ? 'Stop' : 'Tolak dan tutup', 4));
  return {
    content: [
      '**Ngobrol dengan Hengs** · ' + session.consent.size + '/' + session.ids.size + ' setuju · '
        + (session.active ? 'berakhir' : 'batas persetujuan') + ' <t:' + Math.floor(session.until / 1000) + ':R>',
      auto ? '**Hands-Free** · ' + auto.notice + ' Tanpa kata pemicu, obrolan biasa juga bisa terkirim. Semua peserta harus setuju.' : '',
      'Maksimal 5 menit, 6 giliran. ' + (auto ? 'Saat siap, aktivitas suara otomatis mengirim maksimal 10 detik audio' : 'Tombol Bicara mengirim maksimal 10 detik suaramu')
        + ' ke Groq untuk transkripsi dan jawaban. Gemini menerima teks jawaban dan arahan nada untuk dibacakan ke seluruh VC.',
      'Data yang sudah dikirim mengikuti kebijakan penyedia dan tidak bisa ditarik lewat Stop.',
      '“Dengerin dulu” menahan jawaban sampai kamu minta tanggapan. Transkripsi tetap aktif. Potongan cerita ditahan di memori sesi hingga 30 detik untuk disambung.',
      'Bicara lagi saat Hengs berpikir atau bersuara bisa memotong jawaban. Hanya tanda aktivitas suara Discord yang dipakai. '
        + (auto ? 'Tunggu tanda siap sebelum mulai lagi.' : 'Untuk merekam pertanyaan baru, tekan Bicara lagi.'),
      '1 sampai 5 orang, bicara bergantian. Jawaban terdengar oleh semua, termasuk bot lain. Riwayat tiap orang terpisah. Preferensi /hengs memory dipakai hanya dengan izin suara. Hindari data pribadi. Peserta berubah atau satu orang menekan Stop, sesi berakhir.',
      statusText(session),
    ].filter(Boolean).join('\n'),
    components: [{ type: 1, components: buttons }], allowedMentions: NO_PINGS,
  };
}

function createVoiceSessions({ home, voice, providers, chatQuota, handsFreePolicy, voicePreferences, now = Date.now, io = media,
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
      if (s.guild.members.me?.voice?.channelId === s.room.id && connection.joinConfig.channelId === s.room.id
          && connection.state.status === voice.VoiceConnectionStatus.Ready
          && connection.rejoin({ channelId: s.room.id, selfMute: true, selfDeaf: true })) return;
    } catch { logger('SILENCE_FAILED'); }
    connection.destroy();
  }

  function stop(s, reason) {
    if (!s || s.closed) return;
    s.closedMessage = reason;
    s.closed = true;
    if (live === s) live = null;
    clearTimeout(s.timer);
    s.connection.off('stateChange', s.stateChange);
    s.controller.abort();
    for (const flow of s.flows.values()) flow.clear();
    s.flows.clear();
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

  function matchesSession(s) {
    const current = roster(s.guild, s.room, s.connection, voice);
    const speaker = s.speaker && s.guild.members.cache.get(s.speaker);
    const time = now();
    return time >= s.started && time < s.until && current && current.size === s.ids.size
      && (!s.speaker || (speaker && s.room.permissionsFor(speaker)?.has(P.Speak)))
      && [...current].every(id => s.ids.has(id));
  }

  // Only for a participant asking in this session's voice chat. Reading a
  // status must never arm, refresh, consume or close a session.
  function guidance(guild, roomId, actor) {
    const s = live;
    if (!s?.panel || s.closed || s.guild !== guild || roomId !== s.room.id ||
        !s.ids.has(actor) || !matchesSession(s)) return null;
    if (!s.active) {
      if (s.consent.has(actor)) return 'Aku masih nunggu persetujuan peserta lain. Mic tetap mati sampai semua setuju.';
      const button = s.auto ? 'Setuju Hands-Free' : 'Saya setuju';
      return 'Mic masih mati. Baca panel di chat VC ini dan tekan **' + button + '** kalau kamu setuju. Semua peserta perlu setuju dulu.';
    }
    return (s.auto ? 'Hands-Free aktif. ' : 'Mode manual aktif. ') + statusText(s);
  }

  function valid(s) {
    if (live !== s || s.closed) return false;
    if (!matchesSession(s)) {
      stop(s);
      return false;
    }
    return true;
  }

  async function start(i, automatic = i.options?.getBoolean?.('handsfree') === true) {
    if (!home || i.guildId !== home || i.guild?.id !== home || i.user.bot || !providers) return 'Ngobrol suara belum aktif di sini.';
    if (automatic && !handsFreePolicy) return 'Hands-Free belum aktif. Buka sesi manual tanpa opsi handsfree.';
    if (live && valid(live)) {
      if (!live.ids.has(i.user.id)) return 'Aku lagi di sesi VC lain.';
      if (!live.active) return 'Buka chat VC. Tunggu semua peserta menekan ' + (live.auto ? 'Setuju Hands-Free.' : 'Saya setuju.');
      return live.auto ? 'Hands-Free aktif. Tunggu tanda 🎙 di chat VC.' : 'Sesi manual aktif. Tekan Bicara di chat VC untuk membuka mic.';
    }
    const room = i.guild.members.cache.get(i.user.id)?.voice?.channel;
    if (room) {
      const people = occupants(i.guild, room);
      if (people.error) return people.error;
    }
    const connection = voice.getVoiceConnection(home);
    const ids = roster(i.guild, room, connection, voice);
    if (!ids?.has(i.user.id) || !connection.joinConfig.selfDeaf || !connection.joinConfig.selfMute
        || !i.guild.members.me.voice.selfDeaf || !i.guild.members.me.voice.selfMute || connection.receiver.subscriptions.size) {
      if (i.guild.members.me?.voice?.serverMute || i.guild.members.me?.voice?.serverDeaf) {
        return 'Aku dibisukan atau ditulikan oleh server. Minta moderator membukanya dulu.';
      }
      return 'Masuk VC biasa dengan 1 sampai 5 orang, lalu pakai /voice join. Pastikan aku bisa bicara dan menulis di chat VC.';
    }
    if (automatic && !connection.receiver.speaking?.users) return 'Aktivitas suara belum tersedia. Coba sesi manual.';
    if (!openings.allows(i.user.id) || !daily.allows(home)) return 'Batas sesi suara hari ini sudah tercapai.';
    openings.spend(i.user.id);
    const s = live = { guild: i.guild, room, connection, ids, consent: new Set(), nonce: randomBytes(12).toString('hex'),
      auto: automatic ? handsFreePolicy : null, opener: i.user.id,
      active: false, closed: false, busy: false, turns: 0, status: 'waiting', history: new Map(),
      flows: new Map([...ids].map(speaker => [speaker, createConversation({ speaker, now })])),
      controller: new AbortController(), pending: Promise.resolve() };
    s.stateChange = (_, state) => { if (state.status !== voice.VoiceConnectionStatus.Ready) stop(s); };
    connection.on('stateChange', s.stateChange);
    arm(s, CONSENT_MS);
    try {
      s.panel = await room.send(render(s));
      if (!valid(s)) { await refresh(s); return EXPIRED; }
      const invite = ids.size === 1 ? 'Tinggal kamu tekan ' : 'Kalian ' + ids.size + ' orang perlu tekan ';
      return 'Panelnya udah di chat VC. ' + invite + (s.auto ? '**Setuju Hands-Free**.' : '**Saya setuju**.')
        + ' Waktunya 2 menit. ' + (s.auto ? 'Tunggu tanda 🎙, lalu mulai bicara bergantian.' : 'Setelah semua setuju, tekan **Bicara** dan tunggu tanda 🎙.');
    } catch {
      stop(s);
      return 'Panel belum terkirim. Cek izin chat Hengs di VC.';
    }
  }

  async function connect(s, signal) {
    s.openMic = true;
    if (!s.connection.rejoin({ channelId: s.room.id, selfMute: false, selfDeaf: false })) throw Error('VOICE_CONNECT');
    const me = s.guild.members.me;
    for (let i = 0; i < 50 && (me.voice.selfMute || me.voice.selfDeaf); i++) {
      await wait(60, undefined, { signal });
    }
    signal.throwIfAborted();
    if (me.voice.selfMute !== false || me.voice.selfDeaf !== false) throw Error('VOICE_CONNECT');
  }

  function canSpeak(s, id) {
    const member = s.guild.members.cache.get(id);
    return member?.voice?.channelId === s.room.id && !member.voice.mute && !member.voice.deaf
      && s.room.permissionsFor(member)?.has(P.Speak);
  }

  function begin(s, id) {
    s.busy = true;
    s.speaker = id;
    s.turns++;
    daily.spend(home);
    chatQuota.spend(id);
    return turn(s, id);
  }

  async function armAutomatic(s) {
    const signal = s.controller.signal;
    try {
      await refresh(s);
      if (!valid(s)) return;
      await connect(s, signal);
      if (!valid(s)) return;
      s.status = 'ready';
      await refresh(s);
      if (!valid(s)) return;
      watchStarts({
        connection: s.connection, signal,
        ignore: id => s.guild.voiceStates.cache.get(id)?.member?.user?.bot === true,
        eligible(id) {
          if (s.busy || !valid(s) || !s.active || !s.consent.has(id) || s.consent.size !== s.ids.size) return false;
          if (s.turns >= MAX_TURNS || !daily.allows(home) || s.connection.receiver.subscriptions.size) {
            stop(s);
            return false;
          }
          return s.auto.allows(s.opener, id) && canSpeak(s, id) && chatQuota.allows(id);
        },
        begin: id => begin(s, id),
        fail() { logger('ACTIVITY_FAILED'); stop(s); },
      });
    } catch {
      if (!s.closed) {
        logger('ACTIVITY_FAILED');
        stop(s, 'Mic atau pendengaran Hengs belum siap. Cek izin VC, lalu coba /voice leave dan /voice join lagi.');
      }
    }
  }

  async function turn(s, id) {
    const turnController = new AbortController();
    const signal = AbortSignal.any([s.controller.signal, turnController.signal, AbortSignal.timeout(65_000)]);
    let interrupted = false;
    let unwatch;
    function disarm() {
      unwatch?.();
      unwatch = undefined;
      signal.removeEventListener('abort', disarm);
    }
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
      if (!s.auto) await connect(s, signal);
      s.status = 'listening';
      if (s.auto) void refresh(s);
      else await refresh(s);
      check();
      const audio = await io.capture(s.connection, id, signal);
      check();
      s.interrupt = interrupt;
      s.status = 'thinking';
      void refresh(s);
      const control = {
        speakerId: id,
        onPlaying: disarm,
        onSpeech() {
          if (canSpeak(s, id)) interrupt();
        },
      };
      // Yield while waiting on STT, chat or buffered speech. No second subscription.
      unwatch = watchSpeaker(s.connection.receiver.speaking, control, () => stop(s));
      signal.addEventListener('abort', disarm, { once: true });
      const text = await providers.transcribe(audio, signal);
      check();
      const decision = s.flows.get(id).decide(id, text);
      if (decision.status !== 'answer') {
        s.status = decision.status;
        return;
      }
      const { question } = decision;
      const history = s.history.get(id) || [];
      const profile = voicePreferences?.(s.guild.id, id);
      const answer = await providers.answer(question, history, signal, profile?.voice === true ? profile : undefined,
        { afterListening: decision.afterListening });
      check();
      const body = await providers.stream(answer, signal);
      check();
      await io.playStream(voice, s.connection, body, signal, check, control);
      check();
      s.history.set(id, voiceHistory(history, decision.historyText, answer.text));
      s.status = 'ready';
    } catch {
      if (!s.closed && interrupted) s.status = 'interrupted';
      else if (!s.closed) { s.status = 'failed'; logger('TURN_FAILED'); }
    } finally {
      disarm();
      s.interrupt = null;
      turnController.abort();
      if (!s.auto) silence(s);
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
    if (action === (s.auto ? 'autoagree' : 'agree') && !s.active) {
      try { await i.deferUpdate(); } catch { return; }
      if (!valid(s) || s.active || s.consent.has(id)) return;
      s.consent.add(id);
      if (s.consent.size === s.ids.size) {
        s.active = true;
        s.status = s.auto ? 'arming' : 'ready';
        arm(s, SESSION_MS);
        if (s.auto) return armAutomatic(s);
      }
      return refresh(s);
    }
    if (s.auto || action !== 'talk-' + s.turns || !s.active || s.busy) return reply('Belum bisa bicara. Cek status panel di VC.');
    if (!daily.allows(home) || !chatQuota.allows(id)) return reply('Kuota hari ini sudah habis.');
    if (!canSpeak(s, id)) {
      return reply('Aktifkan mic dan periksa izin Speak di VC ini dulu.');
    }
    s.busy = true;
    try { await i.deferUpdate(); } catch { s.busy = false; return; }
    if (!valid(s)) return;
    if (!canSpeak(s, id) || !chatQuota.allows(id)) {
      s.busy = false;
      return;
    }
    await begin(s, id);
  }

  function voiceState(oldState, newState) {
    const s = live;
    if (!s || newState.guild.id !== home) return;
    if (oldState.channelId !== newState.channelId && [oldState.channelId, newState.channelId].includes(s.room.id)
        && newState.member?.user?.bot !== true) {
      stop(s, 'Peserta VC berubah. Sesi ditutup. Mulai lagi dengan /voice ngobrol agar semua bisa setuju ulang.');
    } else valid(s);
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

  return { start, guidance, button, voiceState, reset, recheck, removed, cancel: () => stop(live) };
}

module.exports = { createVoiceSessions, PREFIX, SESSION_MS, CONSENT_MS };
