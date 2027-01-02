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
const { spokenContent } = require('./audience');
const { voiceHistory } = require('../conversation-context');
const { watchSpeaker } = require('./stream');

const PREFIX = 'hengs-talk:';
const NO_PINGS = { parse: [] };
const MAX_TURNS = 6;
const CONSENT_MS = 120_000;
const SESSION_MS = 300_000;
const FOLLOW_UP_MS = 30_000;
const EXPIRED = 'Sesi ini sudah ditutup. Mulai lagi dengan /voice ngobrol.';
const STATUS = {
  localSpeech: 'Puck lagi dibatasi. Aku pakai suara lokal untuk jawaban ini. Kamu tetap bisa menekan Potong.',
  ready: 'Tekan Bicara, tunggu tulisan “Silakan bicara”, lalu mulai. Hanya mic penekan tombol yang diproses.',
  listening: '🎙 Silakan bicara sekarang, maksimal 10 detik. Jeda 1 sampai 1,6 detik untuk selesai.',
  waitingMore: 'Aku tunggu lanjutannya. Tekan Bicara lagi kalau sudah siap.',
  quiet: 'Aku dengerin dulu. Tekan Bicara lalu bilang “sekarang jawab” untuk minta tanggapan.',
  acknowledged: 'Tekan Bicara kalau mau lanjut.',
  repeat: 'Aku sudah siap menjawab. Ceritanya belum ada atau sudah lewat. Tekan Bicara untuk mengulang intinya.',
  thinking: 'Pengambilan suara sudah berhenti. Pembicara bisa menekan Potong untuk membatalkan jawaban ini.',
  interrupted: 'Jawaban dipotong. Tekan Bicara lagi dan tunggu tanda 🎙 sebelum melanjutkan.',
};
const AUTO_STATUS = {
  arming: 'Menyiapkan sesi. Tunggu tanda 🎙.',
  ready: '🎙 Siap. Mulai bicara satu per satu. Stop menutup sesi.',
  listening: '🎙 Satu pembicara sedang direkam. Tunggu sampai Hengs selesai.',
  waitingMore: '🎙 Aku tunggu lanjutannya. Silakan sambung kalimatmu.',
  quiet: '🎙 Aku dengerin dulu. Bilang “sekarang jawab” untuk minta tanggapan.',
  acknowledged: '🎙 Lanjut kalau sudah siap.',
  standby: '🎙 Aku diam dulu. Panggil “Hengs” kalau mau aku jawab.',
  repeat: '🎙 Aku sudah siap menjawab. Ceritanya belum ada atau sudah lewat. Ulangi intinya ya.',
  interrupted: 'Jawaban dipotong. 🎙 Beri jeda lalu mulai bicara lagi.',
};

// Only controlled stages reach the panel and logs. Never interpolate an error or transcript.
const FAILURES = Object.freeze({
  CONNECT: 'Aku belum bisa membuka audio VC. Cek izin mic dan sambungan Discord.',
  CAPTURE: 'Aliran audio dari Discord terputus. Cek koneksi VC.',
  NO_AUDIO: 'Belum ada suara masuk dari mic. Cek mute dan input Discord.',
  TOO_SHORT: 'Suara yang masuk terlalu singkat. Coba satu kalimat utuh.',
  STT: 'Audio masuk, tapi belum bisa kutranskripsikan. Coba kalimat pendek tanpa data pribadi.',
  ANSWER: 'Transkripsi selesai, tapi aku belum bisa menyiapkan jawaban.',
  TTS: 'Jawabanku sudah siap, tapi suara Hengs gagal dibuat.',
  TTS_LIMIT: 'Layanan suara sedang membatasi permintaan. Coba lagi nanti.',
  LOCAL_TTS: 'Suara cadangan juga belum siap.',
  PLAYBACK: 'Suara balasan gagal diproses atau diputar ke VC. Cek sambungan dan izin Speak.',
});

function failureStage(stage, error) {
  if (stage === 'PLAYBACK' && error?.message === 'VOICE_LOCAL_TTS_FAILED') return 'LOCAL_TTS';
  if (stage === 'CAPTURE' && error?.message === 'VOICE_NO_AUDIO') return 'NO_AUDIO';
  if (stage === 'CAPTURE' && error?.message === 'VOICE_TOO_SHORT') return 'TOO_SHORT';
  if (stage === 'TTS' && error?.message === 'VOICE_TTS_LIMIT') return 'TTS_LIMIT';
  return stage;
}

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

function statusText(s) {
  if (s.solo && s.auto && s.status === 'ready') return '🎙 Siap. Langsung bicara, lalu beri jeda saat selesai.';
  if (s.auto && s.ids.size > 1 && s.status === 'ready') return '🎙 Siap. Panggil “Hengs” atau tanya langsung, satu per satu.';
  if (s.solo && s.auto && s.status === 'listening') return '🎙 Aku mendengarkan mic pemanggil, maksimal 10 detik.';
  if (Object.hasOwn(FAILURES, s.status)) {
    return FAILURES[s.status] + (s.auto ? ' 🎙 Siap lagi.' : ' Tekan Bicara untuk mencoba lagi.');
  }
  return (s.auto && AUTO_STATUS[s.status]) || STATUS[s.status];
}

const required = s => s.solo ? 1 : s.ids.size;
const eligible = (s, id) => s.ids.has(id) && (!s.solo || id === s.opener);
const agreed = (s, id) => eligible(s, id) && s.consent.has(id) && s.consent.size === required(s);
const consentAction = s => s.solo ? 'soloagree' : s.auto ? 'autoagree' : 'agree';
const consentLabel = s => s.solo ? 'Setuju' : s.auto ? 'Setuju Hands-Free' : 'Saya setuju';
const mode = s => s.solo ? (s.auto ? 'Cuma aku · Hands-Free' : 'Cuma aku') : s.auto ? 'Hands-Free' : 'Grup manual';

function hasActivity(connection) {
  const speaking = connection.receiver.speaking;
  return Boolean(speaking?.users?.has && speaking.users.keys && speaking.on && speaking.off);
}

function instructions(s) {
  if (s.solo && s.offerAuto) return 'Hanya mic pemanggil. Suara sekitar bisa ikut masuk.\n'
    + '**Setuju** untuk tombol Bicara, atau **Setuju Hands-Free** untuk kirim suara otomatis tanpa kata pemicu.';
  if (s.solo) return 'Hanya pemanggil yang klik **Setuju**, lalu **Bicara** tiap giliran. Pakai headset agar suara sekitar tidak ikut tertangkap.';
  return (s.auto ? 'Tanpa kata pemicu. ' + s.auto.notice : 'Setelah semua setuju, tekan **Bicara** saat giliranmu.')
    + '\nSemua klik **' + consentLabel(s) + '** atau pemanggil pilih **Cuma aku**.';
}

function details(s) {
  const soloNotice = s.solo && (s.auto || (!s.active && s.offerAuto))
    ? 'Hanya mic pemanggil. Dengan Setuju Hands-Free, percakapan biasa bisa terkirim otomatis tanpa kata pemicu.'
    : 'Hanya mic pemanggil diproses setelah menekan Bicara. Peserta lain tetap bisa menutup sesi.';
  return [
    '**' + mode(s) + ' · maksimal 5 menit, 6 giliran**',
    s.solo ? soloNotice
      : s.auto ? s.auto.notice + ' Tanpa kata pemicu, percakapan biasa juga bisa terkirim. Semua peserta perlu setuju.'
        : 'Semua peserta perlu setuju. Hanya mic penekan Bicara yang diproses saat gilirannya.',
    'Groq menerima hingga 10 detik audio tiap giliran untuk transkripsi dan jawaban. Gemini menerima teks jawaban dan arahan nada. Seluruh VC mendengar jawaban, termasuk bot lain.'
      + (s.hasLocal ? ' Saat Gemini membatasi permintaan, Hengs membacakan jawaban di server sendiri. Suaranya bisa berubah.' : ''),
    'Gunakan headset. Suara sekitar bisa tertangkap oleh mic yang aktif. Hindari data pribadi.',
    '“Dengerin dulu” menahan jawaban, transkripsi tetap aktif. Cerita bisa disambung hingga 30 detik. Riwayat terpisah per pembicara. Preferensi /hengs memory hanya dipakai dengan izin suara.',
    ...(s.auto || (s.solo && s.offerAuto) ? ['Hands-Free menilai obrolan setelah transkripsi. Kalau aku diam, giliran tetap dihitung. Panggil “Hengs” agar jelas.'] : []),
    'Tanda aktivitas suara Discord dari pembicara yang sama bisa memotong balasan. ' +
      (s.auto || (s.solo && !s.active && s.offerAuto) ? 'Tunggu tanda 🎙 untuk lanjut.' : 'Tekan Bicara lagi untuk giliran berikutnya.'),
    'Sesi berakhir saat peserta berubah atau siapa pun menekan Stop. Data yang sudah terkirim mengikuti kebijakan penyedia dan tidak bisa ditarik.',
  ].join('\n');
}

function render(s) {
  if (s.closed) return { content: s.closedMessage || EXPIRED, components: [], allowedMentions: NO_PINGS };
  const button = (action, label, style, disabled = false) => ({
    type: 2, custom_id: PREFIX + s.nonce + ':' + action, label, style, disabled,
  });
  const buttons = [];
  if (!s.active) {
    buttons.push(button(consentAction(s), consentLabel(s), 3));
    if (!s.solo) buttons.push(button('solo', 'Cuma aku', 1));
    else if (s.offerAuto) buttons.push(button('soloautoagree', 'Setuju Hands-Free', 1));
  } else if (!s.auto) buttons.push(button('talk-' + s.turns, '🎙 Bicara', 1, s.busy));
  if (s.interrupt) buttons.push(button('cut-' + s.turns, 'Potong', 2));
  buttons.push(button('detail', 'Detail', 2), button('stop', s.active ? 'Stop' : 'Tolak dan tutup', 4));
  const progress = s.active ? s.turns + '/' + MAX_TURNS + ' giliran' : s.consent.size + '/' + required(s) + ' setuju';
  return {
    content: [
      '🎧 **' + mode(s) + '** · ' + progress + ' · ' + (s.active ? 'selesai' : 'batas') + ' <t:' + Math.floor(s.until / 1000) + ':R>',
      s.active ? statusText(s) : instructions(s),
      s.active && s.status === 'ready' && s.lastLocal ? 'Balasan terakhir memakai suara lokal.' : '',
      s.active ? (s.solo ? 'Hanya mic pemanggil diproses. Semua bisa dengar dan menekan Stop.' : '')
        : 'Audio ≤10 detik ke Groq · teks jawaban ke Gemini' + (s.hasLocal ? ' atau suara lokal' : '') + ' · seluruh VC bisa dengar.',
    ].filter(Boolean).join('\n'),
    components: [{ type: 1, components: buttons }], allowedMentions: NO_PINGS,
  };
}

function createVoiceSessions({ home, voice, providers, localSpeech, chatQuota, handsFreePolicy, voicePreferences, now = Date.now, io = media,
  logger = code => console.warn('[voice-turn] ' + code) }) {
  const daily = createCoachQuota({ limit: 12, now });
  const openings = createCoachQuota({ limit: 5, now });
  let live;
  let speechPausedUntil = 0;
  let localFailed = false;

  function pauseNotice() {
    return (localFailed ? FAILURES.LOCAL_TTS + ' ' : '') + 'Gemini sedang membatasi suara. Sesi ditutup. Coba lagi <t:' +
      Math.ceil(speechPausedUntil / 1000) + ':R> dengan /voice ngobrol. Tidak ada percobaan otomatis.';
  }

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
    } catch { /* Fall through to a fail-closed disconnect. */ }
    logger('SILENCE_FAILED');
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
    localSpeech?.close();
    for (const flow of s.flows.values()) flow.clear();
    s.flows.clear();
    s.history.clear();
    s.lastReply = null;
    silence(s);
    void refresh(s);
  }

  function arm(s, ms) {
    clearTimeout(s.timer);
    s.started = now();
    s.until = s.started + ms;
    s.timer = setTimeout(() => stop(s, s.active
      ? 'Batas 5 menit tercapai. Sesi suara ditutup. Mulai lagi dengan /voice ngobrol.'
      : 'Waktu persetujuan 2 menit habis. Mulai lagi dengan /voice ngobrol.'), ms);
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
    if (s.solo) {
      if (actor !== s.opener) return 'Cuma mic pemanggil yang diproses. Kamu tetap bisa dengar jawaban dan menutup sesi.';
      return s.active ? statusText(s) : instructions(s);
    }
    if (!s.active) {
      if (s.consent.has(actor)) return 'Aku masih nunggu persetujuan peserta lain. Mic tetap mati sampai semua setuju.';
      return 'Mic masih mati. Klik **' + consentLabel(s) + '** kalau setuju ngobrol bareng.'
        + (actor === s.opener ? ' Kalau cuma kamu yang mau bicara, pilih **Cuma aku**.' : '');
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
    if (now() < speechPausedUntil && (!localSpeech || localFailed)) return pauseNotice();
    if (automatic && !handsFreePolicy) return 'Hands-Free belum aktif. Buka sesi manual tanpa opsi handsfree.';
    if (live && valid(live)) {
      if (!live.ids.has(i.user.id)) return 'Aku lagi di sesi VC lain.';
      if (live.solo || !live.active) return guidance(i.guild, live.room.id, i.user.id) || EXPIRED;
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
    if (automatic && !hasActivity(connection)) return 'Aktivitas suara belum tersedia. Coba sesi manual.';
    if (!openings.allows(i.user.id) || !daily.allows(home)) return 'Batas sesi suara hari ini sudah tercapai.';
    openings.spend(i.user.id);
    const s = live = { guild: i.guild, room, connection, ids, consent: new Set(), nonce: randomBytes(12).toString('hex'),
      auto: automatic ? handsFreePolicy : null, opener: i.user.id, solo: false,
      hasLocal: Boolean(localSpeech),
      active: false, closed: false, busy: false, turns: 0, status: 'waiting', history: new Map(),
      flows: new Map([...ids].map(speaker => [speaker, createConversation({ speaker, now })])),
      lastReply: null,
      controller: new AbortController(), pending: Promise.resolve() };
    s.stateChange = (_, state) => { if (state.status !== voice.VoiceConnectionStatus.Ready) stop(s); };
    connection.on('stateChange', s.stateChange);
    arm(s, CONSENT_MS);
    try {
      s.panel = await room.send(render(s));
      if (!valid(s)) { await refresh(s); return EXPIRED; }
      return 'Panel di chat VC terbuka 2 menit. Untuk grup, semua klik **' + consentLabel(s)
        + '**. Untuk mic sendiri, pilih **Cuma aku** dulu, lalu pilih manual atau Hands-Free jika tersedia.';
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
        // A bystander's activity cannot start, block or interrupt a solo turn.
        ignore: id => s.solo ? id !== s.opener : s.guild.voiceStates.cache.get(id)?.member?.user?.bot === true,
        eligible(id) {
          if (s.busy || !valid(s) || !s.active || !agreed(s, id)) return false;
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

  function prepareLocal(s) {
    if (!localSpeech?.prepare) return;
    const signal = s.controller.signal;
    const cooldown = Math.max(0, speechPausedUntil - now());
    // Warmup gets only session lifetime and remaining cooldown. Never wait
    // for it before capturing the speaker or requesting the primary voice.
    void Promise.resolve().then(() => {
      if (!signal.aborted) return localSpeech.prepare(signal, cooldown);
    }).catch(() => { if (!signal.aborted) logger('LOCAL_TTS_PREPARE_FAILED'); });
  }

  async function turn(s, id) {
    // A different speaker, silence, interruption or failure closes this window.
    const group = Boolean(s.auto && !s.solo && s.ids.size > 1);
    const age = s.lastReply?.id === id ? now() - s.lastReply.at : Infinity;
    const audience = { automatic: Boolean(s.auto), group, others: s.ids.size > 1,
      continuing: age >= 0 && age < FOLLOW_UP_MS };
    s.lastReply = null;
    const turnController = new AbortController();
    const signal = AbortSignal.any([s.controller.signal, turnController.signal, AbortSignal.timeout(65_000)]);
    let interrupted = false;
    let stage = 'CONNECT';
    let unwatch;
    function disarm() {
      unwatch?.();
      unwatch = undefined;
      signal.removeEventListener('abort', disarm);
    }
    function interrupt() {
      if (signal.aborted || s.interrupt !== interrupt || s.speaker !== id || !agreed(s, id) || !valid(s)) return false;
      interrupted = true;
      turnController.abort();
      return true;
    }
    function check() {
      signal.throwIfAborted();
      if (!valid(s) || !s.active || !agreed(s, id)) throw new Error('VOICE_ENDED');
    }
    try {
      check();
      if (!s.auto) await connect(s, signal);
      s.status = 'listening';
      if (s.auto) void refresh(s);
      else await refresh(s);
      check();
      stage = 'CAPTURE';
      prepareLocal(s);
      const audio = await io.capture(s.connection, id, signal);
      check();
      stage = 'STT';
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
      stage = 'ANSWER';
      const decision = s.flows.get(id).decide(id, text, audience);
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
      stage = 'TTS';
      // Only a refusal before Gemini returns a stream is safe to replace.
      // Playback errors can occur after audible speech and must never trigger a replay.
      let body;
      let useLocal = now() < speechPausedUntil;
      if (!useLocal) {
        try {
          body = await providers.stream(answer, signal);
        } catch (error) {
          check();
          if (error?.message !== 'VOICE_TTS_LIMIT') throw error;
          const delay = error.retryAfterMs;
          speechPausedUntil = now() + (Number.isSafeInteger(delay) && delay > 0 && delay <= 86_400_000 ? delay : 60_000);
          localFailed = false;
          if (!localSpeech) throw error;
          logger('TTS_LIMIT_LOCAL');
          useLocal = true;
        }
      }
      if (useLocal) {
        check();
        stage = 'LOCAL_TTS';
        s.status = 'localSpeech';
        void refresh(s);
        body = await localSpeech.speak(answer.text, signal, answer.delivery);
      }
      check();
      stage = 'PLAYBACK';
      await io.playStream(voice, s.connection, body, signal, check, control);
      check();
      s.lastLocal = useLocal;
      if (useLocal) logger('TURN_LOCAL_TTS_PLAYED');
      s.history.set(id, voiceHistory(history, spokenContent(decision.historyText), answer.text));
      if (group) s.lastReply = { id, at: now() };
      s.status = 'ready';
    } catch (error) {
      if (!s.closed && interrupted) s.status = 'interrupted';
      else if (!s.closed) {
        s.status = failureStage(stage, error);
        logger('TURN_' + s.status + '_FAILED');
        if (s.status === 'TTS_LIMIT' || s.status === 'LOCAL_TTS') {
          localFailed = s.status === 'LOCAL_TTS';
          stop(s, pauseNotice());
        }
      }
    } finally {
      disarm();
      s.interrupt = null;
      turnController.abort();
      if (!s.auto) silence(s);
      s.busy = false;
      s.speaker = null;
      if (s.turns >= MAX_TURNS || !daily.allows(home)) {
        const limit = daily.allows(home) ? 'Batas 6 giliran tercapai. Mulai lagi dengan /voice ngobrol.'
          : 'Batas giliran suara server hari ini tercapai.';
        stop(s, (Object.hasOwn(FAILURES, s.status) ? FAILURES[s.status] + ' ' : '') + limit);
      } else if (valid(s)) await refresh(s);
    }
  }

  async function button(i) {
    const reply = content => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: NO_PINGS });
    const s = live;
    const id = i.user.id;
    if (!s?.panel || i.guildId !== home || i.channelId !== s.room.id || i.message?.id !== s.panel.id
        || i.user.bot || !s.ids.has(id) || typeof i.customId !== 'string' || !valid(s)) return reply(EXPIRED);
    // A veto already in flight must still close this exact panel after a mode switch.
    if (i.customId === s.previousStop) { stop(s); return i.deferUpdate(); }
    const nonce = s.nonce;
    const action = i.customId.split(':')[2];
    if (i.customId !== PREFIX + nonce + ':' + action) return reply(EXPIRED);
    if (action === 'stop') { stop(s); return i.deferUpdate(); }
    if (action === 'detail') return reply(details(s));
    if (s.switching) return reply('Panel sedang berganti. Tunggu sebentar ya.');
    if (action === 'solo') {
      if (s.active || s.solo || id !== s.opener) return reply('Hanya pemanggil bisa memilih Cuma aku sebelum sesi mulai.');
      // Seal the group view before yielding. Keep the whole roster for Stop
      // and invalidation, but do not reuse any consent, even the opener's.
      s.switching = true;
      s.previousStop = PREFIX + nonce + ':stop';
      s.nonce = randomBytes(12).toString('hex');
      s.solo = true;
      s.auto = null;
      s.offerAuto = Boolean(handsFreePolicy && hasActivity(s.connection));
      s.consent.clear();
      for (const [actor, flow] of s.flows) {
        if (actor !== s.opener) { flow.clear(); s.flows.delete(actor); }
      }
      try { await i.deferUpdate(); } catch { stop(s); return; }
      if (!valid(s)) return;
      await refresh(s);
      s.switching = false;
      return;
    }
    if (!eligible(s, id)) return reply('Cuma pemanggil yang bisa bicara di sesi ini. Kamu tetap bisa menekan Stop.');
    if (action === 'cut-' + s.turns) {
      if (s.active && s.busy && s.speaker === id && s.interrupt?.()) return i.deferUpdate();
      return reply('Hanya pembicara pada giliran ini yang bisa memotong jawaban. Stop menutup seluruh sesi.');
    }
    const soloAuto = s.solo && s.offerAuto && action === 'soloautoagree';
    if ((action === consentAction(s) || soloAuto) && !s.active) {
      try { await i.deferUpdate(); } catch { return; }
      if (!valid(s) || s.nonce !== nonce || s.active || s.consent.has(id) || !eligible(s, id)) return;
      if (soloAuto) {
        if (!hasActivity(s.connection)) return stop(s, 'Aktivitas suara belum tersedia. Coba sesi manual.');
        s.auto = handsFreePolicy;
      }
      s.consent.add(id);
      if (s.consent.size === required(s)) {
        s.active = true;
        s.status = s.auto ? 'arming' : 'ready';
        arm(s, SESSION_MS);
        prepareLocal(s);
        if (s.auto) return armAutomatic(s);
      }
      return refresh(s);
    }
    if (s.auto || action !== 'talk-' + s.turns || !s.active || s.busy || !agreed(s, id)) return reply('Belum bisa bicara. Cek status panel di VC.');
    if (!daily.allows(home) || !chatQuota.allows(id)) return reply('Kuota hari ini sudah habis.');
    if (!canSpeak(s, id)) {
      return reply('Aktifkan mic dan periksa izin Speak di VC ini dulu.');
    }
    s.busy = true;
    try { await i.deferUpdate(); } catch { s.busy = false; return; }
    if (!valid(s)) return;
    if (!agreed(s, id) || !canSpeak(s, id) || !chatQuota.allows(id) || !daily.allows(home)) {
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
      stop(s, 'Peserta VC berubah. Sesi ditutup. Mulai lagi dengan /voice ngobrol untuk persetujuan baru.');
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
