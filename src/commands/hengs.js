const { MessageFlags, SlashCommandBuilder } = require('discord.js');
const { createPublicInviteUrl } = require('../create-public-invite');
const { isPublicChannelAllowed } = require('../guilds/public-channel-policy');
const { buildPublicFeedbackComponents } = require('../guilds/public-feedback');
const { resolveLanguage, resolveReplyStyle } = require('../guilds/config-store');
const { parseScheduleInput } = require('../ops/time');
const { applyFocusAction, resolvePrompt, isGuildManager } = require('../prompt-assistant');
const { formatOperationStatus } = require('../prompt-operations');
const { appreciationRows } = require('../ops/appreciation-form');
const { TAG_TIP } = require('../ops/appreciation');
const { isEditor } = require('../ops/permissions');
const { buildCommunityHelp, isHallGallery, achievementChannel } = require('../community-help');
const { issueReview, getDraftForRequester } = require('../prompt-review');
const { thinkingReplyPayload } = require('../assistant-ux');
const { applyHomeWelcomeAction } = require('../guilds/home-welcome-actions');
const { createMemoryClient, createMemoryAssistant, createMemorySession, parseMemoryIntent, STALE: MEMORY_STALE } = require('../selective-memory');

const memoryContexts = new WeakMap();
const { memoryCommand } = require('../smart-memory/service');
function memoryForOwner(agent, personalAssistant, scope) {
  const key = agent.buildConversationKey(scope.guildId, scope.userId);
  let memory = memoryContexts.get(agent);
  if (memory && memory.key === key) return memory;
  const client = createMemoryClient();
  memory = { key };
  memory.assistant = createMemoryAssistant({ client,
    getRevision: () => agent.getConversationGeneration?.(key) ?? 0,
    onStart: () => personalAssistant?.clear?.(scope), onChanged: () => memory.session.invalidate() });
  memory.session = createMemorySession({ client,
    getRevision: () => agent.getConversationGeneration?.(key) ?? 0, clearContext: () => {
    agent.clearPrivateHistory?.(key);
    personalAssistant?.clear?.(scope);
    memory.assistant.clear();
  } });
  memoryContexts.set(agent, memory);
  return memory;
}

const MAX_PROMPT_LENGTH = 1800;

const data = new SlashCommandBuilder()
  .setName('hengs')
  .setDescription('Tanya Hengs atau kelola ingatan percakapanmu')
  .setDMPermission(false)
  .addSubcommand(subcommand => subcommand
    .setName('ask')
    .setDescription('Tanyakan sesuatu kepada Hengs')
    .addStringOption(option => option
      .setName('prompt')
      .setDescription('Pertanyaan atau topik yang ingin dibahas')
      .setRequired(true)
      .setMaxLength(MAX_PROMPT_LENGTH)))
  .addSubcommand(subcommand => subcommand
    .setName('reset')
    .setDescription('Hapus ingatan percakapan Hengs khusus untukmu'))
  .addSubcommand(subcommand => subcommand
    .setName('help')
    .setDescription('Lihat cara menggunakan Hengs'))
  .addSubcommand(subcommand => subcommand
    .setName('invite')
    .setDescription('Undang Hengs ke server Discord lain'))
  .addSubcommand(subcommand => subcommand
    .setName('privacy')
    .setDescription('Lihat cara Hengs menangani chat dan data'))
  .addSubcommand(memoryCommand);

async function replyPrivate(interaction, content, components = []) {
  await interaction.reply({
    content,
    flags: MessageFlags.Ephemeral,
    components,
    allowedMentions: { parse: [] },
  });
}

function activeScope(kind) {
  return kind === 'home' || kind === 'public';
}

async function execute(interaction, {
  state,
  agent,
  clientId,
  guildAccess,
  publicInsightsStore,
  publicTrafficGuard,
  opsHub,
  eventHub,
  personalAssistant,
  homeWelcomeStore,
  newsService,
  communitySharing,
  voiceSessions,
  voiceRequests,
  chatBursts,
  smartMemory,
  logger = console,
}) {
  if (!interaction.inGuild?.() || !interaction.guildId) {
    await replyPrivate(interaction, 'Command Hengs hanya tersedia di dalam server Discord.');
    return;
  }
  if (!guildAccess) throw new Error('HENGS_DEPENDENCY_MISSING');
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'invite') {
    let inviteUrl;
    try {
      inviteUrl = createPublicInviteUrl({ clientId });
    } catch {
      logger.error('[public-invite] PUBLIC_INVITE_FAILED');
      await replyPrivate(interaction, 'Link undangan Hengs belum bisa dibuat. Coba lagi nanti ya.');
      return;
    }
    await replyPrivate(interaction, [
      '**Undang Hengs ke server lain**',
      `[Buka halaman undangan Discord](${inviteUrl}), lalu pilih server yang kamu kelola.`,
      'Setelah Hengs masuk, pemilik server atau Administrator cukup menjalankan `/setup start`.',
    ].join('\n'));
    return;
  }

  if (subcommand === 'privacy') {
    await replyPrivate(interaction, [
      '**Privasi Hengs**',
      'Pertanyaan dan konteks percakapan relevan dikirim ke penyedia AI. Retensi mengikuti kebijakan layanan. Jangan kirim data sensitif.',
      'Di tanya-hengs utama, setelah mention/reply, lanjutanmu tanpa mention bisa ikut ke AI (jeda hingga 2,5 detik, total 8 detik, 5 pesan). Ketik batal saat menunggu.',
      'Riwayat dibatasi ukuran dan tidak disimpan ke file. Maksimal 64 pesan privat, 24 pesan publik dan 12 pesan coach per pengguna/server selama enam jam.',
      'Isi catatan dan pengingat tidak dikirim ke AI.',
      'Statistik publik menghitung pemakaian dan feedback harian tanpa teks atau identitas.',
      '`/hengs reset` menghapus konteks dan menutup sesi. /hengs memory menyimpan preferensi terkonfirmasi sampai dipilih Hapus atau keluar server. Izin VC terpisah.',
      'VC grup perlu persetujuan semua peserta. Cuma aku hanya memproses mic pemanggil setelah setuju dan klik Bicara. Maksimal 10 detik audio ke Groq per giliran, otomatis saat Hands-Free. Semua bisa mendengar Gemini. Stop atau 5 menit menghapus konteks suara.',
      'Ingatan Canox privat khusus owner, disimpan setelah konfirmasi. Reset tidak menghapus catatan, ingatan tersimpan atau backup.',
      'Pengelola bisa menghapus pengaturan server lewat `/setup disable`.',
      'Hengs News menyimpan pengaturan dan hash URL, tanpa chat atau artikel. Hash dibersihkan saat data berubah setelah 30 hari. /setup disable menghentikan jadwal. Backup bisa tetap ada.',
      'Casterin di server utama mengirim teks ke Groq dan hasilnya ke Google Gemini free tier. Google bisa memakai data untuk pengembangan. Audio tanpa file, preview 10 menit.',
      'Scrim menyimpan lawan, hasil, alasan, lineup (ID Discord anggota Hengs Family), catatan, ID pencatat dan pesan, tanpa gambar. Stat cuma dikirim ke pemain itu lewat DM. Pencatat bisa menghapus game terakhirnya lewat /scrim hapus.',
      'Coach scrim: pertanyaan ke coach dikirim ke penyedia AI bersama rekap scrim tim dan target tim (/scrim target, disimpan sampai diganti), untuk /scrim tanya juga stat penanya sendiri.',
    ].join('\n'));
    return;
  }

  const scope = guildAccess.classify(interaction.guildId);

  if (subcommand === 'help') {
    if (scope.kind === 'pending') {
      await replyPrivate(interaction, [
        '**Hengs belum aktif di server ini**',
        'Pemilik server atau Administrator dapat menjalankan `/setup start` untuk mengaktifkannya.',
        'Baca `/hengs privacy` untuk memahami penggunaan data.',
        'Pakai `/hengs invite` jika ingin membawa Hengs ke server lain yang kamu kelola.',
      ].join('\n'));
      return;
    }
    if (!activeScope(scope.kind)) {
      await replyPrivate(interaction, 'Konfigurasi Hengs di server ini tidak dapat dibaca. Hubungi pengelola Hengs.');
      return;
    }
    await replyPrivate(interaction, buildCommunityHelp({ home: scope.kind === 'home', guild: interaction.guild,
      manager: isGuildManager({ actor: interaction, guild: interaction.guild }), editor: isEditor(interaction) }));
    return;
  }

  if (!activeScope(scope.kind)) {
    const content = scope.kind === 'pending'
      ? 'Hengs belum aktif. Minta pemilik server atau Administrator menjalankan `/setup start`.'
      : 'Konfigurasi Hengs di server ini tidak dapat dibaca. Hubungi pengelola Hengs.';
    await replyPrivate(interaction, content);
    return;
  }

  if (scope.kind === 'home' && subcommand === 'ask' && isHallGallery(interaction.channel)) {
    await replyPrivate(interaction, `Channel ini khusus galeri. Yuk lanjut di ${achievementChannel(interaction.guild)} karena tidak ada tindakan yang dijalankan di sini.`);
    return;
  }
  if (!agent) throw new Error('HENGS_DEPENDENCY_MISSING');

  if (subcommand === 'memory') {
    if (scope.kind !== 'home' || !smartMemory) return replyPrivate(interaction, 'Preferensi hanya tersedia di server utama.');
    return smartMemory.command(interaction);
  }

  if (subcommand === 'reset') {
    smartMemory?.cancel(interaction.guildId, interaction.user.id);
    voiceSessions?.reset(interaction.guildId, interaction.user.id);
    voiceRequests?.reset(interaction.guildId, interaction.user.id);
    chatBursts?.reset(interaction.guildId, interaction.user.id);
    require('../ops/appreciation-pending').clear(interaction.guildId, interaction.user.id);
    newsService?.clear(interaction);
    communitySharing?.clear(interaction);
    const conversationKey = agent.buildConversationKey(interaction.guildId, interaction.user.id);
    agent.clearHistory(conversationKey);
    const memory = memoryContexts.get(agent);
    if (memory?.key === conversationKey) memory.session.invalidate();
    personalAssistant?.clear?.({ guildId: interaction.guildId, userId: interaction.user.id });
    await replyPrivate(interaction, 'Ingatan percakapanmu dengan Hengs di server ini sudah dihapus.'
      + (scope.kind === 'home' && smartMemory?.get(interaction.guildId, interaction.user.id)
        ? ' Preferensi tetap ada. Untuk menghapusnya pilih Hapus di /hengs memory.' : ''));
    return;
  }

  if (subcommand !== 'ask') {
    await replyPrivate(interaction, 'Pilihan command Hengs tidak dikenali.');
    return;
  }

  if (scope.kind === 'public' && !isPublicChannelAllowed(scope.config, interaction.channelId)) {
    await replyPrivate(interaction, 'Hengs hanya dapat menjawab di channel yang dipilih pengelola server.');
    return;
  }

  const prompt = String(interaction.options.getString('prompt', true) || '').trim();
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    await replyPrivate(interaction, 'Pertanyaan harus berisi 1 sampai 1800 karakter.');
    return;
  }

  if (communitySharing?.canHandle(prompt)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await communitySharing.handle(interaction, prompt);
    await interaction.editReply({ ...result, allowedMentions: { parse: [] } });
    return;
  }

  if (newsService?.canHandle(interaction, prompt)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await newsService.handle(interaction, prompt);
    await interaction.editReply({ ...(result || { content: 'Draft berita sudah kedaluwarsa atau direset. Mulai lagi dengan preview berita.' }), allowedMentions: { parse: [] } });
    return;
  }

  const personalScope = { guildId: interaction.guildId, userId: interaction.user.id };
  const memoryOwner = scope.kind === 'home' && /^\d{17,20}$/.test(process.env.OWNER_ID || '')
    && interaction.user.id === process.env.OWNER_ID && interaction.guildId === process.env.DISCORD_GUILD_ID;
  const memory = memoryOwner ? memoryForOwner(agent, personalAssistant, personalScope) : null;
  if (!memoryOwner && parseMemoryIntent(prompt)) {
    await replyPrivate(interaction, 'Ingatan Canox hanya tersedia untuk owner yang dikonfigurasi, lewat chat privat di server utama.');
    return;
  }
  if (memory) {
    const memoryRequest = Boolean(parseMemoryIntent(prompt) || memory.assistant.canContinue(prompt)
      || /^(?:oke simpan ingatan|simpan ingatan|oke hapus ingatan)[.!]*$/i.test(prompt));
    if (memoryRequest) await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await memory.assistant.handle(prompt);
    if (result.handled) {
      if (result.conversationRevision !== (agent.getConversationGeneration?.(memory.key) ?? 0)) {
        await interaction.editReply({ content: MEMORY_STALE, allowedMentions: { parse: [] } });
        return;
      }
      if (memoryRequest) await interaction.editReply({ content: result.reply.slice(0, 2000), allowedMentions: { parse: [] } });
      else await replyPrivate(interaction, result.reply.slice(0, 2000));
      return;
    }
  }
  const personalPending = scope.kind === 'home' && isGuildManager({ actor: interaction, guild: interaction.guild })
    && personalAssistant?.canContinue?.(prompt, personalScope) === true;
  const promptRoute = resolvePrompt({
    prompt,
    scopeKind: scope.kind,
    actor: interaction,
    guild: interaction.guild,
    privateReply: true,
    personalPending,
    communityDraft: scope.kind === 'home' && isGuildManager({ actor: interaction, guild: interaction.guild })
      ? getDraftForRequester({ guildId: interaction.guildId, channelId: interaction.channelId, requesterId: interaction.user.id })
      : null,
  });
  if (promptRoute.handled) {
    if (promptRoute.kind === 'home_welcome_action') {
      let content;
      try {
        content = applyHomeWelcomeAction({
          route: promptRoute,
          guildId: interaction.guildId,
          store: homeWelcomeStore,
        });
      } catch {
        logger.error('[home-welcome] HOME_WELCOME_ACTION_FAILED');
        content = 'Welcome custom belum bisa diproses. Tidak dicoba ulang otomatis. Cek `lihat welcome` sebelum mencoba lagi.';
      }
      await replyPrivate(interaction, content);
      return;
    }
    if (promptRoute.kind === 'personal_action') {
      if (!personalAssistant) {
        await replyPrivate(interaction, 'Catatan pribadi belum tersedia di runtime ini.');
        return;
      }
      const featureLease = agent.createConversationLease?.(agent.buildConversationKey(interaction.guildId, interaction.user.id));
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const result = await personalAssistant.handle(prompt, {
        guildId: interaction.guildId,
        userId: interaction.user.id,
      });
      if (featureLease?.isCurrent && !featureLease.isCurrent()) {
        await interaction.editReply({ content: 'Percakapan direset saat fitur diproses. Cek daftar catatan atau pengingat untuk melihat hasilnya; reset bukan undo.', allowedMentions: { parse: [] } });
        return;
      }
      await interaction.editReply({ content: result.reply, allowedMentions: { parse: [] } });
      featureLease?.recordFeature(result.contextFamily || 'notes', result.contextCode || 'RESPONDED');
      return;
    }
    if (promptRoute.kind === 'focus_action') {
      const featureLease = agent.createConversationLease?.(agent.buildConversationKey(interaction.guildId, interaction.user.id));
      await replyPrivate(interaction, applyFocusAction({ route: promptRoute, state }));
      featureLease?.recordFeature('focus');
      return;
    }
    if (promptRoute.kind === 'operation_status') {
      const featureLease = agent.createConversationLease?.(agent.buildConversationKey(interaction.guildId, interaction.user.id));
      await replyPrivate(interaction, formatOperationStatus({ opsHub, eventHub }));
      featureLease?.recordFeature('operations');
      return;
    }
    if (promptRoute.kind === 'ops_draft' || promptRoute.kind === 'project_draft' || promptRoute.kind === 'event_draft') {
      if ((promptRoute.kind === 'ops_draft' || promptRoute.kind === 'project_draft') && !opsHub) {
        logger.error('[prompt-operations] OPS_HUB_MISSING');
        await replyPrivate(interaction, promptRoute.kind === 'project_draft'
          ? 'Rencana tugas proyek belum tersedia di runtime ini. Coba lagi nanti ya.'
          : 'Draft pengumuman belum tersedia di runtime ini. Coba lagi nanti ya.');
        return;
      }
      if (promptRoute.kind === 'event_draft' && !eventHub) {
        logger.error('[prompt-operations] EVENT_HUB_MISSING');
        await replyPrivate(interaction, 'Draft event belum tersedia di runtime ini. Coba lagi nanti ya.');
        return;
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      try {
        if (promptRoute.kind === 'ops_draft' || promptRoute.kind === 'project_draft') {
          const generated = promptRoute.kind === 'project_draft'
            ? await agent.draftProjectTask(promptRoute.brief, promptRoute.titleOverride)
            : promptRoute.preparedDraft || await agent.draftAnnouncement(promptRoute.brief, promptRoute.titleOverride);
          const result = await opsHub.createDraftPanel(interaction.guild, {
            ...generated,
            brief: promptRoute.brief,
            kind: promptRoute.kind === 'project_draft' ? 'project' : 'announcement',
            source: 'discord',
            createdBy: interaction.user.id,
            externalId: `${promptRoute.kind === 'project_draft' ? 'prompt-project' : 'prompt-ops'}:${interaction.id}`,
          });
          const settingsChannel = promptRoute.preparedDraft ? opsHub.findAchievementReview?.(interaction.guild) : opsHub.findSettingsChannel(interaction.guild);
          await interaction.editReply({
            content: result.duplicate
              ? 'ℹ️ Draft apresiasi ini sudah ada di ruang review dan masih berstatus **Menunggu persetujuan owner**. Aku tidak membuat duplikat.'
              : result.created
              ? (promptRoute.kind === 'project_draft'
                ? `🧭 Rencana tugas **${result.draft.title}** sudah masuk ke ${settingsChannel || '`bot-settings`'}. Review dulu, lalu owner menentukan langkah berikutnya.`
                : `📋 Draft **${result.draft.title}** sudah masuk ke ${settingsChannel || '`bot-settings`'}. Review dulu, lalu owner yang memutuskan publish atau jadwal.${
                  promptRoute.preparedDraft ? ` ${TAG_TIP}` : ''}`)
              : 'ℹ️ Draft dari prompt ini sudah pernah dibuat.',
            allowedMentions: { parse: [] },
          });
          return;
        }

        const schedule = parseScheduleInput(promptRoute.scheduleInput);
        const result = await eventHub.createDraftPanel(interaction.guild, {
          title: promptRoute.title,
          description: promptRoute.description,
          startAt: schedule.scheduledAt,
          location: promptRoute.location,
          capacity: promptRoute.capacity,
          source: 'discord',
          createdBy: interaction.user.id,
          externalId: `prompt-event:${interaction.id}`,
        });
        const settingsChannel = opsHub?.findSettingsChannel?.(interaction.guild);
        await interaction.editReply({
          content: result.created
            ? `🗓️ Draft event **${result.event.title}** sudah masuk ke ${settingsChannel || '`bot-settings`'}. Waktu: ${schedule.label}. Belum dipublikasikan.`
            : 'ℹ️ Draft event dari prompt ini sudah pernah dibuat.',
          allowedMentions: { parse: [] },
        });
      } catch {
        logger.error(promptRoute.kind === 'event_draft'
          ? '[prompt-operations] EVENT_DRAFT_FAILED'
          : promptRoute.kind === 'project_draft'
            ? '[prompt-operations] PROJECT_DRAFT_FAILED'
            : '[prompt-operations] OPS_DRAFT_FAILED');
        await interaction.editReply({
          content: promptRoute.kind === 'event_draft'
            ? 'Draft event belum bisa dibuat. Cek format waktu WIB dan pastikan channel `bot-settings` tersedia.'
            : promptRoute.kind === 'project_draft'
              ? 'Rencana tugas proyek belum bisa dibuat. Pastikan channel `bot-settings` tersedia, lalu coba lagi.'
              : 'Draft pengumuman belum bisa dibuat. Pastikan channel `bot-settings` tersedia, lalu coba lagi.',
          allowedMentions: { parse: [] },
        }).catch(() => {});
      }
      return;
    }
    if (promptRoute.kind !== 'community_plan') {
      await replyPrivate(interaction, promptRoute.content, appreciationRows(promptRoute, interaction.user.id));
      if (promptRoute.kind === 'achievement_request') {
        require('../ops/achievement-session').trackOffer(promptRoute.offerExpires, payload => interaction.editReply(payload));
      }
      return;
    }
    const review = issueReview({
      guild: interaction.guild,
      guildId: interaction.guildId,
      channelId: interaction.channelId,
      requesterId: interaction.user.id,
      blueprintKeys: promptRoute.blueprintKeys,
      nameStyle: promptRoute.nameStyle,
      layoutStyle: promptRoute.layoutStyle,
      selection: promptRoute.selection,
      replaceTicketId: promptRoute.replaceTicketId,
      customization: promptRoute.customization,
    });
    if (!review.ok) {
      const copy = review.code === 'PROMPT_REVIEW_COOLDOWN'
        ? 'Kita baru saja membuat preview. Pakai tombol yang sudah ada atau tunggu sebentar.'
        : 'Preview privat belum bisa dibuat. Coba lagi sebentar ya.';
      await replyPrivate(interaction, copy);
      return;
    }
    await replyPrivate(interaction, review.ticket
      ? `${promptRoute.content}\n\nPreview privat siap. Belum ada perubahan pada server.`
      : promptRoute.content, review.components);
    return;
  }

  let lease = null;
  let insightClaim = null;
  if (scope.kind === 'public') {
    if (!publicTrafficGuard || !publicInsightsStore) throw new Error('HENGS_DEPENDENCY_MISSING');
    const admission = publicTrafficGuard.acquire(interaction.guildId);
    if (!admission.ok) {
      try {
        publicInsightsStore.recordRejection(interaction.guildId, admission.code);
      } catch {
        logger.error('[public-insights] PUBLIC_INSIGHTS_WRITE_FAILED');
      }
      const content = admission.code === 'PUBLIC_GUILD_BUSY'
        ? 'Aku masih menjawab pesan lain di server ini. Coba lagi sebentar ya.'
        : 'Batas chat Hengs untuk server ini sedang penuh. Coba lagi beberapa menit lagi.';
      await replyPrivate(interaction, content);
      return;
    }
    lease = admission;
    try {
      insightClaim = publicInsightsStore.claimAccepted(interaction.guildId);
    } catch {
      logger.error('[public-insights] PUBLIC_INSIGHTS_WRITE_FAILED');
      lease.release();
      lease = null;
      await replyPrivate(interaction, 'Data penggunaan Hengs belum bisa diperbarui. Aku tidak akan memakai layanan AI dulu. Coba lagi nanti ya.');
      return;
    }
    if (!insightClaim.ok) {
      lease.release();
      lease = null;
      await replyPrivate(interaction, 'Batas harian Hengs untuk server ini sudah habis. Coba lagi besok setelah pukul 00.00 UTC.');
      return;
    }
  }

  await interaction.deferReply(scope.kind === 'home'
    ? { flags: MessageFlags.Ephemeral }
    : {});
  try {
    await interaction.editReply(thinkingReplyPayload());
    const conversationKey = agent.buildConversationKey(interaction.guildId, interaction.user.id);
    const context = scope.kind === 'public'
      ? {
        kind: 'public',
        ...(interaction.channel?.name ? { channelName: interaction.channel.name } : {}),
        replyStyle: resolveReplyStyle(scope.config),
        language: resolveLanguage(scope.config),
      }
      : { kind: 'home', visibility: 'private', ...(interaction.channel?.name ? { channelName: interaction.channel.name } : {}) };
    if (scope.kind === 'public') {
      context.visibility = 'shared';
      context.channelId = interaction.channelId;
    }
    const evidence = memory ? await memory.session.prepare(prompt) : null;
    if (evidence?.stale) {
      await interaction.editReply({ content: MEMORY_STALE, allowedMentions: { parse: [] } });
      return;
    }
    if (evidence) context.memory = evidence;
    if (scope.kind === 'home') {
      const prefs = smartMemory?.get(interaction.guildId, interaction.user.id);
      if (prefs) context.preferences = prefs;
    }
    const answerLease = agent.createConversationLease?.(conversationKey);
    const answer = await agent.chat(prompt, conversationKey, context);
    if (evidence && !await memory.session.validate(evidence) || answerLease?.isCurrent && !answerLease.isCurrent()) {
      await interaction.editReply({ content: MEMORY_STALE, allowedMentions: { parse: [] } });
      return;
    }
    await interaction.editReply({
      content: answer.substring(0, 2000),
      components: scope.kind === 'public'
        ? buildPublicFeedbackComponents({
          requestId: insightClaim.requestId,
          requesterId: interaction.user.id,
        })
        : [],
      allowedMentions: { parse: [] },
    });
  } catch {
    logger.error(scope.kind === 'public'
      ? '[public-ai] PUBLIC_AI_FAILED'
      : '[home-ai] HOME_AI_FAILED');
    await interaction.editReply({
      content: 'Aduh, lagi error nih. Coba lagi nanti! 🙏',
      allowedMentions: { parse: [] },
    }).catch(() => {});
  } finally {
    if (lease) lease.release();
  }
}

module.exports = { data, execute };
