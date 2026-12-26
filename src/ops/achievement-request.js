'use strict';

const { randomBytes } = require('node:crypto');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { appreciationModal, readFormFields } = require('./appreciation-form');
const { formUpload } = require('./appreciation-certificate');
const { buildAppreciationDraft, formatAppreciation, validateAppreciation } = require('./appreciation');
const { achievementRoom } = require('../community-help');
const store = require('./store');
const session = require('./achievement-session');
const { statusText, receipt } = require('./achievement-review');
const { deadlineMs } = require('./achievement-policy');
const { readRosterSelection, tagSelection, validateMembers, contentHash, rosterModal, PAGE_SIZE } = require('./appreciation-tags');

// No member input enters the owner chat session or Ops store before confirmation.
const submitting = new Set();
const failedUntil = new Map();
function coolingDown(scope, now) {
  for (const [key, until] of failedUntil) if (until <= now) failedUntil.delete(key);
  return failedUntil.has(scope) || failedUntil.size + submitting.size >= session.MAX;
}
const noPing = { parse: [] };
const expired = 'Form ini sudah kedaluwarsa atau milik orang lain. Mulai lagi dengan “mau upload achievement”.';
const nonce = () => randomBytes(12).toString('hex');

function previewPayload(item, id) {
  const { data, file, token, draft } = item;
  const body = formatAppreciation(data, tagSelection(draft).byPlayer);
  const notes = [
    file ? `📎 **Sertifikat** · ${file.contentType === 'image/png' ? 'PNG' : 'JPG'} · ${Math.ceil(file.size / 1024)} KiB. Jika memilih Ubah, pilih ulang gambarnya.` : 'Tanpa sertifikat.',
    file ? 'Setelah konfirmasi, gambar asli masuk ke ruang review privat dan bisa ikut dipublikasikan.' : '',
    data.players ? 'Pilih **Tag pemain** untuk memasangkan akun. Boleh kosong. Ubah detail akan mereset tag.' : '',
    'Hanya owner yang menerbitkan. Pemain baru diberi tahu saat terbit.',
    '⏳ Pratinjau 10 menit, berakhir ' + session.deadline(item.expires) + '.',
  ].filter(Boolean).join('\n');
  const title = '🏅 **Pratinjau privat**';
  const content = [title, body, '', notes].join('\n');
  const button = (verb, label, style = ButtonStyle.Secondary) => new ButtonBuilder()
    .setCustomId(['ops', 'award' + verb, id, token].join(':')).setLabel(label).setStyle(style);
  const components = [new ActionRowBuilder().addComponents(button('confirm', 'Kirim ke owner', ButtonStyle.Primary),
    button('edit', 'Ubah'), button('cancel', 'Batal'))];
  const count = data.players?.split('; ').length || 0;
  if (count) {
    const tags = new ActionRowBuilder().addComponents(button('pick0', count > PAGE_SIZE ? 'Tag pemain 1-5' : 'Tag pemain'));
    if (count > PAGE_SIZE) tags.addComponents(button('pick1', count === 6 ? 'Tag pemain 6' : 'Tag pemain 6-' + count));
    components.push(tags);
  }
  const long = content.length > 2000;
  return { content: long ? title + '\n' + notes : content, components, allowedMentions: noPing,
    embeds: long ? [new EmbedBuilder().setDescription(body)] : [] };
}

async function applyPlayers(interaction, scope, item, page, now) {
  const started = Date.now();
  const key = item.token;
  const actor = interaction.user.id;
  await interaction.deferUpdate();
  const fail = content => interaction.followUp({ content, ephemeral: true, allowedMentions: noPing });
  let selection;
  try {
    selection = readRosterSelection(item.draft, page, interaction.fields);
    await validateMembers(interaction.guild, selection.ids);
  } catch {
    return fail('Tag belum diubah. Pilih anggota server yang berbeda di setiap baris, atau kosongkan.');
  }
  if (session.current(scope, now + Date.now() - started) !== item || item.token !== key) return fail(expired);
  const next = { ...item, draft: buildAppreciationDraft(item.data), token: nonce() };
  if (selection.ids.length) next.draft.appreciationTags = { version: 1, memberIds: selection.ids,
    playerIndexes: selection.indexes, selectedBy: actor, contentHash: contentHash(next.draft) };
  item.pendingEdit = interaction.editReply(previewPayload(next, actor));
  try {
    await item.pendingEdit;
    if (session.current(scope, now + Date.now() - started) !== item) return;
    item.draft = next.draft;
    item.token = next.token;
  } finally { delete item.pendingEdit; }
}

async function handleRequest(interaction, { findAchievementReview, createDraftPanel }, now = Date.now()) {
  const { customId, guild, guildId, channelId, user } = interaction;
  const match = /^ops:award(open|preview|status|confirm|edit|cancel|pick[01]|apply[01]):(\d{17,20})(?::([a-f0-9]{16}|[a-f0-9]{24}))?$/.exec(customId);
  const reply = content => interaction.reply({ content, ephemeral: true, allowedMentions: noPing });
  if (!match || !guildId || guildId !== process.env.DISCORD_GUILD_ID || guild?.id !== guildId
    || !channelId || !process.env.OWNER_ID || !interaction.member || user?.bot || user?.id !== match[2]
    || achievementRoom(guild)?.id !== channelId) return reply(expired);
  const [, action, id, key] = match;
  const modal = action === 'preview' || action.startsWith('apply');
  if (modal ? !interaction.isModalSubmit?.() : !interaction.isButton?.()) return reply(expired);
  const scope = [guildId, channelId, id].join(':');
  if (action === 'status') {
    const { current, latest } = store.applicantStatus(id, key, now);
    return reply(statusText(key ? latest : current || latest, now));
  }
  if (action === 'open' && !key) {
    if (interaction.message?.createdTimestamp + session.TTL <= now) return reply(expired);
    const { current } = store.applicantStatus(id, null, now);
    if (current) return reply('Masih ada pengajuan aktif. ' + statusText(current, now));
    if (coolingDown(scope, now)) return reply('Pengajuan sebelumnya belum terkonfirmasi. Coba lagi dalam lima menit.');
    return interaction.showModal(appreciationModal(id, { proposal: true }));
  }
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
    const item = { data, draft: buildAppreciationDraft(data), file, token: nonce(),
      expires: now + session.TTL, edit: payload => interaction.editReply(payload) };
    if (!session.remember(scope, item, now)) return reply('Form sedang ramai. Coba beberapa menit lagi.');
    try { return await interaction.reply({ ...previewPayload(item, id), ephemeral: true }); }
    catch (error) { session.consume(scope, item); throw error; }
  }
  const item = session.current(scope, now);
  if (!item || item.token !== key || item.updating) return reply(expired);
  if (action.startsWith('pick') || action.startsWith('apply')) {
    const page = Number(action.at(-1));
    if (!item.data.players || item.data.players.split('; ').length <= page * PAGE_SIZE) return reply(expired);
    if (modal) {
      item.updating = true;
      try { return await applyPlayers(interaction, scope, item, page, now); }
      finally { item.updating = false; }
    }
    return interaction.showModal(rosterModal(item.draft, page, key).setCustomId('ops:awardapply' + page + ':' + id + ':' + key));
  }
  if (action === 'edit') {
    item.updating = true;
    try { await interaction.showModal(appreciationModal(id, { proposal: true, data: item.data })); }
    finally { item.updating = false; }
    return session.retire(scope, item, 'Form perubahan dibuka. Pilih ulang sertifikat dan tag jika perlu.');
  }
  if (action === 'cancel') {
    session.consume(scope, item);
    return interaction.update(session.closed('Pengajuan dibatalkan. Tidak ada yang dikirim.'));
  }
  if (action !== 'confirm') return reply(expired);
  if (submitting.has(scope)) return reply('Pengajuan sedang diproses. Cek status sebentar lagi.');
  if (coolingDown(scope, now)) return reply('Tunggu lima menit sebelum mencoba lagi.');
  submitting.add(scope);
  session.consume(scope, item);
  let response;
  try {
    await interaction.deferUpdate();
    const { memberIds, byPlayer } = tagSelection(item.draft);
    if (memberIds.length) await validateMembers(guild, memberIds);
    // No await from the backlog check to the synchronous store reservation.
    const { current, full } = store.applicantStatus(id, null, now);
    if (current) return interaction.editReply(receipt(current, 'Pengajuan sudah ada. ' + statusText(current, now)));
    if (full) return interaction.editReply(session.closed('Antrean review penuh. Coba beberapa menit lagi.'));
    if (!findAchievementReview(guild)) throw new Error('REVIEW_UNAVAILABLE');
    const result = await createDraftPanel(guild, {
      ...buildAppreciationDraft(item.data), source: 'discord', createdBy: id,
      externalId: 'member-award:' + interaction.id, brief: 'Pengajuan anggota. Periksa hasil dan pilih galeri sebelum menerbitkan.',
    }, { file: item.file, interaction, confirmed: true,
      tags: memberIds.length ? { ids: memberIds, indexes: [...byPlayer.keys()] } : undefined });
    const text = result.created
      ? (item.file ? 'Pengajuan dan sertifikat masuk ke ruang review owner.' : 'Pengajuan masuk ke ruang review owner.')
        + ' Belum ada publikasi atau notifikasi pemain. Batas review 24 jam ' + session.deadline(deadlineMs(result.draft)) + '.'
      : 'Pengajuan ini sudah ada. Draf dan lampiran sebelumnya tidak diubah.';
    response = receipt(result.draft, text);
  } catch {
    failedUntil.set(scope, Date.now() + 5 * 60_000);
    console.warn('[ops] MEMBER_AWARD_REVIEW_UNAVAILABLE');
    response = session.closed('Pengajuan belum terkonfirmasi. ' + (item.file ? 'Periksa PNG/JPG, maksimum 8 MiB dan 8 juta piksel. ' : '')
      + 'Periksa tag dan Cek status sebelum mencoba lagi dalam lima menit.');
  } finally { submitting.delete(scope); }
  return interaction.editReply(response);
}

module.exports = { handleRequest };
