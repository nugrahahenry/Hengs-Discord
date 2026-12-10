'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { countMembers, updateServerStats } = require('../src/utils/server-stats');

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
    if (!channel.setName) channel.setName = async name => { renamed.push(name); channel.name = name; };
  }
  return { guild, renamed };
}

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
