'use strict';

const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, escapeMarkdown } = require('discord.js');
const { appreciationRevision, statusButton } = require('./appreciation-form');
const { readAppreciationDraft } = require('./appreciation');
const { validReview, overdue, deadlineMs, rejectionReason } = require('./achievement-policy');
const { deadline, closed } = require('./achievement-session');
const store = require('./store');

const noPing = { parse: [] };
const resubmit = 'Ketik “mau upload achievement” di ruang perintah untuk mengajukan lagi.';
const timedOut = '⏳ Waktu review 24 jam sudah habis. ' + resubmit;

function statusText(draft, now = Date.now()) {
  if (!draft) return 'Belum ada pengajuan yang bisa ditampilkan.';
  const data = readAppreciationDraft(draft);
  const title = '**' + escapeMarkdown(data.recipient) + '**' + (data.occasion ? ' · ' + escapeMarkdown(data.occasion) : '');
  const decision = draft.memberReview?.decision;
  if (decision === 'rejected') {
    const reason = rejectionReason(draft.memberReview.reason);
    return title + '\nPengajuan ditolak owner. ' + (reason ? 'Alasannya “' + escapeMarkdown(reason) + '”.' : 'Hubungi owner untuk alasannya.') + '\n' + resubmit;
  }
  if (decision === 'expired' || overdue(draft, now)) return title + '\n' + timedOut;
  const labels = { published: 'Sudah diterbitkan.', discarded: 'Pengajuan ditutup. ' + resubmit,
    publishing: 'Publikasi sedang diproses.', scheduled: 'Sudah dijadwalkan.', revising: 'Sedang diperiksa.' };
  const pending = 'Menunggu review owner.' + (validReview(draft) ? ' Batas review ' + deadline(deadlineMs(draft)) + '.' : '');
  return title + '\n' + (labels[draft.status] || pending);
}

function receipt(draft, content) {
  return { ...closed(content), components: [new ActionRowBuilder().addComponents(statusButton(draft.createdBy, draft.id))] };
}

function rejectionButton(draft) {
  return new ButtonBuilder().setCustomId('ops:rejectaward:' + draft.id + ':' + appreciationRevision(draft))
    .setLabel('Tolak dan beri alasan').setStyle(ButtonStyle.Danger);
}

function closedPanel(draft) {
  return { ...closed(draft.memberReview.decision === 'expired'
    ? '⏳ Waktu review 24 jam habis. Pengaju bisa mengirim ulang.'
    : 'Pengajuan ditolak. Alasan tersedia secara privat untuk pengaju.'), attachments: [] };
}

async function refreshPanel(guild, draft, editStoredPanel) {
  try {
    if (await editStoredPanel(guild, draft)) return true;
  } catch { /* The decision is already final. Never repeat delivery to fix a panel. */ }
  console.warn('[ops] AWARD_REVIEW_PANEL_UNAVAILABLE');
  return false;
}

async function reject(interaction, { findAchievementReview, editStoredPanel }) {
  const { guild, guildId, channelId, user, message } = interaction;
  const match = /^ops:rejectaward(form)?:([a-f0-9]{16}):([a-f0-9]{16})$/.exec(interaction.customId);
  const reply = content => interaction.reply({ content, ephemeral: true, allowedMentions: noPing });
  const invalid = 'Hanya owner bisa menolak dari panel review terbaru yang masih aktif.';
  if (!match || (match[1] ? !interaction.isModalSubmit?.() : !interaction.isButton?.())
    || !process.env.OWNER_ID || user?.id !== process.env.OWNER_ID || !guildId || guildId !== process.env.DISCORD_GUILD_ID
    || guild?.id !== guildId || !channelId || findAchievementReview(guild)?.id !== channelId) return reply(invalid);
  const draft = store.getDraft(match[2]);
  if (!validReview(draft) || draft.status !== 'pending' || overdue(draft) || draft.panel?.channelId !== channelId
    || !message?.id || message.id !== draft.panel.messageId || message.author?.id !== guild.client.user.id
    || appreciationRevision(draft) !== match[3]) return reply(invalid);
  if (!match[1]) {
    const field = new TextInputBuilder().setCustomId('reason').setLabel('Alasan untuk pengaju')
      .setStyle(TextInputStyle.Paragraph).setRequired(true).setMinLength(3).setMaxLength(300)
      .setPlaceholder('Misalnya, nama tim di sertifikat berbeda. Periksa lagi nama timnya.');
    return interaction.showModal(new ModalBuilder().setTitle('Tolak pengajuan dan beri alasan')
      .setCustomId('ops:rejectawardform:' + draft.id + ':' + match[3])
      .addComponents(new ActionRowBuilder().addComponents(field)));
  }
  const reason = rejectionReason(interaction.fields.getTextInputValue('reason'));
  if (!reason) return reply('Isi alasan 3 sampai 300 karakter tanpa tautan atau mention. Draf masih menunggu review.');
  const final = store.finalizeDraft(draft.id, 'discarded', user.id, null, { kind: 'rejected', reason, revision: match[3] });
  if (!final) return reply(invalid);
  // A terminal claim precedes every network call. A lost response cannot produce a second DM.
  let deferred = false;
  try { await interaction.deferReply({ ephemeral: true }); deferred = true; }
  catch { console.warn('[ops] AWARD_REJECTION_ACK_FAILED'); }
  let notified = false;
  try {
    const applicant = await guild.members.fetch({ user: final.createdBy, force: true, cache: false });
    if (applicant?.id !== final.createdBy || applicant.guild?.id !== guildId || applicant.user?.bot !== false
      || applicant.user.id !== final.createdBy) throw new Error('AWARD_MEMBER_UNAVAILABLE');
    await applicant.user.send({ content: statusText(final), allowedMentions: noPing, nonce: interaction.id, enforceNonce: true });
    notified = true;
  } catch { console.warn('[ops] AWARD_DM_UNCONFIRMED'); }
  const refreshed = await refreshPanel(guild, final, editStoredPanel);
  if (deferred) await interaction.editReply({ content: 'Pengajuan ditolak. '
    + (notified ? 'Alasan terkirim lewat DM.' : 'DM belum terkonfirmasi. Pengaju bisa membuka Cek status.')
    + (refreshed ? '' : ' Panel lama belum diperbarui.'), allowedMentions: noPing });
}

async function expireReviews(client, editStoredPanel, now = Date.now()) {
  const due = store.listDraftsByStatus('pending').filter(d => overdue(d, now));
  if (!due.length) return;
  const guild = client.guilds?.cache?.get(process.env.DISCORD_GUILD_ID);
  for (const draft of due) {
    const final = store.finalizeDraft(draft.id, 'discarded', 'system', null, { kind: 'expired', now });
    if (final) await refreshPanel(guild, final, editStoredPanel);
  }
}

module.exports = { statusText, receipt, rejectionButton, closedPanel, reject, expireReviews };
