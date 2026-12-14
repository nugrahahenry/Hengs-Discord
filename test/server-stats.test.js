'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { countMembers, updateServerStats, refreshServerStats } = require('../src/utils/server-stats');

function rig({ memberCount = 0, members = [], fetchedMembers = members, channels = [] } = {}) {
  const cache = new Map(members.map(member => [member.id, member]));
  const renamed = [];
  const guild = {
    memberCount,
    members: {
      cache,
      async fetch() {
        for (const member of fetchedMembers) cache.set(member.id, member);
        return cache;
      },
    },
    channels: { cache: new Map(channels.map((channel, index) => [`c${index}`, channel])) },
  };
  for (const channel of channels) {
    channel.type ??= 2;
    if (!channel.setName) channel.setName = async name => { renamed.push(name); channel.name = name; };
  }
  return { guild, renamed };
}

function roster(size, bots) {
  return new Map(Array.from({ length: size }, (_, i) => [i, { id: i, user: { bot: i < bots } }]));
}

test('reconcile stale counts even when the cached roster looks complete, voice counters only', async () => {
  const channels = ['👥・All Members: 55', '👤・Members: 54', '🤖・Bots: 1', '👤・Members Club'].map(name => ({ name }));
  channels.push({ type: 0, name: '👥・All Members: 55' });
  const { guild, renamed } = rig({ memberCount: 55, members: [...roster(55, 1).values()], channels });
  guild.members.list = async options => {
    assert.deepEqual(options, { limit: 1000, cache: false });
    return roster(84, 7);
  };
  await updateServerStats(guild);
  assert.deepEqual(renamed, ['👥・All Members: 84', '👤・Members: 77', '🤖・Bots: 7']);
  assert.equal(guild.memberCount, 55);
  guild.members.list = async () => { throw new Error('offline'); };
  assert.equal((await updateServerStats(guild, { logger: {} })).failed, 1);
  assert.equal(renamed.length, 3);
});

test('a full page cannot become the total, and concurrent events coalesce into a trailing refresh', async () => {
  const { guild, renamed } = rig({ channels: [{ name: '👥・All Members: 999' }] });
  let calls = 0;
  guild.members.list = async () => roster(1000, 7);
  guild.members.fetch = async () => roster(1000 + ++calls, 7);
  await Promise.all([refreshServerStats(guild), refreshServerStats(guild), refreshServerStats(guild)]);
  assert.deepEqual(renamed, ['👥・All Members: 1001', '👥・All Members: 1002']);
});

test('a locked voice counter reports the right permissions without exposing error text', async () => {
  const { guild } = rig({ channels: [{ name: '👥・All Members: 55', async setName() { throw { code: 50001 }; } }] });
  guild.members.list = async () => roster(84, 7);
  const warnings = [];
  await updateServerStats(guild, { logger: { warn: code => warnings.push(code) } });
  assert.deepEqual(warnings, ['[server-stats] CHECK_VOICE_CONNECT_AND_MANAGE_CHANNELS']);
});

test('server stats use the guild total and refresh an incomplete member cache', async () => {
  const members = [
    { id: 'henry', user: { bot: false } },
    { id: 'hengs', user: { bot: true } },
    { id: 'friend', user: { bot: false } },
  ];
  const channels = [
    { name: '👥・All Members: 1' },
    { name: '👤・Members: 1' },
    { name: '🤖・Bots: 0' },
  ];
  const { guild, renamed } = rig({ memberCount: 3, members: [members[0]], fetchedMembers: members, channels });
  const result = await updateServerStats(guild);
  assert.deepEqual(result, { memberCount: 3, botCount: 1, humanCount: 2, refreshed: true, membersComplete: true, updated: 3, failed: 0 });
  assert.deepEqual(renamed, ['👥・All Members: 3', '👤・Members: 2', '🤖・Bots: 1']);
  assert.deepEqual(countMembers(guild), { memberCount: 3, botCount: 1, humanCount: 2 });
});

test('server stats skip already-correct channels and report rename failures', async () => {
  const channels = [
    { name: '👥・All Members: 3' },
    { name: '👤・Members: 2' },
    { name: '🤖・Bots: 0', setName: async () => { throw new Error('missing permission'); } },
  ];
  const members = [
    { id: 'h1', user: { bot: false } },
    { id: 'h2', user: { bot: false } },
    { id: 'bot', user: { bot: true } },
  ];
  const { guild, renamed } = rig({ memberCount: 3, members, channels });
  const result = await updateServerStats(guild, { logger: { warn() {} } });
  assert.equal(result.updated, 0);
  assert.equal(result.failed, 1);
  assert.deepEqual(renamed, []);
});

test('an incomplete cache does not publish guessed bot or human totals', async () => {
  const channels = [
    { name: '👥・All Members: 2' },
    { name: '👤・Members: 2' },
    { name: '🤖・Bots: 0' },
  ];
  const { guild, renamed } = rig({ memberCount: 3, members: [{ id: 'h', user: { bot: false } }],
    fetchedMembers: [], channels });
  guild.members.fetch = async () => { throw new Error('offline'); };
  const warnings = [];
  const result = await updateServerStats(guild, { logger: { warn(code) { warnings.push(code); } } });
  assert.equal(result.membersComplete, false);
  assert.equal(result.updated, 1);
  assert.equal(result.failed, 0);
  assert.deepEqual(renamed, ['👥・All Members: 3']);
  assert.deepEqual(warnings, ['[server-stats] MEMBER_REFRESH_FAILED', '[server-stats] MEMBER_CACHE_INCOMPLETE']);
});

test('server stats accept separator and spacing variants after a reconnect', async () => {
  const channels = [
    { name: '👥 All Members: 3' },
    { name: '👤 | Members: 2' },
    { name: '🤖-Bots: 0' },
  ];
  const members = [
    { id: 'h1', user: { bot: false } },
    { id: 'h2', user: { bot: false } },
    { id: 'bot', user: { bot: true } },
  ];
  const { guild, renamed } = rig({ memberCount: 3, members, channels });
  guild.fetch = async () => ({ memberCount: 3 });
  const result = await updateServerStats(guild);
  assert.equal(result.refreshed, true);
  assert.equal(result.updated, 3);
  assert.deepEqual(renamed, ['👥・All Members: 3', '👤・Members: 2', '🤖・Bots: 1']);
});
