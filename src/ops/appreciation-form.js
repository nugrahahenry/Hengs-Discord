'use strict';

const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle,
  LabelBuilder, FileUploadBuilder } = require('discord.js');
const { createHash } = require('node:crypto');
const pending = require('./appreciation-pending');

function appreciationRevision(draft) {
  return createHash('sha256').update(JSON.stringify([draft.title, draft.body, draft.lastRevisedAt || '', draft.appreciationTags || null,
    draft.appreciationCertificate || null])).digest('hex').slice(0, 16);
}

function appreciationFormRow(requesterId) {
  if (!/^\d{15,22}$/.test(requesterId || '')) return [];
  return [new ActionRowBuilder().addComponents(new ButtonBuilder()
    .setCustomId(`ops:appreciationnew:${requesterId}`)
    .setLabel('Isi kartu apresiasi').setStyle(ButtonStyle.Primary))];
}

// Asked when a competition result comes without its tournament, date or players: fill them in, or draft as it is.
function appreciationAskRow(requesterId, key, canCreate = true) {
  if (!/^\d{15,22}$/.test(requesterId || '') || !/^[a-f0-9]{8}$/.test(key || '')) return [];
  if (!canCreate) return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ops:appreciationfill:' + requesterId + ':' + key)
      .setLabel('Isi kartu apresiasi').setStyle(ButtonStyle.Primary))];
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`ops:appreciationfill:${requesterId}:${key}`).setLabel('Lengkapi detail').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`ops:appreciationnow:${requesterId}:${key}`).setLabel('Bikin sekarang').setStyle(ButtonStyle.Secondary))];
}

function statusButton(userId, draftId) {
  return new ButtonBuilder().setCustomId('ops:awardstatus:' + userId + (draftId ? ':' + draftId : ''))
    .setStyle(ButtonStyle.Secondary).setLabel('Cek status');
}

// Components under a prompt reply: the ask buttons when details are missing, the form button for a bare request.
function appreciationRows(route, requesterId) {
  if (route?.kind === 'achievement_request' && /^\d{17,20}$/.test(requesterId || '')) {
    return [new ActionRowBuilder().addComponents(new ButtonBuilder()
      .setCustomId('ops:awardopen:' + requesterId).setLabel('Ajukan prestasi').setStyle(ButtonStyle.Primary),
      statusButton(requesterId))];
  }
  if (route?.kind === 'appreciation_missing') return appreciationAskRow(requesterId, pending.remember(requesterId, route.data));
  return route?.kind === 'operation_questions' && route.operation === 'appreciation' ? appreciationFormRow(requesterId) : [];
}

function appreciationModal(requesterId, { data = {}, draft, key, proposal = false } = {}) {
  const fields = [
    ['recipient', 'Nama pemain atau tim', 80, true, 'Hengs Family, tidak perlu ditambah Tim'],
    ['achievement', 'Juara berapa atau apa pencapaiannya?', 220, true, 'Juara 1 turnamen MLBB'],
    ['occasion', 'Nama turnamen atau acara (opsional)', 100, false, 'Campus Cup Season 3'],
    ['date', 'Tanggal pencapaian (opsional)', 48, false, '17 Oktober 2026'],
    ['players', 'Pemain dan nama game (opsional, maks. 8)', 480, false, 'Satu per baris, misalnya Raka (Sky). Mengubah detail akan melepas tag dan sertifikat.'],
  ];
  const modal = new ModalBuilder().setCustomId(proposal ? 'ops:awardpreview:' + requesterId : draft
    ? `ops:appreciationedit:${requesterId}:${draft.id}:${appreciationRevision(draft)}`
    : `ops:appreciationform:${requesterId}${key ? ':' + key : ''}`)
    .setTitle(proposal ? 'Ajukan prestasi' : draft ? 'Edit kartu apresiasi' : 'Bikin kartu apresiasi');
  // Stored cards have separate replacement and unlink controls, bound to their revision.
  if (draft) return modal.addComponents(fields.map(([id, label, max, required, placeholder]) => new ActionRowBuilder()
      .addComponents(new TextInputBuilder().setCustomId(id).setLabel(label)
        .setStyle(id === 'players' ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setMaxLength(max).setRequired(required).setPlaceholder(placeholder)
        .setValue(id === 'players' ? (data[id] || '').replaceAll('; ', '\n') : data[id] || ''))));

  const participants = [data.recipient || '', ...(data.players ? data.players.split('; ') : [])].join('\n');
  return modal.addLabelComponents(
    new LabelBuilder().setLabel('Sertifikat (opsional)')
      .setDescription('Satu PNG atau JPG, maks. 8 MiB dan 8 juta piksel. Hapus data pribadi sebelum mengunggah.')
      .setFileUploadComponent(new FileUploadBuilder().setCustomId('certificate').setMinValues(0).setMaxValues(1).setRequired(false)),
    new LabelBuilder().setLabel('Nama tim atau pemain')
      .setDescription(proposal
        ? 'Baris pertama untuk penerima. Lalu maks. 8 pemain, satu per baris. Pilih tag di pratinjau.'
        : 'Baris pertama untuk penerima. Roster opsional, maks. 8 pemain, satu per baris. Owner memilih tag.')
      .setTextInputComponent(new TextInputBuilder().setCustomId('participants').setStyle(TextInputStyle.Paragraph)
        .setMaxLength(561).setRequired(true).setPlaceholder('Hengs Family\nRaka (Sky)\nDara').setValue(participants)),
    ...fields.slice(1, 4).map(([id, label, max, required, placeholder]) =>
      new LabelBuilder().setLabel(label).setTextInputComponent(new TextInputBuilder().setCustomId(id)
        .setStyle(TextInputStyle.Short).setMaxLength(max).setRequired(required)
        .setPlaceholder(placeholder).setValue(data[id] || ''))),
  );
}

function readFormFields(fields) {
  const read = name => fields.getTextInputValue(name);
  const details = { achievement: read('achievement'), occasion: read('occasion'), date: read('date') };
  // Old forms opened before the upgrade and the stored-card editor have separate fields.
  if (!fields.fields?.has('participants')) return { ...details, recipient: read('recipient'), players: read('players') };
  const [recipient, ...players] = read('participants').split(/\r?\n/);
  return { ...details, recipient, players: players.join('\n') };
}

module.exports = { appreciationAskRow, appreciationFormRow, appreciationModal, appreciationRevision, appreciationRows, readFormFields, statusButton };
