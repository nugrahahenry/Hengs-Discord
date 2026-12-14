'use strict';

// A reconnect can leave BOTH memberCount and the cache stale by the same amount.
// Use one uncached REST snapshot for all three counters on the home server.
const STAT_CHANNELS = Object.freeze([
  ['👥・All Members:', 'memberCount'],
  ['👤・Members:', 'humanCount'],
  ['🤖・Bots:', 'botCount'],
]);

function statKind(name) {
  const normalized = String(name || '').normalize('NFKC').toLowerCase()
    .replace(/[\s·・•|:：_\-]+/g, '');
  if (/^👥allmembers\d+$/.test(normalized)) return 'memberCount';
  if (/^👤members\d+$/.test(normalized)) return 'humanCount';
  if (/^🤖bots\d+$/.test(normalized)) return 'botCount';
  return null;
}

function countMembers(guild) {
  const memberCount = Math.max(0, Number(guild?.memberCount) || 0);
  const members = guild?.members?.cache;
  let botCount = 0;
  if (members?.values) {
    for (const member of members.values()) if (member?.user?.bot) botCount += 1;
  }
  return { memberCount, botCount, humanCount: Math.max(0, memberCount - botCount) };
}

async function updateServerStats(guild, { logger = console, refreshMembers = true } = {}) {
  if (!guild) return { memberCount: 0, botCount: 0, humanCount: 0, refreshed: false, updated: 0, failed: 0 };

  let refreshed = false;
  let roster;
  if (refreshMembers && guild.members?.list) {
    try {
      const page = await guild.members.list({ limit: 1000, cache: false });
      // A full first page might be truncated. Do not publish it as the total.
      roster = page.size < 1000 ? page : await guild.members.fetch();
      if (!roster?.size) throw new Error('EMPTY_ROSTER');
      refreshed = true;
    } catch {
      logger.warn?.('[server-stats] ROSTER_UNAVAILABLE');
      return { refreshed: false, membersComplete: false, updated: 0, failed: 1 };
    }
  } else if (refreshMembers && typeof guild.fetch === 'function') {
    try {
      const freshGuild = await guild.fetch();
      guild = freshGuild?.members ? freshGuild : { ...guild, memberCount: freshGuild?.memberCount ?? guild.memberCount };
      refreshed = true;
    } catch { logger.warn?.('[server-stats] GUILD_REFRESH_FAILED'); }
  }
  const cacheSize = guild.members?.cache?.size;
  const memberCount = Number(guild.memberCount) || 0;
  let membersComplete = Boolean(roster) || cacheSize === memberCount;
  if (refreshMembers && guild.members?.fetch && !membersComplete) {
    try {
      await guild.members.fetch();
      refreshed = true;
    } catch {
      logger.warn?.('[server-stats] MEMBER_REFRESH_FAILED');
    }
    const refreshedSize = guild.members?.cache?.size;
    membersComplete = refreshedSize === memberCount;
  }
  if (!membersComplete) logger.warn?.('[server-stats] MEMBER_CACHE_INCOMPLETE');

  const counts = countMembers(roster ? { memberCount: roster.size, members: { cache: roster } } : guild);
  const values = { memberCount: counts.memberCount, humanCount: counts.humanCount, botCount: counts.botCount };
  let updated = 0;
  let failed = 0;
  const channels = guild.channels?.cache?.values?.() || [];
  for (const channel of channels) {
    if (channel.type !== 2) continue;
    for (const [prefix, key] of STAT_CHANNELS) {
      if (!membersComplete && key !== 'memberCount') continue;
      if (statKind(channel.name) !== key) continue;
      const nextName = `${prefix} ${values[key]}`;
      if (channel.name === nextName) break;
      try {
        await channel.setName(nextName, 'Hengs server stats refresh');
        updated += 1;
      } catch (error) {
        failed += 1;
        const blocked = error?.code === 50001 || error?.code === 50013;
        logger.warn?.(blocked ? '[server-stats] CHECK_VOICE_CONNECT_AND_MANAGE_CHANNELS' : '[server-stats] CHANNEL_RENAME_FAILED');
      }
      break;
    }
  }
  return { ...counts, refreshed, membersComplete, updated, failed };
}

// A rename can be queued by Discord. Keep only one refresh in flight per guild
// and reconcile again if a join/leave happened during that refresh.
const flights = new WeakMap();
function refreshServerStats(guild, options) {
  const current = flights.get(guild);
  if (current) {
    current.again = true;
    return current.promise;
  }
  const flight = {};
  flights.set(guild, flight);
  flight.promise = (async () => {
    try {
      do {
        flight.again = false;
        await updateServerStats(guild, options);
      } while (flight.again);
    } catch {
      (options?.logger || console).warn?.('[server-stats] REFRESH_FAILED');
    } finally {
      flights.delete(guild);
    }
  })();
  return flight.promise;
}

module.exports = { STAT_CHANNELS, countMembers, statKind, updateServerStats, refreshServerStats };
