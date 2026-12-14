// ─── /voice ───────────────────────────────────────────────────────────────
// Bot join/leave voice channel dengan silent presence (deaf + mute)
// Cocok buat marathon study/nonton bareng di voice

const { SlashCommandBuilder, ChannelType } = require('discord.js');
const { createVoiceCalls } = require('../voice-call');
const call = createVoiceCalls(require('@discordjs/voice'), require('../utils/voice-store'));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('voice')
    .setDescription('Bot join/leave voice channel')

    .addSubcommand(sub => sub
      .setName('join')
      .setDescription('Bot masuk voice channel secara diam, hanya untuk nemenin')
      .addChannelOption(opt => opt
        .setName('channel')
        .setDescription('Channel tujuan (default: channel kamu sekarang)')
        .addChannelTypes(ChannelType.GuildVoice)
        .setRequired(false)
      )
    )

    .addSubcommand(sub => sub
      .setName('leave')
      .setDescription('Bot keluar dari voice channel')
    ),

  call,
  async execute(interaction) {
    await interaction.deferReply();
    const member = interaction.guild.members.cache.get(interaction.user.id)
      || await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const content = await call({ guild: interaction.guild, member, action: interaction.options.getSubcommand(),
      target: interaction.options.getChannel('channel') });
    await interaction.editReply({ content, allowedMentions: { parse: [] } });
  },
};
