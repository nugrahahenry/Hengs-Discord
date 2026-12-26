'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Collection } = require('discord.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hengs-gallery-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
process.env.OPS_DATA_DIR = dir;
const snow = n => '1' + String(n).padStart(17, '0');
const owner = process.env.OWNER_ID = snow(1);
const home = process.env.DISCORD_GUILD_ID = snow(2);
const member = snow(3);
const bot = snow(4);
process.env.BOT_SETTINGS_CHANNEL_ID = snow(5);
const review = snow(32);
const announce = process.env.ANNOUNCE_CHANNEL_ID = snow(6);
const { resolvePrompt } = require('../src/prompt-assistant');
const { appreciationIntent, buildAppreciationDraft } = require('../src/ops/appreciation');
const { appreciationRows, appreciationRevision } = require('../src/ops/appreciation-form');
const { chatPlacement, isDirectOperationRoute } = require('../src/chat-mode');
const { isHallGallery } = require('../src/community-help');
const { galleryChannel } = require('../src/ops/achievement-gallery');
const hub = require('../src/ops/hub');
const store = require('../src/ops/store');
const input = { recipient: 'Orion', achievement: 'Juara 1 MLBB', occasion: 'Campus Cup', date: '17 Oktober 2026', players: 'Raka (Sky)\nSam' };
const route = (prompt, id, privateReply = false, scopeKind = 'home') =>
  resolvePrompt({ prompt, scopeKind, actor: { [privateReply ? 'user' : 'author']: { id } }, guild: { id: home }, privateReply });

test('short mentions and private asks offer a real form before chat or wave, never a post', () => {
  for (const prompt of ['gw mau masukkin achievement gw ke hall of fame', 'pengen upload achievement',
    'upload achievement', 'aku mau masukin prestasi timku', 'Hengs, tolong unggah sertifikat juara 1',
    'mau share pencapaian dong', 'gue pengen upload certificate ini ke Hall of Fame Hengs']) {
    for (const privateReply of [false, true]) {
      for (const id of [owner, member]) {
        const result = route(prompt, id, privateReply);
        assert.equal(result.kind, id === owner ? 'operation_questions' : 'achievement_request', prompt);
        assert.equal(isDirectOperationRoute(result), true);
        assert.equal(!!result.preparedDraft, false);
        assert.equal(appreciationRows(result, id).length, 1);
      }
    }
    assert.equal(route(prompt, member, false, 'public').handled, false);
  }
  for (const prompt of ['gimana cara masukin achievement?', 'cara ke hall of fame?', '!halloffame add']) {
    const result = route(prompt, member);
    assert.equal(result.kind, 'achievement_guide');
    assert.match(result.content, /Member Achievements/);
    assert.doesNotMatch(result.content, /!halloffame/);
  }
  for (const text of ['gw gak mau upload achievement', 'katanya mau upload achievement', 'jangan upload achievement',
    'kalau mau upload achievement', '"upload achievement"', 'upload achievement?', 'upload sertifikat SSL',
    'mau upload sertifikat', 'upload achievement lalu publish', 'post ke semua', 'bikin stiker', 'achievement unlocked',
    'mau upload achievement @everyone', 'tolong upload achievement https://example.com']) assert.equal(appreciationIntent(text), null);
});

test('an editor can reply one field at a time, including a bare rank and skipping optional details', async () => {
  const chat = require('../src/ops/appreciation-chat');
  const pending = require('../src/ops/appreciation-pending');
  const scope = { guildId: home, channelId: snow(45), requesterId: owner };
  let seq = 0;
  const answer = async (content, promptRoute = null) => {
    const ref = pending.current(scope)?.scope.promptId;
    return chat.handle({ ...scope, channel: { name: 'tanya-hengs' }, author: { id: owner },
      id: 'rank-' + ++seq, content, mentions: { users: new Set(ref ? [] : [bot]) },
      reference: { messageId: ref }, reply: async () => ({ id: 'question-' + seq }) }, bot, promptRoute);
  };
  await answer('mau upload achievement', route('mau upload achievement', owner));
  assert.equal(pending.current(scope).scope.requested, 'recipient');
  await answer('Orion');
  await answer('1');
  assert.equal(pending.current(scope).scope.requested, 'occasion');
  await answer('Cup 23');
  await answer('lewati');
  assert.equal(pending.current(scope).scope.requested, 'players');
  await answer('skip');
  assert.equal(pending.current(scope).scope.requested, undefined);
  assert.deepEqual(pending.current(scope).data, { recipient: 'Orion', achievement: 'Juara 1', occasion: 'Cup 23' });
  await answer('batal');
  assert.equal(pending.current(scope), undefined);
});

test('both galleries and the old name stay quiet, even inside a thread', () => {
  for (const name of ['🏆・hengs-hall-of-fame', '🌟・member-achievements', 'hall-of-fame']) {
    const parent = { name, type: 0 };
    for (const channel of [parent, { isThread: () => true, parent }]) {
      assert.equal(isHallGallery(channel), true);
      assert.equal(chatPlacement(channel), 'silent');
    }
  }
  assert.equal(chatPlacement({ name: 'not-member-achievements' }), 'wave');
});

function fixture() {
  const cache = new Collection();
  const guild = { id: home, channels: { cache }, roles: { everyone: { id: home } }, client: { user: { id: bot } } };
  const sent = [];
  const replies = [];
  const panel = { id: snow(7), author: guild.client.user, edit: async () => {} };
  const room = (id, name, type = 0) => {
    const c = { id, guildId: home, name, type, parentId: snow(8), isTextBased: () => true,
      permissionsFor: who => ({ has: () => who.id === bot }),
      permissionOverwrites: { cache: new Map() }, messages: { fetch: async () => panel },
      send: async payload => { sent.push({ id, payload }); return panel; } };
    cache.set(id, c);
    return c;
  };
  const settings = room(process.env.BOT_SETTINGS_CHANNEL_ID, 'bot-settings');
  const privateRoom = room(review, '🔒・achievement-review');
  const commands = room(snow(12), '🤖・bot-commands');
  room(snow(49), 'tanya-hengs');
  room(announce, 'announcements');
  room(snow(8), '🏅 Honors & Achievements', 4);
  const hengs = room(snow(9), '🏆・hengs-hall-of-fame');
  const members = room(snow(10), '🌟・member-achievements');
  const respond = async payload => { replies.push(payload); };
  const i = { id: snow(11), guildId: home, guild, channel: privateRoom, channelId: review, user: { id: owner }, member: {},
    message: panel, isButton: () => true, isModalSubmit: () => false, fields: { getTextInputValue: key => input[key] },
    showModal: async modal => respond(modal.toJSON()), reply: respond, editReply: respond, update: respond,
    followUp: respond, deferUpdate: async () => {}, deferReply: async () => {} };
  return { guild, sent, replies, panel, room, settings, privateRoom, commands, hengs, members, i };
}

async function preview(f, id = member) {
  const open = appreciationRows(route('mau upload achievement', id), id)[0].toJSON().components[0].custom_id;
  const base = { ...f.i, id: snow(1000 + Number(id.slice(-4))), channel: f.commands, channelId: f.commands.id, user: { id }, customId: open };
  await hub.handleButton({ ...base, user: { id: snow(13) } });
  assert.equal(f.replies.at(-1).ephemeral, true);
  await hub.handleButton(base);
  const form = f.replies.at(-1);
  assert.equal(form.components.length, 5);
  assert.ok(form.components.every(row => row.label.length <= 45));
  assert.equal(form.components[0].component.type, 19);
  await hub.handleModal({ ...base, customId: form.custom_id, isModalSubmit: () => true, isButton: () => false });
  const response = f.replies.at(-1);
  assert.equal(response.ephemeral, true);
  assert.match(response.content, /Orion/);
  assert.deepEqual(response.allowedMentions, { parse: [] });
  return response.components[0].toJSON().components.map(button => ({ ...base, customId: button.custom_id }));
}

test('member confirmation is private, bound, cancelable, one-use and never grants publish access', async () => {
  const f = fixture();
  const [stale, edit] = await preview(f);
  await hub.handleButton(edit);
  assert.deepEqual(f.replies.at(-1).components, []);
  assert.equal(f.replies.at(-2).components[0].component.custom_id, 'certificate');
  assert.equal(f.replies.at(-2).components[1].component.value, input.recipient + '\n' + input.players);
  const [old, , cancel] = await preview(f);
  await hub.handleButton(stale);
  await hub.handleButton(cancel);
  await hub.handleButton(old);
  const [confirm] = await preview(f);
  for (const override of [{ guildId: snow(20) }, { channelId: snow(21) }, { user: { id: owner } }, { member: null }]) {
    await hub.handleButton({ ...confirm, ...override });
  }
  assert.equal(f.sent.length, 0);
  await Promise.all([hub.handleButton(confirm), hub.handleButton(confirm)]);
  assert.deepEqual(f.sent.map(row => row.id), [review]);
  assert.deepEqual(f.sent[0].payload.allowedMentions, { parse: [] });
  const draft = store.listDraftsByStatus('pending').find(d => d.createdBy === member);
  assert.equal(draft.panel.channelId, review);
  assert.equal(draft.appreciationTags, undefined);
  await hub.handleButton({ ...f.i, user: { id: member }, customId: galleryButton(draft) });
  assert.equal(store.getDraft(draft.id).status, 'pending');
  assert.equal(f.sent.length, 1);
});

test('dedicated review overrides settings only in the intended category, ambiguous or unsafe rooms block submissions', async () => {
  const f = fixture();
  f.settings.permissionsFor = () => ({ has: () => true });
  const room = f.privateRoom;
  assert.equal(hub.findAchievementReview(f.guild), room);
  const [confirm] = await preview(f, snow(33));
  await hub.handleButton({ ...confirm, id: snow(34) });
  assert.deepEqual(f.sent.map(row => row.id), [room.id]);
  room.parentId = 'other';
  assert.equal(hub.findAchievementReview(f.guild), null);
  room.parentId = f.settings.parentId;
  const duplicate = f.room(snow(35), 'achievement-review');
  assert.equal(hub.findAchievementReview(f.guild), null);
  f.guild.channels.cache.delete(duplicate.id);
  room.permissionsFor = () => ({ has: () => true });
  assert.equal(hub.findAchievementReview(f.guild), null);
});

test('unsafe review ACL blocks member transfer before writing a draft', async () => {
  const f = fixture();
  const id = snow(24);
  const [confirm] = await preview(f, id);
  f.privateRoom.permissionsFor = () => ({ has: () => true });
  await hub.handleButton(confirm);
  assert.equal(f.sent.length, 0);
  assert.equal(store.listDraftsByStatus('pending').some(d => d.createdBy === id), false);
});

function card() {
  const { draft } = store.createDraft({ ...buildAppreciationDraft(input), createdBy: owner });
  return store.setPanel(draft.id, { channelId: review, messageId: snow(7) });
}
function galleryButton(draft, kind = 'members') {
  return hub.approvalRow(draft).flatMap(row => row.toJSON().components)
    .find(b => b.custom_id.startsWith('ops:gallery:' + kind + ':')).custom_id;
}

test('bot-commands is the shared entry for mentions and slash asks, including editors and owner', t => {
  process.env.OPS_EDITOR_ROLE_IDS = snow(51);
  t.after(() => { delete process.env.OPS_EDITOR_ROLE_IDS; });
  const { guild, commands, privateRoom } = fixture();
  for (const id of [owner, member, snow(50)]) for (const privateReply of [true, false]) {
    const actor = { [privateReply ? 'user' : 'author']: { id }, channelId: commands.id,
      member: { roles: id === snow(50) ? [snow(51)] : [] } };
    for (const prompt of ['mau upload achievement', 'bikin kartu apresiasi', 'bikin apresiasi Orion karena jadi MVP']) {
      const result = resolvePrompt({ prompt, actor, guild, privateReply, scopeKind: 'home' });
      assert.equal(result.kind, 'achievement_request');
      assert.equal(appreciationRows(result, id)[0].toJSON().components[0].custom_id, 'ops:awardopen:' + id);
    }
  }
  const guide = resolvePrompt({ prompt: 'cara ke hall of fame?', actor: { user: { id: member } }, scopeKind: 'home', guild });
  assert.ok(guide.content.includes(commands.id));
  assert.ok(!guide.content.includes(privateRoom.id));
});

test('a missing room or editor read grant blocks intake, with no fallback to bot-settings', t => {
  const f = fixture();
  const role = snow(52);
  process.env.OPS_EDITOR_ROLE_IDS = role;
  t.after(() => { delete process.env.OPS_EDITOR_ROLE_IDS; });
  f.privateRoom.permissionOverwrites.cache.set(role, { id: role, type: 0, allow: { has: () => true } });
  assert.equal(hub.findAchievementReview(f.guild), null);
  f.guild.channels.cache.delete(review);
  assert.equal(hub.findAchievementReview(f.guild), null);
});

test('private slash entry needs no editor role, provider or access to the review room', async () => {
  const f = fixture();
  const member = snow(57);
  const hengs = require('../src/commands/hengs');
  const ask = { ...f.i, channel: f.commands, channelId: f.commands.id, inGuild: () => true,
    options: { getSubcommand: () => 'ask', getString: () => 'mau upload achievement' }, user: { id: member } };
  const deps = { agent: {}, guildAccess: { classify: () => ({ kind: 'home' }) } };
  await hengs.execute(ask, deps);
  assert.equal(f.replies.at(-1).flags, 64);
  const customId = f.replies.at(-1).components[0].toJSON().components[0].custom_id;
  assert.equal(customId, 'ops:awardopen:' + member);
  await hub.handleButton({ ...ask, customId });
  assert.equal(f.replies.at(-1).components[0].label, 'Sertifikat (opsional)');
  f.room(snow(53), 'bot-commands');
  await hub.handleButton({ ...ask, customId });
  assert.equal(f.replies.at(-1).components, undefined);
  assert.equal(f.sent.length, 0);
});

test('an active Ops editor cannot review, bypass intake, change tags, or read award metadata in Ops', async t => {
  const f = fixture();
  const editor = snow(55);
  process.env.OPS_EDITOR_ROLE_IDS = editor;
  t.after(() => { delete process.env.OPS_EDITOR_ROLE_IDS; });
  const normal = store.createDraft({ title: 'Update', body: 'Weekly' }).draft;
  const draft = card();
  const rev = appreciationRevision(draft);
  const actor = { ...f.i, user: { id: editor }, member: { roles: [editor] } };
  await assert.rejects(hub.createDraftPanel(f.guild, { ...buildAppreciationDraft(input), source: 'discord',
    createdBy: editor, externalId: 'member-award:' + actor.id }), /AWARD_CONFIRMATION_REQUIRED/);
  for (const action of ['edit', 'tags', 'certificate', 'publish', 'discard', 'schedule', 'shorten']) {
    await hub.handleButton({ ...actor, customId: 'ops:' + action + ':' + draft.id });
    assert.match(f.replies.at(-1).content, /owner/);
  }
  await hub.handleButton({ ...actor, customId: 'ops:appreciationnew:' + editor });
  await hub.handleTagSelection({ ...actor, customId: 'ops:tagclear:' + editor + ':' + draft.id + ':' + rev });
  for (const customId of ['ops:appreciationform:' + editor, 'ops:appreciationedit:' + editor + ':' + draft.id + ':' + rev,
    'ops:certupload:' + editor + ':' + draft.id + ':' + rev]) {
    await hub.handleModal({ ...actor, customId, isModalSubmit: () => true });
    assert.match(f.replies.at(-1).content, /owner/);
  }
  assert.equal(f.sent.length, 0);
  assert.deepEqual(store.getDraft(draft.id), draft);
  assert.equal(store.getStatus().latest.id, draft.id);
  assert.equal(store.getStatus({ hideAchievements: true }).latest.id, normal.id);
  const audit = store.getAuditHistory(20, { hideAchievements: true });
  assert.ok(audit.some(entry => entry.draftId === normal.id));
  assert.ok(!audit.some(entry => entry.draftId === draft.id));
  await hub.handleButton({ ...actor, customId: 'ops:edit:' + normal.id });
  assert.match(f.replies.at(-1).custom_id, /^ops:editmodal:/);
});

test('owner selects exactly one gallery from the current panel, never a lookalike, stale revision or duplicate click', async () => {
  const f = fixture();
  const draft = card();
  const click = { ...f.i, customId: galleryButton(draft) };
  for (const override of [{ guildId: 'foreign' }, { channelId: 'wrong' }, { message: { ...f.panel, id: 'stale' } },
    { message: { ...f.panel, author: { id: 'foreign' } } }, { customId: galleryButton({ ...draft, lastRevisedAt: 'later' }) }]) {
    await hub.handleButton({ ...click, ...override });
  }
  const duplicate = f.room(snow(25), 'member-achievements');
  await hub.handleButton(click);
  f.guild.channels.cache.delete(duplicate.id);
  f.members.parentId = 'foreign';
  assert.equal(galleryChannel(f.guild, 'members'), null);
  f.members.parentId = snow(8);
  const original = f.members.permissionsFor;
  f.members.permissionsFor = () => ({ has: () => true });
  await hub.handleButton(click);
  f.members.permissionsFor = original;
  assert.equal(f.sent.length, 0);
  await Promise.all([hub.handleButton(click), hub.handleButton({ ...click, customId: galleryButton(draft, 'hengs') })]);
  assert.deepEqual(f.sent.map(row => row.id), [f.members.id]);
  assert.equal(f.sent[0].payload.enforceNonce, true);
  const { renderAppreciationCard } = require('../src/utils/appreciation-card');
  const image = f.sent[0].payload.files[0].attachment;
  assert.ok(image.equals(await renderAppreciationCard(input, { gallery: 'members' })));
  assert.ok(!image.equals(await renderAppreciationCard(input, { gallery: 'hengs' })));
  assert.deepEqual(f.sent[0].payload.allowedMentions, { parse: [] });
  const saved = store.getDraft(draft.id);
  assert.equal(saved.publication.channelId, f.members.id);
  assert.equal(Object.hasOwn(saved, 'publishTarget'), false);
});

test('uncertain gallery sends stay claimed and recover by exact channel and bot marker only', async () => {
  const f = fixture();
  const draft = card();
  let calls = 0;
  f.hengs.send = async () => { calls++; throw new Error('ambiguous'); };
  const click = { ...f.i, customId: galleryButton(draft, 'hengs') };
  await hub.handleButton(click);
  await hub.handleButton(click);
  assert.equal(calls, 1);
  const target = { version: 1, kind: 'hengs', channelId: f.hengs.id };
  assert.deepEqual(store.getDraft(draft.id).publishTarget, target);
  assert.equal(store.finalizeDraft(draft.id, 'published', owner, { channelId: announce, messageId: 'wrong' }), null);
  const client = { guilds: { fetch: async () => f.guild }, user: f.guild.client.user };
  f.guild.channels.cache.delete(f.hengs.id);
  f.room(snow(28), f.hengs.name);
  await hub.recoverPublishingDrafts(client);
  assert.equal(store.getDraft(draft.id).status, 'publishing');
  f.guild.channels.cache.delete(snow(28));
  f.guild.channels.cache.set(f.hengs.id, f.hengs);
  f.hengs.messages.fetch = async () => [{ id: 'posted', author: client.user, embeds: [{ footer: { text: 'Draft ID: ' + draft.id } }] }];
  await hub.recoverPublishingDrafts(client);
  assert.equal(store.getDraft(draft.id).publication.channelId, target.channelId);
  assert.equal(calls, 1);
});

test('legacy claims keep announcement behavior, invalid targets fail closed, release clears valid target', () => {
  const draft = card();
  const revision = appreciationRevision(draft);
  const target = { version: 1, kind: 'members', channelId: snow(10) };
  for (const invalid of [null, { ...target, version: 2 }, { ...target, channelId: '' }, { ...target, kind: 'other' }]) {
    assert.equal(store.claimPublish(draft.id, owner, { target: invalid, revision }), null);
  }
  assert.equal(store.claimPublish(draft.id, owner, { target, revision: 'wrong' }), null);
  assert.ok(store.claimPublish(draft.id, owner, { target, revision }));
  assert.equal(Object.hasOwn(store.releasePublish(draft.id), 'publishTarget'), false);
  assert.equal(Object.hasOwn(store.claimPublish(draft.id, owner), 'publishTarget'), false);
  assert.equal(store.finalizeDraft(draft.id, 'published', owner, { channelId: announce, messageId: 'old' }).publication.channelId, announce);
});

test('public invitation and private preview retire in place at ten minutes, even with a late click', async t => {
  const session = require('../src/ops/achievement-session');
  const start = Date.now();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: start });
  const f = fixture();
  const applicant = snow(60);
  const routeResult = route('mau upload achievement', applicant);
  assert.equal(routeResult.offerExpires, start + 600000);
  const edits = [];
  session.trackOffer(routeResult.offerExpires, payload => edits.push(payload));
  const [click] = await preview(f, applicant);
  const previewMessage = f.replies.at(-1);
  assert.ok(previewMessage.content.includes(session.deadline(start + 600000)));
  t.mock.timers.tick(599999);
  assert.equal(edits.length, 0);
  assert.equal(f.replies.at(-1), previewMessage);
  t.mock.timers.tick(1);
  assert.equal(edits.length, 1);
  for (const closed of [edits[0], f.replies.at(-1)]) {
    assert.deepEqual(closed.components, []);
    assert.deepEqual(closed.embeds, []);
    assert.match(closed.content, /mulai lagi/);
    assert.doesNotMatch(closed.content, /Orion/);
  }
  await hub.handleButton(click);
  await hub.handleButton({ ...click, customId: 'ops:awardopen:' + applicant, message: { createdTimestamp: start } });
  assert.match(f.replies.at(-1).content, /kedaluwarsa/);
  assert.equal(f.sent.length, 0);
});

async function submitted(f, applicant) {
  const [confirm] = await preview(f, applicant);
  await hub.handleButton(confirm);
  const receipt = f.replies.at(-1);
  assert.match(receipt.content, /24 jam.*<t:\d+:R>/);
  const status = { ...confirm, customId: receipt.components[0].toJSON().components[0].custom_id };
  const draft = store.applicantStatus(applicant).current;
  const buttons = hub.approvalRow(draft).flatMap(row => row.toJSON().components);
  assert.ok(!buttons.some(b => b.custom_id.startsWith('ops:discard:')));
  const reject = { ...f.i, customId: buttons.find(b => b.custom_id.startsWith('ops:rejectaward:')).custom_id };
  await hub.handleButton(reject);
  const modal = f.replies.at(-1);
  assert.equal(modal.components[0].components[0].required, true);
  const decide = reason => ({ ...reject, customId: modal.custom_id, isButton: () => false,
    isModalSubmit: () => true, fields: { getTextInputValue: () => reason } });
  return { draft, status, reject, decide };
}

for (const blocked of [false, true]) test('owner rejection is final and private with DM ' + (blocked ? 'closed' : 'open'), async () => {
  const f = fixture();
  const applicant = snow(blocked ? 61 : 62);
  const dms = [];
  const edits = [];
  f.panel.edit = async payload => edits.push(payload);
  f.guild.members = { fetch: async ({ user }) => ({ id: user, guild: f.guild,
    user: { id: user, bot: false, send: async payload => {
      dms.push({ user, payload });
      if (blocked) throw new Error('DM_BLOCKED');
    } } }) };
  const { draft, status, reject, decide } = await submitted(f, applicant);
  const reason = 'Tanggal di sertifikat berbeda';
  const decision = decide(reason);
  const open = { ...status, customId: 'ops:awardopen:' + applicant };
  await hub.handleButton(open);
  assert.match(f.replies.at(-1).content, /pengajuan aktif/);
  for (const change of [{ user: { id: applicant } }, { guildId: snow(79) }, { channelId: f.commands.id },
    { message: null }, { message: { ...f.panel, id: snow(78) } }, { message: { ...f.panel, author: { id: member } } }]) {
    await hub.handleButton({ ...reject, ...change });
    assert.equal(f.replies.at(-1).ephemeral, true);
    await hub.handleModal({ ...decision, ...change });
  }
  for (const invalid of [' ', 'OK', 'a'.repeat(301), '@everyone', 'http://example.com', '<@' + member + '>']) {
    await hub.handleModal(decide(invalid));
  }
  assert.equal(store.finalizeDraft(draft.id, 'discarded', owner), null);
  assert.equal(store.getDraft(draft.id).status, 'pending');
  assert.equal(dms.length, 0);
  await Promise.all([hub.handleModal(decision), hub.handleModal(decision)]);
  assert.match(f.replies.at(-1).content, blocked ? /Cek status/ : /terkirim lewat DM/);
  assert.equal(dms.length, 1);
  assert.equal(dms[0].user, applicant);
  assert.ok(dms[0].payload.content.includes(reason));
  assert.deepEqual(dms[0].payload.allowedMentions, { parse: [] });
  assert.equal(dms[0].payload.enforceNonce, true);
  assert.equal(edits.length, 1);
  assert.deepEqual(edits[0].components, []);
  assert.deepEqual(edits[0].attachments, []);
  const { history, audit } = JSON.parse(fs.readFileSync(path.join(dir, 'ops-state.json'), 'utf8'));
  assert.ok(!JSON.stringify([f.sent, f.replies, edits, history, audit]).includes(reason));
  assert.equal(audit.filter(e => e.action === 'award_rejected' && e.draftId === draft.id).length, 1);
  assert.equal(store.claimPublish(draft.id, owner), null);
  for (const other of [{ ...status, user: { id: member } }, { ...status, user: { id: member },
    customId: 'ops:awardstatus:' + member + ':' + draft.id }, { ...status, channelId: review }]) {
    await hub.handleButton(other);
    assert.ok(!f.replies.at(-1).content.includes(reason));
  }
  for (const customId of [status.customId, 'ops:awardstatus:' + applicant]) {
    await hub.handleButton({ ...status, customId });
    assert.equal(f.replies.at(-1).ephemeral, true);
    assert.ok(f.replies.at(-1).content.includes(reason));
  }
  await hub.handleButton(open);
  assert.equal(f.replies.at(-1).custom_id, 'ops:awardpreview:' + applicant);
  assert.equal(f.sent.length, 1);
  assert.equal(dms.length, 1);
});

test('a stale rejection cannot override corrected facts or publication already in progress', async () => {
  const f = fixture();
  const { draft, decide } = await submitted(f, snow(63));
  const decision = decide('Periksa kembali tanggal');
  store.updatePendingDraft(draft.id, buildAppreciationDraft({ ...input, date: '18 Oktober 2026' }), owner);
  await hub.handleModal(decision);
  assert.equal(store.getDraft(draft.id).status, 'pending');
  const next = store.getDraft(draft.id);
  decision.customId = 'ops:rejectawardform:' + draft.id + ':' + appreciationRevision(next);
  assert.ok(store.claimPublish(draft.id, owner));
  await hub.handleModal(decision);
  assert.equal(store.getDraft(draft.id).status, 'publishing');
});

test('24-hour cutoff applies before the sweep and on recovery, only to new unclaimed proposals', async t => {
  const { expireReviews } = require('../src/ops/achievement-review');
  const f = fixture();
  const applicant = snow(64);
  const { draft, status, decide } = await submitted(f, applicant);
  const deadline = Date.parse(draft.createdAt) + 86400000;
  const legacy = store.createDraft({ ...buildAppreciationDraft(input), createdBy: snow(65),
    externalId: 'member-award:' + snow(65), memberReview: { version: 1, guildId: home } }).draft;
  assert.equal(legacy.memberReview, undefined);
  const scheduled = store.createDraft({ ...buildAppreciationDraft(input), createdBy: snow(66),
    externalId: 'member-award:' + snow(66) }, { guildId: home }).draft;
  const later = new Date(deadline + 3600000).toISOString();
  store.scheduleDraft(scheduled.id, owner, later);
  assert.equal(store.applicantStatus(applicant, null, deadline - 1).current.id, draft.id);
  t.mock.timers.enable({ apis: ['Date'], now: deadline });
  assert.equal(store.applicantStatus(applicant).current, undefined);
  assert.equal(store.claimPublish(draft.id, owner), null);
  assert.equal(store.claimRevision(draft.id, owner, 'certificate'), null);
  assert.equal(store.scheduleDraft(draft.id, owner, later), null);
  await hub.handleModal(decide('Alasan sudah telat'));
  assert.equal(store.getDraft(draft.id).status, 'pending');
  await hub.handleButton(status);
  assert.match(f.replies.at(-1).content, /24 jam sudah habis/);
  const client = { guilds: { cache: new Map([[home, f.guild]]) } };
  const edits = [];
  const edit = async (guild, final) => {
    if (final.id === draft.id && guild === f.guild) edits.push(await hub.draftPayload(final));
    return true;
  };
  await Promise.all([expireReviews(client, edit), expireReviews(client, edit)]);
  assert.equal(edits.length, 1);
  assert.deepEqual(edits[0].components, []);
  assert.deepEqual(edits[0].embeds, []);
  assert.equal(store.getDraft(draft.id).memberReview.decision, 'expired');
  assert.equal(store.getDraft(legacy.id).status, 'pending');
  assert.equal(store.getDraft(scheduled.id).status, 'scheduled');
  const [again] = await preview(f, applicant);
  await hub.handleButton({ ...again, id: snow(2000) });
  assert.equal(f.sent.length, 2);
  assert.notEqual(store.applicantStatus(applicant).current.id, draft.id);
});
