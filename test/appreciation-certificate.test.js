'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Collection, ModalSubmitFields } = require('discord.js');
const { createCanvas } = require('@napi-rs/canvas');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hengs-certificate-'));
process.env.OPS_DATA_DIR = dir;
const OWNER = '123456789012345678';
const HOME = '223456789012345678';
const OTHER = '323456789012345678';
const CHANNEL = '423456789012345678';
const MESSAGE = '523456789012345678';
const FILE = '623456789012345678';
const BOT = '723456789012345678';
process.env.OWNER_ID = OWNER;
process.env.DISCORD_GUILD_ID = HOME;
process.env.BOT_SETTINGS_CHANNEL_ID = 'ops-settings';
const bytes = createCanvas(40, 30).toBuffer('image/png');
let downloading = async () => bytes;
// Offline dependency seam: never reach Discord, DNS or a real provider in this suite.
require('../src/news/http').fetchBounded = (...args) => downloading(...args);
const certificate = require('../src/ops/appreciation-certificate');
const store = require('../src/ops/store');
const { buildAppreciationDraft, formatAppreciation } = require('../src/ops/appreciation');
const { appreciationRevision, appreciationModal } = require('../src/ops/appreciation-form');
const { publicationPayload, approvalRow, handleButton, handleModal, handleTagSelection, processDueSchedules } = require('../src/ops/hub');
const { buildOperationQuestions } = require('../src/prompt-operations');
const template = buildAppreciationDraft({ recipient: 'Hengs Family X SYN', achievement: 'Juara 1', occasion: 'Anti Squad Organizer' });
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test.beforeEach(() => { downloading = async () => bytes; });

function fixture() {
  const { draft } = store.createDraft(template);
  const sent = [];
  const original = { id: FILE, url: `https://cdn.discordapp.com/ephemeral-attachments/${CHANNEL}/${FILE}/upload.png?ex=test`,
    contentType: 'image/png', size: bytes.length };
  const saved = { ...original, url: `https://cdn.discordapp.com/attachments/${CHANNEL}/${FILE}/sertifikat.png?ex=renewed` };
  let deleted = 0;
  const message = { id: MESSAGE, channelId: CHANNEL, author: { id: BOT }, attachments: new Collection([[FILE, saved]]),
    delete: async () => { deleted++; } };
  const channel = { id: CHANNEL, guildId: HOME, permissionsFor: () => ({ has: () => false }), isTextBased: () => true,
    permissionOverwrites: { cache: new Collection() },
    name: 'achievement-review', type: 0, parentId: 'ops', messages: { fetch: async () => message }, send: async payload => { sent.push(payload); return message; } };
  const guild = { id: HOME, roles: { everyone: {} }, client: { user: { id: BOT } },
    channels: { cache: new Collection([[CHANNEL, channel]]), fetch: async () => channel } };
  guild.channels.cache.set('ops-settings', { id: 'ops-settings', guildId: HOME, parentId: 'ops', type: 0, name: 'bot-settings' });
  const interaction = { id: '823456789012345678', customId: certificate.certificateModal(OWNER, draft).data.custom_id,
    user: { id: OWNER }, guildId: HOME, guild, client: guild.client, isModalSubmit: () => true, isButton: () => true,
    fields: { getUploadedFiles: () => new Collection([[FILE, original]]) },
    deferReply: async () => { interaction.deferred = true; }, editReply: async payload => { interaction.result = payload; },
    reply: async payload => { interaction.result = payload; }, showModal: async value => { interaction.modal = value; } };
  const dependencies = { findSettingsChannel: () => channel, editStoredPanel: async () => true };
  return { draft, interaction, dependencies, original, saved, channel, guild, message, sent, deleted: () => deleted };
}

function intake(n, { owner = false, withFile = true } = {}) {
  const f = fixture();
  const id = owner ? OWNER : String(BigInt(OTHER) + BigInt(n));
  const commands = { type: 0, guildId: HOME, name: 'bot-commands', id: 'public-commands' };
  f.guild.channels.cache.set(commands.id, commands);
  f.guild.members = { fetch: async ({ user }) => ({ id: user, guild: f.guild, user: { bot: false } }) };
  const modal = appreciationModal(id, { proposal: !owner }).toJSON();
  const values = { participants: 'Orion ' + n + '\r\nRaka (Sky)\r\nDara', achievement: 'Juara 1',
    occasion: 'Campus Cup', date: '17 Oktober 2026' };
  const fields = new ModalSubmitFields(modal.components.map(({ component }) => ({
    type: 18, component: { type: component.type, customId: component.custom_id, ...(component.type === 19
      ? { values: withFile ? [FILE] : [], attachments: withFile ? new Collection([[FILE, f.original]]) : undefined }
      : { value: values[component.custom_id] }) },
  })));
  const i = f.interaction;
  Object.assign(i, { customId: modal.custom_id, id: String(BigInt(i.id) + BigInt(n)), fields, member: {},
    channel: commands, channelId: commands.id, user: { id }, deferUpdate: async () => {}, update: i.editReply });
  const button = index => ({ ...i, isModalSubmit: () => false, customId: i.result.components[0].toJSON().components[index].custom_id });
  const drafts = () => ['pending', 'revising'].flatMap(status => store.listDraftsByStatus(status))
    .filter(d => d.createdBy === id && d.title.endsWith('Orion ' + n));
  return { ...f, i, button, drafts, upload: fields.getField('certificate') };
}

test('both creation forms serialize one optional native file within five labels', () => {
  for (const proposal of [true, false]) {
    const { components } = appreciationModal(OWNER, { proposal }).toJSON();
    assert.equal(components.length, 5);
    assert.ok(components.every(c => c.type === 18 && c.label.length <= 45 && (c.description || '').length <= 100));
    assert.deepEqual(components.map(c => c.component.custom_id), ['certificate', 'participants', 'achievement', 'occasion', 'date']);
    assert.deepEqual(components[0].component, { type: 19, custom_id: 'certificate', required: false, min_values: 0, max_values: 1 });
  }
});

test('member certificate waits for confirmation and only enters the owner room once, before panel creation', async () => {
  const f = intake(101);
  let downloads = 0;
  downloading = async () => { downloads++; return bytes; };
  await handleModal(f.i);
  assert.equal(f.i.result.ephemeral, true);
  assert.match(f.i.result.content, /Sertifikat.*PNG/);
  assert.match(f.i.result.content, /Raka \(Sky\)/);
  assert.doesNotMatch(f.i.result.content, /https|upload.png/);
  const confirm = f.button(0);
  await handleButton({ ...confirm, user: { id: OWNER } });
  assert.deepEqual([downloads, f.sent.length, f.drafts().length], [0, 0, 0]);
  await Promise.all([handleButton(confirm), handleButton(confirm)]);
  assert.equal(downloads, 1);
  assert.equal(f.sent.length, 2);
  assert.deepEqual(f.sent[0].files[0].attachment, bytes);
  assert.equal(f.sent[1].files[0].name, 'appreciation.png');
  assert.ok(f.sent[1].embeds[0].data.fields.some(field => field.value.includes('Lihat gambar asli')));
  assert.ok(f.sent.every(payload => payload.allowedMentions.parse.length === 0));
  const [draft] = f.drafts();
  assert.equal(draft.status, 'pending');
  assert.equal(draft.panel.channelId, CHANNEL);
  assert.ok(certificate.validReference(draft.appreciationCertificate, draft));
  assert.match(draft.body, /Raka \(Sky\); Dara/);
  assert.doesNotMatch(JSON.stringify(draft), /upload.png|https|base64/);
  assert.equal(draft.appreciationTags, undefined);
});

test('applicant pairs optional tags in roster order before confirmation, owner cannot replace them', async () => {
  const f = intake(105);
  await handleModal(f.i);
  const stale = f.button(0);
  const pick = { ...stale, customId: f.i.result.components[1].toJSON().components[0].custom_id };
  await handleButton({ ...pick, user: { id: OWNER } });
  assert.equal(f.i.modal, undefined);
  await handleButton(pick);
  const modal = f.i.modal.toJSON();
  const fields = new ModalSubmitFields(modal.components.map(({ component }, i) => ({
    component: { type: component.type, customId: component.custom_id, values: i ? [OTHER] : [] },
  })).reverse());
  await handleModal({ ...f.i, customId: modal.custom_id, fields });
  assert.deepEqual(f.i.result.allowedMentions, { parse: [] });
  assert.ok(f.i.result.content.includes('• Dara | <@' + OTHER + '>'));
  const confirm = f.button(0);
  await handleButton(stale);
  assert.equal(f.sent.length, 0);
  await handleButton(confirm);
  const [paired] = f.drafts();
  assert.equal(paired.appreciationTags.selectedBy, f.i.user.id);
  assert.deepEqual(paired.appreciationTags.playerIndexes, [1]);
  assert.ok(f.sent[1].embeds[0].data.description.includes('• Dara | <@' + OTHER + '>'));
  const payload = await publicationPayload(f.guild, paired);
  assert.deepEqual(payload.files[1].attachment, bytes);
  assert.equal(payload.content, 'Pemain\n• Raka (Sky)\n• Dara | <@' + OTHER + '>');
  const buttons = approvalRow(paired).flatMap(row => row.toJSON().components);
  assert.ok(!buttons.some(b => /^ops:tag/.test(b.custom_id)));
  const actor = { ...f.i, user: { id: OWNER }, channel: f.channel, channelId: CHANNEL };
  await handleButton({ ...actor, customId: 'ops:tags:' + paired.id });
  const rev = appreciationRevision(paired);
  await handleTagSelection({ ...actor, customId: 'ops:tagclear:' + OWNER + ':' + paired.id + ':' + rev });
  assert.equal(store.setAppreciationTags(paired.id, [], OWNER, rev), null);
  assert.deepEqual(store.getDraft(paired.id), paired);
  for (const change of [{ selectedBy: OWNER }, { playerIndexes: undefined }]) {
    await assert.rejects(publicationPayload(f.guild, { ...paired, appreciationTags: { ...paired.appreciationTags, ...change } }));
  }
  assert.equal(f.sent.length, 2);
});

test('member tag pages keep empty slots, reject cross-page duplicates and recheck before upload', async () => {
  const f = intake(106);
  const players = ['Ayu', 'Bayu', 'Cara', 'Dani', 'Eka', 'Fara', 'Gita', 'Hadi'];
  f.i.fields.getField('participants').value = ['Orion 106', ...players].join('\n');
  const warnings = [];
  f.i.followUp = async p => warnings.push(p);
  await handleModal(f.i);
  const pick = async (page, values) => {
    const button = f.i.result.components[1].toJSON().components[page];
    await handleButton({ ...f.button(0), customId: button.custom_id });
    const modal = f.i.modal.toJSON();
    const fields = new ModalSubmitFields(modal.components.map(({ component }, i) => ({
      component: { type: component.type, customId: component.custom_id, values: values[i] ? [values[i]] : [] },
    })).reverse());
    await handleModal({ ...f.i, customId: modal.custom_id, fields });
    return modal;
  };
  await pick(1, [null, null, OWNER]);
  const last = f.i.result;
  await pick(0, [OWNER]);
  assert.equal(warnings.at(-1).ephemeral, true);
  assert.equal(f.i.result, last);
  await pick(0, [null, OTHER]);
  const text = f.i.result.content;
  assert.ok(text.includes('• Bayu | <@' + OTHER + '>'));
  assert.ok(text.includes('• Hadi | <@' + OWNER + '>'));
  const page = await pick(1, []);
  assert.equal(page.components[2].component.default_values[0].id, OWNER);
  assert.ok(!f.i.result.content.includes('<@' + OWNER + '>'));
  assert.ok(f.i.result.content.includes('<@' + OTHER + '>'));
  f.guild.members.fetch = async () => null;
  await handleButton(f.button(0));
  assert.deepEqual([f.sent.length, f.drafts().length], [0, 0]);
  assert.match(f.i.result.content, /belum terkonfirmasi/);
  await handleButton({ ...f.i, customId: 'ops:awardopen:' + f.i.user.id });
  assert.match(f.i.result.content, /lima menit/);
});

test('cancel, edit, expired preview and unresolved uploads cannot forward a file or create a draft', async () => {
  const { handleRequest } = require('../src/ops/achievement-request');
  let downloads = 0;
  downloading = async () => { downloads++; return bytes; };
  for (const [index, variant] of ['cancel', 'edit', 'expired', 'missing', 'multiple', 'size', 'mime', 'url', 'empty-name', 'roster'].entries()) {
    const f = intake(110 + index);
    if (variant === 'missing') f.upload.attachments.clear();
    if (variant === 'multiple') f.upload.values.push(OTHER);
    if (variant === 'size') f.original.size = certificate.MAX_BYTES + 1;
    if (variant === 'mime') f.original.contentType = 'application/pdf';
    if (variant === 'url') f.original.url = 'https://example.org/upload.png';
    if (variant === 'empty-name') f.i.fields.getField('participants').value = '\nRaka';
    if (variant === 'roster') f.i.fields.getField('participants').value = 'Orion\n' + 'Raka\n'.repeat(9);
    await handleModal(f.i);
    if (['cancel', 'edit', 'expired'].includes(variant)) {
      const confirm = f.button(0);
      if (variant === 'expired') await handleRequest(confirm, {}, Date.now() + 601000);
      else await handleButton(f.button(variant === 'edit' ? 1 : 2));
      await handleButton(confirm);
      assert.match(f.i.result.content, /kedaluwarsa/);
    } else assert.equal(f.i.result.components, undefined, variant);
    assert.deepEqual([downloads, f.sent.length, f.drafts().length], [0, 0, 0], variant);
  }
});

test('invalid bytes, member departure, exposed review and failed panel never leave a bare submission', async () => {
  for (const [n, variant] of ['bytes', 'departure', 'acl', 'panel'].entries()) {
    const f = intake(130 + n);
    await handleModal(f.i);
    if (variant === 'departure') f.guild.members.fetch = async () => null;
    if (variant === 'panel') {
      const send = f.channel.send;
      f.channel.send = payload => { if (payload.embeds) throw new Error('PANEL_BLOCKED'); return send(payload); };
    }
    downloading = async () => {
      if (variant === 'acl') f.channel.permissionsFor = () => ({ has: () => true });
      return variant === 'bytes' ? Buffer.alloc(bytes.length) : bytes;
    };
    await handleButton(f.button(0));
    assert.equal(f.drafts().length, 0, variant);
    assert.equal(f.sent.length, variant === 'panel' ? 1 : 0, variant);
    assert.equal(f.deleted(), f.sent.length);
    assert.match(f.i.result.content, /belum terkonfirmasi/);
  }
});

test('omitting a certificate works for a member and owner, owner upload never overwrites a duplicate', async () => {
  for (const [n, options] of [{ withFile: false }, { owner: true, withFile: false }, { owner: true }].entries()) {
    const f = intake(150 + n, options);
    await handleModal(f.i);
    if (!options.owner) {
      assert.match(f.i.result.content, /Tanpa sertifikat/);
      await handleButton(f.button(0));
    }
    const [draft] = f.drafts();
    assert.equal(Boolean(draft.appreciationCertificate), n === 2);
    assert.equal(f.sent.length, n === 2 ? 2 : 1);
    if (options.owner) {
      f.upload.values = [FILE];
      f.upload.attachments = new Collection([[FILE, f.original]]);
      await handleModal(f.i);
      assert.match(f.i.result.content, /Lampiran tidak diubah/);
      assert.deepEqual(f.drafts(), [draft]);
      assert.equal(f.sent.length, n === 2 ? 2 : 1);
    }
  }
});

test('native upload form is actor/revision-bound and accepts exactly one file', () => {
  const { draft } = fixture();
  const modal = certificate.certificateModal(OWNER, draft).toJSON();
  assert.match(modal.custom_id, new RegExp(`^ops:certupload:${OWNER}:${draft.id}:`));
  const upload = modal.components[0].component;
  assert.equal(upload.type, 19); assert.equal(upload.min_values, 1); assert.equal(upload.max_values, 1);
  assert.equal(upload.required, true);
  const buttons = approvalRow(draft).flatMap(row => row.toJSON().components);
  assert.ok(buttons.some(button => button.custom_id === `ops:certificate:${draft.id}`));
  const name = appreciationModal(OWNER).toJSON().components[1].component;
  assert.match(name.placeholder, /Hengs Family\nRaka/);
});

test('copy uses separate points, literal names, and no semicolon or long dash', () => {
  const text = formatAppreciation({ recipient: 'Hengs Family', achievement: 'Juara 1', players: 'Henry (StarGod); Sam' });
  assert.match(text, /• Penerima Hengs Family/); assert.doesNotMatch(text, /Tim Hengs|[;\u2013\u2014]/);
  assert.match(text, /Pemain\n• Henry \(StarGod\)\n• Sam/);
  const guide = buildOperationQuestions('appreciation');
  assert.match(guide, /Sertifikat.*kolom pertama/); assert.match(guide, /Tidak perlu/);
  assert.doesNotMatch(guide, /[;\u2013\u2014]/);
});

test('original PNG is preserved privately, persisted without URL/bytes, and published as a separate image', async () => {
  const f = fixture();
  await certificate.handleCertificate(f.interaction, f.dependencies);
  const draft = store.getDraft(f.draft.id);
  assert.equal(draft.status, 'pending'); assert.ok(certificate.validReference(draft.appreciationCertificate, draft));
  assert.equal(f.sent.length, 1); assert.deepEqual(f.sent[0].files[0].attachment, bytes);
  assert.deepEqual(f.sent[0].allowedMentions, { parse: [] });
  assert.doesNotMatch(JSON.stringify(draft.appreciationCertificate), /https|base64|filename/);
  assert.match(f.interaction.result.content, /sudah terpasang/);
  const payload = await publicationPayload(f.guild, draft);
  assert.equal(payload.files.length, 2); assert.equal(payload.embeds.length, 2);
  assert.deepEqual(payload.files[1].attachment, bytes);
  assert.equal(payload.embeds[1].data.image.url, 'attachment://sertifikat.png');
  assert.deepEqual(payload.allowedMentions, { parse: [] });
});

test('JPEG original is supported, and content mismatch or giant image is rejected before decode', async () => {
  const jpeg = createCanvas(30, 20).toBuffer('image/jpeg');
  const f = fixture();
  assert.deepEqual(certificate.dimensions(jpeg, 'image/jpeg'), [30, 20]);
  assert.deepEqual(await certificate.download({ ...f.original, contentType: 'image/jpeg', size: jpeg.length }, async () => jpeg), jpeg);
  const giant = Buffer.from(bytes); giant.writeUInt32BE(100000, 16);
  await assert.rejects(certificate.download(f.original, async () => giant), /INVALID/);
  await assert.rejects(certificate.download(f.original, async () => jpeg), /INVALID/);
  await assert.rejects(certificate.download(f.original, async () => Buffer.alloc(bytes.length)), /INVALID/);
  await assert.rejects(certificate.download(f.original, async () => bytes.subarray(0, 12)), /INVALID/);
});

test('download only admits validated Discord file metadata and limits', async () => {
  const f = fixture(); let calls = 0;
  const fetchBytes = async () => { calls++; return bytes; };
  for (const patch of [
    { url: `https://example.org/attachments/${CHANNEL}/${FILE}/a.png` },
    { url: `https://cdn.discordapp.com.evil.org/attachments/${CHANNEL}/${FILE}/a.png` },
    { url: `https://a:b@cdn.discordapp.com/attachments/${CHANNEL}/${FILE}/a.png` },
    { url: `http://cdn.discordapp.com/attachments/${CHANNEL}/${FILE}/a.png` },
    { url: `https://cdn.discordapp.com/attachments/${CHANNEL}/${OTHER}/a.png` },
    { url: `https://cdn.discordapp.com/attachments/${CHANNEL}/${FILE}/a.png#bad` },
    { contentType: 'image/svg+xml' }, { contentType: 'application/pdf' }, { size: 0 }, { size: certificate.MAX_BYTES + 1 },
  ]) await assert.rejects(certificate.download({ ...f.original, ...patch }, fetchBytes), /INVALID/);
  assert.equal(calls, 0);
});

test('review denies broad member-role grants even when everyone cannot view', () => {
  const f = fixture();
  f.channel.permissionOverwrites.cache.set(OTHER, { id: OTHER, type: 0, allow: { has: () => true } });
  assert.equal(certificate.privateChannel(f.channel, f.guild), false);
  f.channel.permissionOverwrites.cache.clear();
  f.channel.permissionOverwrites.cache.set(OWNER, { id: OWNER, type: 1, allow: { has: () => true } });
  assert.equal(certificate.privateChannel(f.channel, f.guild), true);
  f.channel.permissionOverwrites.cache.set(OTHER, { id: OTHER, type: 1, allow: { has: () => true } });
  assert.equal(certificate.privateChannel(f.channel, f.guild), false);
});

test('late editor revocation is caught before a receipt is sent', async () => {
  const f = fixture();
  process.env.OPS_EDITOR_ROLE_IDS = OTHER;
  f.interaction.user.id = OTHER;
  f.interaction.member = { roles: [OTHER] };
  f.interaction.customId = certificate.certificateModal(OTHER, f.draft).data.custom_id;
  f.guild.members = { fetch: async () => ({ guild: { id: HOME }, roles: [] }) };
  try {
    await certificate.handleCertificate(f.interaction, f.dependencies);
    assert.equal(f.sent.length, 0); assert.equal(store.getDraft(f.draft.id).status, 'pending');
  } finally { delete process.env.OPS_EDITOR_ROLE_IDS; }
});

test('wrong actor, foreign guild, revoked editor, stale draft, public review and oversized upload are blocked', async () => {
  for (const variant of ['actor', 'guild', 'editor', 'stale', 'public', 'size', 'multiple']) {
    const f = fixture();
    if (variant === 'actor') f.interaction.user.id = OTHER;
    if (variant === 'guild') f.interaction.guildId = OTHER;
    if (variant === 'editor') {
      f.interaction.user.id = OTHER;
      f.interaction.customId = certificate.certificateModal(OTHER, f.draft).data.custom_id;
    }
    if (variant === 'stale') store.updatePendingDraft(f.draft.id, template, OWNER);
    if (variant === 'public') f.channel.permissionsFor = () => ({ has: () => true });
    if (variant === 'size') f.original.size = certificate.MAX_BYTES + 1;
    if (variant === 'multiple') f.interaction.fields.getUploadedFiles = () => new Collection([[FILE, f.original], [OTHER, f.original]]);
    await certificate.handleCertificate(f.interaction, f.dependencies);
    assert.equal(f.sent.length, 0, variant); assert.equal(store.getDraft(f.draft.id).appreciationCertificate, undefined, variant);
    assert.equal(store.getDraft(f.draft.id).status, 'pending', variant);
  }
});

test('upload claim excludes publish, edit, second upload, then stores exactly once', async () => {
  const f = fixture(); let finish; let started;
  const ready = new Promise(resolve => { started = resolve; });
  downloading = async () => { started(); return new Promise(resolve => { finish = resolve; }); };
  const first = certificate.handleCertificate(f.interaction, f.dependencies);
  await ready;
  assert.equal(store.claimPublish(f.draft.id, OWNER), null);
  assert.equal(store.updatePendingDraft(f.draft.id, template, OWNER), null);
  await certificate.handleCertificate({ ...f.interaction }, f.dependencies);
  finish(bytes); await first;
  assert.equal(f.sent.length, 1); assert.equal(store.getDraft(f.draft.id).status, 'pending');
});

test('replacement and unlink invalidate old forms without deleting the private original', async () => {
  const f = fixture(); await certificate.handleCertificate(f.interaction, f.dependencies);
  const attached = store.getDraft(f.draft.id);
  await certificate.handleCertificate(f.interaction, f.dependencies);
  assert.equal(f.sent.length, 1, 'stale upload cannot overwrite');
  f.interaction.customId = certificate.certificateModal(OWNER, attached).data.custom_id;
  await certificate.handleCertificate(f.interaction, f.dependencies);
  assert.equal(f.sent.length, 2, 'replacement is an explicit new upload');
  const replaced = store.getDraft(attached.id);
  f.interaction.customId = `ops:certclear:${attached.id}:${appreciationRevision(replaced)}`;
  await certificate.handleCertificate(f.interaction, f.dependencies);
  assert.equal(store.getDraft(attached.id).appreciationCertificate, undefined);
  assert.equal(f.deleted(), 0);
});

test('receipt cleanup on failed persistence is scoped and successful reply cannot unlock a later claim', async () => {
  const failed = fixture();
  failed.message.id = 'invalid';
  await certificate.handleCertificate(failed.interaction, failed.dependencies);
  assert.equal(failed.deleted(), 1);
  assert.equal(store.getDraft(failed.draft.id).status, 'pending');
  assert.equal(store.getDraft(failed.draft.id).appreciationCertificate, undefined);
  const success = fixture();
  success.interaction.editReply = async () => store.claimRevision(success.draft.id, OWNER, 'certificate');
  await certificate.handleCertificate(success.interaction, success.dependencies);
  assert.equal(store.getDraft(success.draft.id).status, 'revising', 'later claim must remain locked');
  store.releaseRevision(success.draft.id);
});

test('malformed PNG checksum, compression overflow, truncated JPEG and transport errors are rejected', async () => {
  const f = fixture();
  const corrupt = Buffer.from(bytes); corrupt[corrupt.length - 1] ^= 1;
  await assert.rejects(certificate.download(f.original, async () => corrupt));
  const smaller = Buffer.from(bytes); smaller.writeUInt32BE(1, 16); smaller.writeUInt32BE(1, 20);
  smaller.writeUInt32BE(require('node:zlib').crc32(smaller.subarray(12, 29)), 29);
  await assert.rejects(certificate.download(f.original, async () => smaller));
  const jpeg = createCanvas(30, 20).toBuffer('image/jpeg'); jpeg[jpeg.length - 1] = 0;
  await assert.rejects(certificate.download({ ...f.original, size: jpeg.length, contentType: 'image/jpeg' }, async () => jpeg));
  await assert.rejects(certificate.download(f.original, async () => { throw new Error('transport'); }));
});

test('file edits invalidate the binding and unknown external metadata is ignored', async () => {
  const f = fixture(); await certificate.handleCertificate(f.interaction, f.dependencies);
  const before = store.getDraft(f.draft.id);
  const external = store.createDraft({ ...template, appreciationCertificate: before.appreciationCertificate }).draft;
  assert.equal(external.appreciationCertificate, undefined);
  assert.equal(store.updatePendingDraft(f.draft.id, template, OWNER).appreciationCertificate, undefined);
  assert.equal(await certificate.publicationCertificate(f.guild, external), null);
});

test('restart preserves attachment references and interrupted uploads recover without inventing success', async () => {
  const f = fixture(); await certificate.handleCertificate(f.interaction, f.dependencies);
  delete require.cache[require.resolve('../src/ops/store')];
  const reopened = require('../src/ops/store');
  assert.ok(reopened.getDraft(f.draft.id).appreciationCertificate);
  const other = reopened.createDraft(template).draft;
  reopened.claimRevision(other.id, OWNER, 'certificate'); reopened.recoverRevisingDrafts();
  assert.equal(reopened.getDraft(other.id).status, 'pending');
  assert.equal(reopened.getDraft(other.id).appreciationCertificate, undefined);
});

test('missing, swapped, wrong-author, changed bytes and wrong-guild certificates stop publication', async () => {
  for (const variant of ['missing', 'swapped', 'author', 'bytes', 'guild', 'type', 'public']) {
    const f = fixture(); await certificate.handleCertificate(f.interaction, f.dependencies);
    const draft = store.getDraft(f.draft.id);
    if (variant === 'missing') f.channel.messages.fetch = async () => null;
    if (variant === 'swapped') f.message.channelId = OTHER;
    if (variant === 'author') f.message.author.id = OTHER;
    if (variant === 'bytes') downloading = async () => { throw new Error('PRIVATE_PROVIDER_DETAIL'); };
    if (variant === 'guild') f.guild.id = OTHER;
    if (variant === 'type') f.saved.contentType = 'image/jpeg';
    if (variant === 'public') f.channel.permissionsFor = () => ({ has: () => true });
    await assert.rejects(publicationPayload(f.guild, draft), /APPRECIATION_CERTIFICATE_INVALID/, variant);
    downloading = async () => bytes;
  }
});

test('native hub routes show upload form and submit certificate without public send', async () => {
  const f = fixture(); f.interaction.customId = `ops:certificate:${f.draft.id}`;
  await handleButton(f.interaction);
  assert.equal(f.interaction.modal.toJSON().components[0].component.type, 19);
  f.interaction.customId = f.interaction.modal.data.custom_id;
  await handleModal(f.interaction);
  assert.equal(f.sent.length, 1); assert.ok(store.getDraft(f.draft.id).appreciationCertificate);
});

test('scheduled publication includes unchanged certificate and never silently drops a missing attachment', async () => {
  const f = fixture(); await certificate.handleCertificate(f.interaction, f.dependencies);
  const announcements = { id: 'announcements', isTextBased: () => true, send: async payload => {
    assert.deepEqual(payload.files[1].attachment, bytes); return { id: 'posted' };
  } };
  process.env.ANNOUNCE_CHANNEL_ID = announcements.id;
  f.guild.channels.cache.set(announcements.id, announcements);
  const now = Date.now();
  store.scheduleDraft(f.draft.id, OWNER, new Date(now - 1000).toISOString(), now - 2000);
  await processDueSchedules({ guilds: { fetch: async () => f.guild } });
  assert.equal(store.getDraft(f.draft.id).status, 'published');
  const g = fixture(); await certificate.handleCertificate(g.interaction, g.dependencies);
  let sends = 0;
  g.guild.channels.cache.set(announcements.id, { ...announcements, send: async () => { sends++; } });
  g.channel.messages.fetch = async () => null;
  store.scheduleDraft(g.draft.id, OWNER, new Date(now - 1000).toISOString(), now - 2000);
  await processDueSchedules({ guilds: { fetch: async () => g.guild } });
  assert.equal(sends, 0); assert.notEqual(store.getDraft(g.draft.id).status, 'published');
});
