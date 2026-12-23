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
const review = process.env.BOT_SETTINGS_CHANNEL_ID = snow(5);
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
  const settings = room(review, 'bot-settings');
  room(announce, 'announcements');
  room(snow(8), '🏅 Honors & Achievements', 4);
  const hengs = room(snow(9), '🏆・hengs-hall-of-fame');
  const members = room(snow(10), '🌟・member-achievements');
  const respond = async payload => { replies.push(payload); };
  const i = { id: snow(11), guildId: home, guild, channel: settings, channelId: review, user: { id: owner }, member: {},
    message: panel, isButton: () => true, isModalSubmit: () => false, fields: { getTextInputValue: key => input[key] },
    showModal: async modal => respond(modal.toJSON()), reply: respond, editReply: respond, update: respond,
    followUp: respond, deferUpdate: async () => {} };
  return { guild, sent, replies, panel, room, settings, hengs, members, i };
}

async function preview(f, id = member) {
  const open = appreciationRows(route('mau upload achievement', id), id)[0].toJSON().components[0].custom_id;
  const base = { ...f.i, channelId: snow(12), user: { id }, customId: open };
  await hub.handleButton({ ...base, user: { id: snow(13) } });
  assert.equal(f.replies.at(-1).ephemeral, true);
  await hub.handleButton(base);
  const form = f.replies.at(-1);
  assert.equal(form.components.length, 5);
  assert.ok(form.components.every(row => row.components[0].label.length <= 45));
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
  assert.equal(f.replies.at(-1).components[0].components[0].value, input.recipient);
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
  const room = f.room(snow(32), '🔒・achievement-review');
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
  f.settings.permissionsFor = () => ({ has: () => true });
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
