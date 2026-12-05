'use strict';

// The member count on a Guild is authoritative, while the bot count depends on the
// member cache. Refresh the cache when it is incomplete so the three stat channels
// do not drift after a restart or a missed gateway event.
const STAT_CHANNELS = Object.freeze([
  ['👥・All Members:', 'memberCount'],
  ['👤・Members:', 'humanCount'],
  ['🤖・Bots:', 'botCount'],
]);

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
  const cacheSize = guild.members?.cache?.size;
  const memberCount = Number(guild.memberCount) || 0;
  let membersComplete = Number.isFinite(cacheSize) && cacheSize >= memberCount;
  if (refreshMembers && guild.members?.fetch && !membersComplete) {
    try {
      await guild.members.fetch();
      refreshed = true;
    } catch {
      logger.warn?.('[server-stats] MEMBER_REFRESH_FAILED');
    }
    const refreshedSize = guild.members?.cache?.size;
    membersComplete = Number.isFinite(refreshedSize) && refreshedSize >= memberCount;
  }
  if (!membersComplete) logger.warn?.('[server-stats] MEMBER_CACHE_INCOMPLETE');

  const counts = countMembers(guild);
  const values = { memberCount: counts.memberCount, humanCount: counts.humanCount, botCount: counts.botCount };
  let updated = 0;
  let failed = 0;
  const channels = guild.channels?.cache?.values?.() || [];
  for (const channel of channels) {
    for (const [prefix, key] of STAT_CHANNELS) {
      if (!membersComplete && key !== 'memberCount') continue;
      if (!String(channel.name || '').startsWith(prefix)) continue;
      const nextName = `${prefix} ${values[key]}`;
      if (channel.name === nextName) break;
      try {
        await channel.setName(nextName, 'Hengs server stats refresh');
        updated += 1;
      } catch {
        failed += 1;
        logger.warn?.('[server-stats] CHANNEL_RENAME_FAILED');
      }
      break;
    }
  }
  return { ...counts, refreshed, membersComplete, updated, failed };
}

module.exports = { STAT_CHANNELS, countMembers, updateServerStats };
