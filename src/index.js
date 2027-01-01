// ─── index.js ─────────────────────────────────────────────────────────────
// Discord Bot Henzzz entry point
//
// Cara pakai:
// 1. Isi .env (DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID, dll)
// 2. npm install
// 3. npm run deploy  ← register slash commands (sekali saja)
// 4. npm start       ← jalankan bot

require('dotenv').config();
const {
  Client, GatewayIntentBits, Collection, Partials,
  Events, EmbedBuilder, PermissionFlagsBits, ActivityType, MessageFlags,
} = require('discord.js');
const fs   = require('node:fs');
const path = require('node:path');
const agent = require('./agent');
const { chatPlacement, isDirectOperationRoute, sharedClarification, greetingFor, createIntentClassifier, guideFor, askScrimSlots, postChatGuide } = require('./chat-mode');
const { createChatActions, firstImage, readKirim } = require('./chat-actions');
const { createCoachQuota } = require('./scrim/coach');
const state = require('./state');
const { generateCard } = require('./utils/welcome-card');
const { AttachmentBuilder, escapeMarkdown } = require('discord.js');
const roleStore = require('./utils/role-store');
const { assignMemberRole, buildWelcomeEmbed, findOnboardingChannel } = require('./utils/member-onboarding');
const { refreshServerStats } = require('./utils/server-stats');
const { createFailureReporter, findBotChannel, missingPermissions } = require('./utils/failure-report');
// Failed sends (welcome, leave, boost, news, memes, analyst cards) are reported in bot-logs (bot-settings without one).
const reportFailure = createFailureReporter();
const { readHealthSnapshot, onlineNotice, statusReport, handleStatusMessage } = require('./runtime/status-board');
const { isEditor } = require('./ops/permissions');
const { createVoiceResponder } = require('./voice-call');
const voiceCommand = require('./commands/voice');
const opsHub = require('./ops/hub');
const eventHub = require('./events/hub');
const reportHub = require('./reports/hub');
const reportQueue = require('./reports/queue');
const moderationHub = require('./moderation/hub');
const { routeReportComponent } = require('./reports/router');
const translationService = require('./translation/service');
const { bindDiscordClientHealth, createRuntimeHealth } = require('./runtime/health');
const { InstanceLockError, createInstanceLock, resolveInstanceLockFile } = require('./runtime/instance-lock');
const { createWaRecoveryAlertConsumer, isWaRecoveryEnabled } = require('./runtime/wa-recovery-alerts');
const { createGuildConfigStore, parsePublicGuildLimit } = require('./guilds/config-store');
const { createGuildAccess } = require('./guilds/access');
const { createHomeWelcomeStore } = require('./guilds/home-welcome-store');
const { createPublicTrafficGuard } = require('./guilds/public-traffic-guard');
const {
  createPublicInsightsStore,
  parsePublicDailyRequestLimit,
} = require('./guilds/public-insights-store');
const { buildPublicFeedbackComponents, handlePublicFeedback } = require('./guilds/public-feedback');
const { isPublicChannelAllowed } = require('./guilds/public-channel-policy');
const { sendPublicGuildWelcome } = require('./guilds/public-onboarding');
const { createCommunityPack } = require('./guilds/community-pack');
const { MAX_PROMPT_LENGTH, applyFocusAction, resolvePrompt } = require('./prompt-assistant');
const { formatOperationStatus } = require('./prompt-operations');
const { parseScheduleInput } = require('./ops/time');
const { handleComponent: handlePromptReviewComponent } = require('./prompt-review');
const { applyCommunityPlan } = require('./prompt-apply');
const { createPersonalAssistant } = require('./personal-assistant');
const setupCommand = require('./commands/setup');
const packageMetadata = require('../package.json');
const personalAssistant = createPersonalAssistant();
const { createSmartMemory, PREFIX: preferencePrefix } = require('./smart-memory/service');
const smartMemory = createSmartMemory({ home: process.env.DISCORD_GUILD_ID, agent,
  onVoiceChange: (guild, user) => voiceSessions.reset(guild, user) });
const { createNewsService } = require('./news/service');
const { createEsportsService } = require('./esports/service');
const { createVoiceRooms } = require('./voice-rooms/service');
const { createCommentator, createCasterCompletion } = require('./esports/commentator');
const { createEsportsStore } = require('./esports/store');
const { createNewsEditor } = require('./news/editor');
const { createMemeMaker } = require('./news/memes');
const { createMemeTaste, memberReactions } = require('./news/meme-taste');
const { createNewsTaste, memberReactions: netReactions } = require('./news/taste');
const { createChatTrends } = require('./news/chat-trends');
const { createCommunitySharing } = require('./news/sharing');
const { createCaster } = require('./caster/service');
const { createScrimResults } = require('./scrim/service');
const { createScrimStore } = require('./scrim/store');
const { createCoachStore } = require('./scrim/coach-store');
const { createMessageAudit, privateAuditLog } = require('./message-audit');
let newsService;
let communitySharing;
const { startTypingIndicator } = require('./assistant-ux');

// Satu proses saja boleh memakai token Discord + Ops state yang sama. Selain mencegah
// event dobel, ini menutup kemungkinan dua instance mem-publish draft yang sama.
const INSTANCE_LOCK = resolveInstanceLockFile(process.env);
const instanceLock = createInstanceLock({ filePath: INSTANCE_LOCK });
try {
  instanceLock.acquire();
} catch (error) {
  if (error instanceof InstanceLockError && error.code === 'INSTANCE_ACTIVE') {
    const owner = error.pid ? ` (PID ${error.pid})` : '';
    console.error(`\n🔒 Hengs Discord sudah berjalan${owner}. Instance kedua dihentikan.\n`);
    process.exit(0);
  }
  throw error;
}
const runtimeHealth = createRuntimeHealth({ version: packageMetadata.version });
// Read before start() overwrites it: the online notice in bot-status tells how the last run ended.
const previousHealth = readHealthSnapshot(runtimeHealth.filePath);
runtimeHealth.start();
process.on('exit', () => {
  runtimeHealth.stop();
  personalAssistant.stop();
  newsService?.stop();
  communitySharing?.stop();
  instanceLock.release();
});

const guildConfigStore = createGuildConfigStore({
  rootDir: process.env.HENGS_GUILD_CONFIG_DIR || undefined,
});
const homeWelcomeStore = createHomeWelcomeStore();
const publicGuildLimit = parsePublicGuildLimit(process.env.HENGS_PUBLIC_GUILD_LIMIT);
const guildAccess = createGuildAccess({
  homeGuildId: process.env.DISCORD_GUILD_ID,
  store: guildConfigStore,
});
// Members' reactions on a posted Hengs meme or news post (REST read; Hengs' own reaction is not counted).
const reactionCounter = count => async ({ channelId, messageId }) => {
  const channel = await client.channels.fetch(channelId);
  return count(await channel?.messages?.fetch(messageId));
};
const countMemeReactions = reactionCounter(memberReactions);
const countNewsReactions = reactionCounter(message => netReactions(message, '😴'));
// What the home server talks about, as meme material (counts in memory only, see src/news/chat-trends.js).
const chatTrends = createChatTrends();
const memeTaste = createMemeTaste();
newsService = createNewsService({ guildAccess, editArticles: createNewsEditor({ complete: agent.completeNews }),
  memeMaker: createMemeMaker({ completeMeme: agent.completeMeme, judgeMeme: agent.judgeMeme, reviewImage: agent.reviewMemeImage,
    taste: memeTaste, countReactions: countMemeReactions, trendOf: () => chatTrends.trend() }), reportFailure,
  memeTaste, countMemeReactions, newsTaste: createNewsTaste(), countNewsReactions });
// Hengs Analis: MLBB pro series cards from Liquipedia in #hengs-analis (home server only). The caster writes captions and
// answers from Hengs' own numbers; without a Groq client the templates stay.
const esportsService = createEsportsService({ guildAccess, reportFailure,
  commentator: createCommentator({ complete: createCasterCompletion({ client: agent.groq, model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b' }) }),
  // Liga Tebak champions: an appreciation draft in the review room for the owner to review (same form as any appreciation).
  draftAppreciation: (guild, data, externalId) => opsHub.createDraftPanel(guild, {
    ...require('./ops/appreciation').buildAppreciationDraft(data), kind: 'announcement', source: 'discord',
    createdBy: client.user?.id || null, externalId }),
  // Kickoff reminders list the open Nobar rooms (2026-10-30); voiceRooms is defined below and only read at reminder time.
  nobarRooms: guild => voiceRooms.openRooms(guild, 'nobar'),
  // Notable MPL results become meme material for the next meme slot (2026-10-31).
  onResult: (guild, info) => newsService.queueResult(guild.id, info) });
// Voice rooms: a "Bikin <tipe>" door makes a room of that type; failures go to bot-logs.
const voiceRooms = createVoiceRooms({ guildAccess, reportFailure });
communitySharing = createCommunitySharing({ guildAccess, getSettings: guildId => newsService.getSettings(guildId),
  reviewImage: agent.reviewMemeImage });
const publicTrafficGuard = createPublicTrafficGuard();
const publicDailyRequestLimit = parsePublicDailyRequestLimit(
  process.env.HENGS_PUBLIC_DAILY_REQUEST_LIMIT,
);
const publicInsightsStore = createPublicInsightsStore({ dailyLimit: publicDailyRequestLimit });
const communityPack = createCommunityPack();
const caster = createCaster({
  groq: agent.groq,
  apiKey: process.env.GEMINI_API_KEY,
  dailyLimit: process.env.CASTER_DAILY_LIMIT,
});
// The coach reads the pro drafts Hengs Analis already keeps (read-only; esportsService writes them).
const esportsPages = createEsportsStore();
const scrimResults = createScrimResults({ store: createScrimStore(), agent, coachStore: createCoachStore(),
  proPages: esportsPages.pages });
// Edit/delete audit is opt-in per guild, RAM-only, and writes only bounded summaries to bot-logs.
const messageAudit = createMessageAudit({
  findLogChannel: guild => privateAuditLog(guild, findBotChannel(guild, 'log')),
  logger: console,
});
const PUBLIC_COMMANDS = new Set(['hengs', 'setup']);

// ── Client setup ────────────────────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions, // needed for reaction roles
    GatewayIntentBits.GuildVoiceStates,      // needed for voice (join + auto-rejoin)
  ],
  // WAJIB buat reaction roles: tanpa partials, event reaksi di pesan LAMA (yang dikirim
  // sebelum bot restart) nggak dikirim Discord → reaction roles mati senyap. Inilah yang
  // bikin /admin rolereact "nggak jalan" kemarin.
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User, Partials.GuildMember],
});

const waRecoveryRaw = String(process.env.HENGS_WA_RECOVERY_ALERTS_ENABLED || '').trim().toLowerCase();
const waRecoveryEnabled = isWaRecoveryEnabled(process.env);
if (waRecoveryRaw && !['true', 'false'].includes(waRecoveryRaw)) {
  console.error('[wa-alert] WA_RECOVERY_CONFIG_INVALID');
}
const waRecoveryAlerts = createWaRecoveryAlertConsumer({ client, enabled: waRecoveryEnabled });

let shutdownStarted = false;
let fatalExitStarted = false;
let statsRefreshTimer = null;

function gracefulShutdown(signal) {
  if (shutdownStarted || fatalExitStarted) return;
  shutdownStarted = true;
  console.log(`\nHengs Discord menerima ${signal}; menutup koneksi...`);
  runtimeHealth.setConnection('STOPPING');
  waRecoveryAlerts.stop();
  communitySharing?.stop();
  if (statsRefreshTimer) clearInterval(statsRefreshTimer);
  try { client.destroy(); } catch {}
  process.exit(0);
}

function fatalExit(issueCode, error) {
  if (fatalExitStarted) return;
  fatalExitStarted = true;
  runtimeHealth.setConnection('FAILED', issueCode);
  console.error(`[fatal] ${issueCode}:`, error);
  waRecoveryAlerts.stop();
  communitySharing?.stop();
  if (statsRefreshTimer) clearInterval(statsRefreshTimer);
  try { client.destroy(); } catch {}
  process.exit(1);
}

process.once('SIGINT', () => gracefulShutdown('SIGINT'));
process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('uncaughtException', error => fatalExit('UNCAUGHT_EXCEPTION', error));
process.on('unhandledRejection', error => fatalExit('UNHANDLED_REJECTION', error));

bindDiscordClientHealth(client, runtimeHealth, Events, {
  isStopping: () => shutdownStarted || fatalExitStarted,
});

// ── Load slash commands ──────────────────────────────────────────────────────
client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'))) {
  const cmd = require(path.join(commandsPath, file));
  if (cmd.data && cmd.execute) {
    client.commands.set(cmd.data.name, cmd);
    console.log(`  📌 Command loaded: /${cmd.data.name}`);
  }
}

// ── Owner channels: status notices to bot-status, failures to bot-logs (both fall back to bot-settings) ──
async function postBotChannel(guild, kind, content) {
  try {
    const ch = findBotChannel(guild, kind);
    if (ch) await ch.send({ content, allowedMentions: { parse: [] } });
  } catch { console.error(`[bot-channels] ${kind.toUpperCase()}_POST_FAILED`); }
}

// What the status reply in bot-status reads; all of it is already in memory or on local disk.
function statusSources(guild) {
  const health = runtimeHealth.snapshot();
  return { version: packageMetadata.version, startedAt: Date.parse(health.processStartedAt), connection: health.connection.status,
    ping: client.ws.ping, newsRow: newsService.getSettings(guild.id), analisCheck: esportsPages.lastCheck(),
    failures: reportFailure.count(), logChannel: findBotChannel(guild, 'log') };
}

// ── Ready ────────────────────────────────────────────────────────────────────
client.once(Events.ClientReady, async (c) => {
  console.log('\n✅ Discord Bot Online!');
  console.log(`   Tag : ${c.user.tag}`);
  console.log(`   Server count: ${c.guilds.cache.size}`);
  console.log('─────────────────────────────────────');
  console.log('Slash commands tersedia:');
  console.log('  /study on [topic] | /study off | /study status');
  console.log('  /scrim on [game]  | /scrim off');
  console.log('  /announce [message]');
  console.log('  /fun quote | /fun 8ball | /fun roll | /fun flip | /fun meme');
  console.log('  /ops draft | /event draft | /translate file | /report | /reports');
  console.log('  Mention bot untuk AI chat!');
  console.log('─────────────────────────────────────\n');

  // Mode mulai OFF. Aktifkan manual via /study on atau /scrim on.
  // (tidak auto-study seperti WA bot, Discord bot dipakai lebih sosial)

  // Status bot agar cara meminta bantuan terlihat.
  c.user.setPresence({
    activities: [{ name: 'mention aku buat ngobrol 🤖 | /fun', type: ActivityType.Listening }],
    status: 'online',
  });

  waRecoveryAlerts.start();

  // bot-status: how the last run ended and how long Hengs was gone (owner request, 2026-10-26).
  const notice = onlineNotice({ previous: previousHealth, version: packageMetadata.version,
    startedAt: Date.parse(runtimeHealth.snapshot().processStartedAt) });
  for (const guild of c.guilds.cache.values()) {
    if (guildAccess.isHome(guild.id)) await postBotChannel(guild, 'status', notice);
  }

  // Update server stats sekali saat bot nyala
  for (const guild of c.guilds.cache.values()) {
    if (!guildAccess.isHome(guild.id)) continue;
    void refreshServerStats(guild);
  }
  // Self-heal missed gateway events without renaming unchanged channels. The 10-minute
  // cadence stays below Discord's channel-name rate limit and catches manual member changes.
  statsRefreshTimer = setInterval(() => {
    for (const guild of c.guilds.cache.values()) {
      if (!guildAccess.isHome(guild.id)) continue;
      void refreshServerStats(guild);
    }
  }, 10 * 60 * 1000);
  statsRefreshTimer.unref?.();
  opsHub.startCanoxInbox(c);
  eventHub.start(c);
  personalAssistant.start(c);
  newsService.start(c);
  esportsService.start(c);
  await voiceRooms.start(c).catch(() => console.error('[voice-rooms] START_FAILED'));
  try {
    await reportHub.start(c);
    console.log('  → Report Hub privat siap menerima laporan member.');
  } catch (error) {
    console.error('[report] startup failed:', { code: error.code || 'STARTUP_FAILED' });
  }
  try {
    await moderationHub.start(c);
  } catch (error) {
    console.error('[moderation] startup failed:', { code: error.code || 'STARTUP_FAILED' });
  }
  const staleTranslationDirs = await translationService.cleanupStaleTempDirs();
  if (staleTranslationDirs > 0) {
    console.log(`🧹 ${staleTranslationDirs} folder sementara penerjemahan lama dibersihkan.`);
  }

  // A prior room is never a fresh invitation to join.
  for (const guild of c.guilds.cache.values()) {
    if (!guildAccess.isHome(guild.id)) continue;
    try { voiceCommand.call.startup(guild); }
    catch { console.warn('[voice] STARTUP_EXIT_FAILED'); }
  }
});

client.on(Events.GuildCreate, guild => {
  sendPublicGuildWelcome(guild, { guildAccess }).catch(() => {
    console.warn('[public-onboarding] PUBLIC_WELCOME_FAILED');
  });
});

// ── Welcome member baru ──────────────────────────────────────────────────────
client.on(Events.GuildMemberAdd, async (member) => {
  const scope = guildAccess.classify(member.guild.id);
  if (scope.kind === 'public') {
    await communityPack.sendMemberEvent(member, 'welcome', scope.config);
    return;
  }
  if (scope.kind !== 'home') return;
  // Auto-role and stats remain operational even when the welcome channel is missing.
  void refreshServerStats(member.guild);
  const role = await assignMemberRole(member, process.env.MEMBER_ROLE_ID);
  const roleExtra = role.ok
    ? 'Role Member-nya sudah dikasih.'
    : role.reason === 'role_hierarchy'
      ? 'Auto-role tertahan. Naikkan role Hengs Bot di atas role Member di Server Settings > Roles.'
      : role.reason === 'missing_role'
        ? 'Auto-role tertahan. Isi MEMBER_ROLE_ID atau buat role bernama Member.'
        : role.reason === 'bot_member_unavailable'
          ? 'Auto-role tertahan karena data role bot belum tersedia. Coba lagi setelah bot tersambung stabil.'
          : 'Auto-role tertahan. Cek izin Manage Roles dan role hierarchy.';
  if (!role.ok) {
    await reportFailure(member.guild, { feature: 'Auto-role Member', who: `<@${member.id}>`, extra: roleExtra,
      reason: role.reason === 'role_hierarchy' ? 'role Hengs berada di atas role bot' : 'assignment gagal' });
  }
  const reportWelcome = (target, details = {}) => reportFailure(member.guild, { feature: 'Welcome', channel: target,
    who: `<@${member.id}>`, extra: roleExtra, ...details });

  const channelId = process.env.WELCOME_CHANNEL_ID;
  if (!channelId) {
    console.warn('  WELCOME_CHANNEL_ID belum diisi; auto-role tetap berjalan tanpa welcome card.');
    return;
  }
  const channel = member.guild.channels.cache.get(channelId);
  if (!channel) {
    console.warn('  WELCOME_CHANNEL_ID tidak ditemukan; auto-role tetap berjalan tanpa welcome card.');
    await reportWelcome(null, { reason: 'channel dari WELCOME_CHANNEL_ID tidak ketemu. Cek ID-nya di konfigurasi bot' });
    return;
  }
  // Checked before the card is drawn: a welcome that cannot go out is reported instead of failing silently.
  if (missingPermissions(channel, member.guild.members.me).length) {
    console.error('❌ Welcome card error: Missing Permissions');
    await reportWelcome(channel);
    return;
  }

  try {
    let customWelcomeCopy = null;
    try {
      customWelcomeCopy = homeWelcomeStore.get(member.guild.id)?.welcomeCopy || null;
    } catch {
      console.warn('[welcome] HOME_WELCOME_STATE_INVALID');
    }
    // Resolve once; the embed owns the only onboarding guide.
    const g = member.guild;
    const channels = {
      rulesChannel: findOnboardingChannel(g, process.env.RULES_CHANNEL_ID, 'rules'),
      rolesChannel: findOnboardingChannel(g, process.env.ROLES_CHANNEL_ID, 'roles'),
      announceChannel: findOnboardingChannel(g, process.env.ANNOUNCE_CHANNEL_ID, 'announce'),
      introChannel: findOnboardingChannel(g, process.env.INTRO_CHANNEL_ID, 'intro'),
    };
    const cardBuffer = await generateCard(member, 'welcome', {
      welcomeMessage: customWelcomeCopy || undefined,
      onboardingLabel: 'START HERE',
    });
    const embed = buildWelcomeEmbed(member, { customWelcomeCopy, channels });

    if (cardBuffer) {
      const attachment = new AttachmentBuilder(cardBuffer, { name: 'welcome.png' });
      embed.setImage('attachment://welcome.png');
      const sentMessage = await channel.send({
        embeds: [embed],
        files: [attachment],
        allowedMentions: { parse: [] },
      });
      await communityPack.reactMemberEvent(sentMessage, 'welcome');
    } else {
      embed.setThumbnail(member.user.displayAvatarURL({ dynamic: true }));
      const sentMessage = await channel.send({
        embeds: [embed],
        allowedMentions: { parse: [] },
      });
      await communityPack.reactMemberEvent(sentMessage, 'welcome');
    }
  } catch (err) {
    console.error('❌ Welcome card error:', err.message);
    await reportWelcome(channel, { code: err.code || null });
  }

});

// Leave message
client.on(Events.GuildMemberRemove, async (member) => {
  smartMemory.remove(member.guild.id, member.id);
  const scope = guildAccess.classify(member.guild.id);
  if (scope.kind === 'public') {
    await communityPack.sendMemberEvent(member, 'leave', scope.config);
    return;
  }
  if (scope.kind !== 'home') return;
  void refreshServerStats(member.guild);
  // Bisa ke channel sendiri (LEAVE_CHANNEL_ID), atau default ke welcome channel
  const channelId = process.env.LEAVE_CHANNEL_ID || process.env.WELCOME_CHANNEL_ID;
  if (!channelId) return;
  const channel = member.guild.channels.cache.get(channelId);
  if (!channel) return;

  try {
    const cardBuffer = await generateCard(member, 'leave');
    const embed = new EmbedBuilder()
      .setColor(0xE53935)
      .setDescription(`**${member.user.username}** telah meninggalkan server. Sampai jumpa! 🫡`)
      .setTimestamp();

    if (cardBuffer) {
      const attachment = new AttachmentBuilder(cardBuffer, { name: 'leave.png' });
      embed.setImage('attachment://leave.png');
      const sentMessage = await channel.send({ embeds: [embed], files: [attachment] });
      await communityPack.reactMemberEvent(sentMessage, 'leave');
    } else {
      const sentMessage = await channel.send({ embeds: [embed] });
      await communityPack.reactMemberEvent(sentMessage, 'leave');
    }
  } catch (err) {
    console.error('❌ Leave card error:', err.message);
    await reportFailure(member.guild, { feature: 'Leave card', channel, code: err.code || null,
      who: escapeMarkdown(String(member.user?.username || 'member')) });
  }

});

// Boost celebration
// Hengs ngucapin pas ada member mulai nge-boost server
client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  if (!guildAccess.isHome(newMember.guild.id)) return;
  if (oldMember.premiumSince || !newMember.premiumSince) return; // cuma pas BARU mulai boost
  const g = newMember.guild;
  const findCh = (envId, ...names) => {
    let c = envId && g.channels.cache.get(envId);
    if (!c) c = g.channels.cache.find(x => x.isTextBased?.() && names.some(n => x.name.toLowerCase().includes(n)));
    return c;
  };
  const channel = findCh(process.env.ANNOUNCE_CHANNEL_ID, 'announcement', 'announce')
    || findCh(process.env.WELCOME_CHANNEL_ID, 'welcome');
  if (!channel) return;
  try {
    const embed = new EmbedBuilder()
      .setColor(0xF47FFF)
      .setTitle('💜 SERVER BOOST!')
      .setDescription(`Makasih banyak <@${newMember.id}> udah nge-**boost** ${g.name}! 🚀✨\n\nKamu bikin server makin kece. Big love! 💜`)
      .setThumbnail(newMember.user.displayAvatarURL({ size: 256 }))
      .setFooter({ text: `Total boost server: ${g.premiumSubscriptionCount || 0}` })
      .setTimestamp();
    await channel.send({ content: `<@${newMember.id}>`, embeds: [embed] });
    console.log(`💜 Boost dari ${newMember.user.username}`);
  } catch (err) {
    console.error('❌ Boost message error:', err.message);
    await reportFailure(g, { feature: 'Ucapan boost', channel, code: err.code || null,
      needs: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks] });
  }
});

// Home chat mode helpers: the intent classifier and the per-member daily cap (WIB day).
const HOME_CHAT_DAILY_LIMIT = 40;
const classifyIntent = createIntentClassifier({ complete: agent.completeIntent });
const homeChatQuota = createCoachQuota({ limit: HOME_CHAT_DAILY_LIMIT });
const { createVoiceSessions, PREFIX: voicePrefix } = require('./voice-turn/session');
const { createVoiceProviders } = require('./voice-turn/providers');
const { createLocalSpeech } = require('./voice-turn/local-speech');
const { handsFreePolicy } = require('./voice-turn/hands-free');
const voiceSessions = createVoiceSessions({
  home: process.env.DISCORD_GUILD_ID, voice: require('@discordjs/voice'), chatQuota: homeChatQuota,
  handsFreePolicy: handsFreePolicy(process.env.HENGS_HANDSFREE_SCOPE ?? 'participants'),
  voicePreferences: smartMemory.forVoice,
  localSpeech: createLocalSpeech(process.env.HENGS_VOICE_FALLBACK),
  providers: createVoiceProviders({ groq: agent.groq }),
});
const { createChatBursts, answerBurst } = require('./chat-burst');
const chatBursts = createChatBursts({ home: process.env.DISCORD_GUILD_ID });
// Only pending conversation state is affected by a bulk deletion.
function discardMessageContext(message) {
  chatBursts.removed(message);
  voiceSessions.removed(message);
}
client.on(Events.MessageDelete, discardMessageContext);
client.on(Events.MessageBulkDelete, messages => messages.forEach(discardMessageContext));
for (const session of [chatBursts, voiceSessions]) {
  client.on(Events.ShardDisconnect, session.cancel);
  client.on(Events.Invalidated, session.cancel);
  client.on(Events.GuildUnavailable, guild => { if (guildAccess.isHome(guild.id)) session.cancel(); });
}
client.on(Events.GuildMemberRemove, member => chatBursts.reset(member.guild.id, member.id));
client.on(Events.VoiceStateUpdate, chatBursts.moved);
for (const event of [Events.ChannelUpdate, Events.GuildMemberUpdate, Events.GuildRoleUpdate]) {
  client.on(event, (_, current) => voiceSessions.recheck(current));
}
const { PREFIX: voiceChoicePrefix } = require('./voice-turn/choices');
const respondToVoice = createVoiceResponder(voiceCommand.call, voiceSessions, {
  home: process.env.DISCORD_GUILD_ID, complete: agent.completeIntent, quota: homeChatQuota,
});
const chatActions = createChatActions({ sharing: communitySharing, scrim: scrimResults, guildAccess });

// One daily allowance per addressed turn, independent of fragment count.
async function admitHomeChat(msg) {
  const exempt = msg.author.id === msg.guild?.ownerId;
  if (!exempt && !homeChatQuota.allows(msg.author.id)) {
    await msg.reply({ content: `Jatah ngobrol sama Hengs hari ini udah habis (${HOME_CHAT_DAILY_LIMIT} pesan). Lanjut besok ya.`,
      allowedMentions: { parse: [] } });
    return null;
  }
  if (!exempt) homeChatQuota.spend(msg.author.id);
  return true;
}

async function homeRoute(msg, text, allowFollowUp = false) {
  if (!await admitHomeChat(msg)) return null;
  if (allowFollowUp && !msg.attachments?.size &&
      agent.continuesChat(agent.buildConversationKey(msg.guildId, msg.author.id), msg.channelId, text)) {
    return { intent: 'chat', slots: {} };
  }
  return classifyIntent(text);
}

// ── Voice rooms: joining a door creates a room, empty rooms close (owner request, 2026-10-26) ──
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  if (guildAccess.isHome(newState.guild.id)) {
    try { voiceCommand.call.voiceState(oldState, newState); }
    catch { console.warn('[voice] DISCONNECT_FAILED'); }
  }
  voiceSessions.voiceState(oldState, newState);
  respondToVoice.voiceState(oldState, newState);
  voiceRooms.handleVoiceState(oldState, newState).catch(() => console.error('[voice-rooms] VOICE_STATE_FAILED'));
});

async function sharedReply(msg, text, route, wave = true) {
  const content = sharedClarification(msg, text, route);
  if (!content) return wave && msg.react('👋').catch(() => {});
  return msg.reply({ content, allowedMentions: { parse: [], repliedUser: false } })
    .catch(() => console.warn('[chat] CLARIFICATION_FAILED'));
}

// ── AI Chat via mention ──────────────────────────────────────────────────────
client.on(Events.MessageCreate, async (msg) => {
  if (msg.author.bot) return;
  const messageScope = guildAccess.classify(msg.guildId);
  const part = messageScope.kind === 'home' ? chatBursts.begin(msg, client.user.id) : null;
  if (messageScope.kind === 'home') {
    let passed = false;
    try {
      const moderationMatched = await moderationHub.handleMessage(msg);
      if (moderationMatched) return;
      passed = true;
    } catch (error) {
      console.error('[moderation] message failed:', { code: error.code || 'MESSAGE_FAILED' });
    } finally { if (!passed) part?.cancel(); }
    try {
      if (await messageAudit.handleCommand(msg)) { part?.cancel(); return; }
      messageAudit.observe(msg);
    } catch { console.error('[message-audit] OBSERVE_FAILED'); }
    try { chatTrends.observe(msg); } catch { console.error('[news] CHAT_TRENDS_FAILED'); }
  }
  if (messageScope.kind !== 'home' && messageScope.kind !== 'public') return;
  if (part) {
    const batch = await part.approve();
    if (!batch) return;
    if (!batch.single) return answerBurst(msg, batch, { agent, admit: admitHomeChat, voice: respondToVoice });
  }
  // Keep the gallery quiet, including administrator mentions. Its pinned guide points to tanya-hengs.
  if (messageScope.kind === 'home' && require('./community-help').isHallGallery(msg.channel)) return;
  // "status" in bot-status from the owner or an Ops editor, no mention needed (owner request, 2026-10-26).
  if (messageScope.kind === 'home') {
    try {
      if (await handleStatusMessage(msg, { canAsk: m => isEditor({ user: m.author, member: m.member }),
        report: () => statusReport(statusSources(msg.guild)) })) return;
    } catch { console.error('[status] STATUS_REPLY_FAILED'); return; }
  }
  // @everyone, @here and role pings are not a question to Hengs; a reply to Hengs still is.
  // A reply with ping disabled may still reference our exact active question.
  if (messageScope.kind === 'home' && !msg.mentions.repliedUser && msg.reference?.messageId
      && !msg.mentions.users?.has(client.user.id) && msg.content.length <= MAX_PROMPT_LENGTH
      && require('./ops/appreciation-chat').answersQuestion(msg)) {
    await require('./ops/appreciation-chat').handle(msg, client.user.id);
    return;
  }
  // A reply with notifications off must still point to Hengs in this channel.
  const cachedReply = messageScope.kind === 'home' && !msg.mentions.repliedUser && msg.reference?.messageId
      && msg.reference.channelId === msg.channel.id && !msg.mentions.users?.has(client.user.id)
      && msg.channel.messages?.cache?.get(msg.reference.messageId)?.author?.id === client.user.id;
  if (!msg.mentions.has(client.user, { ignoreEveryone: true, ignoreRoles: true }) && !cachedReply
      && msg.mentions.repliedUser?.id !== client.user.id) return;
  const place = messageScope.kind === 'home' ? chatPlacement(msg.channel) : 'chat';
  if (place === 'silent') return;
  if (messageScope.kind === 'home' && (!msg.reference || cachedReply ||
      (msg.mentions.repliedUser?.id === client.user.id && msg.reference.channelId === msg.channel.id))) {
    const greeting = greetingFor(msg, msg.content.replace(/<@!?(\d+)>/g, (tag, id) => id === client.user.id ? ' ' : tag).trim());
    if (greeting) {
      await msg.reply({ content: greeting, allowedMentions: { parse: [], repliedUser: false } })
        .catch(() => console.warn('[chat] GREETING_FAILED'));
      return;
    }
  }
  if (cachedReply) {
    if (await respondToVoice(msg, client.user.id)) return;
    if (place === 'wave' && msg.content.length <= MAX_PROMPT_LENGTH) {
      await sharedReply(msg, msg.content.replace(/<@!?\d+>/g, '').trim(), null, false);
    }
    return;
  }
  if (messageScope.kind === 'home' && await respondToVoice(msg, client.user.id)) return;

  // Pull the mention out before channel policy is applied. Explicit operations such as appreciation should answer
  // even when they were typed in shared bot-commands, before the local clarification fallback.
  const text = msg.content.replace(/<@!?\d+>/g, '').trim();
  if (!text) {
    if (place === 'wave') { await sharedReply(msg, text); return; }
    await msg.reply({ content: 'Ada yang bisa aku bantu? Tulis apa yang mau kamu tanya 😊', allowedMentions: { parse: [] } });
    return;
  }
  if (text.length > MAX_PROMPT_LENGTH) {
    await msg.reply({ content: `Prompt terlalu panjang. Batasnya ${MAX_PROMPT_LENGTH} karakter supaya Hengs tetap fokus.`, allowedMentions: { parse: [] } });
    return;
  }
  if (messageScope.kind === 'home' && await require('./ops/appreciation-chat').handle(msg, client.user.id)) return;
  let promptRoute = null;
  if (messageScope.kind === 'home' && (place === 'wave' || place === 'chat')) {
    promptRoute = resolvePrompt({ prompt: text, scopeKind: messageScope.kind, actor: msg, guild: msg.guild, privateReply: false });
    if (!promptRoute.handled && promptRoute.kind === 'chat'
        && await require('./ops/appreciation-chat').offer(msg, client.user.id)) return;
    if (place === 'wave' && !isDirectOperationRoute(promptRoute)) {
      await sharedReply(msg, text, promptRoute);
      return;
    }
  }
  if (messageScope.kind === 'public' && !isPublicChannelAllowed(messageScope.config, msg.channelId)) {
    await msg.reply({
      content: 'Hengs hanya dapat menjawab di channel yang dipilih pengelola server.',
      allowedMentions: { parse: [] },
    });
    return;
  }

  // Hengs Family members talking to Hengs in hasil-scrim get the coach, which reads the team's scrim notebook.
  // hasil-scrim: logging or undoing a game by chat gets a requester-only button that opens /scrim hasil or /scrim hapus;
  // any other message there is for the coach.
  if (place === 'coach') {
    const route = await homeRoute(msg, text);
    if (!route) return;
    if (route.intent === 'scrim_catat' || route.intent === 'scrim_hapus') {
      const ready = route.intent === 'scrim_hapus' || (route.slots.lawan && route.slots.hasil);
      await msg.reply(ready ? chatActions.offer(msg, { kind: route.intent, ...route.slots, attachment: firstImage(msg) })
        : { content: askScrimSlots(), allowedMentions: { parse: [] } });
      return;
    }
  }
  if (messageScope.kind === 'home' && await scrimResults.coach(msg, text)) return;
  if (place === 'coach') {
    await msg.reply({ content: `Di sini khusus coach buat Hengs Family. Ngobrol lainnya di ${require('./community-help').botCommands(msg.guild)} ya.`,
      allowedMentions: { parse: [] } });
    return;
  }

  promptRoute ||= resolvePrompt({
    prompt: text,
    scopeKind: messageScope.kind,
    actor: msg,
    guild: msg.guild,
    privateReply: false,
  });
  if (promptRoute.handled) {
    if (messageScope.kind === 'home' && await require('./ops/appreciation-chat').handle(msg, client.user.id, promptRoute)) return;
    if (promptRoute.kind === 'operation_status') {
      await msg.reply({
        content: formatOperationStatus({ opsHub, eventHub }),
        allowedMentions: { parse: [] },
      });
      return;
    }
    if (promptRoute.kind === 'ops_draft' || promptRoute.kind === 'project_draft' || promptRoute.kind === 'event_draft') {
      try {
        if (promptRoute.kind === 'ops_draft' || promptRoute.kind === 'project_draft') {
          const generated = promptRoute.kind === 'project_draft'
            ? await agent.draftProjectTask(promptRoute.brief, promptRoute.titleOverride)
            : promptRoute.preparedDraft || await agent.draftAnnouncement(promptRoute.brief, promptRoute.titleOverride);
          const result = await opsHub.createDraftPanel(msg.guild, {
            ...generated,
            brief: promptRoute.brief,
            kind: promptRoute.kind === 'project_draft' ? 'project' : 'announcement',
            source: 'discord',
            createdBy: msg.author.id,
            externalId: `${promptRoute.kind === 'project_draft' ? 'prompt-project' : 'prompt-ops'}:${msg.id}`,
          });
          await msg.reply({
            content: result.duplicate
              ? `ℹ️ Draft apresiasi ini sudah ada di ruang review dan masih berstatus **Menunggu persetujuan owner**. Aku tidak membuat duplikat.`
              : result.created
              ? (promptRoute.kind === 'project_draft'
                ? 'Rencana tugas proyek privat sudah masuk ke `bot-settings`. Review di sana, lalu owner yang menentukan langkah berikutnya.'
                : `Draf privat sudah masuk ke ${promptRoute.preparedDraft ? "ruang review prestasi" : "\`bot-settings\`"}. Owner yang memilih tujuan publikasi.${
                  promptRoute.preparedDraft ? ` ${require('./ops/appreciation').TAG_TIP}` : ''}`)
              : 'ℹ️ Draft dari prompt ini sudah pernah dibuat.',
            allowedMentions: { parse: [] },
          });
          return;
        }

        const schedule = parseScheduleInput(promptRoute.scheduleInput);
        const result = await eventHub.createDraftPanel(msg.guild, {
          title: promptRoute.title,
          description: promptRoute.description,
          startAt: schedule.scheduledAt,
          location: promptRoute.location,
          capacity: promptRoute.capacity,
          source: 'discord',
          createdBy: msg.author.id,
          externalId: `prompt-event:${msg.id}`,
        });
        await msg.reply({
          content: result.created
            ? 'Draft event privat sudah masuk ke `bot-settings`. Belum dipublikasikan.'
            : 'Draft event dari prompt ini sudah pernah dibuat.',
          allowedMentions: { parse: [] },
        });
      } catch {
        console.error(promptRoute.kind === 'event_draft'
          ? '[prompt-operations] EVENT_DRAFT_FAILED'
          : promptRoute.kind === 'project_draft'
            ? '[prompt-operations] PROJECT_DRAFT_FAILED'
            : '[prompt-operations] OPS_DRAFT_FAILED');
        await msg.reply({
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
    const content = promptRoute.kind === 'community_plan'
      ? 'Rancangan struktur server dibuat privat. Pakai `/hengs ask` dengan prompt yang sama supaya preview dan konfirmasi tidak terlihat member lain.'
      : promptRoute.kind === 'focus_action'
        ? applyFocusAction({ route: promptRoute, state })
        : promptRoute.content;
    const promptReply = await msg.reply({
      content,
      components: require('./ops/appreciation-form').appreciationRows(promptRoute, msg.author.id),
      allowedMentions: { parse: [] },
    });
    if (promptRoute.kind === 'achievement_request' && promptReply?.edit) {
      require('./ops/achievement-session').trackOffer(promptRoute.offerExpires, payload => promptReply.edit(payload));
    }
    return;
  }

  // Home chat mode: a per-member daily cap (the owner is exempt), then the intent classifier. A feature intent gets a
  // fixed guide (links, slash commands), never feature content; anything else goes on to the normal chat below.
  if (messageScope.kind === 'home') {
    const route = await homeRoute(msg, text, place === 'chat' && promptRoute.kind === 'chat');
    if (!route) return;
    // Sending a meme (an attached image) or news (an HTTPS link) by chat: a requester-only button, then /kirim's flow.
    const kirim = route.intent === 'kirim' ? readKirim(msg) : null;
    if (kirim) {
      await msg.reply(chatActions.offer(msg, kirim));
      return;
    }
    // An Analis question gets an answer from the cached Liquipedia numbers; no data or a failed check falls back to the guide.
    if (route.intent === 'analis') {
      const answer = await esportsService.answer(text).catch(() => null);
      if (answer) {
        await msg.reply({ content: answer, allowedMentions: { parse: [] } });
        return;
      }
    }
    const guide = guideFor(route.intent, msg.guild);
    if (guide) {
      await msg.reply({ content: guide, allowedMentions: { parse: [] } });
      return;
    }
  }

  let lease = null;
  let insightClaim = null;
  if (messageScope.kind === 'public') {
    const admission = publicTrafficGuard.acquire(msg.guildId);
    if (!admission.ok) {
      try {
        publicInsightsStore.recordRejection(msg.guildId, admission.code);
      } catch {
        console.error('[public-insights] PUBLIC_INSIGHTS_WRITE_FAILED');
      }
      const content = admission.code === 'PUBLIC_GUILD_BUSY'
        ? 'Aku masih menjawab pesan lain di server ini. Coba lagi sebentar ya.'
        : 'Batas chat Hengs untuk server ini sedang penuh. Coba lagi beberapa menit lagi.';
      await msg.reply({ content, allowedMentions: { parse: [] } });
      return;
    }
    lease = admission;
    try {
      insightClaim = publicInsightsStore.claimAccepted(msg.guildId);
    } catch {
      console.error('[public-insights] PUBLIC_INSIGHTS_WRITE_FAILED');
      lease.release();
      lease = null;
      await msg.reply({
        content: 'Data penggunaan Hengs belum bisa diperbarui. Aku tidak akan memakai layanan AI dulu. Coba lagi nanti ya.',
        allowedMentions: { parse: [] },
      });
      return;
    }
    if (!insightClaim.ok) {
      lease.release();
      lease = null;
      await msg.reply({
        content: 'Batas harian Hengs untuk server ini sudah habis. Coba lagi besok setelah pukul 00.00 UTC.',
        allowedMentions: { parse: [] },
      });
      return;
    }
  }

  let stopTyping = () => {};
  try {
    stopTyping = await startTypingIndicator(msg.channel);
    const conversationKey = agent.buildConversationKey(msg.guildId, msg.author.id);
    const reply = await agent.chat(text, conversationKey, {
      kind: messageScope.kind,
      visibility: 'shared',
      channelId: msg.channelId,
      ...(msg.channel?.name ? { channelName: msg.channel.name } : {}),
      replyStyle: messageScope.config?.settings?.replyStyle || 'balanced',
      language: messageScope.config?.settings?.language || 'auto',
    });
    // Discord max 2000 karakter per pesan
    await msg.reply({
      content: reply.substring(0, 2000),
      components: messageScope.kind === 'public'
        ? buildPublicFeedbackComponents({
          requestId: insightClaim.requestId,
          requesterId: msg.author.id,
        })
        : [],
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    if (messageScope.kind === 'public') console.error('[public-ai] PUBLIC_AI_FAILED');
    else console.error('[chat] HOME_AI_FAILED');
    await msg.reply({
      content: 'Aduh, lagi error nih. Coba lagi nanti! 🙏',
      allowedMentions: { parse: [] },
    }).catch(() => {});
  } finally {
    stopTyping();
    if (lease) lease.release();
  }
});

// ── Slash command handler ─────────────────────────────────────────────────────
client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton() && String(interaction.customId || '').startsWith(preferencePrefix)) {
    try { await smartMemory.button(interaction); }
    catch { console.error('[preferences] CONTROL_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith(voiceChoicePrefix)) {
    try { await respondToVoice.button(interaction); }
    catch { console.warn('[voice] CHOICE_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith(voicePrefix)) {
    try { await voiceSessions.button(interaction); }
    catch { console.error('[voice-turn] CONTROL_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith('hengs-chat:')) {
    try { await chatActions.handleButton(interaction); }
    catch { console.error('[chat-actions] INTERACTION_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith('hengs-analis:')) {
    try { await esportsService.handleButton(interaction); }
    catch { console.error('[esports] BUTTON_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith('hengs-share:')) {
    try { await communitySharing.handleButton(interaction); }
    catch { console.error('[community-share] INTERACTION_FAILED'); }
    return;
  }
  if (interaction.isButton() && String(interaction.customId || '').startsWith('hengs-caster:')) {
    try { await client.commands.get('caster').handleButton(interaction, { caster, guildAccess }); }
    catch { console.error('[caster] INTERACTION_FAILED'); }
    return;
  }
  if ((interaction.isButton() || interaction.isUserSelectMenu()) && String(interaction.customId || '').startsWith('hengs-scrim:')) {
    try { await scrimResults.handleComponent(interaction); }
    catch { console.error('[scrim] INTERACTION_FAILED'); }
    return;
  }
  if ((interaction.isButton() || interaction.isStringSelectMenu() || interaction.isUserSelectMenu() || interaction.isModalSubmit())
    && String(interaction.customId || '').startsWith('voice-room:')) {
    try { await voiceRooms.handleInteraction(interaction); }
    catch { console.error('[voice-rooms] INTERACTION_FAILED'); }
    return;
  }
  const interactionScope = guildAccess.classify(interaction.guildId);
  if (interaction.isButton() && String(interaction.customId || '').startsWith('hengs-prompt:')) {
    try {
      await handlePromptReviewComponent(interaction, {
        guildAccess,
        botUserId: client.user?.id,
        applyPlan: options => applyCommunityPlan({ ...options, welcomeCopyStore: homeWelcomeStore }),
      });
    } catch (error) {
      console.error('[prompt-review] PROMPT_REVIEW_COMPONENT_FAILED', { code: error.code || 'COMPONENT_FAILED' });
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: 'Preview belum bisa diproses. Coba buat rancangan baru ya.',
          flags: MessageFlags.Ephemeral,
          allowedMentions: { parse: [] },
        }).catch(() => {});
      }
    }
    return;
  }
  if (interaction.isAutocomplete()) {
    if (interactionScope.kind !== 'home') {
      await interaction.respond([]).catch(() => {});
      return;
    }
    const cmd = client.commands.get(interaction.commandName);
    if (!cmd?.autocomplete) {
      await interaction.respond([]).catch(() => {});
      return;
    }
    try {
      await cmd.autocomplete(interaction, { scrimResults });
    } catch (error) {
      console.error(`Autocomplete /${interaction.commandName} gagal:`, error.message);
      await interaction.respond([]).catch(() => {});
    }
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('hengs-feedback:')) {
    try {
      await handlePublicFeedback(interaction, {
        botUserId: client.user?.id,
        guildAccess,
        publicInsightsStore,
      });
    } catch {
      console.error('[public-feedback] PUBLIC_FEEDBACK_FAILED');
      const payload = {
        content: 'Feedback belum dapat dicatat. Coba lagi nanti ya.',
        flags: MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
    return;
  }

  if (setupCommand.handleSetupComponent && String(interaction.customId || '').startsWith('hengs-setup:')) {
    try {
      const handled = await setupCommand.handleSetupComponent(interaction, {
        guildAccess,
        guildConfigStore,
        communityPack,
        publicGuildLimit,
        publicInsightsStore,
      });
      if (handled) return;
    } catch {
      console.error('[public-setup] PUBLIC_SETUP_COMPONENT_FAILED');
      const payload = {
        content: 'Setup belum dapat disimpan. Coba jalankan `/setup start` lagi ya.',
        flags: MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
      return;
    }
  }

  if ((interaction.isButton() || interaction.isStringSelectMenu() || interaction.isModalSubmit())
    && String(interaction.customId || '').startsWith('hengs-admin-setup:')) {
    try {
      await client.commands.get('admin').handleSetupComponent(interaction, {
        guildAccess, postAnalystGuide: channel => esportsService.ensureGuide(channel), postChatGuide });
    } catch {
      console.error('[admin-setup] SETUP_COMPONENT_FAILED');
      const payload = { content: 'Panel setup belum bisa diperbarui. Cek hasil sebelumnya sebelum mencoba lagi.',
        flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } };
      if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
      else await interaction.reply(payload).catch(() => {});
    }
    return;
  }

  if (!interaction.isChatInputCommand() && interactionScope.kind !== 'home') return;

  if (interaction.isButton() && interaction.customId.startsWith('mod:')) {
    try {
      await moderationHub.handleComponent(interaction);
    } catch (error) {
      console.error('[moderation] component failed:', { code: error.code || 'COMPONENT_FAILED' });
    }
    return;
  }

  if (
    (interaction.isButton() || interaction.isModalSubmit())
    && (
      interaction.customId.startsWith('report:')
      || interaction.customId.startsWith('reports:')
    )
  ) {
    try {
      await routeReportComponent(interaction, reportHub, reportQueue);
    } catch (error) {
      console.error('[report] component failed:', { code: error.code || 'COMPONENT_FAILED' });
      const payload = {
        content: 'Aksi laporan gagal dijalankan.',
        flags: MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
    return;
  }

  if (
    (interaction.isButton() || interaction.isModalSubmit() || interaction.isUserSelectMenu())
    && interaction.customId.startsWith('ops:')
  ) {
    try {
      if (await opsHub.handleTagSelection(interaction)) return;
      if (interaction.isButton()) await opsHub.handleButton(interaction, { agent });
      else await opsHub.handleModal(interaction);
    } catch {
      console.error('[ops] INTERACTION_FAILED');
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: '❌ Aksi Ops Hub gagal dijalankan.', ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ content: '❌ Aksi Ops Hub gagal dijalankan.', ephemeral: true }).catch(() => {});
      }
    }
    return;
  }

  if (
    (interaction.isButton() || interaction.isModalSubmit())
    && interaction.customId.startsWith('event:')
  ) {
    try {
      if (interaction.isButton()) await eventHub.handleButton(interaction);
      else await eventHub.handleModal(interaction);
    } catch (err) {
      console.error('Event Hub interaction error:', err);
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: 'Aksi Event Hub gagal dijalankan.', flags: MessageFlags.Ephemeral }).catch(() => {});
      } else {
        await interaction.reply({ content: 'Aksi Event Hub gagal dijalankan.', flags: MessageFlags.Ephemeral }).catch(() => {});
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  if (interactionScope.kind !== 'home' && !PUBLIC_COMMANDS.has(interaction.commandName)) {
    await interaction.reply({
      content: 'Command ini belum tersedia di Hengs Public Beta.',
      flags: MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
    return;
  }

  // Restrict commands ke BOT_CHANNEL_ID
  // Admin bypass: kalau punya permission Administrator → bisa dari channel manapun (bot-settings, dll)
  // Regular user: harus di BOT_CHANNEL_ID, kecuali command dengan guard sendiri.
  const botChannelId = process.env.BOT_CHANNEL_ID;
  const freeCommands = ['announce', 'admin', 'translate', 'ops', 'event', 'report', 'reports', 'mod'];
  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false;
  if (interactionScope.kind === 'home' && botChannelId && !isAdmin && interaction.channelId !== botChannelId && !freeCommands.includes(interaction.commandName)) {
    await interaction.reply({
      content: `❌ Command hanya bisa dipakai di <#${botChannelId}>!`,
      ephemeral: true,
    });
    return;
  }

  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) {
    await interaction.reply({ content: '❌ Command tidak ditemukan.', ephemeral: true });
    return;
  }

  try {
    await cmd.execute(interaction, {
      state,
      agent,
      voiceSessions,
      voiceRequests: respondToVoice,
      chatBursts,
      smartMemory,
      opsHub,
      eventHub,
      personalAssistant,
      newsService,
      communitySharing,
      caster,
      scrimResults,
      reportHub,
      reportQueue,
      moderationHub,
      translation: translationService,
      runtimeHealth,
      version: packageMetadata.version,
      clientId: process.env.DISCORD_CLIENT_ID,
      guildAccess,
      guildConfigStore,
      communityPack,
      publicGuildLimit,
      publicInsightsStore,
      publicTrafficGuard,
      homeWelcomeStore,
    });
  } catch (err) {
    if (interaction.commandName === 'voice') {
      console.error('[voice] COMMAND_FAILED');
    } else if (PUBLIC_COMMANDS.has(interaction.commandName)) {
      console.error('[public-command] PUBLIC_COMMAND_FAILED');
    } else if (interaction.commandName === 'reports') {
      console.error('[reports] command failed:', { code: err.code || 'COMMAND_FAILED' });
    } else {
      console.error(`❌ Error di /${interaction.commandName}:`, err);
    }
    const errMsg = {
      content: '❌ Ada error saat menjalankan command ini.',
      allowedMentions: { parse: [] },
    };
    if (interaction.deferred && !interaction.replied) {
      await interaction.editReply(errMsg).catch(() => {});
    } else if (interaction.replied) {
      await interaction.followUp({ ...errMsg, ephemeral: true }).catch(() => {});
    } else {
      await interaction.reply({ ...errMsg, ephemeral: true }).catch(() => {});
    }
  }
});

// ── Reaction Roles ─────────────────────────────────────────────────────────
async function handleReaction(reaction, user, add) {
  if (user.bot) return;
  if (!guildAccess.isHome(reaction.message.guildId)) return;

  // Fetch partial reactions/messages
  if (reaction.partial) {
    try { await reaction.fetch(); } catch { return; }
  }
  if (reaction.message.partial) {
    try { await reaction.message.fetch(); } catch { return; }
  }

  const mapping = roleStore.getMessageRoles(reaction.message.id);
  if (!mapping) return;

  const emoji = reaction.emoji.name;
  const roleId = mapping.roles[emoji];
  if (!roleId) return;

  const guild  = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  try {
    if (add) {
      await member.roles.add(roleId);
      console.log(`  ✅ Role added: ${guild.roles.cache.get(roleId)?.name} → ${user.username}`);
    } else {
      await member.roles.remove(roleId);
      console.log(`  ➖ Role removed: ${guild.roles.cache.get(roleId)?.name} → ${user.username}`);
    }
  } catch (err) {
    console.error('❌ Role error:', err.message);
  }
}

client.on(Events.MessageReactionAdd,    (r, u) => handleReaction(r, u, true));
client.on(Events.MessageReactionRemove, (r, u) => handleReaction(r, u, false));

// Moderation runs before the audit so an edited NSFW invite is removed once and never
// becomes a second audit record. Normal edits then receive a before/after summary.
client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
  if (oldMessage?.content !== newMessage?.content || oldMessage?.editedTimestamp !== newMessage?.editedTimestamp) {
    chatBursts.removed(newMessage);
  }
  if (newMessage?.author?.bot) return;
  if (guildAccess.classify(newMessage?.guildId || newMessage?.guild?.id)?.kind !== 'home') return;
  try {
    const moderationMatched = await moderationHub.handleMessage(newMessage, { editOnly: true, beforeDelete: messageAudit.forget });
    if (moderationMatched) return;
  } catch (error) {
    console.error('[moderation] edit failed:', { code: error.code || 'EDIT_FAILED' });
  }
  try { await messageAudit.handleUpdate(oldMessage, newMessage); }
  catch { console.error('[message-audit] UPDATE_FAILED'); }
});

// One deleted Hengs card in hasil-scrim drops its game from the notebook (bulk purges deliberately do not).
client.on(Events.MessageDelete, async (message) => {
  if (guildAccess.classify(message.guildId)?.kind !== 'home') return;
  try { scrimResults.forget(message); } catch { console.error('[scrim] FORGET_FAILED'); }
  try { await messageAudit.handleDelete(message); } catch { console.error('[message-audit] DELETE_FAILED'); }
});

// ── Login ────────────────────────────────────────────────────────────────────
console.log('🚀 Starting Discord Bot...\n');
client.login(process.env.DISCORD_TOKEN).catch(error => {
  fatalExit('LOGIN_FAILED', error);
});
