'use strict';

const { randomBytes } = require('node:crypto');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { appreciationModal, readFormFields } = require('./appreciation-form');
const { formUpload } = require('./appreciation-certificate');
const { buildAppreciationDraft, formatAppreciation, validateAppreciation } = require('./appreciation');
const { achievementRoom } = require('../community-help');
const store = require('./store');

// No member input enters the owner chat session or Ops store before confirmation.
const previews = new Map();
const cooldowns = new Map();
const TTL = 5 * 60_000;
const limit = 200;
const noPing = { parse: [] };
const expired = 'Form ini sudah kedaluwarsa atau milik orang lain. Mulai lagi dengan “mau upload achievement”.';
function sweep(now) {
  for (const [key, item] of previews) if (now >= item.expires) previews.delete(key);
  for (const [key, until] of cooldowns) if (now >= until) cooldowns.delete(key);
}
setInterval(() => sweep(Date.now()), TTL).unref();

function atCapacity(userId) {
  const active = ['pending', 'publishing', 'revising', 'scheduled']
    .flatMap(status => store.listDraftsByStatus(status))
    .filter(d => d.externalId?.startsWith('member-award:'));
  return active.length >= 30 || active.some(d => d.createdBy === userId);
}

async function handleRequest(interaction, { findAchievementReview, createDraftPanel }, now = Date.now()) {
  const { customId, guild, guildId, channelId, user } = interaction;
  const match = /^ops:award(open|preview|confirm|edit|cancel):(\d{17,20})(?::([a-f0-9]{24}))?$/.exec(customId);
  const reply = content => interaction.reply({ content, ephemeral: true, allowedMentions: noPing });
  if (!match || !guildId || guildId !== process.env.DISCORD_GUILD_ID || guild?.id !== guildId
    || !channelId || !process.env.OWNER_ID || !interaction.member || user?.bot || user?.id !== match[2]
    || achievementRoom(guild)?.id !== channelId) return reply(expired);
  const [, action, id, key] = match;
  if (action === 'preview' ? !interaction.isModalSubmit?.() : !interaction.isButton?.()) return reply(expired);
  sweep(now);
  const scope = [guildId, channelId, id].join(':');
  if (action === 'open' && !key) return interaction.showModal(appreciationModal(id, { proposal: true }));
  if (action === 'preview' && !key) {
    let data;
    try {
      data = validateAppreciation(readFormFields(interaction.fields));
    } catch {
      return reply('Isi nama dan hasil tanpa link atau mention. Maksimal 8 pemain, masing-masing 60 karakter termasuk nama game.');
    }
    let file;
    try { file = formUpload(interaction.fields); }
    catch { return reply('Pilih satu sertifikat PNG atau JPG maksimal 8 MiB, atau kosongkan kolom sertifikat. Belum ada yang dikirim ke owner.'); }
    const token = randomBytes(12).toString('hex');
    const content = ['🏅 **Pratinjau privat**', formatAppreciation(data), '',
      file ? `📎 **Sertifikat** · ${file.contentType === 'image/png' ? 'PNG' : 'JPG'} · ${Math.ceil(file.size / 1024)} KiB. Jika memilih Ubah, pilih ulang gambarnya.` : 'Tanpa sertifikat.',
      file ? 'Setelah konfirmasi, Hengs akan mengirim gambar asli ke ruang review privat. Gambar bisa ikut dipublikasikan oleh owner.' : '',
      'Hanya owner yang meninjau dan menerbitkan. Belum ada yang diumumkan. Pratinjau berlaku 5 menit.'].join('\n');
    if (content.length > 2000) return reply('Detail terlalu panjang untuk pratinjau. Singkat bagian pemain atau hasil ya.');
    if (previews.size >= limit && !previews.has(scope)) return reply('Form sedang ramai. Coba beberapa menit lagi.');
    previews.set(scope, { data, file, token, expires: now + TTL });
    const button = (verb, label, style) => new ButtonBuilder()
      .setCustomId(['ops', 'award' + verb, id, token].join(':')).setLabel(label).setStyle(style);
    return interaction.reply({ content, ephemeral: true, allowedMentions: noPing, components: [
      new ActionRowBuilder().addComponents(button('confirm', 'Kirim ke owner', ButtonStyle.Primary),
        button('edit', 'Ubah', ButtonStyle.Secondary), button('cancel', 'Batal', ButtonStyle.Secondary)),
    ] });
  }
  const item = previews.get(scope);
  if (!item || item.token !== key) return reply(expired);
  previews.delete(scope);
  if (action === 'edit') return interaction.showModal(appreciationModal(id, { proposal: true, data: item.data }));
  const finish = content => interaction.update({ content, components: [], allowedMentions: noPing });
  if (action === 'cancel') return finish('Pengajuan dibatalkan. Tidak ada yang dikirim.');
  if (action !== 'confirm') return reply(expired);
  if (cooldowns.has(id) || cooldowns.size >= limit) {
    return finish('Tunggu pengajuan sebelumnya selesai ditinjau atau coba beberapa menit lagi.');
  }
  cooldowns.set(id, now + TTL);
  await interaction.deferUpdate();
  const respond = content => interaction.editReply({ content, components: [], allowedMentions: noPing });
  try {
    // No await from the backlog check to the synchronous store reservation.
    if (atCapacity(id)) return respond('Tunggu pengajuan sebelumnya selesai ditinjau atau coba beberapa menit lagi.');
    if (!findAchievementReview(guild)) throw new Error('REVIEW_UNAVAILABLE');
    const result = await createDraftPanel(guild, {
      ...buildAppreciationDraft(item.data), source: 'discord', createdBy: id,
      externalId: 'member-award:' + interaction.id, brief: 'Pengajuan anggota. Periksa hasil dan pilih galeri sebelum menerbitkan.',
    }, { file: item.file, interaction, confirmed: true });
    if (!result.created) return respond('Pengajuan ini sudah ada. Draf dan lampiran sebelumnya tidak diubah.');
  } catch {
    console.warn('[ops] MEMBER_AWARD_REVIEW_UNAVAILABLE');
    return respond('Pengajuan belum terkonfirmasi. ' + (item.file ? 'Periksa PNG/JPG, maksimum 8 MiB dan 8 juta piksel. ' : '')
      + 'Minta owner memeriksa ruang review sebelum mengirim lagi.');
  }
  return respond((item.file ? 'Pengajuan dan sertifikat masuk ke ruang review owner.' : 'Pengajuan masuk ke ruang review owner.')
    + ' Belum ada publikasi atau tag.');
}

module.exports = { handleRequest };
