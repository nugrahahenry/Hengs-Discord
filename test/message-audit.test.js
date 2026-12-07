'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMessageAudit } = require('../src/message-audit');

function makeMessage(overrides = {}) {
  const sent = [];
  const value = {
    id: 'm1', guildId: 'g1', guild: { id: 'g1', ownerId: 'owner' }, channelId: 'c1',
    channel: { id: 'c1', send: async payload => { sent.push(payload); return payload; } },
    author: { id: 'member', username: 'Henry', bot: false }, member: { displayName: 'Henry', permissions: { has: () => false } },
    content: 'sebelum', attachments: [], createdTimestamp: 10, sent, ...overrides,
  };
  return value;
}

test('audit is admin-only, announces activation, and keeps a bounded in-memory cache', async () => {
  let clock = 100;
  const logs = [];
  const audit = createMessageAudit({ now: () => clock, maxMessages: 2, findLogChannel: () => ({ send: async p => logs.push(p) }) });
  const outsider = makeMessage({ content: 'h!audit on' });
  assert.equal(await audit.handleCommand(outsider), true);
  assert.match(outsider.sent[0].content, /owner\/admin/i);
  const owner = makeMessage({ author: { id: 'owner', username: 'Henry', bot: false }, content: 'h!audit on' });
  assert.equal(await audit.handleCommand(owner), true);
  assert.match(owner.sent[0].content, /Audit pesan aktif/i);
  audit.observe(makeMessage({ id: 'a', content: 'a' }));
  audit.observe(makeMessage({ id: 'b', content: 'b' }));
  audit.observe(makeMessage({ id: 'c', content: 'c' }));
  assert.deepEqual(audit.status('g1'), { enabled: true, cached: 2, maxMessages: 2, ttlMs: 3_600_000 });
});

test('audit logs one edit with before/after and one delete with attachment metadata', async () => {
  let clock = 100;
  const logs = [];
  const audit = createMessageAudit({ now: () => clock, findLogChannel: () => ({ send: async p => logs.push(p) }) });
  await audit.handleCommand(makeMessage({ author: { id: 'owner', username: 'Henry', bot: false }, content: 'h!audit on' }));
  const first = makeMessage({ content: 'draft', attachments: [{ name: 'foto.png', contentType: 'image/png', size: 12 }] });
  audit.observe(first);
  clock = 200;
  await audit.handleUpdate(first, makeMessage({ content: 'final', attachments: [{ name: 'foto.png', contentType: 'image/png', size: 12 }] }));
  assert.match(logs[0].content, /Sebelum: draft/);
  assert.match(logs[0].content, /Sesudah: final/);
  const deleted = makeMessage({ content: 'hapus aku', attachments: [{ name: 'voice.webm', contentType: 'audio/webm', size: 22 }] });
  audit.observe(deleted);
  clock = 300;
  await audit.handleDelete(deleted);
  await audit.handleDelete(deleted);
  assert.equal(logs.length, 2);
  assert.match(logs[1].content, /Pesan dihapus/);
  assert.match(logs[1].content, /voice\.webm/);
});

test('expired snapshots do not leak stale content', async () => {
  let clock = 100;
  const logs = [];
  const audit = createMessageAudit({ now: () => clock, ttlMs: 60_000, findLogChannel: () => ({ send: async p => logs.push(p) }) });
  await audit.handleCommand(makeMessage({ author: { id: 'owner', username: 'Henry', bot: false }, content: 'h!audit on' }));
  audit.observe(makeMessage({ content: 'old' }));
  clock = 61_000;
  await audit.handleDelete(makeMessage({ content: '' }));
  assert.equal(logs.length, 0);
});
