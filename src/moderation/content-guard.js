const DISCORD_INVITE = /(?:https?:\/\/)?(?:discord(?:app)?\.com\/invite|discord\.gg)\/[a-z0-9-]{2,}/i;
const LINK = /(?:https?:\/\/|\b(?:discord(?:app)?\.com|discord\.gg)\/)[^\s<>()]+/i;
const MAX_SURFACE_LENGTH = 8_192;
const STRIKE_WINDOW_MS = 10 * 60 * 1_000;
const DEFAULT_MODE = 'active';
const MODES = new Set(['active', 'monitor', 'off']);

// These are intentionally high-signal terms used together with a link or invite.
// This guard does not inspect uploaded pixels or send message content to an AI.
const ADULT_MARKERS = Object.freeze([
  'nsfw', '#nsfw', '18+', '18 plus', 'adult', 'adult tube', 'private videos',
  'private video', 'onlyfans', 'porn', 'xxx', 'sex server', 'nude', 'lewd',
]);

function normalize(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .replace(/[\x00-\x1F\x7F-\x9F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .slice(0, MAX_SURFACE_LENGTH);
}

function embedSurface(embed) {
  if (!embed || typeof embed !== 'object') return '';
  const fields = Array.isArray(embed.fields)
    ? embed.fields.flatMap(field => [field?.name, field?.value])
    : [];
  const author = embed.author?.name;
  const footer = embed.footer?.text;
  return [embed.title, embed.description, embed.url, author, footer, ...fields]
    .filter(Boolean)
    .join(' ');
}

function messageSurface(message = {}) {
  const embeds = Array.isArray(message.embeds)
    ? message.embeds.flatMap(embed => embedSurface(embed))
    : [];
  const content = String(message.content || '');
  return normalize([content, ...embeds].join(' '));
}

function hasEveryone(message, surface) {
  return message?.mentions?.everyone === true
    || /@(?:everyone|here)\b/i.test(String(message?.content || ''))
    || /@(?:everyone|here)\b/i.test(surface);
}

function classifyMessage(message = {}) {
  const surface = messageSurface(message);
  const invite = DISCORD_INVITE.test(surface);
  const link = LINK.test(surface);
  const markers = ADULT_MARKERS.filter(marker => surface.includes(marker));
  const broadcast = hasEveryone(message, surface);
  const matched = Boolean(markers.length && link && (invite || broadcast));
  if (!matched) return { matched: false, type: null, confidence: 0, broadcast: false, markerCount: 0 };
  return {
    matched: true,
    type: invite ? 'NSFW_INVITE' : 'NSFW_PROMOTION',
    confidence: invite && broadcast ? 'high' : 'medium',
    broadcast,
    markerCount: markers.length,
  };
}

function readContentGuardPolicy(env = process.env) {
  const requested = String(env.ANTI_NSFW_MODE || DEFAULT_MODE).trim().toLowerCase();
  const autoKick = /^(1|true|yes|on)$/i.test(String(env.ANTI_NSFW_AUTO_KICK || '0').trim());
  return {
    mode: MODES.has(requested) ? requested : 'monitor',
    autoKick,
  };
}

function isExempt(message, context = {}) {
  if (typeof context.isExempt === 'function') return context.isExempt(message) === true;
  return message?.author?.bot === true || message?.system === true || !message?.guild;
}

function createContentGuard(options = {}) {
  const now = typeof options.now === 'function' ? options.now : () => Date.now();
  const strikes = new Map();
  const handled = new Map();

  function strikeKey(message) {
    return `${String(message?.guildId || message?.guild?.id || '')}:${String(message?.author?.id || '')}`;
  }

  function recordStrike(message, timestamp = now()) {
    const key = strikeKey(message);
    const previous = strikes.get(key);
    const count = previous && timestamp - previous.firstAt <= STRIKE_WINDOW_MS ? previous.count + 1 : 1;
    strikes.set(key, { count, firstAt: previous && count > 1 ? previous.firstAt : timestamp, lastAt: timestamp });
    for (const [entryKey, entry] of strikes) {
      if (timestamp - entry.lastAt > STRIKE_WINDOW_MS) strikes.delete(entryKey);
    }
    return count;
  }

  async function handleMessage(message, context = {}) {
    const result = classifyMessage(message);
    const policy = context.policy || readContentGuardPolicy();
    if (!result.matched || policy.mode === 'off' || isExempt(message, context)) {
      return { handled: false, matched: result.matched, action: 'none', result };
    }
    if (policy.mode !== 'active') {
      return { handled: false, matched: true, action: 'monitor', result };
    }

    // One invite can arrive as both a create and multiple embed updates.
    const id = message.id && `${message.guildId}:${message.id}`;
    const timestamp = now();
    if (id) {
      if (timestamp - handled.get(id) < STRIKE_WINDOW_MS) return { handled: true, matched: true, action: 'duplicate', result };
      handled.set(id, timestamp);
      if (handled.size > 1000) handled.delete(handled.keys().next().value);
    }
    context.beforeDelete?.(message);
    const count = recordStrike(message, timestamp);
    const shouldKick = Boolean(policy.autoKick && (result.confidence === 'high' || count >= 2));
    let deleted = false;
    try {
      if (typeof message.delete === 'function') {
        await message.delete();
        deleted = true;
      }
    } catch {}

    let kicked = false;
    if (shouldKick && message.member?.kickable !== false && typeof message.member?.kick === 'function') {
      try {
        await message.member.kick('Hengs: high-confidence NSFW invite spam');
        kicked = true;
      } catch {}
    }

    const warning = !deleted
      ? '🛡️ Ada promosi berisiko yang belum bisa Hengs hapus. Jangan klik tautannya. Minta admin memeriksa pesan dan izin Manage Messages.'
      : kicked
      ? '🛡️ Hengs menghapus promosi NSFW dan mengeluarkan akun yang mengirim pola spam berisiko tinggi. Kalau ini akunmu, amankan sesi Discord dan hubungi admin.'
      : '🛡️ Hengs menghapus pesan yang terdeteksi sebagai promosi NSFW atau invite mencurigakan. Jangan klik link seperti ini. Kalau akunmu dibajak, amankan sesi Discord dan hubungi admin.';
    let warningMessage = null;
    try {
      if (typeof message.channel?.send === 'function') {
        warningMessage = await message.channel.send({ content: warning, allowedMentions: { parse: [] } });
      }
    } catch {}

    if (typeof context.onAction === 'function') {
      try {
        await context.onAction({
          type: result.type,
          confidence: result.confidence,
          deleted,
          kicked,
          strikeCount: count,
        });
      } catch {}
    }
    return {
      handled: true,
      matched: true,
      action: kicked ? 'kick' : 'delete_warn',
      deleted,
      kicked,
      strikeCount: count,
      warningMessage,
      result,
    };
  }

  function snapshot() {
    return { tracked: strikes.size };
  }

  return { handleMessage, snapshot };
}

module.exports = {
  ADULT_MARKERS,
  DISCORD_INVITE,
  STRIKE_WINDOW_MS,
  classifyMessage,
  createContentGuard,
  messageSurface,
  readContentGuardPolicy,
};
