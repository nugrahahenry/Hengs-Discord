'use strict';

const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
const { slugOf } = require('./guilds/channel-style');
const { turnKind } = require('./conversation-context');
const { MAX_PROMPT_LENGTH, resolvePrompt } = require('./prompt-assistant');
const { parseMemoryIntent } = require('./selective-memory');
const { guideFor, greetingKind, greetingFor, sharedClarification } = require('./chat-mode');
const { startTypingIndicator } = require('./assistant-ux');
const { hasVoiceDestination } = require('./voice-turn/request');

const QUIET_MS = 2500;
const MAX_MS = 8000;
const MAX_PARTS = 5;
const MAX_PENDING = 128;
const sensitive = /\b(?:otp|password|passcode|sandi|token|secret|pin|api[ -]?key|rekening|kredensial)\b|https?:|www\.|discord\.gg|(?:\d[ .-]*){7}/i;
const cancel = /^(?:eh[ ,!]+)?(?:batal(?:in)?|cancel|(?:ga|gak|nggak|ngga|gk|tidak) ?(?:jadi|usah|perlu)|lupakan|(?:jangan|jgn)(?=$|[!.]| (?:dulu|jadi|masuk|join|lanjut|dibalas|dijawab|ngobrol|keluar)\b))\b/i;
const urgent = /^(?:stop|berhenti|keluar|kluar|leave|disconnect|cabut|tolak|reset)\b/i;

// Only examine a plain message while this author has an addressed turn open.
// Positive evidence is required. Time proximity alone never grants AI access.
const aside = /\b(?:otw|afk|brb|dm|pm|japri|pc|wkwk\w*|gaskeun|mabar yuk|ayo mabar|yuk mabar|kalian|jemput|nyusul|jalan dulu|lu di mana|lu dimana|lu jadi|lu udah|lu ikut|lo ikut|gue duluan|gw duluan)\b/i;
const address = /^(?:(?:eh|oi|woi|weh|hey|halo|hai)[ ,!]+)?(?:bro|bang|cuy|gan|sis|kak|guys?|ges|gaes|kawan|teman|rek|min)\b|[, ](?:bro|bang|cuy|guys?|ges|gaes|kak)[?!.]*$/i;
const peer = /^(?:[a-z]+, (?:jadi|lu|lo|kamu|gue|gw)|sama siapa|oke\b|yuk\b|invite\b)|\b(?:balik lobby|ke lobby|ikut (?:ga|gak|nggak)|(?:jadi|udah|sudah) (?:ketemu|main|makan|masuk|sampai|sampe|datang)|duluan ya)\b/;
const request = /^(?:tolong|bantu\w*|jelasin|jelaskan|apa itu|bagaimana|gimana|kenapa|bisa bantu|(?:gw|gue|gua|aku|saya) (?:mau|pengen|ingin|butuh)|join|masuk|temenin|sini|ngobrol|vc|voice)\b/;
const unfinished = /\b(?:mau|ingin|pengen|butuh|bantu\w*|tolong|bikin\w*|buat\w*|jelasin|jelaskan|bahas|apa itu|cara|tentang|soal|kenapa|gimana|bagaimana|antara|bandingin|bedanya|perbedaan|sama|dengan|dan|atau|karena|tapi|biar|kalau|yang|untuk|ke|di|seperti|contoh|join|masuk|sini|vc)\s*[,.:…-]*$/;
const qualifier = /^(?:sama|dan|atau|dengan|biar|karena|soalnya|tapi|maksud\w*|yang|pake|pakai|tanpa|terutama|misal\w*|secara|khusus|untuk|soal|contoh\w*|dibanding\w*|versi|dalam bahasa|buat (?:pemula|anak|belajar|tugas)|jangan (?:terlalu|pakai|pake|panjang|singkat)|singkat aja|ringkas aja|cukup|tambah\w*|sekalian|sambil)\b/;
const voicePart = /^(?:(?:gw|gue|gua|aku|saya|kita|lu|lo|yuk|mau|ingin|pengen|buat|sambil|sekalian|ke|di|sini|ayo|coba|tolong) )*(?:ngobrol|unmute|buka mic|bicara|ngomong|join|masuk|voice|vc|dc|temenin)\b/;

// A pause is a prediction, not evidence that the next message is addressed to us.
// Leave the old cancellation window intact for voice requests and open clauses.
function quietFor(parts) {
  const last = parts.at(-1).text.toLowerCase().replace(/\s+/g, ' ').trim();
  if (parts.length === 1 && greetingKind(last)) return 500;
  if (!last || unfinished.test(last) || voicePart.test(last) || hasVoiceDestination(last) ||
      /(?:\b(?:nanya|tanya|bentar|maksudnya|maksudku|yaitu|dong)|\.{2,}|[,;:…-])$/.test(last)) return QUIET_MS;
  if (/[?❓❔]$/.test(last)) return 900;
  return parts.length > 1 ? QUIET_MS : 1500;
}

function continues(parts, input) {
  const text = input.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!text || aside.test(text) || address.test(text) || peer.test(text) || /^[>"“]/.test(text)
      || /\b(?:lu|lo|kamu|kau) (?:lagi|jadi|mau|bisa|udah|di|kemana|ke mana)\b/.test(text)
      || /^(?:ya|iya|ok|oke|sip|gas|siap|makasih|haha\w*|wkwk\w*|setuju|konfirmasi)[!.?]*$/.test(text)
      || !/[\p{L}\p{N}]/u.test(text)) return false;
  const prior = parts.map(p => p.text).join(' ').toLowerCase().replace(/\s+/g, ' ').trim()
    .replace(/^(?:[,!. ]+|(?:halo|hai|hei|hey|bro|hengs|oi)[ ,!.]+)/, '')
    .replace(/(bantu\w*|jelasin|tolong) (?:gw|gue|aku|saya)(?: dong)?$/, '$1');
  if (!prior || greetingKind(prior) || /^(?:hengs|bro|boleh (?:tanya|nanya)|(?:gw|gue|aku) mau (?:tanya|nanya))[?!.]*$/.test(prior)) {
    return request.test(text);
  }
  if (voicePart.test(text) && (hasVoiceDestination(prior) || voicePart.test(prior))) return true;
  if (/\b(?:gw|gue|gua|aku|saya|lu|lo|kamu|dia)\b/.test(text) && !/^(?:eh[ ,]+)?(?:maksud|ralat|koreksi|bukan)/.test(text)) return false;
  if (['repair', 'follow'].includes(turnKind(text)) || qualifier.test(text)) return true;
  if (unfinished.test(prior) && text.split(' ').length <= 16 && (!text.includes('?') || request.test(text))) return true;
  const anchors = new Set(prior.match(/[\p{L}\p{N}]{4,}/gu));
  return /(?:nya\b|[?]$)/.test(text) && (text.match(/[\p{L}\p{N}]{4,}/gu) || [])
    .some(word => !/^(?:yang|tadi|udah|bisa|buat|sama|gimana|kenapa|kapan)$/.test(word) && anchors.has(word));
}

function surface(channel) {
  if (channel?.type === ChannelType.GuildVoice) return 'voice';
  if (channel?.type !== ChannelType.GuildText) return null;
  const name = slugOf(channel.name);
  return name === 'tanya-hengs' || name === 'bot-commands' ? name : null;
}

function permitted(entry) {
  const { msg, scope, actor, room, home, bot } = entry;
  const guild = msg.guild;
  const channel = guild?.channels?.cache?.get(room);
  const member = guild?.members?.cache?.get(actor);
  const me = guild?.members?.me;
  return guild?.id === home && guild.available !== false && channel?.guildId === home &&
    surface(channel) === scope && member?.id === actor && member.user?.bot === false && me?.id === bot &&
    (scope !== 'voice' || member.voice?.channelId === room) &&
    channel.permissionsFor(member)?.has(P.ViewChannel) &&
    channel.permissionsFor(me)?.has([P.ViewChannel, P.SendMessages]);
}

// Reserve arrival order synchronously. Unapproved parts are never delivered.
// Only the first handler resumes delivery, even if moderation finishes out of order.
function createChatBursts({ home, now = Date.now, schedule = setTimeout, unschedule = clearTimeout } = {}) {
  const pending = new Map();
  const active = new Set();
  const seen = new Map();
  const ignored = { approve: () => null, cancel() {} };

  function close(entry) {
    if (!active.delete(entry)) return;
    if (pending.get(entry.key) === entry) pending.delete(entry.key);
    unschedule(entry.timer);
    entry.resolve(null);
    entry.parts.length = 0;
  }

  function current(entry) {
    if (!active.has(entry)) return false;
    try { return Boolean(permitted(entry)); }
    catch { return false; }
  }

  function flush(entry) {
    if (!active.has(entry) || (pending.get(entry.key) !== entry && !entry.waiting)) return;
    const time = now();
    if (time < entry.started || time > entry.cutoff + 1000 || !current(entry)) return close(entry);
    if (pending.get(entry.key) === entry) pending.delete(entry.key);
    unschedule(entry.timer);
    // Close intake immediately. A slow moderation result may still arrive within
    // the original budget, but cannot admit another part or displace a new turn.
    if (!entry.parts.every(p => p.ready)) {
      if (time >= entry.cutoff) return close(entry);
      entry.waiting = true;
      entry.timer = schedule(() => close(entry), entry.cutoff - time);
      entry.timer.unref?.();
      return;
    }
    if (entry.waiting && time >= entry.cutoff) return close(entry);
    entry.waiting = false;
    const texts = entry.parts.map(p => p.text).filter(Boolean);
    if (entry.parts.length === 1) {
      entry.resolve({ single: true });
      close(entry);
      return;
    }
    const text = texts.join('\n');
    entry.resolve({ text, texts, scope: entry.scope, limited: entry.limited,
      current: () => current(entry), done: () => close(entry) });
  }

  function begin(msg, bot) {
    if (!home || !bot || msg.guildId !== home || msg.guild?.id !== home || !msg.id ||
        !msg.author?.id || msg.author.bot || msg.channelId !== msg.channel?.id) return null;
    const actor = msg.author.id, room = msg.channelId;
    const scope = surface(msg.channel);
    const key = JSON.stringify([home, room, actor]);
    const time = now();
    // Gateway replays can arrive together despite having been sent far apart.
    const sent = Number.isFinite(msg.createdTimestamp) ? msg.createdTimestamp : time;
    if (seen.get(msg.id) > time) return ignored;
    let entry = pending.get(key);
    if (entry && (time < entry.started || time >= entry.deadline ||
        sent < entry.lastSent || sent - entry.lastSent >= entry.quiet || sent - entry.firstSent >= MAX_MS)) {
      flush(entry);
      entry = null;
    }
    if (!scope || msg.channel.guildId !== home || msg.member?.id !== actor ||
        (scope === 'voice' && msg.member.voice?.channelId !== room)) {
      if (entry) close(entry);
      return null;
    }

    const directed = msg.mentions?.users?.has(bot) || msg.mentions?.repliedUser?.id === bot;
    if (!directed && !entry) return null;
    const ref = msg.reference;
    const wrongTarget = ref && (ref.channelId !== room || msg.mentions?.repliedUser?.id !== bot);
    const raw = (msg.content || '').trim();
    const text = raw.replace(/<@!?(\d+)>/g, (tag, id) => id === bot ? ' ' : tag).trim();
    const boundary = msg.system || msg.webhookId || msg.messageSnapshots?.size || wrongTarget || msg.mentions?.everyone ||
      msg.mentions?.roles?.size || msg.attachments?.size || msg.stickers?.size || msg.poll ||
      /[<@]|^[!/]|^h!|[\x00-\x08\x0b\x0c\x0e-\x1f]/i.test(text) ||
      sensitive.test(text) || text.length > MAX_PROMPT_LENGTH;
    const disconnect = /^dc\b/i.test(text) && !entry?.parts.some(p => /\b(?:masuk|join|gabung|temenin)\b/i.test(p.text));
    if (urgent.test(text) || disconnect || cancel.test(text) || turnKind(text) === 'switch') {
      if (entry) close(entry);
      return null;
    }
    if (boundary || (entry && ref && ref.messageId !== entry.msg.reference?.messageId)
        || (!directed && (entry.sealed || !continues(entry.parts, text)))) {
      // Do not reply to this aside. Stop plain continuation even if the
      // author sends another plausible fragment before the timer expires.
      if (entry) entry.sealed = true;
      return null;
    }
    if (entry?.sealed) {
      close(entry);
      entry = null;
    }
    if (!entry) {
      if (active.size >= MAX_PENDING) return null;
      const { promise, resolve } = Promise.withResolvers();
      entry = { home, bot, actor, room, scope, key, msg, started: time, firstSent: sent, parts: [], promise, resolve };
      pending.set(key, entry);
      active.add(entry);
    }
    seen.set(msg.id, time + MAX_MS * 2);
    if (seen.size > 1024) seen.delete(seen.keys().next().value);
    if (entry.parts.length >= MAX_PARTS) {
      entry.limited = true;
      return ignored;
    }
    const first = entry.parts.length === 0;
    entry.lastSent = sent;
    const part = { id: msg.id, text, ready: false };
    entry.parts.push(part);
    if (entry.parts.map(p => p.text).join('\n').length > MAX_PROMPT_LENGTH) entry.limited = true;
    unschedule(entry.timer);
    entry.quiet = quietFor(entry.parts);
    entry.cutoff = Math.min(time + QUIET_MS, entry.started + MAX_MS);
    entry.deadline = Math.min(time + entry.quiet, entry.cutoff);
    entry.timer = schedule(() => flush(entry), entry.deadline - time);
    entry.timer.unref?.();
    return {
      approve() {
        part.ready = true;
        if (entry.waiting && entry.parts.every(p => p.ready)) flush(entry);
        return first ? entry.promise : null;
      },
      cancel: () => close(entry),
    };
  }

  function discard(match) {
    for (const entry of active) if (match(entry)) close(entry);
  }

  return {
    begin,
    reset: (guildId, actor) => discard(e => e.home === guildId && e.actor === actor),
    removed: msg => discard(e => e.parts.some(p => p.id === msg?.id)),
    cancel: () => discard(() => true),
    moved: (prev, next) => {
      if (prev.channelId !== next.channelId) discard(e =>
        e.scope === 'voice' && next.guild?.id === home && (e.actor === next.id || e.bot === next.id));
    },
  };
}

// Never re-enter the command, moderation, write or general intent routes
// with assembled text. There is exactly one possible AI call site here.
async function answerBurst(msg, batch, { agent, admit, voice }) {
  const { texts, text, scope, current } = batch;
  const reply = content => current() && msg.reply({ content: content.slice(0, 2000),
    allowedMentions: { parse: [], repliedUser: false } });
  try {
    if (!current()) return;
    if (batch.limited) return await reply('Pesannya kepanjangan. Coba kirim ulang dalam maksimal 5 bagian dan 1.800 karakter ya.');
    if (!text) return await reply('Mau aku bantu apa?');
    const plain = texts.join(' ');
    const greeting = greetingFor(msg, plain);
    if (greeting) return await reply(greeting);
    if (sensitive.test(plain) || sensitive.test(texts.join(''))) {
      return await reply('Ada bagian yang mungkin sensitif. Kirim ulang tanpa data pribadi ya.');
    }
    const routes = [plain, ...texts].map(prompt => parseMemoryIntent(prompt)
      ? 'private' : resolvePrompt({ prompt, scopeKind: 'home', actor: msg, guild: msg.guild, privateReply: false }).kind);
    if (routes.some(kind => kind !== 'chat' && kind !== 'help')) {
      return await reply('Aku belum menjalankan tindakan apa pun. Kirim permintaan fitur dalam satu pesan atau pakai `/hengs ask`.');
    }
    if (routes.includes('help')) return await reply(guideFor('help', msg.guild));
    if (await voice.suggestBurst(msg, plain)) return;
    if (!current()) return;
    if (scope !== 'tanya-hengs') {
      const hint = sharedClarification(msg, plain);
      return hint ? await reply(hint) : await msg.react('👋');
    }
    if (!await admit(msg) || !current()) return;
    const stop = await startTypingIndicator(msg.channel);
    try {
      if (!current()) return;
      const key = agent.buildConversationKey(msg.guildId, msg.author.id);
      const answer = await agent.chat(text, key, { kind: 'home', visibility: 'shared',
        channelId: msg.channelId, channelName: msg.channel.name, current });
      if (current() && answer) await reply(answer);
    } finally { stop(); }
  } catch {
    console.warn('[chat] BURST_REPLY_FAILED');
  } finally { batch.done(); }
}

module.exports = { createChatBursts, answerBurst, QUIET_MS, MAX_MS, MAX_PARTS };
