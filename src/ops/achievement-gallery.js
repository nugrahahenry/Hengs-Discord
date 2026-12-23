'use strict';

const { PermissionFlagsBits: P } = require('discord.js');
const { slugOf } = require('../guilds/channel-style');

const slugs = Object.freeze({ hengs: 'hengs-hall-of-fame', members: 'member-achievements' });

function validTarget(target) {
  return target?.version === 1 && typeof target.kind === 'string' && Object.hasOwn(slugs, target.kind)
    && typeof target.channelId === 'string' && /^\d{17,20}$/.test(target.channelId);
}

function galleryChannel(guild, kind, expectedId) {
  if (!guild?.id || guild.id !== process.env.DISCORD_GUILD_ID || !Object.hasOwn(slugs, kind)) return null;
  const channels = [...guild.channels.cache.values()];
  const categories = channels.filter(c => c.type === 4 && slugOf(c.name) === 'honors & achievements');
  const matches = channels.filter(c => c.type === 0 && slugOf(c.name) === slugs[kind]);
  if (categories.length !== 1 || matches.length !== 1) return null;
  const [channel] = matches;
  if (channel.guildId !== guild.id || channel.parentId !== categories[0].id || (expectedId && channel.id !== expectedId)
    || !guild.roles?.everyone || !guild.client?.user || !channel.messages?.fetch || !channel.send
    || channel.permissionsFor?.(guild.roles.everyone)?.has(P.SendMessages) !== false
    || !channel.permissionsFor(guild.client.user)?.has([P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory])) return null;
  return channel;
}

module.exports = { validTarget, galleryChannel };
