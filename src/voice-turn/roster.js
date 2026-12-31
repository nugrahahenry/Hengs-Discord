'use strict';

const MAX_PEOPLE = 5;
const TOO_MANY = 'Maksimal 5 orang per VC untuk ngobrol dengan Hengs. Bot musik tidak dihitung.';
const UNKNOWN = 'Aku belum bisa memastikan siapa saja di VC. Coba lagi sebentar ya.';

// Inspect voice states, not channel.members which can omit uncached members.
// Never infer an account type from a display name, role, presence or activity.
function occupants(guild, room) {
  const cache = guild.voiceStates?.cache;
  if (!cache || !room?.id || room.guildId !== guild.id) return { error: UNKNOWN };
  const humans = new Set(), bots = new Set();
  for (const [id, state] of cache) {
    if (state.channelId !== room.id) continue;
    const member = state.member;
    if (state.id !== id || member?.id !== id || member.user?.id !== id ||
        typeof member.user.bot !== 'boolean' || member.voice?.channelId !== room.id) return { error: UNKNOWN };
    if (member.user.bot) bots.add(id);
    else humans.add(id);
  }
  if (humans.size > MAX_PEOPLE) return { error: TOO_MANY };
  return { humans, bots };
}

module.exports = { occupants, MAX_PEOPLE, TOO_MANY, UNKNOWN };
