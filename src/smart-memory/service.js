'use strict';

const { MessageFlags } = require('discord.js');
const { CHOICES, describe, validPreferences } = require('./preferences');
const { createPreviews, PREFIX } = require('./preview');
const { createPreferenceStore, LIMIT } = require('./store');

const ACTIONS = { view: 'Lihat', set: 'Atur', suggest: 'Sarankan dari chat privat', forget: 'Hapus' };
const FIELDS = { style: 'gaya', length: 'panjang', approach: 'cara' };
const DEFAULTS = { style: 'auto', length: 'balanced', approach: 'auto', voice: false };
const NOTICE = 'Pilihan berlaku di /hengs ask privat dan tetap tersimpan setelah restart. VC hanya memakai gaya jawaban jika kamu izinkan. Isi chat privat tidak ikut dibacakan.';
const UNAVAILABLE = 'Penyimpanan preferensi bermasalah. Izin lama bisa berlaku lagi setelah restart. Coba lagi dan cek /hengs memory sebelum memakai VC.';
const FULL = 'Penyimpanan penuh. Preferensi belum disimpan.';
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
  return sub.addBooleanOption(o => o.setName('suara').setDescription('Izinkan preferensi ini di VC untuk giliranmu. Bawaan tidak diizinkan.'));
}

function createSmartMemory({ home, agent, now, limit = LIMIT, profiles = createPreferenceStore(),
  onVoiceChange = () => {}, log = code => console.warn('[preferences] ' + code) }) {
  const previews = createPreviews({ now });
  const suspended = new Set();
  const allowed = (guild, user) => guild === home && typeof guild === 'string' && typeof user === 'string'
    && /^\d{17,20}$/.test(guild) && /^\d{17,20}$/.test(user);
  const authorized = i => !i.user.bot && allowed(i.guildId, i.user.id);
  const send = (i, content) => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: noPings });
  function get(guild, user) {
    if (!allowed(guild, user)) return;
    const key = agent.buildConversationKey(guild, user);
    if (suspended.has(key)) return;
    try { return profiles.get(key); }
    catch { log('READ_FAILED'); return undefined; }
  }
  function forVoice(guild, user) {
    const profile = get(guild, user);
    return profile?.voice === true ? profile : undefined;
  }
  function apply(guild, user, value) {
    const key = agent.buildConversationKey(guild, user);
    let prior;
    try {
      prior = profiles.get(key);
      if (!value && !prior) return true;
      if (value && !prior && profiles.size >= limit) return FULL;
      if (value) profiles.set(key, value);
      else profiles.delete(key);
    } catch {
      // Do not continue using a previous grant after an unsuccessful revocation.
      if (prior) suspended.add(key);
      agent.preferencesChanged(key);
      onVoiceChange(guild, user);
      log('WRITE_FAILED');
      return false;
    }
    suspended.delete(key);
    agent.preferencesChanged(key);
    if (prior?.voice || value?.voice) onVoiceChange(guild, user);
    return true;
  }
  function remove(guild, user) {
    if (!allowed(guild, user)) return;
    previews.clear(guild, user);
    return apply(guild, user, null);
  }

  async function command(i) {
    if (!authorized(i)) return send(i, 'Preferensi pribadi hanya tersedia di server utama.');
    const user = i.user.id;
    const key = agent.buildConversationKey(i.guildId, user);
    let current;
    try { current = profiles.get(key); }
    catch { log('READ_FAILED'); return send(i, UNAVAILABLE); }
    const selected = {};
    for (const [key, name] of Object.entries(FIELDS)) {
      const value = i.options.getString(name);
      if (value != null) selected[key] = value;
    }
    const voice = i.options.getBoolean?.('suara');
    if (voice != null && typeof voice !== 'boolean') return send(i, 'Pilihan suara tidak dikenali.');
    const editing = Object.keys(selected).length > 0 || voice != null;
    const action = i.options.getString('aksi') ?? (editing ? 'set' : 'view');
    if (!Object.hasOwn(ACTIONS, action) || (action !== 'set' && editing)) {
      return send(i, 'Pilih Atur untuk mengubah gaya, panjang, cara menjelaskan atau izin suara.');
    }
    if (action === 'view') {
      return send(i, [suspended.has(key) ? 'Perubahan terakhir gagal. Pemakaian dijeda sampai disimpan ulang. Data lama masih tersimpan.' : '',
        current ? describe(current) : 'Belum ada preferensi tersimpan.', NOTICE,
        'Pilih Atur atau Sarankan untuk melihat pratinjau. Pilih Hapus untuk melupakan preferensi.'].join('\n'));
    }
    if (action === 'forget') {
      if (!current) return send(i, 'Belum ada preferensi tersimpan.');
      return previews.preview(i, null, 'Riwayat tanya jawab privat juga akan dikosongkan.'
        + (current.voice ? ' Izin suara dicabut dan sesi VC aktifmu ditutup.' : ''));
    }
    const hints = action === 'suggest' ? agent.privatePreferenceHints(agent.buildConversationKey(i.guildId, user)) : selected;
    if (!Object.keys(hints).length && voice == null) {
      return send(i, action === 'suggest' ? 'Belum ada petunjuk yang cukup dari chat privatmu. Pilih Atur untuk mengisi sendiri.'
        : 'Pilih gaya, panjang, cara menjelaskan atau izin suara.');
    }
    const draft = { ...DEFAULTS, ...current };
    if (suspended.has(key)) draft.voice = false;
    if (voice != null) draft.voice = voice;
    for (const key of Object.keys(FIELDS)) if (Object.hasOwn(hints, key)) draft[key] = hints[key];
    if (!validPreferences(draft)) return send(i, 'Pilihan preferensimu tidak dikenali.');
    return previews.preview(i, draft, NOTICE + '\nMenyimpan mengosongkan riwayat chat privat.'
      + (draft.voice || current?.voice ? ' Sesi suara aktifmu akan ditutup. Bot lain di VC dapat mendengar jawaban.' : ''));
  }

  async function button(i) {
    if (!authorized(i)) return send(i, EXPIRED);
    // A failed acknowledgement must not change state. Recheck freshness after the await.
    await i.deferUpdate();
    const decision = previews.consume(i);
    if (!decision) return i.followUp({ content: EXPIRED, flags: MessageFlags.Ephemeral, allowedMentions: noPings });
    let content = 'Dibatalkan. Preferensi tidak berubah.';
    if (decision.confirmed) {
      if (!decision.value) {
        content = remove(i.guildId, i.user.id) ? 'Preferensimu sudah dihapus.' : UNAVAILABLE;
      } else {
        const saved = apply(i.guildId, i.user.id, decision.value);
        content = saved === true ? 'Preferensi disimpan. ' + describe(decision.value) + '\n' + NOTICE
          : saved === FULL ? FULL : UNAVAILABLE;
      }
    }
    await i.editReply({ content, components: [], allowedMentions: noPings });
  }
  return { command, button, get, forVoice, remove, cancel: previews.clear };
}

module.exports = { createSmartMemory, memoryCommand, PREFIX };
