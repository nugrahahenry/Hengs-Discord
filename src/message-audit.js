'use strict';

// RAM-only edit/delete audit for a guild. It is deliberately opt-in, bounded, and
// announced in the channel where it is enabled. No message content is persisted to
// disk and attachment bytes are never downloaded.
const DEFAULT_TTL_MS = 60 * 60 * 1000;
const DEFAULT_MAX_MESSAGES = 1_000;
const MAX_CONTENT_LENGTH = 1_200;
const MAX_ATTACHMENT_COUNT = 8;

function allowedMentions() { return { parse: [] }; }

function cleanText(value, limit = MAX_CONTENT_LENGTH) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit);
}

function authorLabel(message) {
  return cleanText(message?.member?.displayName || message?.author?.globalName
    || message?.author?.displayName || message?.author?.username || 'Anggota', 80);
}

function attachmentRows(message) {
  const values = typeof message?.attachments?.values === 'function'
    ? [...message.attachments.values()]
    : Array.isArray(message?.attachments) ? message.attachments : [];
  return values.slice(0, MAX_ATTACHMENT_COUNT).map(item => ({
    name: cleanText(item?.name || 'lampiran', 120),
    type: cleanText(item?.contentType || item?.content_type || 'file', 80),
    size: Number.isFinite(Number(item?.size)) ? Math.max(0, Number(item.size)) : null,
  }));
}

function snapshotOf(message, now) {
  const guildId = String(message?.guildId || message?.guild?.id || '');
  const id = String(message?.id || '');
  if (!guildId || !id || message?.author?.bot) return null;
  return {
    id,
    guildId,
    channelId: String(message?.channelId || message?.channel?.id || ''),
    author: authorLabel(message),
    content: cleanText(message?.content),
    attachments: attachmentRows(message),
    createdAt: Number(message?.createdTimestamp) || now,
    observedAt: now,
  };
}

function attachmentSummary(attachments) {
  if (!attachments?.length) return 'tidak ada';
  return attachments.map(item => `${item.name} (${item.type}${item.size == null ? '' : `, ${item.size} byte`})`).join(', ');
}

function changed(before, after) {
  return before.content !== after.content
    || JSON.stringify(before.attachments) !== JSON.stringify(after.attachments);
}

function formatTime(timestamp) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).format(new Date(timestamp));
  } catch { return '-'; }
}

function commandText(message) {
  return String(message?.content || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function canManageAudit(message) {
  const userId = String(message?.author?.id || '');
  const ownerId = String(message?.guild?.ownerId || '');
  if (userId && ownerId && userId === ownerId) return true;
  const permissions = message?.member?.permissions;
  return permissions?.has?.('Administrator') === true
    || permissions?.has?.('ManageGuild') === true
    || permissions?.has?.(8n) === true;
}

function createMessageAudit(options = {}) {
  const now = typeof options.now === 'function' ? options.now : () => Date.now();
  const ttlMs = Math.max(60_000, Number(options.ttlMs) || DEFAULT_TTL_MS);
  const maxMessages = Math.max(1, Math.min(5_000, Number(options.maxMessages) || DEFAULT_MAX_MESSAGES));
  const findLogChannel = typeof options.findLogChannel === 'function' ? options.findLogChannel : () => null;
  const logger = options.logger || console;
  const enabled = new Set();
  const messages = new Map();
  const deleted = new Map();

  function guildMessages(guildId) {
    const key = String(guildId || '');
    let store = messages.get(key);
    if (!store) { store = new Map(); messages.set(key, store); }
    return store;
  }

  function sweep(timestamp = now()) {
    for (const [guildId, store] of messages) {
      for (const [id, entry] of store) if (timestamp - entry.observedAt > ttlMs) store.delete(id);
      if (!store.size) messages.delete(guildId);
    }
    for (const [key, timestampAt] of deleted) if (timestamp - timestampAt > ttlMs) deleted.delete(key);
  }

  function isEnabled(guildId) { return enabled.has(String(guildId || '')); }

  async function send(channel, content) {
    if (!channel || typeof channel.send !== 'function') return false;
    try { await channel.send({ content, allowedMentions: allowedMentions() }); return true; } catch {
      logger.error('[message-audit] AUDIT_SEND_FAILED'); return false;
    }
  }

  async function sendLog(message, content) {
    const guild = message?.guild;
    const channel = guild ? await Promise.resolve(findLogChannel(guild)).catch(() => null) : null;
    return send(channel, content);
  }

  async function handleCommand(message) {
    const text = commandText(message);
    if (!/^h!audit(?: |$)/.test(text)) return false;
    if (!message?.guild || message.author?.bot) return true;
    if (!canManageAudit(message)) {
      await send(message.channel, '🔒 Fitur audit cuma bisa dinyalakan atau dimatikan owner/admin server.');
      return true;
    }
    const action = text.split(' ')[1] || 'status';
    const guildId = String(message.guild.id);
    sweep();
    if (action === 'on') {
      enabled.add(guildId);
      await send(message.channel, '⚠️ Audit pesan aktif di server ini. Edit dan hapus pesan akan dicatat sementara sampai 1 jam di `bot-logs`. Isi tidak disimpan setelah Hengs restart.');
    } else if (action === 'off') {
      enabled.delete(guildId); messages.delete(guildId);
      await send(message.channel, '✅ Audit pesan dimatikan. Cache audit sementara sudah dibersihkan.');
    } else if (action === 'status') {
      await send(message.channel, `📋 Audit pesan **${isEnabled(guildId) ? 'aktif' : 'mati'}**. Cache sementara: ${guildMessages(guildId).size}/${maxMessages}.`);
    } else {
      await send(message.channel, 'Pakai `h!audit on`, `h!audit off`, atau `h!audit status`.');
    }
    return true;
  }

  function observe(message) {
    if (!isEnabled(message?.guildId || message?.guild?.id)) return false;
    const snapshot = snapshotOf(message, now());
    if (!snapshot) return false;
    sweep(snapshot.observedAt);
    const store = guildMessages(snapshot.guildId);
    store.set(snapshot.id, snapshot);
    while (store.size > maxMessages) store.delete(store.keys().next().value);
    return true;
  }

  async function handleUpdate(oldMessage, newMessage) {
    const guildId = newMessage?.guildId || newMessage?.guild?.id || oldMessage?.guildId || oldMessage?.guild?.id;
    if (!isEnabled(guildId) || newMessage?.author?.bot) return false;
    const timestamp = now();
    sweep(timestamp);
    const store = guildMessages(guildId);
    const before = store.get(String(newMessage?.id || oldMessage?.id || '')) || snapshotOf(oldMessage, timestamp);
    const after = snapshotOf(newMessage, timestamp);
    if (!before || !after || !changed(before, after)) { if (after) store.set(after.id, after); return false; }
    await sendLog(newMessage, [
      '✏️ **Pesan diedit**', `Pengirim: **${before.author}**`, `Waktu: ${formatTime(timestamp)} WIB`,
      `Sebelum: ${before.content || '(kosong)'}`, `Sesudah: ${after.content || '(kosong)'}`,
      `Lampiran sebelum: ${attachmentSummary(before.attachments)}`,
      `Lampiran sesudah: ${attachmentSummary(after.attachments)}`,
    ].join('\n'));
    store.set(after.id, after);
    return true;
  }

  async function handleDelete(message) {
    const guildId = message?.guildId || message?.guild?.id;
    if (!isEnabled(guildId) || message?.author?.bot) return false;
    const id = String(message?.id || '');
    const key = `${String(guildId)}:${id}`;
    const timestamp = now();
    sweep(timestamp);
    if (deleted.has(key)) return false;
    deleted.set(key, timestamp);
    const store = guildMessages(guildId);
    const fallback = (String(message?.content || '').trim() || attachmentRows(message).length)
      ? snapshotOf(message, timestamp) : null;
    const before = store.get(id) || fallback;
    store.delete(id);
    if (!before) return false;
    await sendLog(message, [
      '🗑️ **Pesan dihapus**', `Pengirim: **${before.author}**`, `Waktu: ${formatTime(timestamp)} WIB`,
      `Isi: ${before.content || '(kosong)'}`, `Lampiran: ${attachmentSummary(before.attachments)}`,
    ].join('\n'));
    return true;
  }

  function status(guildId) { return { enabled: isEnabled(guildId), cached: guildMessages(guildId).size, maxMessages, ttlMs }; }

  return { handleCommand, observe, handleUpdate, handleDelete, status, sweep };
}

module.exports = {
  DEFAULT_TTL_MS,
  MAX_CONTENT_LENGTH,
  attachmentRows,
  createMessageAudit,
  snapshotOf,
};
