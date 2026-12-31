// ─── /voice ───────────────────────────────────────────────────────────────
// Join/leave stays silent. The optional conversation has its own consent panel.

const { SlashCommandBuilder, ChannelType, MessageFlags } = require('discord.js');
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
      .setName('ngobrol')
      .setDescription('Buka panel untuk 1 sampai 5 orang. Pilih Cuma aku atau grup dengan persetujuan semua.')
      .addBooleanOption(opt => opt.setName('handsfree')
        .setDescription('Giliran otomatis tanpa kata pemicu. Perlu persetujuan khusus semua peserta.'))
    )

    .addSubcommand(sub => sub
      .setName('leave')
      .setDescription('Bot keluar dari voice channel')
    ),

  call,
  async execute(interaction, { voiceSessions } = {}) {
    if (interaction.options.getSubcommand() === 'ngobrol') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const content = await voiceSessions.start(interaction);
      return interaction.editReply({ content, allowedMentions: { parse: [] } });
    }
    await interaction.deferReply();
    const member = interaction.guild.members.cache.get(interaction.user.id)
      || await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const content = await call({ guild: interaction.guild, member, action: interaction.options.getSubcommand(),
      target: interaction.options.getChannel('channel') });
    await interaction.editReply({ content, allowedMentions: { parse: [] } });
  },
};
