const fs = require('node:fs');
const path = require('node:path');
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder,
  escapeMarkdown,
  PermissionFlagsBits,
} = require('discord.js');
const store = require('./store');
const { formatWib, parseScheduleInput } = require('./time');
const { isOwner, isEditor } = require('./permissions');
const { buildAppreciationDraft, isAppreciationDraft, readAppreciationDraft, formatAppreciation, formatRoster, TAG_TIP } = require('./appreciation');
const pending = require('./appreciation-pending');
const { tagSelection, validateMembers, roster, rosterModal, readRosterSelection, PAGE_SIZE } = require('./appreciation-tags');
const { appreciationModal, appreciationRevision, readFormFields } = require('./appreciation-form');
const { renderAppreciationCard } = require('../utils/appreciation-card');
const certificate = require('./appreciation-certificate');
const { inspectPublishHistory } = require('./publish-recovery');
const { handleRequest } = require('./achievement-request');
const review = require('./achievement-review');
const { validReview, reviewBlocked, overdue, deadlineMs } = require('./achievement-policy');
const { deadline } = require('./achievement-session');
const { galleryChannel, validTarget } = require('./achievement-gallery');
const { slugOf } = require('../guilds/channel-style');

const DATA_DIR = process.env.OPS_DATA_DIR
  ? path.resolve(process.env.OPS_DATA_DIR)
  : path.join(__dirname, '..', '..', 'data');
const CANOX_INBOX = path.join(DATA_DIR, 'canox-ops-inbox.json');
let inboxTimer = null;
let inboxBusy = false;
let scheduleTimer = null;
let scheduleBusy = false;

function isValidDraftId(draftId) {
  return /^(?:[a-f0-9]{12}|[a-f0-9]{16})$/.test(draftId || '');
}

function isSendableTextChannel(channel) {
  return Boolean(channel?.isTextBased?.() && typeof channel.send === 'function');
}

function findTextChannel(guild, envNames, nameNeedles) {
  for (const envName of envNames) {
    const channelId = process.env[envName];
    const channel = channelId && guild.channels.cache.get(channelId);
    if (isSendableTextChannel(channel)) return channel;
  }
  return guild.channels.cache.find(channel =>
    isSendableTextChannel(channel)
      && nameNeedles.some(needle => channel.name.toLowerCase().includes(needle)),
  ) || null;
}

function findSettingsChannel(guild) {
  // Jangan fallback ke BOT_CHANNEL_ID: draft operasional bisa berisi konteks internal
  // yang tidak pantas terlihat di channel bot umum.
  const configured = findTextChannel(guild, ['BOT_SETTINGS_CHANNEL_ID'], []);
  if (configured) return configured;
  const exactNames = new Set(['bot-settings', '🎛️・bot-settings']);
  return guild.channels.cache.find(channel =>
    isSendableTextChannel(channel) && exactNames.has(channel.name.toLowerCase()),
  ) || null;
}

function findAnnouncementsChannel(guild) {
  return findTextChannel(guild, ['ANNOUNCE_CHANNEL_ID'], []);
}

// Resolve from the configured Ops category, never a similar name elsewhere.
// A missing review room never sends a member's certificate into general Ops.
function findAchievementReview(guild) {
  if (!guild?.id || guild.id !== process.env.DISCORD_GUILD_ID) return null;
  const settings = guild.channels.cache.get(process.env.BOT_SETTINGS_CHANNEL_ID);
  if (!settings || settings.guildId !== guild.id) return null;
  const rooms = [...guild.channels.cache.values()].filter(c => c.type === 0 && slugOf(c.name) === 'achievement-review');
  if (rooms.length !== 1 || !process.env.OWNER_ID) return null;
  const room = rooms[0];
  if (!settings.parentId || room.parentId !== settings.parentId || room.id === settings.id) return null;
  return certificate.privateChannel(room, guild) ? room : null;
}

function draftEmbed(draft) {
  const source = draft.source === 'canox' ? 'Canox' : 'Discord';
  const color = draft.status === 'published' ? 0x57F287
    : draft.status === 'discarded' ? 0xED4245
      : draft.status === 'scheduled' ? 0x9B59B6
      : ['publishing', 'revising'].includes(draft.status) ? 0x5865F2
        : 0xFEE75C;
  const status = {
    pending: 'Menunggu persetujuan owner',
    revising: 'Sedang dibuatkan revisi',
    scheduled: 'Terjadwal',
    publishing: 'Sedang dipublikasikan',
    published: 'Sudah dipublikasikan',
    discarded: 'Dibuang',
  }[draft.status] || draft.status;
  const kindLabel = draft.kind === 'project' ? '🧭 Tugas proyek' : '📋 Draft';
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(`${kindLabel}: ${draft.title}`.slice(0, 256))
    .setDescription(draft.body || '_Tidak ada isi_')
    .addFields(
      { name: 'Status', value: status, inline: true },
      { name: 'Sumber', value: source, inline: true },
      { name: 'ID', value: `\`${draft.id}\``, inline: true },
    )
    .setFooter({ text: draft.kind === 'project'
      ? 'Ops Hub · rencana privat, owner memutuskan langkah berikutnya'
      : 'Ops Hub · editor merevisi, owner memutuskan final' })
    .setTimestamp(new Date(draft.createdAt));
  if (draft.brief) {
    embed.addFields({
      name: 'Konteks / sumber',
      value: draft.brief.slice(0, 1024),
      inline: false,
    });
  }
  if (draft.lastRevisedAt) {
    const revisionCount = Array.isArray(draft.revisions) ? draft.revisions.length : 1;
    embed.addFields({
      name: 'Revisi',
      value: `${revisionCount}x · terakhir: ${draft.lastRevisionKind || 'edit'}`,
      inline: false,
    });
  }
  if (draft.schedule?.at) {
    const retry = Number(draft.schedule.attempts) > 0
      ? `\nPercobaan ulang: ${draft.schedule.attempts}/3 · ${formatWib(draft.schedule.nextAttemptAt)}`
      : '';
    embed.addFields({
      name: 'Jadwal tayang (WIB)',
      value: `${formatWib(draft.schedule.at)}${retry}`,
      inline: false,
    });
  } else if (draft.status === 'pending' && draft.lastSchedule?.status === 'failed') {
    embed.addFields({
      name: 'Jadwal terakhir gagal',
      value: 'Tiga percobaan gagal. Review lalu jadwalkan ulang atau Publish Now.',
      inline: false,
    });
  }
  return embed;
}

function publicEmbed(draft) {
  return new EmbedBuilder()
    .setColor(0xFFD700)
    .setTitle(`📢 ${draft.title}`.slice(0, 256))
    .setDescription(draft.body)
    // ID memungkinkan pemulihan aman bila proses mati setelah Discord menerima
    // pengumuman tetapi sebelum state lokal sempat ditandai published.
    .setFooter({ text: `Hengs Ops Hub · Draft ID: ${draft.id}` })
    .setTimestamp();
}

async function draftPayload(draft, { publicView = false, edit = false, renderCard = renderAppreciationCard, logger = console } = {}) {
  if (!publicView && draft.status === 'discarded' && validReview(draft) && draft.memberReview.decision) {
    return review.closedPanel(draft);
  }
  const embed = publicView ? publicEmbed(draft) : draftEmbed(draft);
  const payload = {
    embeds: [embed],
    ...(publicView ? {} : { components: approvalRow(draft) }),
    allowedMentions: { parse: [] },
    ...(edit ? { attachments: [] } : {}),
  };
  const appreciation = readAppreciationDraft(draft);
  if (appreciation) {
    const { memberIds, byPlayer } = tagSelection(draft);
    // Mentions go in message content on publication. Keep the same rows in the private embed.
    const details = publicView && byPlayer.size ? { ...appreciation, players: undefined } : appreciation;
    embed.setDescription(formatAppreciation(details, byPlayer));
    if (!publicView) {
      let tagNote = appreciation.players ? TAG_TIP : 'Pilih Tag anggota jika ingin memberi notifikasi saat Publish.';
      if (byPlayer.size) tagNote = 'Cek pasangan nama dan akun di atas. Notifikasi hanya saat Publish.';
      else if (memberIds.length) {
        tagNote = memberIds.map(id => `<@${id}>`).join(' ') + '\nNotifikasi hanya saat Publish.';
        if (appreciation.players) tagNote += ' Tag lama belum berpasangan. Menyimpan pasangan baru mengganti daftar ini.';
      }
      if (validReview(draft)) {
        tagNote = byPlayer.size ? 'Pengaju memilih akun di atas. Notifikasi hanya saat terbit.' : 'Tanpa tag. Hanya pengaju yang memilih akun.';
        if (draft.status === 'pending') embed.addFields({ name: 'Batas review 24 jam', value: deadline(deadlineMs(draft)) });
      }
      embed.addFields({ name: 'Tag anggota (opsional)', value: tagNote });
      const ref = draft.appreciationCertificate;
      const value = !ref ? 'Belum ada. Klik Sertifikat untuk memilih satu PNG atau JPG, maksimal 8 MiB dan 8 juta piksel.'
        : certificate.validReference(ref, draft)
          ? `[Lihat gambar asli](https://discord.com/channels/${ref.guildId}/${ref.channelId}/${ref.messageId})\nIkut terkirim saat Publish. Keaslian belum diverifikasi oleh Hengs.`
          : 'Lampiran tidak valid. Lepas atau unggah ulang sebelum Publish.';
      embed.addFields({ name: 'Sertifikat (opsional)', value },
        { name: 'Tujuan publikasi', value: draft.status === 'pending'
          ? 'Pilih satu tujuan. 🏆 Hengs Hall of Fame untuk tim Hengs. 🌟 Member Achievements untuk prestasi anggota lain. Jadwal hanya untuk pengumuman.'
          : draft.publication ? 'Terkirim ke <#' + draft.publication.channelId + '>.'
            : draft.publishTarget ? 'Galeri <#' + draft.publishTarget.channelId + '>.' : 'Galeri hanya bisa dipilih saat draf menunggu review.' });
    }
    embed.setTitle(`${publicView ? '🏆 Apresiasi untuk' : '📋 Draft apresiasi'} ${escapeMarkdown(appreciation.recipient)}`.slice(0, 256));
    try {
      const image = await renderCard(appreciation, { gallery: draft.publishTarget?.kind });
      if (!Buffer.isBuffer(image) || image.length === 0) throw new Error('APPRECIATION_RENDER_EMPTY');
      embed.setImage('attachment://appreciation.png');
      payload.files = [{ attachment: image, name: 'appreciation.png', description: 'Kartu apresiasi. Seluruh detail tersedia pada teks pesan.' }];
    } catch {
      // A failed graphic must never discard a reviewed announcement or leak local/provider details.
      logger.warn('[ops] APPRECIATION_CARD_UNAVAILABLE');
    }
  }
  return payload;
}

async function publicationPayload(guild, draft, options) {
  const payload = await draftPayload(draft, { publicView: true });
  const attached = await certificate.publicationCertificate(guild, draft, options);
  if (attached) {
    payload.files = [...(payload.files || []), attached.file];
    payload.embeds.push(attached.embed);
  }
  const appreciation = readAppreciationDraft(draft);
  const { memberIds: ids, byPlayer } = appreciation ? tagSelection(draft) : { memberIds: [] };
  if (ids.length) {
    if (!process.env.DISCORD_GUILD_ID || guild.id !== process.env.DISCORD_GUILD_ID) throw new Error('APPRECIATION_GUILD_INVALID');
    await validateMembers(guild, ids);
    payload.content = byPlayer.size ? formatRoster(appreciation.players, byPlayer)
      : `Apresiasi buat ${ids.map(id => `<@${id}>`).join(' ')}! 🏆`;
    payload.allowedMentions = { parse: [], users: ids, repliedUser: false };
  }
  if (ids.length || draft.publishTarget) {
    payload.nonce = BigInt('0x' + require('node:crypto').createHash('sha256').update('appreciation:' + draft.id).digest('hex').slice(0, 15)).toString();
    payload.enforceNonce = true;
  }
  return payload;
}

function ownerTagButtons(draft) {
  if (Object.hasOwn(draft, 'memberReview')) return [];
  const count = roster(draft).length;
  const button = (id, label) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(ButtonStyle.Secondary);
  const buttons = [button('ops:tags:' + draft.id,
    count > PAGE_SIZE ? 'Tag anggota 1-' + PAGE_SIZE : 'Tag anggota (opsional)')];
  if (count > PAGE_SIZE) buttons.push(button('ops:tags:' + draft.id + ':1', 'Tag anggota ' + (PAGE_SIZE + 1) + '-' + count));
  if (count && draft.appreciationTags?.memberIds?.length && /^\d{17,20}$/.test(process.env.OWNER_ID || '')) {
    buttons.push(button('ops:tagclear:' + process.env.OWNER_ID + ':' + draft.id + ':' + appreciationRevision(draft), 'Lepas semua tag'));
  }
  return buttons;
}

function approvalRow(draft) {
  if (reviewBlocked(draft)) return [];
  if (draft.status === 'pending') {
    return [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ops:edit:${draft.id}`)
          .setLabel('Edit')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`ops:shorten:${draft.id}`)
          .setLabel('Perpendek')
          .setDisabled(isAppreciationDraft(draft))
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`ops:regenerate:${draft.id}`)
          .setLabel('Regenerate')
          .setDisabled(isAppreciationDraft(draft))
          .setStyle(ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ops:publishnow:${draft.id}`)
          .setLabel(readAppreciationDraft(draft) ? 'Kirim ke pengumuman' : 'Publish Now')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ops:schedule:${draft.id}`)
          .setLabel('Jadwalkan')
          .setStyle(ButtonStyle.Primary),
        validReview(draft) ? review.rejectionButton(draft) : new ButtonBuilder()
          .setCustomId(`ops:discard:${draft.id}`)
          .setLabel('Discard')
          .setStyle(ButtonStyle.Danger),
      ),
      ...(readAppreciationDraft(draft) ? [new ActionRowBuilder().addComponents(
        ...ownerTagButtons(draft),
        new ButtonBuilder().setCustomId(`ops:certificate:${draft.id}`).setLabel(draft.appreciationCertificate ? 'Ganti sertifikat' : 'Sertifikat').setStyle(ButtonStyle.Secondary),
        ...(draft.appreciationCertificate ? [new ButtonBuilder().setCustomId(`ops:certclear:${draft.id}:${appreciationRevision(draft)}`)
          .setLabel('Lepas sertifikat').setStyle(ButtonStyle.Secondary)] : []),
      ), new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ops:gallery:hengs:' + draft.id + ':' + appreciationRevision(draft))
          .setLabel('🏆 Kirim ke Hengs Hall of Fame').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('ops:gallery:members:' + draft.id + ':' + appreciationRevision(draft))
          .setLabel('🌟 Kirim ke Member Achievements').setStyle(ButtonStyle.Success),
      )] : []),
    ];
  }
  if (draft.status === 'scheduled') {
    return [new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`ops:publishnow:${draft.id}`)
        .setLabel('Publish Now')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`ops:cancelschedule:${draft.id}`)
        .setLabel('Batalkan Jadwal')
        .setStyle(ButtonStyle.Secondary),
      ...(draft.memberReview ? [] : [new ButtonBuilder()
        .setCustomId(`ops:discard:${draft.id}`)
        .setLabel('Discard')
        .setStyle(ButtonStyle.Danger)]),
    )];
  }
  return [];
}

async function editStoredPanel(guild, draft) {
  const latest = draft?.id ? store.getDraft(draft.id) : null;
  if (!latest?.panel || !guild) return false;
  if (latest.memberReview && (!validReview(latest) || findAchievementReview(guild)?.id !== latest.panel.channelId)) return false;
  const channel = guild.channels.cache.get(latest.panel.channelId)
    || await guild.channels.fetch(latest.panel.channelId).catch(() => null);
  if (!channel?.messages?.fetch) return false;
  const message = await channel.messages.fetch(latest.panel.messageId).catch(() => null);
  if (!message || (latest.memberReview && (message.author?.id !== guild.client.user.id || message.id !== latest.panel.messageId))) return false;
  const payload = await draftPayload(latest, { edit: true });
  if (readAppreciationDraft(latest) && findAchievementReview(guild)?.id !== channel.id) return false;
  const current = store.getDraft(latest.id);
  if (!current || current.status !== latest.status || appreciationRevision(current) !== appreciationRevision(latest)) return false;
  await message.edit(payload);
  return true;
}

async function postDraftPanel(guild, draft) {
  const appreciation = readAppreciationDraft(draft);
  const channel = appreciation ? findAchievementReview(guild) : findSettingsChannel(guild);
  if (!channel) throw new Error('Channel bot-settings tidak ditemukan. Isi BOT_SETTINGS_CHANNEL_ID atau cek nama channel.');
  const payload = await draftPayload(draft);
  if (appreciation && (findAchievementReview(guild) !== channel
    || (draft.appreciationCertificate && draft.appreciationCertificate.channelId !== channel.id))) throw new Error('REVIEW_UNAVAILABLE');
  const message = await channel.send(payload);
  try {
    const saved = store.setPanel(draft.id, { channelId: channel.id, messageId: message.id });
    if (!saved) throw new Error('Draft hilang sebelum panel selesai disimpan.');
    return saved;
  } catch (error) {
    await message.delete().catch(() => {});
    throw error;
  }
}

async function createDraftPanel(guild, input, submission) {
  const appreciation = readAppreciationDraft(input);
  if (!(appreciation ? findAchievementReview(guild) : findSettingsChannel(guild))) {
    throw new Error('Channel bot-settings tidak ditemukan. Isi BOT_SETTINGS_CHANNEL_ID atau cek nama channel.');
  }
  // Generic Ops commands must not mint an unconfirmed proposal by copying the card template.
  const proposal = appreciation && input.source === 'discord' && input.externalId?.startsWith('member-award:');
  if (proposal || (appreciation && input.source === 'discord' && !isOwner(input.createdBy) && input.createdBy !== guild.client?.user?.id)) {
    const actor = submission?.interaction;
    if (!submission?.confirmed || actor?.guild !== guild || actor.user?.id !== input.createdBy || !actor.member || actor.user.bot
      || actor.guildId !== guild.id || require('../community-help').achievementRoom(guild)?.id !== actor.channelId
      || input.externalId !== 'member-award:' + actor.id) throw new Error('AWARD_CONFIRMATION_REQUIRED');
  }
  // A repeated natural-language request must point at the existing pending card instead of creating a confusing
  // second panel. Only the same requester and the same canonical appreciation details are considered duplicates.
  if (input?.createdBy && appreciation) {
    const active = ['pending', 'scheduled', 'publishing', 'revising']
      .flatMap(status => store.listDraftsByStatus(status))
      .find(draft => !overdue(draft) && draft.createdBy === String(input.createdBy)
        && readAppreciationDraft(draft)
        && draft.title === input.title && draft.body === input.body);
    if (active) return { draft: active, created: false, duplicate: true };
  }
  const result = store.createDraft(input, proposal ? { guildId: guild.id, tags: submission.tags } : undefined);
  if (!result.created) return result;
  let proof;
  try {
    // Only the caller holding a brand new reservation can link a submitted file.
    if (submission?.file) proof = await certificate.attachSubmission(result.draft, submission, findAchievementReview);
    const draft = await postDraftPanel(guild, proof?.draft || result.draft);
    return { draft, created: true };
  } catch (error) {
    try {
      if (store.removeDraft(result.draft.id)) await proof?.cleanup();
    } catch { console.warn('[ops] DRAFT_CLEANUP_FAILED'); }
    throw error;
  }
}

async function handlePublish(interaction, draftId, gallery, revision) {
  const channel = gallery ? galleryChannel(interaction.guild, gallery) : findAnnouncementsChannel(interaction.guild);
  if (gallery && !channel) {
    await interaction.reply({ content: 'Galeri tidak ditemukan, ganda, atau izinnya berubah. Tidak ada kiriman.', ephemeral: true });
    return;
  }
  if (!channel) {
    await interaction.reply({ content: '❌ Channel announcements tidak ditemukan. Isi ANNOUNCE_CHANNEL_ID dulu.', ephemeral: true });
    return;
  }

  // Lock dilakukan sinkron sebelum await pertama. Klik kedua tidak bisa melewati ini.
  const claimed = store.claimPublish(draftId, interaction.user.id, {
    allowScheduled: !gallery,
    ...(gallery ? { target: { version: 1, kind: gallery, channelId: channel.id }, revision } : {}),
  });
  if (!claimed) {
    await interaction.reply({ content: 'ℹ️ Draft ini sudah diproses atau sedang dipublikasikan.', ephemeral: true });
    return;
  }

  try {
    await interaction.update({ ...(await draftPayload(claimed, { edit: true })), components: [] });
  } catch (error) {
    store.releasePublish(draftId);
    throw error;
  }

  let publicMessage = null;
  let finalized = null;
  let uncertainSend = false;
  try {
    const payload = await publicationPayload(interaction.guild, claimed);
    if (gallery && !galleryChannel(interaction.guild, gallery, channel.id)) throw new Error('GALLERY_CHANGED');
    uncertainSend = Boolean(gallery || payload.allowedMentions.users?.length);
    publicMessage = await channel.send(payload);
    finalized = store.finalizeDraft(claimed.id, 'published', interaction.user.id, {
      channelId: channel.id,
      messageId: publicMessage.id,
    });
    if (!finalized) throw new Error('Draft tidak dapat difinalisasi setelah terkirim.');
    await interaction.message.edit({ ...(await draftPayload(finalized, { edit: true })), components: [] });
    await interaction.followUp({ content: `✅ **${finalized.title}** sudah dikirim ke ${channel}.`, ephemeral: true });
  } catch (error) {
    console.error('[ops] PUBLISH_FAILED');
    if (!publicMessage && uncertainSend) {
      console.warn('[ops] APPRECIATION_SEND_UNCERTAIN');
      await interaction.followUp({ content: 'Hasil kiriman belum pasti. Jangan Publish ulang. Periksa pesan tujuan agar anggota tidak terkena notifikasi ganda.', ephemeral: true });
    } else if (!publicMessage) {
      const released = store.releasePublish(claimed.id);
      if (released) {
        await interaction.message.edit(await draftPayload(released, { edit: true })).catch(() => {});
      }
      await interaction.followUp({ content: 'Publikasi gagal. Cek tujuan, tag dan lampiran di panel review.', ephemeral: true });
    } else if (!finalized) {
      // Jangan release: pengumuman sudah ada di Discord. Recovery startup akan
      // mencocokkan Draft ID dan menuntaskan state tanpa mengirim ulang.
      await interaction.followUp({
        content: '⚠️ Pengumuman sudah terkirim, tetapi state lokal belum selesai diperbarui. Jangan publish ulang; Hengs akan memulihkannya saat startup.',
        ephemeral: true,
      });
    } else {
      await interaction.followUp({
        content: '✅ Pengumuman sudah terkirim dan tercatat, tetapi panel review gagal diperbarui. Cek `/ops status` untuk status resminya.',
        ephemeral: true,
      }).catch(() => {});
    }
  }
}

async function handleDiscard(interaction, draftId) {
  // Finalisasi sinkron sebelum network call menutup race dengan Publish/Discard lain.
  const finalized = store.finalizeDraft(draftId, 'discarded', interaction.user.id);
  if (!finalized) {
    await interaction.reply({ content: 'ℹ️ Draft ini sudah diproses atau sedang dipublikasikan.', ephemeral: true });
    return;
  }
  await interaction.update({ ...(await draftPayload(finalized, { edit: true })), components: [] });
  await interaction.followUp({ content: `🗑️ Draft **${finalized.title}** dibuang.`, ephemeral: true });
}

async function handleEdit(interaction, draftId) {
  const draft = store.getDraft(draftId);
  if (!draft || draft.status !== 'pending') {
    await interaction.reply({ content: 'ℹ️ Draft ini sudah diproses atau sedang direvisi.', ephemeral: true });
    return;
  }

  const appreciation = readAppreciationDraft(draft);
  if (appreciation) {
    if (!process.env.DISCORD_GUILD_ID || interaction.guildId !== process.env.DISCORD_GUILD_ID) {
      await interaction.reply({ content: 'Kartu apresiasi hanya dapat diedit di server utama.', ephemeral: true });
      return;
    }
    await interaction.showModal(appreciationModal(interaction.user.id, { data: appreciation, draft }));
    return;
  }

  const modal = new ModalBuilder()
    .setCustomId(`ops:editmodal:${draft.id}`)
    .setTitle('Edit draft pengumuman');
  const titleInput = new TextInputBuilder()
    .setCustomId('title')
    .setLabel('Judul')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(230)
    .setValue(draft.title);
  const bodyInput = new TextInputBuilder()
    .setCustomId('body')
    .setLabel('Isi pengumuman')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(4000)
    .setValue(draft.body);
  modal.addComponents(
    new ActionRowBuilder().addComponents(titleInput),
    new ActionRowBuilder().addComponents(bodyInput),
  );
  await interaction.showModal(modal);
}

async function handleSchedule(interaction, draftId) {
  const draft = store.getDraft(draftId);
  if (!draft || draft.status !== 'pending') {
    await interaction.reply({ content: 'ℹ️ Draft ini sudah diproses atau memiliki jadwal.', ephemeral: true });
    return;
  }
  const modal = new ModalBuilder()
    .setCustomId(`ops:schedulemodal:${draft.id}`)
    .setTitle('Jadwalkan pengumuman');
  const timeInput = new TextInputBuilder()
    .setCustomId('time_wib')
    .setLabel('Waktu WIB')
    .setPlaceholder('Contoh: 20:30 atau 2026-08-02 20:30')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(16);
  modal.addComponents(new ActionRowBuilder().addComponents(timeInput));
  await interaction.showModal(modal);
}

async function handleCancelSchedule(interaction, draftId) {
  const cancelled = store.cancelSchedule(draftId, interaction.user.id);
  if (!cancelled) {
    await interaction.reply({
      content: 'ℹ️ Jadwal ini sudah berubah status atau sedang dipublikasikan.',
      ephemeral: true,
    });
    return;
  }
  await interaction.update({
    embeds: [draftEmbed(cancelled)],
    components: approvalRow(cancelled),
  });
  await interaction.followUp({
    content: `✅ Jadwal **${cancelled.title}** dibatalkan. Draft kembali ke review.`,
    ephemeral: true,
  });
}

async function handleAiRevision(interaction, draftId, kind, agent) {
  if (isAppreciationDraft(store.getDraft(draftId))) {
    await interaction.reply({ content: 'Kartu apresiasi memakai fakta yang kamu tulis. Pakai Edit untuk revisi manual supaya nama dan hasilnya tidak diubah AI.', ephemeral: true });
    return;
  }
  if (!agent?.reviseAnnouncement) {
    await interaction.reply({ content: '❌ Editor AI Ops Hub belum tersedia.', ephemeral: true });
    return;
  }
  const claimed = store.claimRevision(draftId, interaction.user.id, kind);
  if (!claimed) {
    await interaction.reply({ content: 'ℹ️ Draft ini sudah diproses atau sedang direvisi.', ephemeral: true });
    return;
  }

  try {
    await interaction.update({ embeds: [draftEmbed(claimed)], components: [] });
  } catch (error) {
    store.releaseRevision(draftId);
    throw error;
  }

  try {
    const revised = await agent.reviseAnnouncement(claimed, kind);
    const applied = store.applyRevision(draftId, revised, interaction.user.id);
    if (!applied) throw new Error('Draft tidak dapat menyimpan hasil revisi.');
    const panelUpdated = await editStoredPanel(interaction.guild, applied);
    const label = kind === 'shorten' ? 'dipendekkan' : 'dibuat ulang';
    await interaction.followUp({
      content: panelUpdated
        ? `✅ Draft **${applied.title}** sudah ${label}. Review lagi sebelum Publish.`
        : `✅ Revisi sudah tersimpan, tetapi panel tidak ditemukan. Cek \`/ops status\` sebelum Publish.`,
      ephemeral: true,
    });
  } catch (error) {
    console.error(`❌ Ops ${kind} error:`, error.message);
    const released = store.releaseRevision(draftId);
    if (released) await editStoredPanel(interaction.guild, released).catch(() => {});
    await interaction.followUp({
      content: '❌ Revisi AI gagal. Draft asli tetap aman dan bisa dicoba lagi.',
      ephemeral: true,
    }).catch(() => {});
  }
}

async function handleButton(interaction, { agent } = {}) {
  if (!interaction.isButton?.() || !interaction.customId.startsWith('ops:')) return false;
  if (interaction.customId.startsWith('ops:rejectaward:')) {
    await review.reject(interaction, { findAchievementReview, editStoredPanel });
    return true;
  }
  if (interaction.customId.startsWith('ops:award')) {
    await handleRequest(interaction, { findAchievementReview, createDraftPanel });
    return true;
  }
  if (/^ops:(certificate|certclear):/.test(interaction.customId)) {
    return certificate.handleCertificate(interaction, { findSettingsChannel: findAchievementReview, editStoredPanel });
  }
  if (interaction.customId.startsWith('ops:tags:')) return handleTagPicker(interaction);
  if (interaction.customId.startsWith('ops:gallery:')) {
    const match = /^ops:gallery:(hengs|members):([a-f0-9]{12}|[a-f0-9]{16}):([a-f0-9]{16})$/.exec(interaction.customId);
    const draft = match && store.getDraft(match[2]);
    if (!draft || !isOwner(interaction.user?.id) || !process.env.DISCORD_GUILD_ID
      || interaction.guildId !== process.env.DISCORD_GUILD_ID || interaction.guild?.id !== interaction.guildId
      || !draft.panel || draft.panel.messageId !== interaction.message?.id || draft.panel.channelId !== interaction.channelId
      || interaction.message.author?.id !== interaction.guild.client.user.id
      || findAchievementReview(interaction.guild)?.id !== interaction.channelId
      || draft.status !== 'pending' || !readAppreciationDraft(draft) || appreciationRevision(draft) !== match[3]) {
      await interaction.reply({ content: 'Hanya owner bisa menerbitkan dari panel terbaru di server utama.', ephemeral: true });
      return true;
    }
    await handlePublish(interaction, draft.id, match[1], match[3]);
    return true;
  }

  if (interaction.customId.startsWith('ops:appreciationnew:')) {
    if (!canUseAppreciationForm(interaction, 'appreciationnew')) {
      await interaction.reply({ content: 'Form langsung khusus owner. Ajukan prestasi lewat bot-commands.', ephemeral: true });
      return true;
    }
    await interaction.showModal(appreciationModal(interaction.user.id));
    return true;
  }
  const ask = interaction.customId.match(/^ops:(appreciationfill|appreciationnow):(\d{15,22}):([a-f0-9]{8})$/);
  if (ask) return handleAppreciationAsk(interaction, ask[1], ask[2], ask[3]);

  const [, action, draftId] = interaction.customId.split(':');
  // Draft dari Ops Hub awal memakai 12 hex; draft baru memakai 16 hex.
  if (
    ![
      'edit',
      'shorten',
      'regenerate',
      'publish',
      'publishnow',
      'schedule',
      'cancelschedule',
      'discard',
    ].includes(action)
    || !isValidDraftId(draftId)
  ) {
    await interaction.reply({ content: '❌ Aksi Ops Hub tidak valid.', ephemeral: true });
    return true;
  }

  const editorActions = new Set(['edit', 'shorten', 'regenerate']);
  if (editorActions.has(action)) {
    if (!isOwner(interaction.user.id) && isAppreciationDraft(store.getDraft(draftId))) {
      await interaction.reply({ content: 'Hanya owner yang bisa merevisi kartu apresiasi.', ephemeral: true });
      return true;
    }
    if (!isEditor(interaction)) {
      await interaction.reply({
        content: '❌ Hanya owner atau editor Ops Hub yang dapat merevisi draft.',
        ephemeral: true,
      });
      return true;
    }
  } else if (!isOwner(interaction.user.id)) {
    await interaction.reply({
      content: '❌ Hanya owner yang dapat memublikasikan, menjadwalkan, membatalkan, atau membuang draft.',
      ephemeral: true,
    });
    return true;
  }

  if (action === 'edit') await handleEdit(interaction, draftId);
  else if (action === 'shorten' || action === 'regenerate') {
    await handleAiRevision(interaction, draftId, action, agent);
  } else if (action === 'schedule') await handleSchedule(interaction, draftId);
  else if (action === 'cancelschedule') await handleCancelSchedule(interaction, draftId);
  else if (action === 'publish' || action === 'publishnow') await handlePublish(interaction, draftId);
  else await handleDiscard(interaction, draftId);
  return true;
}

function reviewOwner(interaction) {
  return Boolean(process.env.DISCORD_GUILD_ID) && interaction.guildId === process.env.DISCORD_GUILD_ID
    && interaction.guild?.id === interaction.guildId && isOwner(interaction.user?.id);
}

async function handleTagPicker(interaction) {
  const match = interaction.customId.match(/^ops:tags:([a-f0-9]{12}|[a-f0-9]{16})(:1)?$/);
  const draft = match && reviewOwner(interaction) && store.getDraft(match[1]);
  const page = match?.[2] ? 1 : 0;
  if (!draft || draft.memberReview || draft.status !== 'pending' || !readAppreciationDraft(draft)
    || (page && roster(draft).length <= PAGE_SIZE)) {
    const content = draft?.memberReview ? 'Hanya pengaju yang bisa memilih tag di pratinjau.'
      : 'Pilihan tag hanya untuk owner di draf terbaru server utama.';
    await interaction.reply({ content, ephemeral: true, allowedMentions: { parse: [] } });
    return true;
  }
  const revision = appreciationRevision(draft);
  const suffix = `${interaction.user.id}:${draft.id}:${revision}`;
  if (roster(draft).length) {
    await interaction.showModal(rosterModal(draft, page, suffix));
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  await interaction.editReply({
    content: 'Mau anggota diberi tahu saat kartu dipublikasikan? Pilih akun Discord mereka di bawah, maksimal 8. Nama dan nickname di poster tidak berubah. Kalau tidak perlu, pilih Tanpa tag. Setelah mengedit isi kartu, pilih ulang tag.',
    allowedMentions: { parse: [] },
    components: [new ActionRowBuilder().addComponents(new UserSelectMenuBuilder()
      .setCustomId(`ops:tagselect:${suffix}`).setPlaceholder('Cari dan pilih anggota tim').setMinValues(1).setMaxValues(8)),
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`ops:tagclear:${suffix}`)
      .setLabel('Tanpa tag').setStyle(ButtonStyle.Secondary))],
  });
  return true;
}

async function handleTagSelection(interaction) {
  const match = interaction.customId?.match(/^ops:(tagselect|tagclear|tagroster:([01])):(\d{17,20}):([a-f0-9]{12}|[a-f0-9]{16}):([a-f0-9]{16})$/);
  if (!match) return false;
  const [, action, page, actor, draftId, revision] = match;
  const isRoster = page !== undefined;
  if ((isRoster && !interaction.isModalSubmit?.()) || (action === 'tagselect' && !interaction.isUserSelectMenu?.())
    || (action === 'tagclear' && !interaction.isButton?.())) return false;
  if (actor !== interaction.user?.id) {
    await interaction.reply({ content: 'Pilihan tag ini khusus owner yang membukanya.', ephemeral: true, allowedMentions: { parse: [] } });
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  let updated;
  try {
    if (!reviewOwner(interaction)) throw new Error('APPRECIATION_OWNER_REQUIRED');
    const draft = store.getDraft(draftId);
    if (draft?.status !== 'pending' || draft.memberReview || !readAppreciationDraft(draft) || appreciationRevision(draft) !== revision
      || (action === 'tagselect' && roster(draft).length)) throw new Error('APPRECIATION_SELECTION_STALE');
    const { ids, indexes } = isRoster ? readRosterSelection(draft, Number(page), interaction.fields)
      : { ids: action === 'tagclear' ? [] : interaction.values };
    await validateMembers(interaction.guild, ids);
    if (!reviewOwner(interaction)) throw new Error('APPRECIATION_OWNER_REQUIRED');
    updated = store.setAppreciationTags(draftId, ids, actor, revision, indexes);
    if (!updated) throw new Error('APPRECIATION_SELECTION_STALE');
  } catch {
    await interaction.editReply({ content: 'Tag belum disimpan. Buka Tag anggota dari draf terbaru sebagai owner. Pilih akun anggota yang berbeda untuk tiap pemain. Tidak ada notifikasi yang dikirim.', allowedMentions: { parse: [] } });
    return true;
  }
  let refreshed = false;
  try { refreshed = await editStoredPanel(interaction.guild, updated); }
  catch { console.warn('[ops] APPRECIATION_PANEL_UPDATE_FAILED'); }
  const count = updated.appreciationTags.memberIds.length;
  const saved = count ? count + ' akun dipilih. Notifikasi hanya saat Publish.' : 'Tanpa tag. Tidak ada notifikasi anggota.';
  const players = roster(updated).length;
  const next = page === '0' && players > PAGE_SIZE
    ? ` Lanjutkan dengan tombol Tag anggota ${PAGE_SIZE + 1}-${players} di panel.` : '';
  const status = refreshed ? ' Pratinjau diperbarui.' + next : ' Pilihan tersimpan, cek /ops status bila panel belum diperbarui.';
  await interaction.editReply({ content: saved + status, allowedMentions: { parse: [] } });
  return true;
}

async function handleModal(interaction) {
  if (!interaction.isModalSubmit?.() || !interaction.customId.startsWith('ops:')) return false;
  if (interaction.customId.startsWith('ops:rejectawardform:')) {
    await review.reject(interaction, { findAchievementReview, editStoredPanel });
    return true;
  }
  if (interaction.customId.startsWith('ops:award')) {
    await handleRequest(interaction, { findAchievementReview, createDraftPanel });
    return true;
  }
  if (interaction.customId.startsWith('ops:certupload:')) {
    return certificate.handleCertificate(interaction, { findSettingsChannel: findAchievementReview, editStoredPanel });
  }
  if (interaction.customId.startsWith('ops:appreciationform:')) return handleAppreciationForm(interaction);
  if (interaction.customId.startsWith('ops:appreciationedit:')) return handleAppreciationEdit(interaction);
  const [, action, draftId] = interaction.customId.split(':');
  if (!['editmodal', 'schedulemodal'].includes(action) || !isValidDraftId(draftId)) {
    await interaction.reply({ content: '❌ Form Ops Hub tidak valid.', ephemeral: true });
    return true;
  }

  if (action === 'editmodal' ? !isEditor(interaction) : !isOwner(interaction.user.id)) {
    await interaction.reply({
      content: action === 'editmodal'
        ? '❌ Hanya owner atau editor Ops Hub yang dapat mengedit draft.'
        : '❌ Hanya owner yang dapat menjadwalkan draft.',
      ephemeral: true,
    });
    return true;
  }

  if (action === 'schedulemodal') {
    let parsed;
    try {
      parsed = parseScheduleInput(interaction.fields.getTextInputValue('time_wib'));
    } catch (error) {
      await interaction.reply({ content: `❌ ${error.message}`, ephemeral: true });
      return true;
    }
    const scheduled = store.scheduleDraft(draftId, interaction.user.id, parsed.scheduledAt);
    if (!scheduled) {
      await interaction.reply({
        content: 'ℹ️ Draft berubah status sebelum jadwal disimpan.',
        ephemeral: true,
      });
      return true;
    }
    await interaction.deferReply({ ephemeral: true });
    const panelUpdated = await editStoredPanel(interaction.guild, scheduled).catch(() => false);
    const tomorrowNote = parsed.rolledToTomorrow ? ' Karena jam hari ini sudah lewat, jadwal dipasang untuk besok.' : '';
    await interaction.editReply({
      content: panelUpdated
        ? `✅ **${scheduled.title}** dijadwalkan: **${parsed.label} WIB**.${tomorrowNote}`
        : `✅ Jadwal tersimpan untuk **${parsed.label} WIB**, tetapi panel tidak ditemukan.`,
    });
    return true;
  }

  if (isAppreciationDraft(store.getDraft(draftId))) {
    await interaction.reply({ content: 'Buka Edit pada kartu terbaru untuk mengubah data apresiasi tanpa merusak formatnya.', ephemeral: true });
    return true;
  }
  const updated = store.updatePendingDraft(draftId, {
    title: interaction.fields.getTextInputValue('title'),
    body: interaction.fields.getTextInputValue('body'),
  }, interaction.user.id, 'edit');
  if (!updated) {
    await interaction.reply({
      content: 'ℹ️ Draft berubah status sebelum edit disimpan. Tidak ada isi yang ditimpa.',
      ephemeral: true,
    });
    return true;
  }

  await interaction.deferReply({ ephemeral: true });
  try {
    const panelUpdated = await editStoredPanel(interaction.guild, updated);
    await interaction.editReply({
      content: panelUpdated
        ? `✅ Draft **${updated.title}** berhasil diedit.`
        : '✅ Isi draft tersimpan, tetapi panel tidak ditemukan. Cek `/ops status` sebelum Publish.',
    });
  } catch (error) {
    console.error('❌ Ops edit panel error:', error.message);
    await interaction.editReply({
      content: '✅ Isi draft sudah tersimpan, tetapi panel gagal diperbarui. Cek `/ops status` sebelum Publish.',
    });
  }
  return true;
}

function canUseAppreciationForm(interaction, action, key) {
  const requester = interaction.user?.id;
  return /^\d{15,22}$/.test(requester || '')
    && interaction.customId === `ops:${action}:${requester}${key ? ':' + key : ''}`
    && reviewOwner(interaction);
}

async function handleAppreciationEdit(interaction) {
  const match = interaction.customId.match(/^ops:appreciationedit:(\d{15,22}):([a-f0-9]{12}|[a-f0-9]{16}):([a-f0-9]{16})$/);
  if (!match || match[1] !== interaction.user?.id || !reviewOwner(interaction)) {
    await interaction.reply({ content: 'Form edit ini khusus owner di server utama.', ephemeral: true });
    return true;
  }
  const draft = store.getDraft(match[2]);
  if (!draft || draft.status !== 'pending' || !readAppreciationDraft(draft) || appreciationRevision(draft) !== match[3]) {
    await interaction.reply({ content: 'Draft sudah berubah. Buka Edit dari kartu terbaru, lalu periksa lagi. Tidak ada data yang ditimpa.', ephemeral: true });
    return true;
  }
  let replacement;
  try {
    replacement = buildAppreciationDraft(Object.fromEntries(['recipient', 'achievement', 'occasion', 'date', 'players']
      .map(key => [key, interaction.fields.getTextInputValue(key)])));
  } catch {
    await interaction.reply({ content: 'Revisi belum disimpan.\n• Isi nama dan pencapaian tanpa mention atau link.\n• Maksimal 8 pemain, 60 karakter per pemain.\n• Buka Edit lagi untuk memperbaiki.', ephemeral: true });
    return true;
  }
  // No await between the revision check and the existing synchronous pending-only write.
  const updated = store.updatePendingDraft(draft.id, replacement, interaction.user.id, 'edit');
  if (!updated) {
    await interaction.reply({ content: 'Draft sudah diproses. Revisi tidak disimpan.', ephemeral: true });
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  let panelUpdated = false;
  try { panelUpdated = await editStoredPanel(interaction.guild, updated); }
  catch { console.warn('[ops] APPRECIATION_PANEL_UPDATE_FAILED'); }
  await interaction.editReply({ content: panelUpdated
    ? 'Posternya sudah diperbarui. Belum diumumkan.\n• Cek lagi detail di preview.\n• Pilih ulang tag anggota kalau perlu.\n• Kalau tadi ada sertifikat, lampirkan lagi setelah detailnya cocok.'
    : 'Revisi tersimpan, tetapi preview belum diperbarui. Cek `/ops status` sebelum Publish.', allowedMentions: { parse: [] } });
  return true;
}

function reviewNotice(result) {
  if (result.duplicate || !result.created) return 'Draf sudah ada di ruang review. Aku tidak membuat duplikat. Lampiran tidak diubah.';
  return ['Posternya siap dicek di <#' + result.draft.panel.channelId + '>. **Menunggu persetujuan owner**.',
    result.draft.appreciationCertificate ? '• Sertifikat sudah terpasang. Cek gambar asli sebelum menerbitkan.'
      : '• Pakai Edit untuk koreksi atau Sertifikat untuk melampirkan gambar.',
    '• ' + TAG_TIP,
    '• Owner memilih satu galeri atau pengumuman. Belum ada yang diterbitkan.'].join('\n');
}

async function handleAppreciationForm(interaction) {
  const key = interaction.customId.split(':')[3];
  if (!canUseAppreciationForm(interaction, 'appreciationform', key)) {
    await interaction.reply({ content: 'Form langsung khusus owner. Ajukan prestasi lewat bot-commands.', ephemeral: true });
    return true;
  }
  if (key && (!pending.scoped(key) || !pending.matches(key, interaction))) {
    await interaction.reply({ content: 'Form ini sudah kedaluwarsa atau diganti. Buka pertanyaan terbaru ya.', ephemeral: true });
    return true;
  }
  let draft;
  try {
    draft = buildAppreciationDraft(readFormFields(interaction.fields));
  } catch {
    await interaction.reply({ content: 'Isi nama dan pencapaian tanpa mention atau link. Pemain maksimal 8, tiap nama termasuk nickname maksimal 60 karakter. Buka form lagi untuk memperbaiki.', ephemeral: true });
    return true;
  }
  let file;
  try { file = certificate.formUpload(interaction.fields); }
  catch {
    await interaction.reply({ content: 'Pilih satu sertifikat PNG atau JPG maksimal 8 MiB, atau kosongkan kolom sertifikat.', ephemeral: true });
    return true;
  }
  if (key) pending.forget(key);
  await interaction.deferReply({ ephemeral: true });
  try {
    const result = await createDraftPanel(interaction.guild, {
      ...draft, kind: 'announcement', source: 'discord', createdBy: interaction.user.id,
      externalId: `appreciation:${interaction.id}`,
    }, file ? { file, interaction } : undefined);
    await interaction.editReply({ content: reviewNotice(result), allowedMentions: { parse: [] } });
  } catch {
    console.warn('[ops] APPRECIATION_DRAFT_FAILED');
    await interaction.editReply({ content: 'Draft belum bisa dibuat. Cek ruang review privat dan sertifikat jika ada (PNG/JPG, maks. 8 MiB dan 8 juta piksel).', allowedMentions: { parse: [] } });
  }
  return true;
}

// Buttons under Hengs' follow-up questions: the form prefilled with what Hengs has, or a draft from that as it is.
async function handleAppreciationAsk(interaction, action, requester, key) {
  if (requester !== interaction.user?.id || !reviewOwner(interaction)) {
    await interaction.reply({ content: 'Tombol ini khusus owner di server utama.', ephemeral: true });
    return true;
  }
  const data = pending.matches(key, interaction) && pending.recall(key, requester);
  if (data && action === 'appreciationfill') {
    await interaction.showModal(appreciationModal(requester, { data, key: pending.scoped(key) ? key : undefined }));
    return true;
  }
  if (!data?.recipient || !data.achievement) {
    await interaction.reply({ content: 'Sesi ini udah kedaluwarsa. Tulis lagi permintaan apresiasinya ya.', ephemeral: true });
    return true;
  }
  pending.forget(key); // Before any await, so a double press drafts once.
  await interaction.deferReply({ ephemeral: true });
  try {
    const result = await createDraftPanel(interaction.guild, {
      ...buildAppreciationDraft(data), kind: 'announcement', source: 'discord', createdBy: requester,
      externalId: `appreciation-now:${key}`,
    });
    await interaction.editReply({ content: reviewNotice(result), allowedMentions: { parse: [] } });
  } catch {
    console.warn('[ops] APPRECIATION_DRAFT_FAILED');
    await interaction.editReply({ content: 'Draft belum bisa dibuat. Pastikan ruang review privat tersedia, lalu coba lagi.', allowedMentions: { parse: [] } });
  }
  return true;
}

function normalizeCanoxEntries(payload) {
  const entries = Array.isArray(payload) ? payload : payload?.drafts;
  if (!Array.isArray(entries)) return [];
  return entries.filter(entry =>
    entry
      && typeof entry === 'object'
      && typeof entry.id === 'string'
      && entry.id.trim()
      && typeof entry.title === 'string'
      && entry.title.trim()
      && typeof entry.body === 'string'
      && entry.body.trim(),
  ).slice(0, 10);
}

async function consumeCanoxInbox(client) {
  if (inboxBusy || !fs.existsSync(CANOX_INBOX)) return;
  inboxBusy = true;
  const suffix = `${Date.now()}-${process.pid}`;
  const processing = path.join(DATA_DIR, `canox-ops-inbox.processing-${suffix}.json`);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.renameSync(CANOX_INBOX, processing);
    const payload = JSON.parse(fs.readFileSync(processing, 'utf8'));
    const entries = normalizeCanoxEntries(payload);
    if (!entries.length) throw new Error('Inbox Canox tidak memiliki draft valid dengan id, title, dan body.');

    const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID).catch(() => null);
    if (!guild) throw new Error('DISCORD_GUILD_ID tidak ditemukan atau bot belum masuk server.');

    for (const entry of entries) {
      const result = await createDraftPanel(guild, {
        title: entry.title,
        body: entry.body,
        brief: entry.context || null,
        kind: entry.kind === 'project' ? 'project' : 'announcement',
        source: 'canox',
        createdBy: 'canox',
        externalId: `canox:${entry.id}`,
      });
      if (result.created) console.log(`  📥 Canox draft masuk Ops Hub: ${result.draft.title}`);
    }
    fs.rmSync(processing, { force: true });
  } catch (error) {
    console.error('⚠ Canox Ops inbox error:', error.message);
    if (fs.existsSync(processing)) {
      fs.renameSync(processing, path.join(DATA_DIR, `canox-ops-inbox.failed-${suffix}.json`));
    }
  } finally {
    inboxBusy = false;
  }
}

function recoverStaleCanoxInbox() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const staleFiles = fs.readdirSync(DATA_DIR)
    .filter(name => name.startsWith('canox-ops-inbox.processing-') && name.endsWith('.json'))
    .sort();
  if (!staleFiles.length) return 0;

  let recovered = 0;
  for (const [index, name] of staleFiles.entries()) {
    const source = path.join(DATA_DIR, name);
    if (!fs.existsSync(CANOX_INBOX)) {
      fs.renameSync(source, CANOX_INBOX);
      recovered += 1;
      continue;
    }

    // Normalnya hanya ada satu processing file karena ada mutex + instance lock.
    // Bila lebih dari satu ditemukan, simpan sebagai failed agar tidak menimpa inbox.
    const failed = path.join(
      DATA_DIR,
      `canox-ops-inbox.failed-stale-${Date.now()}-${index}.json`,
    );
    fs.renameSync(source, failed);
  }
  return recovered;
}

async function recoverPublishingDrafts(client) {
  const publishing = store.listDraftsByStatus('publishing');
  if (!publishing.length) return;

  const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID).catch(() => null);
  if (!guild) {
    console.error('⚠ Ops recovery ditunda: guild tidak dapat diakses.');
    return;
  }
  for (const draft of publishing) {
    const target = draft.publishTarget;
    const channel = Object.hasOwn(draft, 'publishTarget')
      ? validTarget(target) && readAppreciationDraft(draft) && galleryChannel(guild, target.kind, target.channelId)
      : findAnnouncementsChannel(guild);
    if (!channel?.messages?.fetch || !channel.permissionsFor?.(client.user)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) {
      console.warn('[ops] PUBLISH_RECOVERY_HISTORY_UNAVAILABLE');
      continue;
    }
    const evidence = await inspectPublishHistory(channel, draft, client.user.id);
    if (evidence.status === 'review') {
      console.warn('[ops] PUBLISH_RECOVERY_REVIEW_REQUIRED');
      continue;
    }
    const recovered = evidence.status === 'published'
      ? store.finalizeDraft(draft.id, 'published', draft.actionBy || process.env.OWNER_ID, {
          channelId: channel.id,
          messageId: evidence.messageId,
        })
      : store.recoverPublishing(draft.id, 'system', 'publish_recovered');
    if (recovered) {
      await editStoredPanel(guild, recovered).catch(error =>
        console.error(`⚠ Ops panel recovery ${draft.id}:`, error.message));
      console.log(`  ♻️ Ops draft ${draft.id} dipulihkan sebagai ${recovered.status}.`);
    }
  }
}

async function recoverRevisingDrafts(client) {
  const recoveredIds = store.recoverRevisingDrafts();
  if (!recoveredIds.length) return;
  const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID).catch(() => null);
  if (!guild) {
    console.error('⚠ Ops revision recovery: guild tidak dapat diakses.');
    return;
  }
  for (const draftId of recoveredIds) {
    const draft = store.getDraft(draftId);
    if (draft) {
      await editStoredPanel(guild, draft).catch(error =>
        console.error(`⚠ Ops revision panel recovery ${draftId}:`, error.message));
    }
  }
  console.log(`  ♻️ ${recoveredIds.length} revisi Ops yang terputus dikembalikan ke pending.`);
}

async function processDueSchedules(client) {
  if (scheduleBusy) return;
  const due = store.listDueSchedules();
  if (!due.length) return;
  scheduleBusy = true;
  try {
    const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID).catch(() => null);
    if (!guild) {
      console.error('⚠ Ops scheduler: guild tidak dapat diakses.');
      return;
    }
    const channel = findAnnouncementsChannel(guild);

    for (const dueDraft of due) {
      const claimed = store.claimScheduledPublish(dueDraft.id);
      if (!claimed) continue;
      await editStoredPanel(guild, claimed).catch(() => {});

      if (!channel) {
        console.error(`⚠ Ops scheduled publish ${claimed.id}: channel announcements tidak ditemukan.`);
        const failed = store.failScheduledPublish(claimed.id, 'CHANNEL_MISSING');
        if (failed) await editStoredPanel(guild, failed).catch(() => {});
        continue;
      }

      let publicMessage = null;
      let finalized = null;
      let mentionSendStarted = false;
      try {
        const payload = await publicationPayload(guild, claimed);
        mentionSendStarted = Boolean(payload.allowedMentions.users?.length);
        publicMessage = await channel.send(payload);
        finalized = store.finalizeDraft(claimed.id, 'published', 'scheduler', {
          channelId: channel.id,
          messageId: publicMessage.id,
        });
        if (!finalized) throw new Error('Scheduled draft tidak dapat difinalisasi.');
        await editStoredPanel(guild, finalized);
        console.log(`  ⏰ Scheduled Ops draft ${claimed.id} berhasil dipublikasikan.`);
      } catch (error) {
        console.error(`⚠ Ops scheduled publish ${claimed.id}:`, error.message);
        if (!publicMessage && mentionSendStarted) {
          console.warn('[ops] APPRECIATION_SEND_UNCERTAIN');
        } else if (!publicMessage) {
          const failed = store.failScheduledPublish(claimed.id, error.code || 'SEND_FAILED');
          if (failed) await editStoredPanel(guild, failed).catch(() => {});
        } else if (!finalized) {
          // Marker Draft ID di pesan publik akan dipakai recovery startup.
          console.error(`⚠ Scheduled draft ${claimed.id} sudah terkirim; menunggu recovery state.`);
        }
      }
    }
  } finally {
    scheduleBusy = false;
  }
}

async function refreshPendingDraftPanels(client) {
  const reviewable = [
    ...store.listDraftsByStatus('pending'),
    ...store.listDraftsByStatus('scheduled'),
  ].filter(draft => draft.panel);
  if (!reviewable.length) return;
  const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID).catch(() => null);
  if (!guild) {
    console.error('⚠ Ops pending panel refresh: guild tidak dapat diakses.');
    return;
  }
  let refreshed = 0;
  for (const draft of reviewable) {
    if (await editStoredPanel(guild, draft).catch(error => {
      console.error(`⚠ Ops pending panel refresh ${draft.id}:`, error.message);
      return false;
    })) {
      refreshed += 1;
    }
  }
  if (refreshed) console.log(`  ♻️ ${refreshed} panel Ops pending disinkronkan.`);
}

function startCanoxInbox(client) {
  if (inboxTimer) return;
  try {
    const recovered = recoverStaleCanoxInbox();
    if (recovered) console.log('  ♻️ Inbox Canox yang tertinggal dipulihkan untuk diproses ulang.');
  } catch (error) {
    console.error('⚠ Ops inbox recovery error:', error.message);
  }
  inboxTimer = setInterval(() => consumeCanoxInbox(client), 10_000);
  const expireAwards = () => review.expireReviews(client, editStoredPanel).catch(() => console.warn('[ops] AWARD_EXPIRY_FAILED'));
  if (!scheduleTimer) {
    scheduleTimer = setInterval(() => {
      expireAwards();
      processDueSchedules(client).catch(error =>
        console.error('⚠ Ops scheduler loop error:', error.message));
    }, 15_000);
  }
  recoverRevisingDrafts(client)
    .then(() => recoverPublishingDrafts(client))
    .then(expireAwards)
    .then(() => refreshPendingDraftPanels(client))
    .then(() => consumeCanoxInbox(client))
    .then(() => processDueSchedules(client))
    .catch(error => console.error('⚠ Ops startup recovery error:', error.message));
  console.log('  → Ops Hub siap menerima draft Canox untuk direview owner.');
}

module.exports = {
  draftPayload,
  publicationPayload,
  handleTagSelection,
  createDraftPanel,
  findSettingsChannel,
  findAchievementReview,
  findAnnouncementsChannel,
  getStatus: store.getStatus,
  getAuditHistory: store.getAuditHistory,
  handleButton,
  handleModal,
  startCanoxInbox,
  // Pure helper diekspor untuk test kontrak inbox tanpa menjalankan bot.
  normalizeCanoxEntries,
  recoverStaleCanoxInbox,
  recoverPublishingDrafts,
  refreshPendingDraftPanels,
  processDueSchedules,
  isValidDraftId,
  approvalRow,
  isOwner,
  isEditor,
};
