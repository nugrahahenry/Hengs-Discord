'use strict';

const { MessageFlags } = require('discord.js');
const { CHOICES, describe, validPreferences } = require('./preferences');
const { createPreviews, PREFIX } = require('./preview');

const ACTIONS = { view: 'Lihat', set: 'Atur', suggest: 'Sarankan dari chat privat', forget: 'Hapus' };
const FIELDS = { style: 'gaya', length: 'panjang', approach: 'cara' };
const DEFAULTS = { style: 'auto', length: 'balanced', approach: 'auto' };
const NOTICE = 'Hanya berlaku untuk /hengs ask privat di server utama sampai bot dimulai ulang. Isi chat tidak disalin ke preferensi.';
const EXPIRED = 'Pratinjau tidak berlaku lagi. Buka /hengs memory untuk mulai ulang.';
const noPings = { parse: [] };

function memoryCommand(sub) {
  const choices = obj => Object.entries(obj).map(([value, name]) => ({ name, value }));
  sub.setName('memory').setDescription('Lihat atau atur preferensi pribadimu')
    .addStringOption(o => o.setName('aksi').setDescription('Tanpa pilihan, tampilkan preferensi atau pratinjau perubahan')
      .addChoices(...choices(ACTIONS)));
  for (const [key, name] of Object.entries(FIELDS)) {
    sub.addStringOption(o => o.setName(name).setDescription('Pilih ' + name + ' jawaban')
      .addChoices(...choices(CHOICES[key])));
  }
  return sub;
}

function createSmartMemory({ home, agent, now, limit = 1000 }) {
  const previews = createPreviews({ now });
  const profiles = new Map();
  const allowed = (guild, user) => guild === home && typeof guild === 'string' && typeof user === 'string'
    && /^\d{17,20}$/.test(guild) && /^\d{17,20}$/.test(user);
  const authorized = i => !i.user.bot && allowed(i.guildId, i.user.id);
  const send = (i, content) => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: noPings });
  function get(guild, user) {
    return allowed(guild, user) ? profiles.get(agent.buildConversationKey(guild, user)) : undefined;
  }
  function remove(guild, user) {
    if (!allowed(guild, user)) return;
    previews.clear(guild, user);
    const key = agent.buildConversationKey(guild, user);
    if (profiles.delete(key)) agent.preferencesChanged(key);
  }

  async function command(i) {
    if (!authorized(i)) return send(i, 'Preferensi pribadi hanya tersedia di server utama.');
    const user = i.user.id;
    const current = get(i.guildId, user);
    const selected = {};
    for (const [key, name] of Object.entries(FIELDS)) {
      const value = i.options.getString(name);
      if (value != null) selected[key] = value;
    }
    const editing = Object.keys(selected).length > 0;
    const action = i.options.getString('aksi') ?? (editing ? 'set' : 'view');
    if (!Object.hasOwn(ACTIONS, action) || (action !== 'set' && editing)) {
      return send(i, 'Pilih Atur untuk mengubah gaya, panjang atau cara menjelaskan.');
    }
    if (action === 'view') {
      return send(i, [current ? describe(current) : 'Belum ada preferensi tersimpan.', NOTICE,
        'Pilih Atur atau Sarankan untuk melihat pratinjau. Pilih Hapus untuk melupakan preferensi.'].join('\n'));
    }
    if (action === 'forget') {
      if (!current) return send(i, 'Belum ada preferensi tersimpan.');
      return previews.preview(i, null, 'Riwayat tanya jawab privat juga akan dikosongkan.');
    }
    const hints = action === 'suggest' ? agent.privatePreferenceHints(agent.buildConversationKey(i.guildId, user)) : selected;
    if (!Object.keys(hints).length) {
      return send(i, action === 'suggest' ? 'Belum ada petunjuk yang cukup dari chat privatmu. Pilih Atur untuk mengisi sendiri.'
        : 'Pilih minimal satu dari gaya, panjang atau cara menjelaskan.');
    }
    const draft = { ...DEFAULTS, ...current };
    for (const key of Object.keys(FIELDS)) if (Object.hasOwn(hints, key)) draft[key] = hints[key];
    if (!validPreferences(draft)) return send(i, 'Pilihan preferensimu tidak dikenali.');
    return previews.preview(i, draft, NOTICE + '\nMenyimpan akan mengosongkan konteks chat privat sebelumnya.');
  }

  async function button(i) {
    if (!authorized(i)) return send(i, EXPIRED);
    // A failed acknowledgement must not change state. Recheck freshness after the await.
    await i.deferUpdate();
    const decision = previews.consume(i);
    if (!decision) return i.followUp({ content: EXPIRED, flags: MessageFlags.Ephemeral, allowedMentions: noPings });
    let content = 'Dibatalkan. Preferensi tidak berubah.';
    if (decision.confirmed) {
      const key = agent.buildConversationKey(i.guildId, i.user.id);
      if (!decision.value) {
        remove(i.guildId, i.user.id);
        content = 'Preferensimu sudah dihapus.';
      } else if (!profiles.has(key) && profiles.size >= limit) {
        content = 'Penyimpanan sementara penuh. Preferensi belum disimpan.';
      } else {
        profiles.set(key, decision.value);
        agent.preferencesChanged(key);
        content = 'Preferensi disimpan. ' + describe(decision.value) + '\n' + NOTICE;
      }
    }
    await i.editReply({ content, components: [], allowedMentions: noPings });
  }
  return { command, button, get, remove, cancel: previews.clear };
}

module.exports = { createSmartMemory, memoryCommand, PREFIX };
