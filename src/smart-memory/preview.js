'use strict';

const { randomBytes } = require('node:crypto');
const { MessageFlags } = require('discord.js');
const { describe } = require('./preferences');

const PREFIX = 'hengs-prefs:';
const TTL = 5 * 60_000;
const LIMIT = 500;
const noPings = { parse: [] };

function createPreviews({ now = Date.now } = {}) {
  const pending = new Map();
  const scope = (guild, member) => guild + ':' + member;
  const clear = (guild, member) => pending.delete(scope(guild, member));
  function fresh(p) {
    return p && p.created <= now() && now() < p.created + TTL;
  }

  async function preview(i, value, notice) {
    const key = scope(i.guildId, i.user.id);
    for (const [k, p] of pending) if (!fresh(p)) pending.delete(k);
    if (!pending.has(key) && pending.size >= LIMIT) {
      return i.reply({ content: 'Pratinjau sedang penuh. Coba lagi sebentar.', flags: MessageFlags.Ephemeral });
    }
    const p = { nonce: randomBytes(12).toString('hex'), channel: i.channelId, created: now(),
      value: value ? Object.freeze({ ...value }) : null };
    const button = (id, label, style) => ({ type: 2, custom_id: PREFIX + p.nonce + ':' + id, label, style });
    const content = [value ? '**Simpan preferensi ini?**' : '**Hapus semua preferensimu di server ini?**',
      value && describe(p.value), notice, 'Berlaku sampai <t:' + Math.floor((p.created + TTL) / 1000) + ':R>.'].filter(Boolean).join('\n');
    pending.set(key, p);
    try {
      await i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: noPings, components: [{ type: 1,
        components: [button('yes', value ? 'Simpan' : 'Hapus', value ? 3 : 4), button('no', 'Batal', 2)] }] });
    } catch (error) {
      if (pending.get(key) === p) pending.delete(key);
      throw error;
    }
  }

  function consume(i) {
    const key = scope(i.guildId, i.user.id);
    const p = pending.get(key);
    if (!fresh(p)) { pending.delete(key); return null; }
    if (i.user.bot || p.channel !== i.channelId) return null;
    const base = PREFIX + p.nonce + ':';
    if (i.customId !== base + 'yes' && i.customId !== base + 'no') return null;
    pending.delete(key); // consume synchronously, before any write or Discord acknowledgement
    return { confirmed: i.customId === base + 'yes', value: p.value };
  }
  return { preview, consume, clear };
}

module.exports = { createPreviews, PREFIX, TTL };
