'use strict';

// Hengs chat mode (home server). Where Hengs talks, and how a casual message maps to a feature. The classifier only
// names an intent; fixed guides answer it, so chat never posts news, memes or analyst content and never shows team
// data outside hasil-scrim.
const { botCommands, isGalleryName } = require('./community-help');
const { RESULT_CHOICES } = require('./scrim/service');
const { publicGuide } = require('./semantic/public-guide');

const INTENTS = Object.freeze(['chat', 'help', 'news', 'memes', 'analis', 'scrim', 'kirim', 'lapor', 'caster', 'event',
  'scrim_catat', 'scrim_hapus']);
const RESULTS = new Set(RESULT_CHOICES.map(choice => choice.value));
const { slugOf } = require('./guilds/channel-style');
// Names in any theme match by slug: "🤖┃tanya-hengs" and "╰┈➤tanya-hengs🤖" are both "tanya-hengs".
const named = (name, label) => slugOf(name) === label;
const isChatChannelName = name => ['tanya-hengs', 'bot-commands', 'bot-settings'].some(label => named(name, label));

// A direct operation request should not disappear behind the friendly wave when a member posts it in the shared
// bot channel. Casual chat still stays in the dedicated Hengs channel.
const WAVE_OPERATION_KINDS = new Set(['operation_status', 'operation_questions', 'appreciation_missing', 'achievement_request', 'achievement_guide', 'ops_draft', 'project_draft', 'event_draft']);
const isDirectOperationRoute = route => Boolean(route?.handled && WAVE_OPERATION_KINDS.has(route.kind));

const hasTanyaHengs = guild => [...(guild?.channels?.cache?.values?.() || [])].some(c => c?.type === 0 && named(c.name, 'tanya-hengs'));

// Wave is the low-noise default. Two shared surfaces may clarify a direct request locally.
function chatPlacement(channel) {
  const base = channel?.isThread?.() ? channel.parent : channel;
  const name = base?.name;
  if (isGalleryName(name)) return 'silent';
  if (named(name, 'hasil-scrim')) return 'coach';
  if (named(name, 'tanya-hengs') || named(name, 'bot-settings')) return 'chat';
  // bot-commands is shared with other bots (music and the like): Hengs chats there only until its own tanya-hengs exists.
  if (named(name, 'bot-commands')) return hasTanyaHengs(base.guild) ? 'wave' : 'chat';
  return 'wave';
}

const CLASSIFIER = [
  'Classify one message a Discord member sent to the community bot Hengs (Indonesian gaming community).',
  'Reply with JSON only: {"intent":"<one of chat, help, news, memes, analis, scrim, kirim, lapor, caster, event, scrim_catat, scrim_hapus>"}.',
  'For scrim_catat also add "lawan" (the opponent team name as written), "hasil" (menang, kalah-early, kalah-objective,',
  'kalah-teamfight, kalah-draft or kalah-lainnya; leave it out when the message does not say) and "catatan" (a short',
  'note, optional). Never guess an opponent or a result.',
  '- news: wants news or "berita", or asks what is new in tech, AI or gaming news.',
  '- memes: wants to see memes or jokes from the meme channel.',
  '- analis: asks about pro MLBB matches: MPL, M-series, MSC, pro teams, results, drafts.',
  '- scrim: asks about their own team\'s scrim results, stats, recap, mistakes or coaching.',
  '- kirim: wants to submit or share a meme or a news link to the server.',
  '- lapor: wants to report a member, harassment, a problem or a bug to the moderators.',
  '- caster: wants the AI caster to hype a moment.',
  '- event: asks about this server\'s events, schedules or community tournaments.',
  '- help: asks what Hengs can do or how to use Hengs.',
  '- scrim_catat: wants to log one game their team just played (opponent and win or loss).',
  '- scrim_hapus: wants to delete or undo the scrim game they logged last.',
  '- chat: anything else: questions, small talk, homework, advice. When unsure, use chat.',
].join('\n');

const tidy = (value, max) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

// { intent, slots }: an unknown intent is chat; slots exist only for scrim_catat and only when they are valid.
function parseRoute(raw) {
  let data;
  try { data = JSON.parse(/\{[\s\S]*\}/.exec(String(raw || ''))?.[0] || ''); } catch { return { intent: 'chat', slots: {} }; }
  const intent = typeof data?.intent === 'string' && INTENTS.includes(data.intent) ? data.intent : 'chat';
  const slots = {};
  if (intent === 'scrim_catat') {
    if (tidy(data.lawan, 60)) slots.lawan = tidy(data.lawan, 60);
    if (RESULTS.has(data.hasil)) slots.hasil = data.hasil;
    if (tidy(data.catatan, 300)) slots.catatan = tidy(data.catatan, 300);
  }
  return { intent, slots };
}
const parseIntent = raw => parseRoute(raw).intent;

// Stateless: the message text alone, no history or username. Any failure means plain chat.
function createIntentClassifier({ complete } = {}) {
  return async text => {
    if (typeof complete !== 'function') return { intent: 'chat', slots: {} };
    try {
      return parseRoute(await complete({ temperature: 0, messages: [{ role: 'system', content: CLASSIFIER },
        { role: 'user', content: String(text || '').slice(0, 1500) }] }));
    } catch { return { intent: 'chat', slots: {} }; }
  };
}

const askScrimSlots = () => 'Lawannya siapa, dan hasilnya apa? Kalau kalah, karena apa: early, objective, teamfight, draft atau lainnya. Contoh: "catat scrim lawan RRQ kalah draft". Lampirkan SS kalau ada.';

const privateAsk = '`/hengs ask`';

// Only a whole greeting is local. Never eat a question or a VC action after "oi".
function greetingKind(text) {
  if (!text || text.length > 72) return null;
  const words = text.normalize('NFKC').toLowerCase().replace(/[👋🙌😄😊😁🙋\uFE0F\p{Emoji_Modifier}!?.,\s]+/gu, ' ')
    .trim().replace(/([a-z])\1+/g, '$1').replace(/ (?:hengs(?: bot)?|bro|bang|cuy|kak|min|bot)$/, '');
  if (/^(?:woi|oi|oy|woy|wei|weh|yo|p)$/.test(words)) return 'oi';
  if (/^(?:halo|hai|hi|hei|hey|helo|hay|hola)$/.test(words)) return 'halo';
  if (/^asalamu['’ ]?alaikum$/.test(words)) return 'salam';
  const time = /^(?:selamat )?(pagi|siang|sore|malam|malem)$/.exec(words);
  return time?.[1] || null;
}

function greetingFor(msg, text) {
  const room = msg.channel;
  if (msg.author?.bot || msg.system || msg.webhookId || msg.messageSnapshots?.size || msg.mentions?.everyone ||
      msg.mentions?.roles?.size || msg.attachments?.size || msg.poll || msg.stickers?.size ||
      !(room?.type === 2 && room.guildId === msg.guildId ||
        room?.type === 0 && (named(room.name, 'tanya-hengs') || named(room.name, 'bot-commands')))) return null;
  const kind = greetingKind(text);
  if (!kind) return null;
  const pick = options => options[String(msg.id || '0').slice(-1).charCodeAt(0) % options.length];
  if (kind === 'salam') return 'Waalaikumsalam! Gimana kabarnya?';
  if (kind === 'oi') return pick(['Oi juga 😄 Ada apa?', 'Oii, sini cerita.', 'Oi! Aku nyaut nih.']);
  if (kind === 'halo') return pick(['Hai juga! Gimana hari ini?', 'Halooo 👋', 'Hai! Lagi pengin bahas apa?']);
  return kind[0].toUpperCase() + kind.slice(1) + pick([' juga! 😄', '! Gimana kabarnya?']);
}

// Match the whole social turn, never just a greeting at the start of a request.
const social = new Set(('halo hallo hai hi hey helo hello oi woi pagi siang sore malam malem selamat good morning night ' +
  'makasih makasi thanks thank you thx tq trims banyak kembali ya iya iyap yoi ok oke okay sip siap ' +
  'mantap mantab keren bagus nice mantul haha wkwk hehe hengs bot bang kak min bro gan dong deh nih').split(' '));

function isSocial(word) {
  // Repeated letters are common, but preserve meaningful doubles (e.g. "good").
  return social.has(word) || social.has(word.replace(/([a-z])\1+/g, '$1')) || /^(?:wk|ha|he){2,}$/.test(word);
}

// Called after addressing, home placement, voice and operation checks. Return only
// reviewed public hints. Never echo the input, forward it or reuse an editor's guide.
function sharedClarification(msg, text, route) {
  const { channel, guild } = msg;
  const voice = channel?.type === 2 && channel.guildId === guild?.id;
  const shared = channel?.type === 0 && named(channel.name, 'bot-commands');
  if ((!voice && !shared) || msg.author?.bot || msg.mentions?.everyone) return null;
  if (msg.attachments?.size) return 'Ada lampiran. Kamu mau pakai buat apa? Kalau itu sertifikat juara, bilang mau ajukan achievement.';
  const plain = text.normalize('NFKC').toLowerCase().replace(/<a?:\w+:\d+>/g, ' ');
  const words = plain.replace(/\b(?:terima\s*kasih+|sama[ -]sama)\b/g, 'makasih').match(/[\p{L}\p{N}]+/gu) || [];
  if (!/[?❓❔]/.test(plain) && words.every(isSocial)) return null;
  if (route?.kind === 'permission') return 'Aku belum bisa menjalankan itu di sini. Coba pakai ' + privateAsk + ' supaya aku bisa jelaskan aksesnya secara privat.';
  if (!route || route.kind === 'chat' || route.kind === 'help') {
    const topic = publicGuide(plain);
    if (topic) return guideFor(topic, guild);
  }
  if (route?.kind === 'help' || /\b(?:fitur|bisa apa|bantuannya|cara pakai)\b/.test(plain)) return guideFor('help', guild);
  if (/\b(?:vc|voice|vois|mic|mute|unmute|hands ?free|ruang suara)\b/.test(plain)) {
    return 'Aku belum yakin maksudmu soal VC. Mau aku masuk, mulai ngobrol, keluar, atau kamu lagi ada kendala suara?';
  }
  if (/\b(?:kirim|upload|share|bagi)\b/.test(plain) && /\b(?:meme|berita)\b/.test(plain)) return guideFor('kirim', guild);
  if (/\b(?:lapor|report)\b/.test(plain)) return guideFor('lapor', guild);
  if (/\b(?:tadi|maksud\w*|bukan|gitu|salah|ulang|ralat)\b/.test(plain)) {
    return 'Bagian mana yang kamu maksud tadi? Sebut topiknya sama apa yang perlu aku ubah ya.';
  }
  if (/\b(?:jelasin|jelaskan|belajar|kenapa|gimana|bagaimana|siapa|berapa|kapan)\b/.test(plain)) {
    return 'Mau bahas pertanyaan itu lebih jauh? Tanya aku di ' + botCommands(guild) + ' atau pakai ' + privateAsk + ' buat jawaban privat.';
  }
  return voice ? 'Aku belum nangkep. Kamu mau ngobrol pakai suara di sini atau butuh bantuan lain?'
    : 'Aku belum nangkep. Kamu mau aku bantu ngapain? Kalau mau tanya sesuatu secara privat, pakai ' + privateAsk + '.';
}

function channelRef(guild, label) {
  const found = [...(guild?.channels?.cache?.values?.() || [])].filter(c => c?.type === 0 && named(c.name, label));
  return found.length === 1 && /^\d{17,20}$/.test(found[0].id) ? `<#${found[0].id}>` : null;
}

function guideFor(intent, guild) {
  const ref = label => channelRef(guild, label) || `\`${label}\``;
  switch (intent) {
    case 'help': return `Aku bisa ngobrol dan bantu di ${botCommands(guild)}. Coba tanya apa aja, atau bilang "berita terbaru", "meme", "hasil MPL", "cara kirim meme". Data scrim tim dibahas di ${ref('hasil-scrim')}.`;
    case 'news': return `Berita pilihan Hengs ada di ${ref('hengs-news')}. Mau bagi berita? Pakai \`/kirim berita\` di sini, kamu lihat preview dulu.`;
    case 'memes': return `Meme dari Hengs dan anggota ada di ${ref('hengs-memes')}. Kirim punyamu lewat \`/kirim meme\` di sini, lampirkan gambarnya.`;
    case 'analis': {
      const analis = channelRef(guild, 'hengs-analis');
      return analis ? `Rekap MPL dan pertandingan pro ada di ${analis}. Datanya dari Liquipedia, kartunya dibuat Hengs.`
        : 'Channel analis MPL belum dibuat. Pengurus bisa bikin lewat `/admin setup` > Analis MLBB.';
    }
    case 'scrim': return `Data scrim tim cuma dibahas di ${ref('hasil-scrim')} biar tetap privat. Statistikmu sendiri: \`/scrim statku\` (dikirim lewat DM). Tanya coach secara privat: \`/scrim tanya\`.`;
    case 'kirim': return 'Mau kirim meme atau berita? Pakai `/kirim meme` (lampirkan gambar) atau `/kirim berita` (link) di sini. Kamu dapat preview dulu, baru konfirmasi.';
    case 'lapor': return 'Buat lapor masalah atau anggota, pakai `/report`. Laporanmu masuk privat ke owner dan moderator.';
    case 'caster': return 'Mau diteriakin caster AI? Pakai `/caster` terus ceritain momennya, misalnya "Henry savage pakai Ling".';
    case 'event': return 'Event dan jadwal komunitas diumumkan pengurus. Pengurus bisa bikin draft event dengan bilang "bikin event ..." di sini.';
    case 'scrim_catat': return `Catat scrim di ${ref('hasil-scrim')} biar tetap privat: mention Hengs di sana (lampirkan SS kalau ada), atau pakai \`/scrim hasil\`.`;
    case 'scrim_hapus': return `Hapus game yang salah catat di ${ref('hasil-scrim')}: mention Hengs di sana, atau pakai \`/scrim hapus\`.`;
    default: return null;
  }
}

// The pinned guide in tanya-hengs. Plain text, no pings.
function chatGuide(guild) {
  const ref = label => channelRef(guild, label) || `\`${label}\``;
  return { allowedMentions: { parse: [] }, content: [
    '## 🤖 Tanya Hengs',
    'Mention @Hengs + pertanyaanmu. Contoh:',
    '• "@Hengs jelasin fotosintesis singkat"',
    `• "@Hengs ada berita apa hari ini?" (Hengs kasih link ke ${ref('hengs-news')})`,
    '• "@Hengs kirim meme ini" + lampirkan gambarnya',
    '• "@Hengs kirim berita https://..."',
    '**Aturan**',
    '• Kirim meme atau berita lewat tombol **Lanjut**: cuma bisa dipencet yang minta, berlaku 10 menit, ada preview dulu.',
    `• Data scrim tim cuma dibahas di ${ref('hasil-scrim')}.`,
    '• Jatah ngobrol 40 pesan per orang per hari.',
    '• Jangan tulis data pribadi (alamat, nomor HP, password).',
    '-# Hengs itu AI dan bisa salah. Fakta penting tetap cek sumbernya.',
  ].join('\n') };
}

async function postChatGuide(channel) {
  const message = await channel.send(chatGuide(channel.guild));
  try { await message.pin(); return { posted: true, pinned: true }; } catch { return { posted: true, pinned: false }; }
}

module.exports = { INTENTS, CLASSIFIER, chatPlacement, isChatChannelName, isDirectOperationRoute, parseIntent, parseRoute, createIntentClassifier,
  guideFor, greetingKind, greetingFor, sharedClarification, askScrimSlots, chatGuide, postChatGuide };
