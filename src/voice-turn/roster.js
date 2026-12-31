'use strict';

const SOLO_ONLY = 'Aku baru bisa masuk dan ngobrol kalau hanya ada satu orang di VC. Bot musik boleh ikut. Coba lagi saat kamu sendirian ya.';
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
  if (humans.size > 1) return { error: SOLO_ONLY };
  return { humans, bots };
}

module.exports = { occupants, SOLO_ONLY, UNKNOWN };
