'use strict';

const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
const { slugOf } = require('./guilds/channel-style');
const { statKind } = require('./utils/server-stats');
const { doorType } = require('./voice-rooms/rules');

// Only direct calls in bot chat or the caller's own room. Never route a quote,
// a question about joining, or a mass mention into a voice action.
function voiceIntent(msg, botId) {
  if (!botId || !msg.guild || msg.author?.bot || msg.mentions?.everyone) return null;
  const here = msg.channel;
  if (!(here?.type === ChannelType.GuildText && ['bot-commands', 'tanya-hengs'].includes(slugOf(here.name)))
      && !(here?.type === ChannelType.GuildVoice && here.id === msg.member?.voice?.channelId)) return null;
  const match = String(msg.content || '').trim().match(/^<@!?(\d+)>[,\s]+(.+)$/);
  if (!match || match[1] !== botId) return null;
  const text = match[2].toLowerCase().replace(/[!.]+$/, '').replace(/\s+/g, ' ').trim();
  const action = text.match(/^(?:(?:tolong|coba|yuk) )?(join|masuk|gabung|temenin|keluar|leave|cabut) (?:(?:ke|dari) )?(?:vc|voice|voice channel)(?: (?:gw|gue|aku|kita))?(?: (?:dong|yuk|ya))?$/);
  if (!action) return null;
  return ['keluar', 'leave', 'cabut'].includes(action[1]) ? 'leave' : 'join';
}

function createVoiceCalls(voice, store) {
  const busy = new Set();
  const status = voice.VoiceConnectionStatus;
  function close(connection) {
    if (connection && connection.state.status !== status.Destroyed) connection.destroy();
  }
  async function call({ guild, member, action, target, restore = false }) {
    if (!guild || (!restore && !member)) return 'Aku belum bisa cek posisi VC kamu.';
    if (busy.has(guild.id)) return 'Sebentar, aku lagi nyambung ke VC.';
    busy.add(guild.id);
    let connection;
    try {
      const current = voice.getVoiceConnection(guild.id);
      const admin = member?.permissions?.has(P.Administrator);
      const own = member?.voice?.channel;
      if (action === 'leave') {
        if (!current) return 'Aku lagi nggak di VC.';
        if (!admin && current.joinConfig.channelId !== own?.id) return 'Yang bisa minta aku keluar cuma admin atau teman satu VC.';
        close(current);
        store.clearVoiceChannel(guild.id);
        return '👋 Aku keluar dulu. Panggil lagi kalau butuh teman!';
      }
      const channel = target || own;
      if (!channel) return 'Masuk VC dulu, terus panggil aku lagi pakai `@Hengs Bot join vc`.';
      if (channel.guildId !== guild.id || channel.type !== ChannelType.GuildVoice || statKind(channel.name)
        || doorType(channel.name) || channel.id === guild.afkChannelId) return 'Pilih ruang ngobrol biasa, bukan pintu room, statistik, atau AFK.';
      if (!restore && !admin && channel.id !== own?.id) return 'Aku cuma bisa masuk ke VC yang sedang kamu pakai.';
      const canJoin = who => who && channel.permissionsFor(who)?.has([P.ViewChannel, P.Connect]);
      if (!restore && !canJoin(member)) return 'Kamu belum punya akses ke VC itu.';
      if (!canJoin(guild.members.me)) return 'Aku perlu izin View Channel dan Connect di VC itu.';
      if (current?.joinConfig.channelId === channel.id && current.state.status === status.Ready) return 'Aku sudah di VC itu kok 🎧';
      if (current && current.joinConfig.channelId !== channel.id && (!admin || restore)) return 'Aku lagi nemenin VC lain. Minta admin pindahin atau tunggu aku keluar dulu ya.';
      if (channel.full) return 'VC itu penuh, belum ada kursi buatku 😅';
      if (current) {
        close(current);
        store.clearVoiceChannel(guild.id);
      }
      connection = voice.joinVoiceChannel({ channelId: channel.id, guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator, selfDeaf: true, selfMute: true });
      connection.on('error', () => console.warn('[voice] CONNECTION_ERROR'));
      await voice.entersState(connection, status.Ready, 15_000);
      if (!admin && !restore && member.voice?.channelId !== channel.id) {
        close(connection);
        return 'Kamu sudah pindah VC. Panggil lagi dari ruang yang baru ya.';
      }
      store.setVoiceChannel(guild.id, channel.id);
      connection.on(status.Disconnected, async () => {
        try { await voice.entersState(connection, status.Ready, 15_000); }
        catch {
          if (voice.getVoiceConnection(guild.id) !== connection) return;
          close(connection);
          store.clearVoiceChannel(guild.id);
        }
      });
      return '🎧 Aku udah masuk! Mic dan pendengaranku mati, jadi aku cuma nemenin. Panggil `@Hengs Bot keluar vc` kalau sudah selesai.';
    } catch {
      close(connection);
      console.warn('[voice] JOIN_OR_LEAVE_FAILED');
      return 'Aku belum bisa menyambung ke VC. Cek izin Connect dan coba lagi sebentar ya.';
    } finally {
      busy.delete(guild.id);
    }
  }
  return call;
}

module.exports = { voiceIntent, createVoiceCalls };
