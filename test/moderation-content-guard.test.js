const test = require('node:test');
const assert = require('node:assert/strict');

const {
  classifyMessage,
  createContentGuard,
  readContentGuardPolicy,
} = require('../src/moderation/content-guard');

function message(overrides = {}) {
  const sent = [];
  const value = {
    guild: { id: '123456789012345' },
    guildId: '123456789012345',
    channel: { send: async payload => { sent.push(payload); return payload; } },
    author: { id: '234567890123456', bot: false },
    member: { kickable: true, kick: async () => { value.kicked = true; } },
    content: '',
    embeds: [],
    delete: async () => { value.deleted = true; },
    sent,
    ...overrides,
  };
  return value;
}

test('classifies an adult invite preview without sending content anywhere', () => {
  const result = classifyMessage(message({
    content: 'discordapp.com/invite/abc123 @everyone',
    mentions: { everyone: true },
    embeds: [{ title: 'Private Videos', description: 'The #NSFW adult server' }],
  }));
  assert.equal(result.matched, true);
  assert.equal(result.type, 'NSFW_INVITE');
  assert.equal(result.confidence, 'high');
  assert.equal(result.broadcast, true);
  assert.ok(result.markerCount >= 2);
});

test('ordinary Discord invites and ordinary links are not blocked', () => {
  assert.equal(classifyMessage(message({ content: 'https://discord.gg/community' })).matched, false);
  assert.equal(classifyMessage(message({ content: 'https://example.test/news', embeds: [{ title: '18+ study guide' }] })).matched, false);
});

test('active guard deletes and warns, while kick stays opt-in', async () => {
  const subject = createContentGuard({ now: () => 1000 });
  const target = message({
    content: 'discord.gg/abc @everyone',
    mentions: { everyone: true },
    embeds: [{ title: 'Private Videos', description: '#NSFW' }],
  });
  const result = await subject.handleMessage(target, { policy: { mode: 'active', autoKick: false } });
  assert.equal(result.action, 'delete_warn');
  assert.equal(result.deleted, true);
  assert.equal(result.kicked, false);
  assert.equal(target.deleted, true);
  assert.equal(target.sent.length, 1);
  assert.match(target.sent[0].content, /menghapus pesan.*promosi NSFW/i);
});

test('duplicate embed updates evict the audit snapshot before just one deletion and warning', async () => {
  const guard = createContentGuard();
  const events = [];
  const target = message({ id: 'msg', content: 'discord.gg/abc @everyone', embeds: [{ title: 'Private Videos #NSFW' }],
    delete: async () => events.push('delete') });
  const context = { policy: { mode: 'active', autoKick: false }, beforeDelete: () => events.push('forget') };
  await Promise.all([guard.handleMessage(target, context), guard.handleMessage(target, context)]);
  assert.deepEqual(events, ['forget', 'delete']);
  assert.equal(target.sent.length, 1);
});

test('high-confidence invite kicks only when explicitly enabled', async () => {
  const subject = createContentGuard({ now: () => 1000 });
  const target = message({
    content: 'discord.gg/abc @everyone',
    mentions: { everyone: true },
    embeds: [{ title: 'Private Videos', description: '#NSFW' }],
  });
  const result = await subject.handleMessage(target, { policy: { mode: 'active', autoKick: true } });
  assert.equal(result.action, 'kick');
  assert.equal(result.kicked, true);
  assert.equal(target.kicked, true);
});

test('monitor mode records no action and policy defaults to active with kick off', async () => {
  assert.deepEqual(readContentGuardPolicy({}), { mode: 'active', autoKick: false });
  const subject = createContentGuard({ now: () => 1000 });
  const target = message({ content: 'discord.gg/abc @everyone', embeds: [{ title: 'Private Videos #NSFW' }] });
  const result = await subject.handleMessage(target, { policy: { mode: 'monitor', autoKick: true } });
  assert.equal(result.action, 'monitor');
  assert.equal(target.deleted, undefined);
  assert.equal(target.sent.length, 0);
});
