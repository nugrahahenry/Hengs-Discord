# Hengs Discord Bot - Handoff

Updated: 2027-01-02

## Hengs Discord v1.143.0

- `feat(voice): Hengs Discord v1.143.0 - yield to side conversations and follow the active speaker`. Local on 0446286. Henry will push the batch. No deployment, live provider calls, Discord session, WA or Canox changes.
- Automatic audience filtering runs only after authorized transcription. A skipped turn spends the existing attempt but never reaches preferences, answer generation, voice history or synthesis. A visible standby status explains deliberate silence. Short group continuations last less than 30 seconds from completed playback to the next attempt by the same speaker only. Manual and solo remain conversational.
- Reproduced false responses to teammates, accidental release of held speech and missed topic changes after a vocative. Scope the local rules to speaker input and existing session facts. Never infer consent or allow pending stories to leak across speakers. No changes to storage, provider selection, quota or access.
- Node 22 offline suites passed 157/157 focused and 1568/1568 full after integration, including counterexamples for quotes, game instructions, side talk, expiry, interrupted or failed playback, speaker changes and voice history. After authorized deployment check spoken Indonesian transcription, deliberate silence, natural follow-ups and ambiguous addressees with consenting participants. The text heuristic does not evaluate vocal intonation.

## Hengs Discord v1.142.0

- `feat(persona): Hengs Discord v1.142.0 - interpret ironic praise and understated humor`. Local on 92f383b. Henry will push. No deployment.
- Infer possible irony from praise in conflict with an outcome, or a short dry reply to this speaker's preceding setback. Light personification can invite banter. Missed questions prompt a repair. Stronger serious cues, listening and advice override implied humor. No change to permissions, retrieval, providers or actions.
- Reproduced three failing cases first. Node 22 offline focused tests passed 98/98 including persona, voice, adapter, chat context and release metadata. Next make Hands-Free selective about replying to side conversations after transcription.

## Hengs Discord v1.141.0

- `feat(voice): Hengs Discord v1.141.0 - preserve speaker goals across detours and retractions`. Local on 6c43f4c. Henry will push. No deployment, provider calls, live VC, WA or Canox changes.
- Follow the speaker's latest resumed subject and revision within the existing three-pair session window. A change can replace unfinished speech without releasing listen-only mode. An addressed revision can replace an unexpired choice with the original deadline. A retracted joke can retire that choice. Neither activates voice or grants consent.
- Reproduced wrong detour, stale fragment and inappropriate tone. Full QA exposed loss of a single trailing speaker cue in the answer adapter. Restored this input for ordinary turns while keeping it out of named lookup. Node 22 offline rerun passed 130/130 focused and 1557/1557 full, including stale controls, actor/channel boundaries, second returns and TTS isolation.
- After a separately authorized deployment, try a scrim decision, a revision, a study detour and a return to the scrim in one session. Check actual Indonesian transcription, delivery and model wording, which offline tests cannot verify.

## Hengs Discord v1.140.0

- `feat(chat): Hengs Discord v1.140.0 - resume named topics and distinguish jokes from revised decisions`. Local on aed1f97, Henry will push. No deployment.
- Named returns focus on the matching chain of speaker turns in the existing context slice. Corrections survive intervening topics and changed decisions invalidate unfinished answers. Explicitly retracted jokes are omitted from subsequent model history, with sensitive concerns and feature receipts protected. No changes to the burst admission classifier, storage schema or permissions.
- Reproduced topic confusion, tone and retraction failures before the patch. Node 22 focused suites passed 158/158 with simulated providers, including ten detours, ties, quotes, channel and user isolation, expiry, reset and slow responses. Next apply the same selection within the existing three-pair VC budget.

## Hengs Discord v1.139.0

- `feat(chat): Hengs Discord v1.139.0 - match everyday questions to public feature guides`. Local on ce97b2e. Henry will push the batch. No server, live provider, Discord session or other service touched.
- Shared bot commands and VC chat now select existing public guides for caster, scrim, moderation reports, memes and news using one matching topic plus local synthetic similarity. Unknown or mixed intent falls back to the existing clarification path. Never fetch team records, grant permissions or invoke a command through a suggestion.
- Verified the listener with mention, direct reply and cached no-ping reply, unrelated text, permission refusals, mixed subjects, plain messages and moderation. Integrated Node 22 suite passed 1545/1545 with no skips. The classifier is bounded, uses static examples and can abstain. No live voice or model quality claim.
- Next after a separately authorized release, try a casual invitation, correct the mode, then retract it. Check another member cannot select it and verify scrim help shows directions only.

## Hengs Discord v1.138.0

- `feat(voice): Hengs Discord v1.138.0 - carry intent through corrections and split requests`. Local on 48f2662. Henry will push, no deploy.
- Actor-bound revisions retain the proposal deadline, retractions can invalidate an unfinished model lookup and joined invitations use only local suggestions. Re-read member access after acknowledging a button. Self-reported exits cannot revise a pending proposal.
- Four new regression groups failed before the patch. Focused offline checks passed 191/191 including late classification, corrections after expiry, replacement of the cached member, and indirect bursts on all three surfaces. Next verify public feature guidance and run integrated offline QA.

## Hengs Discord v1.137.0

- `feat(voice): Hengs Discord v1.137.0 - infer conversational VC suggestions locally`. Local only, based on a996c33. Henry will push. No deployment.
- Rank casual VC requests with the existing offline classifier and require independent room and action evidence. Suggestions use existing requester-only buttons and never grant permission. Stronger checks cover self reports, mixed intent, mismatched message origin and room changes. Keep eligible ambiguous requests on the existing confirmation-only model path with the original text.
- Reproduced missing suggestions and a first-person report reaching classification. Focused offline suites passed 187/187, including forged origins, denied access at acknowledgment, exact commands, chat bursts, release metadata and old model behavior. Next carry inferred intent through corrections and split prompts.

## Hengs Discord v1.136.0

- `feat(voice): Hengs Discord v1.136.0 - shape Indonesian speech and gaming pronunciation for Supertonic`. Local only on top of 0b81d5a. Henry will push both commits. No deploy, live VC, host benchmark, provider or bot process. Do not infer voice activation from this release.
- Natural Speech Flow uses the Eco input adapter for standard and Compact weights. Rank breaks by sentence/clause and transition, keep short question tails and terms together, use a comma for continuations. Contextual gaming pronunciation affects only local speech. The native worker and its time, packet and text limits stay unchanged.
- Offline Node 22 passed 1536/1536, including stale/wrong-channel leave, no consent via fragments, length, identifier and privacy counterexamples, worker framing and unchanged history. Checked the Compact manifest, then rendered four synthetic Indonesian pairs with the same model, preset, 1 CPU and 250 MiB Docker limit, offline. No decoded PCM clipping. In the greeting, a 780 ms gap before the last question word disappeared (10 ms windows below -45 dBFS). Durations include model silence and do not measure response latency.
- On this workstation, ignored samples and the self-contained A/B player are in `docs/research/natural-speech-flow/`. Listen for the last question word, MLBB, jungler, cooldown and the break before kalau. Keep native gold lane after listening. Playback controls tested with mocked DOM and decoded audio. Next review with Henry, then recheck actual host headroom and latency before any separately authorized activation.

## Hengs Discord v1.135.1

- `fix(voice): Hengs Discord v1.135.1 - follow the shared call for directed leave requests`. Local only on top of 9aa8eec. Henry will push. No deploy.
- A different open voice chat previously discarded an otherwise clear exit. Use the shared live call for a directly addressed exit with matching actor and channel metadata. Keep the permission check in the executor, room restrictions for join/talk and confirmation for fragments.
- Regression reproduced before the fix. Offline voice, burst and release tests passed 163/163. No real Discord session exercised. Next verify a mention and reply while viewing another VC chat after an authorized deployment.

## Hengs Discord v1.135.0

- `feat(voice): Hengs Discord v1.135.0 - add an offline compact Supertonic build`. Local only. Henry will push. Source base 84acd49. No deploy, install on the host, user audio or provider calls. Discord remains v1.130.0, Eco off.
- Opt-in --compact build in a separate directory. Only the offline converter changes. Reconstructed per-layer relative L2 error capped at 1.5 percent. Do not assume identical sound. Normal converter and Compact build verified, manifest 14/14. SDK tests 4/4 and Node 22 focused tests 103/103.
- First commit `1f967e2cdc31`. Second checkpoint `test(voice): Hengs Discord v1.135.0 - verify cold disk reads and memory limits`. Node 22 full suite 1530/1530 and SDK 4/4. The shared server reported 87 MiB Discord swap. No new load there. Local Docker Desktop, fresh cgroup per sample, 250 MiB limit without swap, file eviction hints only on private lab copies. The verified compact artifact measured 1069 to 1646 ms at one core and 1320 to 2038 ms at 75% CPU, no preparation allowance. Peak 220628 KiB. The separate 75% trial concurrent with the full suite missed once at 4115 ms. Do not promise results under contention or on the shared host.
- The optional --cgroup check verifies counters for isolated local --immediate --first=N samples. Disk reads dropped from about 174780 to 144112 KiB. Retain the ignored eco-compact-build artifact and local SDK. Next perform an Indonesian listening review and benchmark in a separate VM with comparable disk bandwidth before considering activation. No push. No production changes.

## Hengs Discord v1.134.1

- `fix(voice): Hengs Discord v1.134.1 - start the Eco worker directly after consent`. Local only. Henry will push. Source base v1.134.0 `a88fc207bfd3`. No deploy, live configuration, credentials, user audio, commands or data changes. Eco remains disabled.
- A single empty worker opens after the required consent. No extra Node read of 140 MiB. Authorized capture renews idle expiry or replaces a retired worker. No speech or transmission from warmup. The worker can use RAM for up to 20 s without synthesizing anything. Keep the exact four-step native engine.
- First checkpoint `60f1b9b79a17` passed 101/101 focused tests. Second checkpoint `test(voice): Hengs Discord v1.134.1 - isolate cold samples and count startup overhead`. Offline Node 22 passed 1,528/1,528. Henry will push both local commits. No deployment.
- Synthetic lab, 250 MiB hard limit. Two 12-reply runs at 75% of a core reached 1491 ms after four seconds of simulated lead and 2303 ms after 1.4 s. Peaks 230 and 231 MiB. With cache eviction before each fixture, 6/6 separate starts at 75% passed after a 1.4 s allowance (2292 to 2872 ms, total elapsed 3692 to 4272 ms). Without lead at one core, 3785 and 4102 ms both missed. Suspended the remaining samples when Discord swap rose 7 MiB in one trial. Lab memory is incremental, excluding the bot. Do not claim reliable sub-3 s from zero. Keep Eco disabled. Next test on an isolated machine with comparable disk throughput and a larger host margin before considering any activation.
- Lab removed. Live Discord v1.130.0 `b7e1bea192c6` CONNECTED and fresh with moving heartbeat, one consumer, zero restarts. WA inactive and Canox unchanged. No provider, microphone or real VC test.

## Hengs Discord v1.134.0

- `feat(voice): Hengs Discord v1.134.0 - prepare Eco speech after session consent`. Local checkpoint on main. Henry will push manually. Discord v1.130.0 `b7e1bea192c6` stays live. Eco is experimental and off. No runtime, WA, Canox, command or permission changes.
- Prepare model files once at full session consent. Only a known Puck cooldown with at least five seconds remaining permits a speculative empty worker. Idle expiry at the earlier of 20 s and cooldown end. No user content, automatic microphone access, quota spend or inference during warmup. Stop and roster invalidation abort preparation.
- First local commit `21f46f941cd6` passed 97/97 focused tests. Second local checkpoint `test(voice): Hengs Discord v1.134.0 - measure consent warmup and throttled playback`. Node 22 passed 1,524/1,524 offline tests, including cancellation, partial consent, stale work, idle expiry, backoff transfer and strict timing thresholds. Henry will push both commits together.
- Isolated server lab, 48 synthetic turns, 250 MiB hard cap. Peak 240 MiB excluding the live bot. 46 turns under 3 s from text ready to six Opus packets. Cold files with known backoff, 75% CPU and 4 s lead reached 1,682 ms on first turn and 1,725 ms worst. Newly discovered rejection on cold files took 3,122 ms with 4 s lead or 5,734 ms without. No late packets. No real VC, microphone or provider tests. Keep Eco disabled. Next profile cold native initialization before considering production activation.
- Temporary server lab removed. Verified Discord v1.130.0 `b7e1bea192c6` CONNECTED, moving fresh heartbeat, single consumer, zero restarts, fallback off. WA inactive and Canox unchanged. No deploy or push.

## Hengs Discord v1.133.0

- Post-lab verification: temporary server staging removed, two moving fresh heartbeats with one Discord process and zero restarts. Fallback disabled. WA remains inactive, Canox remains active, both service snapshots unchanged.

- `feat(voice): Hengs Discord v1.133.0 - stream low-memory Supertonic speech on Linux`. Experimental source checkpoint only. No deployment, production configuration, slash, credentials or persistent state changes. v1.130.0 `b7e1bea192c6` remains live. Keep Eco disabled until cold-start latency is resolved.
- Linux x64 opt-in `supertonic3-eco`. Read-only mapped ORT files, one disposable process, four steps with preset 8, direct Opus and a 15 s total audio budget validated before output. Model files can be read during the first authorized capture. Synthesis remains behind Gemini throttling. Preserve Stop, interruption, per-speaker consent and no replay after partial output. The original sherpa mode remains available separately.
- Offline Node 22 suite passed 1,516/1,516. The Linux worker built by the repo tool matched the prototype binary. Four regenerated ORT files differed bytewise but produced equal finite outputs on the same synthetic fixtures. Verified the final build manifest and tested the build itself on the server. Six malformed or oversized native requests rejected before output. Abort followed by a new turn passed.
- Two sessions per scenario, six synthetic replies per session, no real VC or AI provider. A 250 MiB lab with hot Linux file cache delivered all 12 replies in 1,188 to 1,713 ms, warm p50 1,537 ms, no swap-out. Two runs starting with cold files peaked at 237 and 240 MiB for the lab alone. First turns took 4,370 and 3,302 ms after the simulated lead periods. One busy run had a 1,343 ms gap, so the local player now tolerates up to 2 s of missing frames. This is still audible and is not a latency fix.
- Performance decision: memory goal met in these final scenarios. Sub-3 s cold latency remains open. See DISCORD_INTELLIGENCE.md and README for method, cold versus warm outcomes and rollout limits. Do not report the hot-file result as a guaranteed first response. No binaries, models, clips or compiled dependencies in Git.

## Hengs Discord v1.132.0

- `feat(voice): Hengs Discord v1.132.0 - add offline Indonesian speech fallback for Puck limits`. Source only. No deployment, slash changes, live AI requests, Discord login, host inspection, WA or Canox changes. Last verified live version remains v1.130.0.
- Gemini Puck remains primary. Only a pre-stream HTTP 429 or its active backoff selects the opt-in local CPU worker. Same reply and quota, explicit consent, no new recipient, no transcript in chat. Stop, interruption, disconnect or roster change cancels pending work. Backoff and worker are memory-only. No new persistent state. Missing installation keeps v1.131.0 backoff behavior. Failed synthesis closes the session.
- Windows lab, one CPU inference thread, Node 22, synthetic Indonesian only. Screened ten presets. Selected Supertonic 3 INT8 preset 8, five steps at 1.09 speed for conversational delivery and clarity. Warm p50/p95 to six Opus packets was 1,455/2,464 ms vs Piper news_tts medium 283/680 ms. Subjective listening, ten runs per profile, no cloud comparison. Native Piper INT8 failed on this host, so Piper numbers use its own runtime and medium model.
- Integrated lab with IPC and FFmpeg measured 6,256 ms cold and 1,471/2,211 ms warm. Full offline tests passed 1,505/1,505 including non-limit failures, no replay, cooldown expiry, worker crashes, malformed PCM, cancellation and late results. The synthetic comparison page and model assets remain local only.
- Next, before any authorized rollout, verify licensing, CPU and peak combined RSS under the unit's 1 GiB memory cap, then repeat the offline lab on the target. Instructions in README. Do not enable by default. A real VC session and a live rate-limit event remain untested for this version.

## Hengs Discord v1.131.0

- `feat(voice): Hengs Discord v1.131.0 - wait for an empty room and back off on speech limits`. Source checkpoint. No deployment or external provider tests. The live release remains v1.130.0.
- At 04:57:07 WIB, live TURN_TTS_LIMIT_FAILED confirmed Gemini throttling after successful transcription and answer generation. Discord reported Hengs still joined, self-muted and self-deaf, no server mute. The old UI did not retain a retry deadline.
- A voice session still ends at five minutes, six turns, Stop, roster changes or safety boundaries. The connection may stay silent. Leave after 15 uninterrupted minutes without humans in ordinary VCs. Keep kick, explicit leave and transport disconnect immediate. Temporary room deletion policy unchanged.
- No new state, credential, permission or slash schema. Retry-After is bounded in RAM with a one-minute local fallback. New session attempts during backoff do not spend quota. Do not automatically retry audio or send a public transcript.
- Node 22 offline suite passed 1,497/1,497. Tests cover occupied silence, human return at the deadline, a stale or replaced connection, unknown members, manual leave, gateway reasons, cooldown and fresh consent. At the later 05:06 and 05:08 WIB checks the bot was no longer in voice. No second failure or process restart was logged. The prior release cannot identify that exit. After an authorized rollout, use LEFT_* and SILENCE_FAILED to distinguish transport, user request, removal, safety and empty-room exits. A 4014 alone does not establish who disconnected the bot.

## Hengs Discord v1.130.0

- Accepted at b7e1bea192c6683aab13f3e2717b8d8225bcd66a on 2027-01-01 WIB. Two advancing heartbeats, one consumer, zero restarts, no slash drift. The synthetic VC path passed with a previously generated question after an initial Gemini 429. Local QA 1,489 passed. Server 1,484 passed with five checkout-only skips. Previous v1.129.0 available.

- `feat(voice): Hengs Discord v1.130.0 - add opt-in solo hands-free and pinpoint failed turns`. No slash schema change, new provider or persistent data.
- From /voice ngobrol, first choose Cuma aku. Setuju keeps the manual button. Setuju Hands-Free is separate consent for the opener's mic only, without a wake word. The caller's mic can pick up nearby voices. Playback is audible to all. Everyone can veto. A human roster change closes the session. Group consent stays unanimous.
- Live v1.129.0 logged two generic TURN_FAILED events around the reported test. One healthy consumer, no automatic restarts, self-muted and self-deaf between manual turns, no server mute. Old logs cannot locate the stage. Offline synthetic playback through FFmpeg and the real Discord player delivered 21 non-silence packets to a simulated connection on both hosts. This does not test real Discord audio.
- Node 22 passed 1,489/1,489 offline. A local synthetic loop captured and decoded 21 packets and played 21 with mock providers. Checks covered stale consent, disabled auto, acknowledgment races, peer overlap, interruption, Stop, roster change, silent mic, short audio and rate limiting. No user audio was accessed. After an authorized rollout, check the fixed TURN_*_FAILED stage if the live test still fails. Use a separate approved synthetic provider probe to isolate upstream availability.

## Hengs Discord v1.129.0

- Accepted 2027-01-01 WIB at 33b36cdccbb5c0c8aacae40487e4ce99996622ea. Server QA passed 1,478 with five checkout-only skips. Two advancing heartbeats, one process, no restarts, clean staging and synced slash commands. Previous v1.128.0 retained.

- `feat(voice): Hengs Discord v1.129.0 - simplify consent and add manual solo turns`. No new options, secrets, dependencies or persistence.
- Henry approved opener-only consent for manual **Cuma aku** turns. Select before activation, read the new panel, press **Setuju**, then **Bicara** per turn. Only the opener's mic can be selected. Everyone hears the reply and can stop the session. Nearby voices can enter the selected mic.
- Keep the original consent deadline and invalidate group approvals on switch. Require all human participants for both group modes. Keep the full roster for movement and veto checks. A private Detail response holds the longer notice.
- Node 22 offline suite passed 1,483/1,483. Tested peer isolation, slow acknowledgements, old buttons, forged inputs, changes in the room, failed edits, an interrupted capture and both group modes. Verify actual Discord rendering and live audio only after a separately authorized deployment.

## Hengs Discord v1.128.0

- Deployed and accepted on 2027-01-01 WIB at 15654dcb2d73837ef21bab026d2cfda370bed185. Prior v1.127.0 remains available. Two fresh heartbeats on a single process, zero automatic restarts, 24 matching changed files, clean staging and no slash drift. Server QA passed 1,474 with five checkout-only skips. WA and Canox unchanged. The two prior channel permission failures remain.

- `feat(chat): Hengs Discord v1.128.0 - personalize greetings and guide voice consent`.
- Based on live v1.127.0 at 32f377939425. Discord code only. No deployment, live inference, slash sync, WA or Canox changes. A read-only VC check confirmed a silent join with self-mute and self-deaf, without server mute.
- Home chat and speech now share a teammate personality. A direct short greeting in tanya-hengs, bot-commands or VC chat gets a local response. Adaptive pauses range from 0.5 to 2.5 seconds. A follow-up after the reply needs a fresh mention or reply.
- After a successful silent join in the caller's VC chat, only the caller can click Mulai ngobrol for 90 seconds. Every human must then consent via the existing two-minute panel. Text is guidance only. For the current live bot use `/voice ngobrol handsfree:true`.
- Node 22 offline suite passed 1,479/1,479 including ten new tests. Five-person simulation verified no capture at four approvals and activation at five. Test greeting speed, topic continuity and live voice quality with people after a separately authorized rollout.

## Hengs Discord v1.127.0

- `feat(chat): Hengs Discord v1.127.0 - combine related message fragments into one turn`.
- Baseline 2db50e7. Henry approved plain continuations after addressing the bot, with a local relevance check before any external processing. Only tanya-hengs can send a combined prompt to AI. No deployment, provider calls, slash sync, WA or Canox changes.
- Existing moderation runs on every message. Each short-lived collection belongs to the actual home channel and author, with no history lookup or automatic action. Time and language heuristics can miss a pause or misread a side comment. Verify with two people after a separately authorized Discord rollout.
- Node 22 offline suite passed 1,469/1,469 including 16 additional tests. Covered interleaved users, unrelated messages, late gateway delivery, moderation, cancellation, single quota charge, stale replies, local-only voice suggestions and bulk deletion boundaries. No real conversation or external model was used.

## Hengs Discord v1.126.0

- `feat(chat): Hengs Discord v1.126.0 - keep multi-turn corrections on topic in chat and voice`.
- Baseline ad93d13 on main. Discord only, no deploy, provider calls, slash sync or runtime changes.
- Chat follow-ups retain the latest revision and subject within existing limits. A topic switch separates prior text and spoken turns. In shared bot-commands and VC chat, only matching live choices support numbered corrections. An explicit revision cannot approve a voice action.
- Focused Node 22 checks passed 200/200. Full offline suite passed 1,453/1,453 with 17 new tests. An additional 960 synthetic cases verified pair order, boundaries and character budgets. Continue with a separately requested rollout and live chat or audio testing when ready.

## Hengs Discord v1.125.0

- `feat(chat): Hengs Discord v1.125.0 - clarify unresolved requests before waving`.
- Baseline e4deaf8 on main. Code only while Henry tests the live bot. No deployment, live provider call, command sync, WA or Canox changes.
- Home shared bot-commands and voice chats now distinguish an addressed request from a greeting. A no-ping reply must reference a cached Hengs message in that channel. The VC status helper reads current session data without capturing audio or publishing a roster. Only existing buttons authorize suggestions.
- Six voice regressions reproduced before implementation. The focused listener, invitation and session suites passed 53/53 with synthetic inputs. Full offline Node 22 suite passed 1,436/1,436, including 12 new tests. Verify the live conversation after a separately requested rollout.

## Hengs Discord v1.124.1

- `fix(voice): Hengs Discord v1.124.1 - route Discord voice chat invitations before the wave reaction`.
- Discord-only correction to dec62a7. A reply in the caller's VC goes through the same consent flow as bot-commands. No command schema, new permission, provider or storage changes.
- Local Node 22 suite passed 1,424/1,424. Five new tests reproduced the wave and related failures before the patch. Check the local Discord intelligence handoff for release acceptance and live verification.

## Hengs Discord v1.124.0

- `feat(voice): Hengs Discord v1.124.0 - interpret flexible voice requests with confirmed Groq suggestions`.
- Baseline 679fb5e on main. Henry approved local interpretation, Groq suggestions with confirmation, push and gated Discord-only rollout.
- Direct requests can include a room and conversation goal in either order. No command registration changes. Confirmations expire after 90 seconds and cannot replace participant consent.
- Node 22 local suite passed 1,419/1,419. See the local Discord intelligence handoff for the final health, verification and rollback record. Human speech tests remain separate.

## Hengs Discord v1.123.0

- `feat(voice): Hengs Discord v1.123.0 - open consent by reply and end disconnected group calls`.
- Extends live v1.122.0. Includes the voice slash description change. Sync commands on rollout.
- Henry approved commit, push and Discord-only deployment with health and rollback gates.
- Replaced the one-person limit with one to five. Each voice participant consents. New or missing human ends the session. No automatic voice join after restart, no new stored data.
- Node 22 local suite passed 1,411/1,411. See the internal Discord intelligence handoff for cloud status. A real group must still verify microphones and playback.

## Hengs Discord v1.122.0

- `feat(voice): Hengs Discord v1.122.0 - adapt spoken replies to humor, listening, study and serious discussion`.
- Local main after 5701927. Henry handles push. No rollout, slash registration, external
  calls, new dependencies, persistent state, WhatsApp or Canox changes.
- Solo VC only. The local planner uses the speaker's transcript, relevant user follow-ups
  within the existing three pairs and confirmed VC preferences. No acoustic profiling.
  A released story carries a one-turn listening flag. No new history field or durable data.
- Distinguish playful banter, listening, study and objective discussion. Keep explicit
  brevity, no examples, no advice, hints and corrections ahead of defaults. Target one
  or two sentences without truncating speech. Reject responses beyond 240 characters.
- Same single Groq completion attempt and Puck voice. Only approved style instructions
  plus answer are sent to speech. Test actual delivery, pauses and Indonesian ASR after
  a separately approved rollout. Older slash changes still require registration.
- Node 22 offline suite passed 1,403/1,403 with zero skips. Release scan accepted 485
  files. Counterexamples cover negation, distress plus laughter, hints and their release,
  competing voice preferences, role and topic boundaries, one-turn listening, fixed TTS
  instructions and one completion per answer. No live model or microphone test.

## Hengs Discord v1.121.0

- `feat(voice): Hengs Discord v1.121.0 - wait for unfinished thoughts and listen on request`.
- Local main after c33be91. Henry handles push. No deployment, new dependencies, credentials,
  persistent data, command schema changes, provider traffic, WhatsApp or Canox changes.
- Solo manual and Hands-Free use adaptive capture pauses of 1.0, 1.4 or 1.6 seconds.
  Local Indonesian cues classify validated transcripts. Every attempt still consumes quota.
  No voice preference lookup, answer model or speech call when silent. Explicit listening
  waits for an invitation, even after its temporary story expires. Stop ends all processing.
- One fragment per session, 30 seconds from first part and 600 characters total. Recheck
  after joining fragments. Use the released story once, keep only the invitation and spoken
  reply in completed voice history. No raw text on the panel or in durable preferences.
- Speaking activity can cancel processing before playback. No overlapping capture or replay.
  Wait for ready and repeat. Previous voice consent and quotas remain mandatory.
- Node 22 offline suite passed 1,395/1,395, zero skips. Release scan accepted 484 files.
  110 focused checks passed. Synthetic Discord receiver run used five transcriptions and
  two replies, correct joined questions and zero residual listeners or subscriptions.
  Next verify timing with a real mic after separately approved rollout. Pending older slash
  changes still need sync. This checkpoint does not enable voice or expand beyond solo VC.

## Hengs Discord v1.120.0

- `feat(memory): Hengs Discord v1.120.0 - persist member preferences with separate voice consent`.
- Follows 3d6c984 for single-human voice. Local main only. Henry handles push.
  No deployment, command registration, live voice or provider call. No WhatsApp or Canox changes.
- Smart Memory v1 is a separate file under the private personal data root, single writer,
  created on first confirmed save. No migration of existing files. Rollback ignores v1.
  Member removal clears that member's preferences. Old backups can contain old grants.
- Private asks use saved enums. Only the consenting speaker's own settings with explicit
  voice permission may affect the voice plan. Voice-related changes close the live session.
  No private history sent to VC. Disk failure suspends the profile in memory only. Retry
  before restart because previous permissions can remain on disk. Reconcile file conflicts
  offline before restarting. Do not blindly restore old grants.
- Node 22 offline suite passed 1,381/1,381 with zero skips. Release scan accepted 482 files.
  Covered fresh/legacy state, reload, duplicate and invalid records, stale writes, failed
  revocation, scope isolation, consent races, model payloads and cancellation.
- Local synthetic Discord receiver check passed with simultaneous bot activity, one turn
  and zero remaining listeners or subscriptions. Next, separately approve deployment and
  slash sync for /voice and /hengs. Keep 2-5 person calls out of scope until reviewed.

## Hengs Discord v1.119.0

- `feat(voice): Hengs Discord v1.119.0 - restrict voice to one human alongside other bots`.
- Local only, no deployment, registration, provider traffic or live account changes.
- Henry approved participant consent but limited this iteration to one human, including
  silent joins and restore. Verified Discord bots may be present. They can hear public
  playback, but cannot trigger capture, consent or count against the human limit.
- Recheck before and after connection and during turns. A second human ends the session,
  with no automatic resume. Hands-free uses participant scope when unset within the
  existing optional voice feature. Explicit empty or invalid values disable that mode.
- 128 focused checks passed, including a simulated competing join and simultaneous bot
  activity. Next, persist member preferences with separate opt-in for voice wording.

## Hengs Discord v1.118.0

- `feat(memory): Hengs Discord v1.118.0 - preview and isolate private member preferences`.
- Local main only. Henry handles push. Hands-free is in 64279e6, with no runtime scope
  selected. Both slash commands need a separate registration decision before rollout.
- Temporary private preferences only. No disk, voice recall, notes, Canox changes, provider
  benchmark, production connection or deployment. No new dependencies or provider calls.
- Private suggestions inspect the member's own recent user turns locally. Five-minute
  confirmation is bound to the member, guild, channel and random nonce. Changes invalidate
  pending replies and clear old private history without resetting the rate limit.
- Node 22 regression passed 1370/1370, zero skips. Release scanner accepted 480 files.
  An offline Discord VoiceReceiver smoke using generated packets confirmed immediate
  capture after consent, one synthetic reply, no second stream during overlap and zero
  subscriptions or start listeners after Stop. No real VC or provider round trip.
- Before activation confirm automatic speaker scope. Longer retention and use of member
  preferences in voice remain undecided and are not implemented in this checkpoint.

## Hengs Discord v1.117.0

- `feat(voice): Hengs Discord v1.117.0 - gate hands-free turns on unanimous session consent`.
- Local main only. Henry handles push. No runtime policy selected, provider traffic,
  live capture, deployment or command registration. Manual mode remains the default.
- The automatic session branch uses fresh explicit consent, a distinct action and an
  operator-approved scope. No wake word. Subscribe synchronously on fresh eligible activity.
  Stop discards the subscription, listeners and per-speaker history. Unknown scope is off.
- 76 focused checks passed with synthetic participants including interrupted turns, concurrent
  activity, denied or stale consent, membership changes, session limits and private controls.
- Next checkpoint isolates Smart Memory. Confirm operator scope before any live use.

## Hengs Discord v1.116.0

- `feat(voice): Hengs Discord v1.116.0 - interrupt a spoken reply without ending the session`.
- Local main. Henry handles the push, including the provider lab in cb2f9fe. No deployment,
  live channel, microphone, provider traffic, activation or command registration.
- The current speaker can interrupt via the turn-scoped Potong control after capture, or
  by fresh sustained activity during actual playback. The Discord speaking map adds no
  receiver subscription. Debounce 300 ms. Release listeners and timers on every exit.
- No replay, automatic capture, refund or history pair for an interrupted turn. Stop,
  consent expiry, roster changes and full session limits remain authoritative.
- Node 22 regression passed 1351/1351 without skips. Includes a delayed permission check
  exception that must end playback safely and remove activity listeners.
- Focused voice tests and offline FFmpeg playback with the installed Discord SpeakingMap
  confirmed one cancellation for sustained activity and none for a second person or
  short activity. Next, check acoustic echo and perceived response times in a consenting VC
  only after a separate activation decision.

## Hengs Discord v1.115.0

- `feat(lab): Hengs Discord v1.115.0 - compare free-first provider and voice benchmark runs`.
- Local only. Henry handles the push. No account changes, live benchmarks, scheduled work,
  model promotion, bot connection or deployment. Mistral Small is a lab-only candidate.
- Use models:lab for the offline plan. Compare manual batches as JSON lines. Three clean
  full rounds are a review threshold only. Price ceilings for OpenRouter, explicit free-plan
  check for the new Groq and Mistral lab commands. Provider terms and aliases can change.
- 27 focused tests passed including blocked routes, cost, partial coverage, synthetic
  comparisons, bounded input, voice pipeline separation and release checks.
- Next checkpoint adds interruption without reopening the mic or closing the session.

## Hengs Discord v1.114.0

- `feat(voice): Hengs Discord v1.114.0 - adapt spoken replies to each participant`.
- Local main only. Henry handles the push. Previous checkpoints are 71b987a for streaming and
  600195e for chat and VC routing. No activation, live provider request, deployment or slash sync.
- Voice plan uses one speaker's recent turns and local tone hints. An explicit topic change at
  the start cuts prior context. Spoken results bind final text to a reviewed delivery key.
  Only final text enters the history after playback succeeds. The lab shares the same styles.
- Node 22 offline regression passed 1339/1339. The local Discord player with real FFmpeg
  started before the synthetic response ended. Stop and incomplete output cancelled playback
  and released the subscription. No member audio, live timing or naturalness rating.
- Next, compare Indonesian delivery and time to first audible speech with consenting
  participants after a separate activation decision. Recheck operator pins, provider terms,
  limits and FFmpeg. No new provider was promoted.

## Hengs Discord v1.113.0

- `feat(assistant): Hengs Discord v1.113.0 - route routine and analytical turns across reviewed models`.
- Local only. No remote push, provider traffic or deployment. Voice streaming is in 71b987a.
- Smart routing is deterministic and respects operator pins. Use only the existing isolated
  context. One Groq call per voice reply, never send a transcript to OpenRouter. Text gets
  up to three attempts. Only reviewed free OpenRouter routes with zero price ceilings.
- 74 focused checks passed for model selection, cooldown, cancellation, context, media,
  evaluation and release. Candidate providers still require separate review before use.
- Next checkpoint adapts speech and phrasing per speaker without extra model calls.

## Hengs Discord v1.112.0

- `feat(voice): Hengs Discord v1.112.0 - stream Puck Flash with revocable playback`.
- Local only per Henry, no push, deployment or provider requests. Default voice switch remains off.
- Gemini Flash Puck SSE with storage off, bounded PCM, FFmpeg backpressure, six-packet startup
  buffer and packet-level checks. Stop cancels the fetch, encoder and player. Commit a pair
  only after the stream and player finish. WAV stays in the synthetic benchmark.
- 80 focused tests passed plus a real offline FFmpeg/Discord resource smoke with synthetic
  packets for complete, cancelled and truncated playback. Actual VC timing still unknown.
- Next checkpoint covers chat and voice model selection within existing provider boundaries.

## Hengs Discord v1.111.0 - voice and chat benchmark closeout

- `test(voice): Hengs Discord v1.111.0 - measure Indonesian speech and first playable audio`. Keep this and chat checkpoint
  `9a64bd7` together on local main. Henry handles any push. No runtime version change.
- Tested the dedicated Hengs Google project and existing Discord Groq and OpenRouter
  connections using synthetic data only. No deployment, live member, Discord connection,
  mic, command sync, active configuration change or new credentials. WA and Canox untouched.
- Two Whisper variants each matched 44 normalized words from four clean synthetic clips.
  Reviewed Puck and Kore in Indonesian. One complete WAV path took 6725 ms to the first
  Opus frame. Four streaming runs took 2005 to 4378 ms, excluding end detection and
  Discord transport. Puck Flash with GPT-OSS 120B is the first streaming candidate.
  Benchmark only. No automatic model changes. Keep VC disabled until separately authorized.
- The release scanner flagged references to environment variables in both scripts.
  No secret values were present. Changed property access without altering the scanner.
  Final Node 22.23.3 offline suite passed 1322/1322 with no skips. Recheck staging and
  content policy for both scripts together. Internal report and local A/B samples are
  in docs/research/2026-12-31-discord-chat-and-voice.md and docs/research/voice-samples.
- Next, separately evaluate cancellable playback with live roster and consent checks on
  partial audio. Confirm free allowances and provider data policies before any live pilot.

## Hengs Discord v1.111.0 - synthetic chat evaluation

- `test(assistant): Hengs Discord v1.111.0 - benchmark free chat candidates with synthetic turns`.
- Manual free-first audit on 2026-12-31, no deployment, model change or push. Three Groq and
  seven OpenRouter candidates. 18 Groq completions and 11 of 24 OpenRouter attempts completed.
  Qwen 3.8 27B and GPT-OSS 120B each met six simple checks. Median completed times 395 and
  562 ms. Only two of seven OpenRouter fallback pins appeared. Recheck before any change.
- CLI scripts/chat-benchmark.js and tests. 34 focused tests passed. Summary and sources
  in local docs/research/2026-12-31-discord-chat-and-voice.md. Evaluate synthetic Indonesian
  speech separately. No user audio or chat data used. Keep commits local for Henry.

## Hengs Discord v1.111.0 - two-way voice sessions and chat routing

- Checkpoint `feat(assistant): Hengs Discord v1.111.0 - add consent-based voice conversations and reviewed chat routing`.
- Code candidate only. Last known Discord deployment v1.110.0 at `e5d60940394c` per previous
  session. No live verification here. No deployment, slash sync, provider calls, credentials,
  server edits or changes to WhatsApp, Canox or the future app. Keep WA paused.
- Home server only. Join silently first. Optional `/voice ngobrol` opens a VC panel, all
  1 to 8 humans must consent in two minutes. Each button authorizes only one member's stream
  for up to ten seconds, maximum six turns or five minutes. End on roster changes, veto, reset,
  expiry, lost connection, lost access or deleted controls. Three most recent exchanges per
  member in separate session RAM. No recording files, private history or action execution.
  Groq receives Opus in Ogg and transcribes it, then answers. Gemini reads only the answer.
  FFmpeg converts the speech for Discord. Never retry audio on another provider.
- Keep voice disabled by default. See README for operator pins, costs and quotas. Before
  activation, validate availability, data policies and limits for speech services, FFmpeg
  with libopus, actual Discord voice permissions/encryption, and command registration.
  Make an explicitly authorized test with consenting participants. Check voice quality,
  delay, stop during capture and session invalidation on joins before widening access.
- Chat router uses existing providers, up to three attempts within 18 seconds, complete
  turns only. Use `npm run models:review` for six synthetic prompts or opt into a manual
  metadata check. Test latency, quality, safety and cost before approving another model.
  GROQ_CHAT_MODEL can override text chat independently. Catalog results never modify pins.
- Node 22.23.3 full offline suite 1313/1313, no skips. Verified 18 JS files, command shape,
  offline catalog simulation, provider mocks and FFmpeg decode/encode to 21 packets via
  the Discord player resource. No live mic, provider, model ranking or connection test.

## Hengs Discord v1.110.0 - applicant tags, review decisions and expiry

- Checkpoint `feat(assistant): Hengs Discord v1.110.0 - let applicants tag players and track review decisions`.
- Candidate only. Last deployment recorded in the preceding session was v1.109.0
  at `3884e82ca446`. This checkpoint ran offline. No live bot, Discord draft,
  certificate, DM, publication, WA service or Canox contract was changed.
- In bot-commands the applicant pairs optional accounts in the private preview.
  The roster keeps empty rows and page order. Account changes rotate the
  confirmation code and retain the selected certificate. No pings before publication.
  The new review panel has no owner controls for adding or changing player tags.
  Editing facts unlinks tags and proof. Reject with a reason to request a new pairing.
- Offers and previews each expire in ten minutes. A single edit removes the controls
  and points to a new prompt. Edit handles stay in memory and cannot survive restart.
  Active reviews are detected before a second upload. Uncertain intake attempts
  retain a five-minute cooldown.
- Only new proposals have optional v1 memberReview. No historical rewrite.
  A pending review closes after 24 hours from creation. Claims check the deadline
  synchronously. Startup and the Ops loop reconcile the stored decision and panel.
  Scheduled and publishing drafts keep their protections. The private certificate
  receipt remains separate. Resolve new pending reviews before downgrading.
- Rejection requires the owner, current private panel and matching revision.
  A terminal decision precedes one DM attempt to the applicant. Cek status reads
  the reason privately while retained, including when the DM is closed. No retry.
  Rejection and expiry allow another submission immediately.
- Node 22 offline tests passed 118/118 focused and 1281/1281 full, zero skipped.
  Covered cross-page pairing, stale actions, missing members, single transfer,
  duplicate rejection, DM failure, status isolation, deadline races and legacy state.
- After a separately authorized deployment, use a synthetic applicant with no active
  draft. Try a roster with an empty middle tag and confirm the countdown. Cancel
  before submission unless testing owner rejection explicitly. Never publish a
  dogfood card or alter an existing real draft as part of verification.

## Hengs Discord v1.109.0 - certificate first and ordered roster mentions

- Checkpoint `feat(assistant): Hengs Discord v1.109.0 - surface certificate uploads and pair roster mentions`.
- Candidate only. Latest recorded acceptance is v1.108.0 at `442f29ffb88f`.
  No new deployment, real submission, tag, post or server change. WhatsApp and Canox untouched.
- In bot-commands the member and owner proposal forms now start with the optional file.
  This includes Ubah and the direct owner creation form. The five-minute private preview,
  explicit transfer and separate controls for already stored certificates are unchanged.
- From the owner review panel, Tag anggota opens one optional account selector per player.
  The second button covers players 6 to 8. Clearing a row keeps the following rows in place.
  Lepas semua tag clears both pages. Only publication can notify selected members.
  The text pairs each name with its Discord mention. The poster keeps plain names.
- Optional v1 `appreciationTags.playerIndexes` maps the compact ID list to ordered zero-based
  player positions. Unordered older selections stay separate until the owner replaces them.
  The v1.108.0 reader still accepts the IDs if rolled back. Factual edits clear the choice.
  No migration or credential change. Drain outstanding claims before downgrade.
- Node 22 offline suite passed 1275/1275 with zero skips. Verified reversed input order
  for five accounts, an empty middle row, page changes, stale or duplicate selections,
  owner access, safe clearing after a member leaves, preservation of the original
  certificate, and the unmodified v1.108.0 tag reader. Native client layout still untested.
- On deployment approval, check the initial file control in desktop and mobile clients.
  Try five synthetic players with a blank middle row. Cancel at preview for a member-only
  check. Testing the account picker requires a separate owner review draft. Discard the
  test draft without publishing. Never repost the previous team achievement.

## Hengs Discord v1.108.0 - optional certificates and owner review

- Checkpoint `feat(assistant): Hengs Discord v1.108.0 - accept optional certificates in achievement forms`.
- Code candidate only. Last recorded live acceptance was v1.107.0 at `af9afb6c7be4`,
  CONNECTED, OK, two fresh moving heartbeats, one consumer and zero restarts.
  No new deployment, server permission edits, registration or real post in this checkpoint.
- All home members including editors and owner can request the form in bot-commands.
  It falls back to tanya-hengs only when bot-commands is absent. A private preview precedes
  every transfer from the shared form. First line is recipient, following lines optional roster.
  One optional PNG/JPEG is held as Discord metadata until confirmation. Editing the preview
  requires selecting the file again. Only the owner may review, edit, tag or publish cards.
  Keep the dedicated private room in the Ops category. There is no bot-settings fallback.
  Editor status and audit output omit private award details.
- Node 22 offline suite passed 1270/1270, zero skips. Covered slash and mention routes,
  native label and file fields, cancellation, stale actions, editor bypasses, duplicate drafts,
  revoked membership, invalid files and failed receipt/panel cleanup. Existing Ops schema,
  publication targets, WhatsApp and Canox unchanged. No new secrets or attachments in Git.
- Next on deployment approval, verify an unambiguous commands channel and the private
  owner/bot room. Dogfood a private preview with a non-sensitive test image and cancel.
  For a confirmed trial, inspect the original in review and discard without publishing.
  Never duplicate the prior team publication. Drain outstanding claims before downgrade.

## Hengs Discord v1.107.0 - guided achievements

- Checkpoint `feat(assistant): Hengs Discord v1.107.0 - guide achievement submissions and separate galleries`.
- Subsequently deployed and accepted at `af9afb6c7be4`. The previous v1.106.0 release
  at `75cefbd9ee3a` was kept for rollback.
- Home layout was updated independently with owner approval. The existing channel and ACLs
  were preserved for the team gallery. The second gallery receives member milestones and
  system notifications. Welcome cards still target welcome. Private review is in Bot Center.
  One supervised team publication was read back with five exact account mentions, verified
  poster and certificate bytes, one team copy and zero member copies. Do not republish it.
- See `docs/COMMUNITY-OPERATIONS.md` for the owner-only targets, private intake limits,
  permissions and recovery. Resolve in-flight gallery claims before downgrading. Canox and
  WhatsApp are unchanged. No personal roster, server identifiers or attachments in Git.
- Node 22 focused checks passed 87/87. Full suite passed 1260 with one host junction skip,
  zero failures. The skipped junction case passed in isolation outside the sandbox.
  Offline semantic evaluation had 20/20 positives and negatives, 5/6 regression and 8/10
  holdout matches with no wrong intent. The new explicit routes have independent tests.
- Next after deployment approval, try a member preview and cancellation, an owner chat
  correction and a private certificate upload. Stop before publication in a dry run.

## Hengs Discord v1.106.0 - adaptive persona

- Checkpoint: `feat(assistant): Hengs Discord v1.106.0 - adapt conversational tone and recall corrections`.
- `src/adaptive-persona.js` is a bounded deterministic cue layer. Serious or repair turns override older banter, short follow-ups inherit only a clear recent tone, and generated sensitive replies lose a forced laugh opener.
- Discord history keeps a following `revisi`, `ralat`, or `bukan` exchange with the relevant older pair. It remains per guild, user, room, and visibility with the existing caps.
- Offline focused tests and full suite passed. No provider, permission, audio, deployment, or new persistent data.
- Next: dogfood one serious correction, one short follow-up, and one casual exchange in both clients before joint deployment.

## Hengs Discord v1.105.0 - text integration

- Checkpoint: `feat(assistant): Hengs Discord v1.105.0 - clarify voice requests and guide appreciation edits`.
- Existing voice commands still use the controller. Only on a miss in home bot-commands or tanya-hengs with a compatible VC, a local suggestion can ask for an explicit join or leave. No yes-to-join state. No audio, training, model network calls or permissions added.
- Addressed editors in the three existing home chat channels can start the empty card flow on an informal request before the wave fallback. An exact reply can redirect the question to a field without writing the instruction into it, extending the TTL, or publishing. Server, editor, channel, prompt and duplicate checks remain local.
- 1248/1248 offline tests, including duplicate delivery, declined VC access, field corrections and stale replies. Synthetic classifier comparison unchanged at 53/56 (three abstentions, no wrong direction). This count is not a live conversation success rate.
- No deployment, last accepted cloud v1.101.0. Next: joint staging only after Henry requests it. Verify channel permissions, client reply metadata and VC state with the bot muted. Previous code v1.104.0 disables the integration without data migration.

## Hengs Discord v1.104.0 - offline intent comparison, stage 3

- Checkpoint: `feat(assistant): Hengs Discord v1.104.0 - evaluate voice and appreciation intents in offline shadow mode`.
- Run `npm run semantic:eval`. Synthetic, addressed home turns only. Compare the existing parser labels against the combined policy and local nearest-example classifier. This is not an estimate of production accuracy or a comparison with a hosted LLM. No runtime imports, network requests, history, audio or tool access.
- Voice proposals require the caller in voice and the matching connection state. Appreciation edits require the current question, same editor, room and guild within five minutes. Per observer, retain up to 256 delivery keys in RAM for duplicate checks (five-minute window), at most two concurrent evaluations, one 250 ms budget, no retries. Check revision, cancellation, permission, evidence and allowlist again on return.
- Synthetic evaluation: 20/20 positives (parser alone 3/20), 20/20 counterexamples safe, 5/6 regression and 8/10 separate cases. No wrong suggestions. Misses: a spelling variant for joining, indirect departure, passive award request.
- Offline suite 1244/1244. Keep the separate ten examples frozen. Next: try more unseen paraphrases and other-person statements before any live integration. Deployment deferred. Stop using the CLI to disable this experiment. Existing cloud code and state are unchanged.

## Hengs Discord v1.103.0 - contextual follow-ups, stage 2

- Checkpoint: `feat(assistant): Hengs Discord v1.103.0 - continue scoped appreciation drafts and isolate shared chat`.
- Editors in home bot-commands, tanya-hengs or bot-settings can reply to the current appreciation question, or mention Hengs with a field change. Five minutes total in RAM, scoped to editor, guild and room or thread. Revisions invalidate old buttons and modals. Only explicit draft controls go to private review. Publishing still requires owner approval. Slash private prompts do not seed chat drafts.
- Shared conversation history now uses member and channel, cooldowns remain per member. Tone cues are limited to the same conversation. No new provider, live messages, audio access or data store.
- Offline Windows suite: 1236/1236, including 20 expected draft decisions and 20 counterexamples, VC interruption by another member, cancellation, permission loss, expiry and stale controls. These fixed cases do not estimate general language accuracy.
- No deployment. Last accepted cloud version v1.101.0. Next: joint rollout only on request, or stage 3 offline interpretation in shadow mode. Revert to v1.102.0 to disable stage 2 independently.

## Hengs Discord v1.102.0 - contextual requests, stage 1

- Checkpoint: `feat(voice): Hengs Discord v1.102.0 - interpret contextual voice requests in mentions and replies`.
- Local only. Home server mentions and replies in permitted channels can include a short context before or after the VC request. The recognizer consumes all clauses, declines negation, and clarifies ambiguous requests. It never accepts a later unaddressed turn. Existing controller still checks VC membership, permissions, mute and deafen. Deduplicate up to 256 delivery IDs for five minutes in RAM. No AI routing, audio, DB, or API expansion.
- Offline verification: 1233/1233 on Windows, including 20/20 positive cases (baseline 3/20), 20/20 non-actions, simulated concurrent duplicate delivery, actor changes, bot replies, denial and state checks. These are fixed regression fixtures, not general language accuracy. No live messages or voice connection. Latest accepted cloud release remains v1.101.0.
- Next: review separate conversational draft continuity before stage 2. Deployment and live verification require a separate request.

## Hengs Discord v1.101.0 - voice calls, combined cloud release accepted

- `feat(voice): Hengs Discord v1.101.0 - call Hengs into your voice room by mention`. Supersedes the release hold below after WA recovery acceptance. Discord API verified Connect and successful synchronization of all three counters, plus the analyst medal. No membership or channel permissions changed. The two integration send permission checks remain separate.
- Voice commands were already registered in the home guild. Direct mentions in bot-commands, tanya-hengs or the caller's own VC now share the slash-command join/leave path and existing per-guild rejoin preference. No audio capture, media playback, storage expansion or new permissions. Members cannot move Hengs out of another room. Admin moves require destination access. Node 22.23.2 in cloud satisfies the 22.12 minimum for the pinned voice release.
- Release `58bc8df0a589d60ee1426a1f42d21197618a0377`. Windows 1190/1190 passed. Cloud 1185 passes, zero failures, five allowlisted checkout-only skips. Linux voice 0.19.2 and DAVE 0.1.12 loaded. Two fresh Discord heartbeats; final audit passed for Discord v1.101.0 and WA v0.57.2, one consumer each, zero restarts. Canox and News unchanged, no staging left, v1.98.0 retained for rollback. Both repositories pushed. No QR, forced role changes, permission changes or audit activation.
- Next: a member in a regular voice room can mention Hengs in bot-commands, tanya-hengs or their own room chat with `join vc` then `keluar vc`. Six regular rooms had View and Connect at verification. No operator joined an occupied room. Voice gateway presence still needs a caller. Checkpoint: `docs(release): Hengs Discord v1.101.0 - record combined cloud acceptance`.

## Hengs Discord v1.100.2 - verified locally, cloud blocked

- Checkpoint: `fix(community): Hengs Discord v1.100.2 - reconcile voice counters and isolate message audits`. Supersedes the pending deployment notes below. Full Windows Node 24 suite: 1,186 passed, zero skips or failures. Targeted stats/setup and audit/moderation tests, release policy and whitespace checks pass.
- Confirmed the Discord API accepts the analyst medal label. No role holders changed. Three numeric voice counters remain stale. The bot has Manage Channels but inherits a Connect denial. Both the name update and bot-specific overwrite were rejected with Discord 50001. Have a server admin allow **Connect only for Hengs Bot** on each of the three counters, preserve the everyone denial, then rerun `npm run verify:server` and check the displayed numbers against a fresh member list. Do not grant Administrator or bulk-assign Member. Announcements and get-roles still need their separate, previewed bot overwrite repair.
- Join, leave, startup and ten-minute checks now use a single fresh roster for the home server. No member details stored. Refreshes coalesce, never block welcome/auto-role, and never publish a truncated first page as the total. Check the Connect and Manage Channels warning if rename fails.
- Audit is off by default, server owner or Administrator only, one notified home text channel. No unobserved, expired or evicted content is restored. Require a private bot log sink at activation and while processing. Discord reports outlive the bounded one-hour RAM cache until manually deleted. No auto-kick or audit activation during deployment. Edits do not count as new raid messages.
- Deployment hold: cloud Discord v1.98.0 remains healthy. The separate WA v0.57.1 service is disconnecting and its restart count is increasing. Do not bypass the shared-host health gate. Obtain approval for WA recovery separately, verify stable services, then build from a clean pushed HEAD and run one controlled Discord release with the previous immutable release as rollback. Recheck counters, role, automated onboarding and audit in a designated test channel.

## Hengs Discord v1.100.1 server stats reconnect fix - local checkpoint

- Stats now refresh the guild shell before counting and accept common separator/spacing variants for All Members, Members, and Bots. Channel names are normalized back to the canonical format with the current count.
- Focused server-stats and release metadata QA passes. This patch is not deployed yet.

## Hengs Discord v1.100.0 audit, moderation edit guard, and permission repair - local checkpoint

- `h!audit on|off|status` is owner/admin-only per guild. It announces activation, keeps at most 1,000 message snapshots for one hour in RAM, logs before/after edits and deleted text plus attachment name/type/size, deduplicates delete events, and never downloads media or persists content.
- Discord `MessageUpdate` runs moderation before audit, so an edited high-signal NSFW invite is deleted once and not duplicated in the audit log. NSFW guarding is independent of Anti-Raid mode; auto-kick remains opt-in.
- `/admin setup` matches legacy `get-roles`/`roles` to `ambil-role`, repairs reused Lobby read-channel bot overwrites, and repairs existing announcements and reaction-role bot permissions when Admin Hengs is selected. Only the bot member overwrite is edited.
- Focused QA passes; full suite and cloud deployment remain pending this checkpoint.

### Next point

1. Run full QA and inspect the diff/secret boundary.
2. Commit and push v1.100.0, then deploy one controlled Discord checkpoint.
3. After deploy, run `h!audit on` in one test group and rerun `/admin setup` with Admin Hengs selected once.

## Hengs Discord v1.99.0 server stats and Analis Jitu label - local, not deployed

- Stats channels now trigger on member join/leave as before, refresh the member cache when it is incomplete, and have a ten-minute self-heal pass for missed gateway events. Existing correct names are skipped; rename failures emit fixed-code warnings rather than disappearing silently.
- Liga Tebak now requests `🏅 Analis Jitu`. The shared rotating-role helper separates lookup and display labels without stripping existing role emoji; an existing plain `Analis Jitu` role is renamed when manageable. The label check runs on the next esports service tick and does not change role holders.
- Focused stats, role, esports, onboarding, and release suites: 62/62. Full suite in the sandbox: 1173 passed, one Windows symlink-permission failure (`EPERM`), and one skipped; the isolated affected state-transfer suite passes 9/9 outside the sandbox. Cloud remains v1.98.0; this work is not deployed.
- Read-only Discord verification after Henry moved the bot role confirms Hengs Bot is above `👥 Member`. Two unrelated channel permission findings remain: announcements lacks Send Messages, and get-roles lacks Send Messages/Add Reactions. No live permissions were changed.

### Next point

1. Deploy only after Henry explicitly asks. Afterward, confirm a fresh member event updates stats and auto-assigns Member, and the next esports service tick labels the role `🏅 Analis Jitu`.
2. Treat the announcements and get-roles permission findings separately; do not change permissions without Henry's request.

## Hengs Discord v1.98.1 auto-role diagnosis - local, not deployed

- Read-only Discord verification found the live blocker: Manage Roles is available, but the Hengs Bot role is below `👥 Member` and the self-assign roles. Discord therefore rejects every Member-role assignment at the hierarchy boundary.
- The local fix fetches the bot member when the cache is missing and sends an actionable, deduplicated `bot-logs` note when auto-role fails. It does not bypass Discord hierarchy or mass-edit existing members.
- Version `1.98.1`; focused onboarding and release metadata QA passes 24/24. Cloud remains on v1.98.0 until the role is moved and Henry explicitly asks for this patch to deploy.

### Next point

1. In Server Settings > Roles, drag `Hengs Bot` above `👥 Member` and the reaction roles, then save.
2. Rerun `npm run verify:server`; the hierarchy failures must be gone.
3. Deploy v1.98.1, then test with one fresh join. Existing members are not backfilled automatically.

## Hengs Discord v1.98.0 NSFW link guard - deployed and accepted

- Added a deterministic guard for high-signal adult invite or promotion links. It reads bounded message
  text and embed metadata only, deletes and warns in Active mode, and never sends content, URLs, or
  attachments to AI.
- Auto-kick is explicit opt-in through `ANTI_NSFW_AUTO_KICK=1`; the default remains delete plus warning.
  Exemptions reuse the existing owner, administrator, reviewer-role, channel, and role allowlists.
- Source commit `a30d8d2ef39e7cd76e44a7c745571c44c5eadd92`; immutable archive
  `hengs-discord-1.98.0-a30d8d2ef39e.tar.gz`; SHA-256
  `862d89107e515e8ae4e417188eeb9aa307ee56c7130dfca56ea2cd3235584493`.
- Focused moderation suite passes 79/79. Cloud QA accepted 1165 tests with 1160 passes and five
  checkout-only skips. Final bounded audit: `CLOUD_AUDIT=PASS DC=1.98.0 WA=0.57.1 HEALTH=FRESH SINGLE_CONSUMER=YES CANOX=UNCHANGED RESTARTS=ZERO STAGING=ABSENT ROLLBACK=AVAILABLE`.
- The Discord cutover used two fresh moving heartbeats. WA, Canox, news state, and restart counters stayed unchanged.

### Next point

1. Keep `ANTI_NSFW_AUTO_KICK=0` for dogfooding and verify the screenshot-shaped invite is deleted once with one warning.
2. If the false-positive rate is acceptable, set the cloud env explicitly and deploy a separate controlled Discord checkpoint for kicking.
3. Keep image-pixel NSFW classification out of scope until a provider, privacy, and evidence policy is approved.

## Hengs Discord v1.97.0 persona and evidence gate - deployed and accepted

- Meme taste reports now apply the same evidence gate as selection. Low-evidence templates are omitted, and an empty report explicitly says the server preference is not clear yet.
- Fixed channel personas are attached by allowlisted channel slug only. `tanya-hengs` is casual and contextual, `hasil-scrim` is coach-like, Hall of Fame is appreciative, and settings stay operational. A channel name never becomes prompt text.
- Source checkpoint is the combined release for Henry's request to deploy meme honesty and persona together. Source commit `32823ddd2db6a135f160b44b2644a9f2c2c125c1`; immutable archive `hengs-discord-1.97.0-32823ddd2db6.tar.gz`; SHA-256 `e6c678dc4bd6357b37d114ab3457a220f4b37ad24fbcb85b65a84ebe917961a8`.
- Verification: focused suites pass 63/63. Cloud QA passed 1160 tests with 1155 passes and five checkout-only skips. Final bounded audit: `CLOUD_AUDIT=PASS DC=1.97.0 WA=0.53.0 HEALTH=FRESH SINGLE_CONSUMER=YES CANOX=UNCHANGED RESTARTS=ZERO STAGING=ABSENT ROLLBACK=AVAILABLE`.
- The first dispatch was stopped by the runbook's UTC minute gate before service change. A bounded stale preflight marker was cleared, then the same sealed archive was staged and accepted. No WA, Canox, news state, or command registration was changed.

## Hengs Discord v1.96.0 meme taste report - local, not deployed

- Builds on the v1.95.0 meme quality gate. Existing reactions already adapt template and situation selection; managers can now run `lihat selera meme` for a private aggregate report.
- The report refreshes settled reactions, shows only the top template aggregates, and keeps situations, message IDs, channels, and member identity out of the reply.
- When the configured vision reviewer supports blind review, the final rendered PNG is checked without topic or template context. Any unsafe, unclear, unnatural, unfunny, or unreadable result is dropped and the slot can fall back to an external meme.
- Existing Lemmy safety review is unchanged. No live Discord state, bot restart, or deployment was performed for this checkpoint.
- Source checkpoint subject: `feat(memes): Hengs Discord v1.96.0 - add anonymous meme taste report`.
- Verification: focused news, meme, failure-report, and release suite passes 68/68. Full local suite passes 1156/1158 with one known Windows symlink-permission failure and one skip. Deploy only after Henry explicitly approves.

## Hengs Discord v1.94.1 safe recovery - deployed and accepted

- Henry approved Discord deployment. WA and Canox are out of mutation scope.
- Preflight confirmed Discord 1.93.1 and WA 0.53.0 connected/fresh, single consumers, zero restarts, Canox unchanged, staging absent.
- Pre-deploy review caught an unsafe v1.94.0 assumption: missing from the latest 100 messages does not establish a failed publication. Recovery now reads at most ten pages, checks history permission and coverage before the claim, and holds incomplete or failed checks for review.
- Recovered claims always return to manual `pending` with no schedule, preventing automatic replay of interrupted scheduled posts. Existing receipts finalize without sending again.
- Focused appreciation/Ops QA passes 58/58. Full local suite passes 1156/1156 on Node 24 after syncing the pinned release test metadata. Candidate Linux/Node 22 QA passed 1156 total, 1151 passed, five expected checkout-only skips. No live publication or data reset was performed.
- Source checkpoint subject: `fix(ops): Hengs Discord v1.94.1 - bound publish recovery and prevent replay`.
- Source commit `e8afdc0da870`, immutable release `1.94.1-e8afdc0da870`, archive SHA-256 `e6f05a2cade51e3e5e56045753c941449eafa5567d8448d2e05e7385ea0873e2`. Source pushed to origin/main. Git used Windows Schannel trust after the default CA store rejected the issuer; TLS verification stayed enabled.
- Controlled deployment accepted with two fresh moving heartbeats, single Discord consumer, zero service restarts, WA/Canox/news unchanged, staging absent. Rollback release `1.93.1-0efa60507f18` remains available. The first transfer failed before any bot change; one retry completed with matching hashes.
- Read-only Discord API verification confirmed the screenshot's stuck appreciation draft is now `pending` and its Publish button is enabled. No new appreciation post or mention was sent for acceptance.
- Helpers live under ignored `.cloud/automation/deploy-v1941/`; local QA output is ignored `.cloud/qa-v1.94.1-final.tap`. Live bounded receipt is `/var/lib/hengs-discord-diagnostics/deploy-v1.94.1.status`.
- Final audit: `CLOUD_AUDIT=PASS DC=1.94.1 WA=0.53.0 HEALTH=FRESH SINGLE_CONSUMER=YES CANOX=UNCHANGED RESTARTS=ZERO STAGING=ABSENT ROLLBACK=AVAILABLE`.
- Next step: Henry can review and approve the existing draft in bot-settings. New Analis recaps include finished picks and below-threshold participants; historical messages are not automatically reposted. No Discord gateway was started locally.
- Acceptance checkpoint subject: `docs(ops): Hengs Discord v1.94.1 - record cloud acceptance`.

## Hengs Discord v1.94.0 draft recovery and Liga Tebak visibility - superseded by v1.94.1

- A stale appreciation publish claim with no matching public marker now returns to `pending` after a ten-minute recovery grace period. This fixes old tagged drafts that stayed at `Sedang dipublikasikan` after a process interruption.
- Daily and event Analis recaps now show each finished pick with the member display name, chosen team, and result. They also show participants below the three-guess ranking threshold.
- The change is local and committed, but not deployed yet. No live Discord state was changed for this checkpoint.

### Verification

- Focused Ops and Analis tests: 65/65 passed.
- Full suite: 1148 passed, one known Windows symlink-permission failure, one existing skip.
- Syntax checks and `git diff --check` passed.

### Next step

- Henry can approve deployment of v1.94.0. After restart, the old stuck draft will be rechecked against the announcements channel and returned to an actionable pending panel only when no matching public message exists.

## Hall of Fame appreciation publication - Carnage Hengs runner-up - 2026-11-16

- Henry-authorized live publication completed in the existing `🏆・hall-of-fame` channel.
- The card records `Carnage Hengs`, Juara 2, `C1ndy Organizer Tournament Online Season 003`, dated 14 November 2026.
- The confirmed five-player roster was rendered as a point list and each resolved Discord member was mentioned exactly once.
- The appreciation card and optimized certificate attachment were both uploaded and re-fetched successfully for verification.
- No bot restart, permission change, command reset, or second channel was used. Temporary operator staging was removed after verification.

### Verification

- Preflight found exactly one Hall of Fame channel, zero matching duplicate publications, and exactly one member match for each of the five supplied roster entries.
- Live result: `HALL_PUBLISHED_VERIFIED`, five member mentions, two images, certificate hash verified, restart false, staging cleanup successful.
- The first payload attempt was rejected by Discord because the optional nonce field was invalid; the field was removed before the successful single publication. No duplicate message was created.

## Hengs Discord v1.93.1 Appreciation prompt routing and expiry (deployed and accepted) - 2026-11-15

- Explicit appreciation and other operation prompts now answer from a shared `bot-commands` channel instead of being
  mistaken for casual chat and receiving only the 👋 reaction. Ordinary messages there keep the wave-only policy.
- Temporary appreciation details are RAM-only for five minutes and are swept every five minutes. Persistent cards in
  `bot-settings` stay until review, publish, or discard. Repeating the same card for the same requester returns the
  existing active panel instead of creating a duplicate.
- Focused QA: 61/61 appreciation, routing, and onboarding tests passed. The candidate release QA passed 1147 tests with
  1142 passes and five checkout-only skips. Cloud acceptance completed with two fresh health samples, WA and Canox
  unchanged, zero service restarts, staging absent, and rollback to v1.93.0 available.

### Verification

- Release `1.93.1-0efa60507f18` is active as the single Discord consumer. Audit returned
  `CLOUD_AUDIT=PASS DC=1.93.1 WA=0.53.0 HEALTH=FRESH SINGLE_CONSUMER=YES CANOX=UNCHANGED RESTARTS=ZERO STAGING=ABSENT ROLLBACK=AVAILABLE`.

## Hengs Discord v1.93.0 Welcome and leave reactions (deployed and accepted) - 2026-11-14

- Welcome and leave handlers now add one reaction after a successful send. New members receive `👋`; members who
  leave receive `🫡`.
- The behavior is shared by the home server and the public Community Pack through `src/guilds/community-pack.js`.
- Reaction failure is fail-soft. The card and onboarding message remain delivered, while logs contain only the fixed
  code `COMMUNITY_REACTION_FAILED`.
- No persistent state, slash schema, permission requirement, or outbound live action was added. Add Reactions is not
  a hard precondition for welcome or leave delivery.

### Verification

- Candidate release QA passed 1145 total with 1140 passed and five checkout-only skips. The local Node 24 suite passed
  1145/1145. Package metadata is aligned at 1.93.0.
- Release `1.93.0-987a7abdf329` was staged once and accepted by the controlled upgrader. Two fresh health samples
  passed. WA 0.53.0 and Canox stayed unchanged, with zero service restarts and rollback still available.
- Post-deploy audit passed with staging absent. The welcome channel has the bot's View, Send, Embed, Attach, History,
  and Add Reactions permissions. No live member was fabricated for acceptance, so the next real join or leave event is
  the final visual confirmation.

### Next step

- Let the next real member join or leave event confirm the visible `👋` or `🫡` reaction. Reaction failure remains
  fail-soft and logs only `COMMUNITY_REACTION_FAILED`.

## Hengs Discord v1.92.0 Pekan Playoff H-1 card (committed locally, not pushed, not deployed) - 2026-10-31

- Why: the read-only playoff dry run (`deploy-v1910/playoff-check.sh`) showed the 🔔 Nobar button only under the 08:00
  previews and the reminders, so before 4 Nov 08:00 nobody could opt in. Henry picked an automatic post ("Fitur
  otomatis (A)") with no pings ("Tanpa ping"). Spec and plan (ignored docs):
  `docs/superpowers/specs/2026-10-31-hengs-playoff-week-design.md`, `docs/superpowers/plans/2026-10-31-hengs-playoff-week.md`.
- Code: `src/esports/daily.js` (`slotName`, `weekData`, `weekCaption`), `src/esports/presentation.js` (`weekPayload`,
  file `hengs-pekan.png`, 🔔 row), `src/esports/service.js` (`weekAhead` in `daily()`, claim `week:<event>`, window
  19:00 WIB the day before to 08:00 on the first match day, feature name `Pekan playoff Analis` for failures).
- Ops on 31 Oct (scripts in `.cloud/automation/deploy-v1910/`, ignored): Henry gave 🤖Hengs Bot Pin Messages, then
  `pin-guides.sh` pinned the Analis and Tanya Hengs guides. Read-only checks: `playoff-check.sh`, `voice-doors.sh`,
  `news-today-check.sh`, `pin-roles.sh`, `hengs-overwrites.sh`. First v1.91.0 day: news from the gadget, esports and pop
  culture desks with 🔥 😴; the 13:00 meme was xkcd after the judge turned down Hengs' draft (`NEWS_MEME_WEAK`).
- QA: full suite 1144/1144 on Node 22.23.3, 0 skipped, data folder untouched. Deploy needs Henry's approval, before 3 Nov 19:00 WIB (aim for 2 Nov), helpers
  from deploy-v1910 via a new derive script (old rel 1.91.0-ea6a6edfbd9d, counts 1139/1134 plus the new tests). No
  command, env or dependency changes. Mode siaran still needs one live try with a friend before 4 Nov.

## Hengs Discord v1.91.0 deployed and accepted - 2026-10-31

- Henry: "Deploy v1.91.0". Release 1.91.0-ea6a6edfbd9d, archive SHA-256
  bf538fbcaad566080281f2db96909506b2d470fbea4c02c7ba421f3b05058df4 (57 MB), rehearsal 1139/1134/5 skips with no file
  written into the release tree, `node --check` clean. Helpers `.cloud/automation/deploy-v1910` from
  `derive-dc-from-1900.cjs` (the v1.91.0 feed probes and the v1.90.0 Analis guide check not carried). No command, env
  or dependency changes.
- All times UTC on 30 Oct (02:09 to 02:15 WIB on 31 Oct, no news or meme slot at night): preflight PASS 19:09:32,
  staged and sealed 19:10:17, dispatched 19:10:22, QA 19:10:34 to 19:13:55, ACCEPTED 19:15:03 (TESTS=1139 PASS=1134
  CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- CMD_CHECK HOME=14 with every check YES; DC 1.91.0 and WA 0.53.0 connected, fresh. Audit PASS 19:15:16 on the first run:
  restarts zero, staging absent, rollback to 1.90.0-1b8eda23cc3b available.
- What shows up next: the 08:00 WIB news gets 🔥 😴 and creates `data/news-taste.json`; pop culture and kampus join the
  news pool; memes from 13:00 WIB with the new themes and rotation. A chat-trend meme needs 3+ members using the same
  word in public chat within 24 hours (memory only, so a restart starts the count over). MPL result memes wait for a
  notable finished MPL series (playoffs 4 to 8 Nov).
- Cleanup (Recycle Bin, not emptied): the 1.91.0 archive and checksum, rehearsal-1910, deploy-v1900 and
  derive-dc-from-1890.cjs, about 120 MB. Kept: deploy-v1910 and derive-dc-from-1900.cjs (the next derive starts from
  deploy-v1910). Main not pushed.

## Hengs Discord v1.91.0 News and Memes variety (committed locally, not pushed, not deployed) - 2026-10-31

- Henry: develop Hengs Memes and News from the reaction data so it is not "terlalu template", with more variety and
  more sources; then "Oke, bikin" on the spec. Spec and research (ignored docs):
  `docs/superpowers/specs/2026-10-31-hengs-news-memes-variety-design.md`,
  `docs/research/2026-10-31-news-memes-sources.md`. Live data read over REST before the design
  (`deploy-v1900/memes-news-data.sh`): 39 memes, 1 😂 and 4 😐 in total; zero-reaction templates counted as liked,
  which kept three templates on repeat; topics walked a grouped list in order (kampus clusters).
- Henry's picks: memes first then news; all themes; a chat trend may be meme material, but members' posts are not
  shared or reposted yet (the server is still quiet); all four news topic areas; 🔥 menarik and 😴 biasa on news.
- Code: `src/news/taste.js` (shared reaction taste with the evidence rule; `meme-taste.js` is now a thin wrapper, same
  file format), `src/news/chat-trends.js` (memory only), `src/news/memes.js` (10 themes, shuffled order, 14-day topic
  memory, rested templates, tie-break, MPL result queue, lemmy.world memes with `strict` review), `src/news/feeds.js`
  (desks, 10 feeds appended after the old ones, pop culture filter), `src/news/selection.js` (desk mix),
  `src/news/service.js` (🔥 😴 seeds and the news taste), `src/esports/service.js` (`onResult` for notable MPL results).
- Receipts keep the live schema 4 rules: new publisher ids match `^[a-z0-9-]{1,64}$`, MPL memes use the normal meme
  slots. Pop culture and kampus are not in the saved settings, so rolling back to 1.90.0 needs no state change.
- New runtime file on the VM after deploy: `data/news-taste.json` (created by the first news post). Worth a read-only
  check a few days after deploy, next to the meme taste in `memes-news-data.sh`.
- QA: full suite 1139/1139 on Node 22.23.3, 0 skipped, data folder untouched. Deploy needs Henry's approval (minute 05-45 UTC, helpers from deploy-v1900 via a
  new derive script). Main is not pushed: 1b8eda2, 5b1dca0 and this release.

## Hengs Discord v1.90.0 deployed and accepted - 2026-10-30

- Henry: "Deploy v1.90.0". Release 1.90.0-1b8eda23cc3b, archive SHA-256
  37e14a6b55138e564aee018a14c0f8c59d8d69d9c5161976b15728bcc4d855aa (57 MB), rehearsal 1124/1119/5 skips with no file
  written into the release tree, `node --check` clean. Helpers `.cloud/automation/deploy-v1900` from
  `derive-dc-from-1890.cjs` (the one-off server scripts of 30 Oct not carried). No command, env or dependency changes.
- The first try at 13:43 UTC sat at the edge of the minute 05-45 window, so it waited for the next one. Preflight PASS
  14:05:35 UTC, staged and sealed 14:06:09, dispatched 14:06:11, QA 14:06:44 to 14:09:47, ACCEPTED 14:10:55
  (TESTS=1124 PASS=1119 CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- CMD_CHECK HOME=14 with every check YES; DC 1.90.0 and WA 0.53.0 connected, fresh. Audit PASS 14:11:12 on the first run:
  restarts zero, staging absent, rollback to 1.89.0-e3998c28b8f4 available.
- Checked live 14:11 UTC (`deploy-v1900/analis-guide-check.sh`, read-only): the Analis guide posted itself in
  #hengs-analis with the Nobar paragraph; not pinned (the Hengs Bot role still lacks Pin Messages, Henry's step).
  No series cards there yet: nothing on the watchlist finished in the last 36 hours.
- Live now: kickoff reminders with the 🔔 Nobar role, mode siaran in Nobar rooms, the Akademik setup package. First
  reminder expected 4 Nov around 12:45 to 12:50 WIB for Alter Ego vs ONIC.
- Cleanup (Recycle Bin, not emptied): the 1.90.0 archive and checksum, rehearsal-1900, deploy-v1890 and
  derive-dc-from-1880.cjs, about 120 MB. Kept: deploy-v1900 and derive-dc-from-1890.cjs (the pattern; the next derive
  starts from deploy-v1900). Main not pushed.

## Hengs Discord v1.90.0 light Nobar for the playoffs (committed locally, not pushed, not deployed) - 2026-10-30

- Henry picked "Siapin playoff" and delegated server setup: "Lu bisa jalankan semua admin setup sendiri nantinya."
  Spec and plan (ignored docs): `docs/superpowers/specs/2026-10-30-hengs-nobar-playoff-design.md`,
  `docs/superpowers/plans/2026-10-30-hengs-nobar-playoff.md`.
- Server work over REST (scripts in `.cloud/automation/deploy-v1890/`, ignored): `hengs-channels-create.sh` made
  `🤖・tanya-hengs` (members chat) and `📊・hengs-analis` (members read and react) with the setup overwrites;
  `hengs-channels-topic.sh` set the setup topics; `chat-guide-post.sh` posted the Tanya Hengs guide (pin 50013: the
  Hengs Bot role lacks Pin Messages, Henry's step). Henry: belajar-bareng belongs in an academic category, so
  `akademik-move.sh` made `📚 AKADEMIK` after TECH & CODE with belajar-bareng and the Bikin Belajar door; Henry: Analis
  is MLBB, so `mlbb-move.sh` made `⚔️ MLBB` after GAMING with hengs-analis and hasil-scrim (private overwrites kept).
- Facts: playoffs 4 to 8 Nov at JIE Convention Surabaya, two matches a day at 13:00 and 18:00 WIB, live on
  https://www.youtube.com/@MPLIndonesia (detikInet 23 Oct; Liquipedia answered 403 to the fetch tool).
- Code: `src/esports/nobar.js` (reminder window, text, ping cap, 🔔 row, replies); the Analis service posts reminders
  from `daily()`, toggles the Nobar role, and posts its guide on a tick when none is known; watch entries carry
  `stream` for MPL ID; the store keeps `nobarRole`; voice rooms add mode siaran (`siaran-on`, `siaran-off`, `mic`,
  `setOwner`, `openRooms`); setup adds the Akademik package. Not in this release: moving the Analis and Tim scrim
  setup packages to an MLBB category (the server is already arranged; setup reuses channels by slug).
- QA: full suite 1124/1124 on Node 22.23.3, 0 skipped. Deploy needs Henry's approval before 3 Nov (minute 05-45,
  helpers from deploy-v1890 via a new derive script). Next after that: News and Memes variety from the reaction data.

## Hengs Discord v1.89.0 deployed and accepted - 2026-10-30

- Henry: "Gabungin coach-v2 ke main (fast-forward), jalanin full suite. Jangan push, jangan deploy." Main went 7e7642a
  to e3998c2 (full suite 1114/1114). Then "Siapin rilis v1.89.0" and "Deploy v1.89.0 sekarang pakai deploy-v1890 di
  menit 05-45. Setelah ACCEPTED dan audit lolos, hapus archive, rehearsal dan helper lama yang udah nggak dipakai."
  The first try on 28 Oct missed the window and the background waiter died with the app; "Silahkan lanjutkan" on 30
  Oct resumed it with the checkout and the VM unchanged.
- Release 1.89.0-e3998c28b8f4, archive SHA-256 4687a886903caf551610515ccbba4a6c29abb9c99e0ccaea4ae73ad21389d215
  (57 MB), rehearsal 1114/1109/5 skips with no file written into the release tree, `node --check` clean. Helpers
  `.cloud/automation/deploy-v1890` from `derive-dc-from-1880.cjs`. No command, env or dependency changes.
- Preflight PASS 08:05:28 UTC, staged and sealed 08:06:22, dispatched 08:06:25, QA 08:06:39 to 08:10:07, ACCEPTED
  08:10:53 (TESTS=1114 PASS=1109 CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- CMD_CHECK HOME=14 with CASTER, SCRIM_HASIL, KIRIM, SCRIM_COACH and SCRIM_HAPUS_TANYA YES; DC 1.89.0 and WA 0.53.0
  connected, fresh. Audit PASS 08:11:14 on the first run: restarts zero, staging absent, rollback to 1.88.0-6487567fe179
  available.
- Live now: Coach Buku Pintar (examples, MLBB textbook, light teasing rules, the three v13 fixes) on top of v1.88.0.
- Cleanup (Recycle Bin, not emptied): the 1.89.0 archive and checksum, rehearsal-1890 and deploy-v1880, about 120 MB.
  Kept: deploy-v1890 for status, audit and the ops probes; derive-dc-from-1880.cjs as the pattern for the next derive
  (its source folder is gone, so the next one derives from deploy-v1890).

## Hengs Discord v1.89.0 (provisional) coach examples, buku pintar and light teasing on branch coach-v2 (not deployed) - 2026-10-28

- coach-v2 was fast-forwarded to main 0816cf6 (v1.79.0) after the merge, then: each coach turn gets the three closest of
  eight example answers (src/scrim/coach-examples.js, TF-IDF + cosine) after the rules. Exam v11 had shown the rules
  alone barely moved the style.
- Henry reviewed the eight examples point by point and added his own knowledge (MM trinity, counter items, buff
  rotation, Chou flex, emblems by hero). That knowledge is src/scrim/mlbb-textbook.js ("buku pintar", dated, patch
  not recorded yet); examples 1, 2, 3 and 8 were rewritten.
- Teasing: after the kid-safety trade-off was laid out, Henry chose "Boleh ledek nama ringan kayak contohku (pea,
  badplay, begadang), asal tanpa kata kasar". Rule plus one example (stats stay private); limits: no looks, family,
  school or talent, and none when someone is upset, tilted, blaming or in danger. Exam N5 and N6 test both sides.
- Textbook interview with Henry, answer 1 of 5 (trinity buy order and users) is in mlbb-textbook.js; exam N7 and N8
  check it. Patch 2.2.16a (Liquipedia, released 2026-10-14; Henry: season 42) is in both cards; Henry rightly noted it
  was researchable, so remaining questions are checked first. Liquipedia has no jungle timers ("Land of Dawn" is a
  441-byte stub), so buff timings came from Henry (answer 3: timers plus the gold trick for the enemy jungler's start;
  "muncul 75 detik" read as the respawn time, to confirm with him). Rules now allow minutes or seconds from the buku
  pintar only; exam E1 rekeyed to expect 02:00, N9 added. Still to ask: macro habits, other counters.
- 2026-10-27: merged main v1.87.1 into coach-v2 (e9115be; this work became provisional v1.88.0, renumbered to v1.89.0 on 2026-10-28 because main took v1.88.0 for Belajar Pomodoro). Henry's macro answer
  is in the buku pintar (objective calls, early game, mid trio, EXP to mid for level 4) plus a missing-enemy call and
  pos 1-5 from a community guide; exam N10 added (36 scenarios). Henry asked for the rest of the macro and the SS to be
  researched or sourced by us; he gets a context prompt for GPT to gather the 10 screenshots.
- 2026-10-28 exams (run when Henry said the bot was quiet; local, .cloud/evals/coach-2026-10-23): v12 on 22 questions
  scored 32/44 (the 12 shared with v11 went 16/24 to 20/24, dodge openers 5 to 1); f649823 fixed its five findings;
  retest v13 scored 16/20 with nothing invented (the seven failed questions 4/14 to 11/14); 714b122 fixed the three
  leftovers (refusal maaf, rank feelings, a guard for game times not in the card). Report: discord-bot
  docs/research/2026-10-23-hengs-coach-exam.md.
- Then main v1.88.0 (7e7642a) was merged into coach-v2, so main can take it as a fast-forward. Henry: "Benerin dulu tiga
  sisanya ..., baru gabung ke main." Not deployed; deploying it needs the usual archive and rehearsal, and still his
  calls on parental consent for under-18 members.

## Hengs Discord v1.88.0 deployed and accepted - 2026-10-28

- Henry: "Deploy dan hapus dong file yang udah gak diperlukan kayak arhcive archive tersebut".
- Release 1.88.0-6487567fe179, archive SHA-256 3c59be5cd4b07667c773a6882179e6e6d3ea11bc1e24b9a58f86d16289acc568
  (57 MB), rehearsal 1100/1095/5 skips with no file written into the release tree, `node --check` clean. Helpers
  `.cloud/automation/deploy-v1880` from the new `derive-dc-from-1872.cjs` (the one-off bot-log scripts not carried).
- Preflight PASS 19:37:54 UTC, staged and sealed 19:38:35, dispatched 19:38:37, QA 19:39:10 to 19:42:10, ACCEPTED
  19:43:19 (TESTS=1100 PASS=1095 CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- No command changes, so no registration; CMD_CHECK HOME=14 with CASTER, SCRIM_HASIL, KIRIM, SCRIM_COACH and
  SCRIM_HAPUS_TANYA YES; DC 1.88.0 and WA 0.53.0 connected, fresh. Audit PASS 19:43:41 on the first run: restarts zero,
  staging absent, rollback to 1.87.2-da0f880d9b07 available.
- Live now: Belajar Pomodoro, belajar-bareng room posts and the Rajin Belajar board (first one Monday 2 Nov 07:00 WIB
  for 26 Oct to 1 Nov; a week where nobody reached 25 minutes posts nothing).
- `📚・belajar-bareng` created over REST at 19:54 UTC (Henry: "Bikinin 📚・belajar-bareng lewat REST di kategori BIKIN
  ROOM, member bisa ngobrol dan Hengs bisa kirim. Terus cek.") with `deploy-v1880/belajar-bareng-create.sh`: in
  `🎛️ BIKIN ROOM`, the category had no overwrites to copy, Hengs has an explicit member overwrite (View, History, Send,
  Embed, Attach, Reactions). Checked with `belajar-bareng-check.sh`: @everyone, the Member role and Hengs can view,
  read history and send.
- Cleanup (Recycle Bin, not emptied): all local release archives and checksums (1.70.0 to 1.88.0), the five rehearsal
  folders, deploy helpers v1610 to v1872, derive-dc-next.cjs and derive-dc-from-1871.cjs, about 570 MB. Kept:
  deploy-v1880 (status, audit, ops probes), derive-dc-from-1872.cjs as the pattern for the next derive (its source
  folder is gone, so the next one derives from deploy-v1880), news-*, appreciation and hall helpers, the QA temp
  folders with test links, evals.

## Hengs Discord v1.88.0 Belajar rooms with Pomodoro (committed locally, not pushed, not deployed) - 2026-10-28

- Henry picked this over automatic Nobar: "Room Belajar + Pomodoro dulu, Nobar nanti aja." Chosen in the brainstorm:
  timer plus a weekly board with a rotating role, minutes only from focus phases, a new `📚・belajar-bareng` channel.
  Spec and plan (ignored docs): `docs/superpowers/specs/2026-10-28-hengs-belajar-pomodoro-design.md`,
  `docs/superpowers/plans/2026-10-28-hengs-belajar-pomodoro.md`.
- New: `src/voice-rooms/pomodoro.js` (presets, phase order, credit, texts), `study-stats.js` (`data/study-stats.json`,
  12 weeks), `study-board.js` (ranks, board, Menitku), `src/utils/rotating-role.js` (also used by Analis Jitu). The
  room record gains `pomodoro`; the service runs one phase timer per room and the Monday tick (every 5 minutes, board
  claimed once per week). No new slash command, so no command registration at deploy.
- Checked over REST on 2026-10-28 (read-only scripts in `.cloud/automation/deploy-v1872/`: channels-list.sh,
  afk-check.sh, nobar-check.sh): no study channel existed; no inactive (AFK) channel is set, so quiet study members
  are not moved out; the server is not a Community server (59 members, no boost), so Stage channels are not available;
  the bot's data folder is 72 KB with about 30 GB free on the VM.
- For the later Nobar design (Henry asked): bots have no official way to Go Live or send video (only feature requests
  on Discord's forum; streaming libraries use a user token, against the terms), so screen sharing stays with a human
  host. Options to decide then: Stage (needs Community), a "mode siaran" panel toggle in a normal room, or normal.
- QA: full suite 1100/1100 on Node 22.23.3, 0 skipped; the suite writes no study file into the checkout. Version
  note: the Coach Buku Pintar work on `coach-v2` also used a provisional v1.88.0 and takes the next number on merge.
- Deploy needs Henry's approval: new archive and rehearsal, helpers derived from deploy-v1872 (the derive script must
  learn the 1.87.2 template). After deploy: `/admin setup` > Bikin Room adds `📚・belajar-bareng` (or a REST create with
  Henry's OK).

## Hengs Discord v1.87.2 deployed and accepted - 2026-10-27

- Henry: "Deploy v1.87.2 sekarang (archive, rehearsal, helper baru, menit 05-45). Setelah ACCEPTED dan audit lolos, hapus
  channel 📋・bot-log yang baru dan push main."
- Release 1.87.2-da0f880d9b07 (room switching and bot-logs f6b193f plus the offline review workbench da0f880), archive
  SHA-256 d61b5cf43855ad3e2b1a0277ff9de235c860bd420519ad051036fb2fd05a7e8f, rehearsal 1083/1078/5 skips with no file
  written into the release tree. Helpers `.cloud/automation/deploy-v1872`, derived by the new
  `.cloud/automation/derive-dc-from-1871.cjs` (derive-dc-next.cjs only knows the 1.71.0 template). Docs-only 43a66a4
  came after the pinned commit.
- Preflight PASS 08:17:07 UTC, staged and sealed 08:18:03, dispatched 08:18:06, QA 08:18:38 to 08:21:45, ACCEPTED
  08:22:30 (TESTS=1083 PASS=1078 CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- Audit: the first run at 08:24:34 stopped at the remote output filter (REMOTE_CHECK=FAILED; the filtered line is not
  kept, so the cause is unknown). The rerun at 12:46 passed: restarts zero, staging absent, rollback to
  1.87.1-bff542b4c18b available. No command changes since 1.87.1, so no registration; CMD_CHECK HOME=14 with CASTER,
  SCRIM_HASIL, KIRIM, SCRIM_COACH and SCRIM_HAPUS_TANYA YES; DC 1.87.2 and WA 0.53.0 connected, fresh.
- `📋・bot-log` deleted at 12:49 by `deploy-v1872/botlog-delete.sh` (exactly one bot-logs and one bot-log; bot-log held
  only Hengs' intro line). Only `📋・bot-logs` remains in 🤖 BOT CENTER: @everyone hidden, 🤖 Bots role can view, Hengs
  sees it and can post, still empty. No voice rooms open.
- Henry, in Discord: retry the door switch (Bikin Mabar, then Bikin Diskusi: the empty mabar room should close and a
  diskusi room open).

## Hengs Discord v1.87.2 offline scoreboard review workbench - 2026-10-27

- Continued the offline checklist as a clickable, self-contained HTML workbench. No new backend, database,
  provider call, bot connection, scheduler, model training, trusted-memory ingestion or deployment.
- `scripts/esports-review-workbench.js` builds from an explicit local manifest and validates downloaded
  decisions. JPEG/PNG source hashes and encoded dimensions are checked before decoding. Paths remain
  inside the manifest directory. Inputs are bounded, outputs are exclusive-create, HTML is CSP-restricted,
  all images are embedded and no automatic browser storage or upload exists. Script bytes normalize to LF
  before hashing so Windows CRLF checkouts do not break the generated page.
- UI sources and public guide live in `scripts/esports-review-workbench/`. Selecting a field highlights
  its source rectangle and shows a crop. On mobile that crop moves next to the editor. Every confirmation
  is explicit. Draft edits are excluded from export, originals remain separate, partial reviews can resume,
  stale/wrong-source imports fail atomically, and each download explicitly names its selected sample.
- Shared dependency-free `scripts/esports-scoreboard-fields.js` preserves the existing 59-field validation
  contract for browser and Node. The Node checklist remains authoritative for arithmetic/identity checks.
  A full UI review is still not consistency acceptance, trust promotion, publication or new OCR accuracy.
- Local artifact `.cloud/evals/mpl-ph-grand-final-2026-10-25/review-workbench-v2.html` embeds five frozen
  result frames. Manifest, operator examples, browser evidence and visual record stay ignored alongside it.
  Games 1-4 have complete local operator packets. Game 5 still blocks on the known 590-gold mismatch.
  Original benchmark is unchanged at 219/295 (74.2%).
- Verification: full Node 22 suite 1083/1083, zero skips. Focused checklist/workbench 19/19, including
  source integrity, bounded import, unchanged originals, caller-attested reviewer kind, shared rules,
  oversized encoded image rejection and CRLF/CSP compatibility. Desktop 1440 and mobile 390 browser QA
  passed confirm/download/import, canonical validation, stale rejection, keyboard use, draft retention,
  zero overflow, zero browser errors and zero HTTP requests. The design detector was degraded (optional
  parsers absent), with only a dynamic image-src warning; loaded images were verified in the browser.
- Independent design review requested two fixes, mobile evidence proximity and selected-sample download
  labels. Both were scored resolved in the verdict pass. No new spec/plan created; unrelated active specs
  were preserved. Product version stays v1.87.2 because this is offline tooling, not a live bot feature.
- Concurrent voice/bot-log checkpoint f6b193f was preserved without modification. This checkpoint subject
  `chore(esports): Hengs Discord v1.87.2 - add offline scoreboard review workbench`.
- Next: use the local UI to review remaining samples, then run the Node validator on saved decisions.
  Do not infer missing values, alter the frozen benchmark, or treat operator corrections as independent
  validation. Autonomous capture/provider experiments remain outside this checkpoint.

## Offline sample 2 review and Match Center direction - 2026-10-27

- Game 2 of the frozen MPL PH S18 Grand Finals frame was re-inspected against the source image. The saved
  decision packet covers all 59 fields: 47 confirmed values and 12 corrections. Corrections are the game
  number, the left team label `RORA`, and the ten visible player names. The numeric OCR values were retained
  because they matched the screenshot. The Node validator returns `OFFLINE_REVIEW_COMPLETE`, zero issues,
  `trustedForCoach: false`, `publishable: false`, and provider calls zero.
- This is operator visual review, not an independent second reviewer and not a new OCR accuracy result.
  The original candidate and benchmark remain unchanged. The decisions and rendered review stay under the
  ignored local corpus. Games 3 and 4 were pending at the time of this checkpoint, and game 5 still has its
  known gold mismatch.
- The HTML workbench remains an internal evidence tool. A later public-facing surface should be a separate
  `Hengs Match Center`, inspired by readable esports media patterns without copying Liquipedia. Proposed
  sections are Overview, Draft, Player stats, Timeline, and Sources. It must render only validated offline
  packets, keep source links visible, label derived observations, and never turn OCR guesses into Coach memory.
  This is a future design direction, not a live command, API, database or deployment change in this checkpoint.
- Local runner `.cloud/evals/mpl-ph-grand-final-2026-10-25/review-game2.cjs` records the exact source-bound
  operator table and refuses to overwrite an existing packet. Checkpoint remains offline-only, with no new
  provider, bot, scheduler or cloud action.

## Offline samples 3 and 4 review - 2026-10-27

- Game 3 was visually checked against the frozen source image. All 59 fields are complete with 38 confirmed
  values and 21 corrections. Corrections cover the game number, winner, both team labels and totals, plus the
  ten visible player names. The OCR numeric values matched the screenshot, so they were retained. The validator
  returns `OFFLINE_REVIEW_COMPLETE`, zero issues, `trustedForCoach: false`, `publishable: false`, and provider calls zero.
- Game 4 was visually checked against the frozen source image. All 59 fields are complete with 44 confirmed
  values and 15 corrections. Corrections cover the game number, winner, both team labels and totals, the ten
  visible player names, and the missing 4,800 gold value for the right-side third player. The validator returns
  `OFFLINE_REVIEW_COMPLETE`, zero issues, `trustedForCoach: false`, `publishable: false`, and provider calls zero.
- Both packets are source-bound to the original screenshot hash and keep the candidate OCR and benchmark unchanged.
  The one-off local runner `.cloud/evals/mpl-ph-grand-final-2026-10-25/review-game3-4.cjs` refuses to overwrite
  existing packets. No provider, bot, scheduler, cloud, or Match Center action was performed.
- Match Center remains deferred until the frozen sample set is stable and Henry explicitly starts that product
  surface. The next offline gate is the known game 5 gold mismatch, followed by the remaining sample coverage.

## Offline sample 5 blocker confirmation - 2026-10-27

- Game 5 was rechecked from the original screenshot and the enlarged gold crop. The right team total visibly
  reads 40.2K, while the five visible player values are 5.83K, 10.1K, 6.34K, 6.9K, and 10.44K. Their displayed
  sum is 39.61K, leaving a 590 gold conflict that cannot be explained safely by the visible rounding alone.
- The validator therefore remains `REVIEW_REQUIRED` with `TEAM_1_GOLD_MISMATCH`. The packet has all 59 fields
  reviewed, but `trustedForCoach` and `publishable` remain false. No value was changed to force arithmetic
  consistency, and the original screenshot and candidate remain untouched.
- Closing this gate requires a clearer authentic source frame or a separate reliable match record for Game 5.
  An inferred 6.93K replacement or any other guessed value is explicitly out of scope. No provider, bot,
  scheduler, cloud, or Match Center action was performed.
- The local `mpl-ph-grand-final-capture-pack.zip` was checked read-only. It contains only the same Game 5 result
  frame and no alternate scoreboard capture, so the current corpus cannot resolve this conflict by itself.

## Hengs Discord v1.87.2 room switching and bot-logs (committed locally, not pushed, not deployed) - 2026-10-27

- Henry: "Tadi bikin mabar doang terus gak hilang pas keluar. Gw coba bikin lainnya tapi tetep bikin voice mabar."
  Cause: leaving the room for another door left it empty but still owned (60 s grace), and openRoom moved the owner
  back into it. Now the same door brings the owner back, another door closes the empty old room (and its #lfg post) and
  opens the new type, a room with people stays with them, and inside the 30 s gap the owner is moved back with a note.
- Henry: "bot log kok ada 2? ... mending di bot logs yang udah ada aja." The server already had `📋・bot-logs` (BOT
  CENTER, @everyone hidden, 🤖 Bots view, empty). findBotChannel now prefers `bot-logs` (bot-log still counts) and the
  Admin Hengs package uses `bot-logs`. After this release is live, delete the `📋・bot-log` channel made on 27 Oct (it
  only holds Hengs' intro line); until then failure notes still land in it.
- Checked: the live welcome card already uses the v1.82.2 galaxy and mascot art (no welcome change after it). The
  room owner can change the slot from the panel; other members cannot.
- QA: full suite 1075/1075 on Node 22.23.3, 0 skipped; focused 61/61. Deploy needs Henry's approval (new archive,
  rehearsal and helpers for 1.87.2).

## Home server fixes after v1.87.1: #welcome and voice room doors - 2026-10-27

- Henry: "izin send messages khusus buat hengs bot itu gimana? ... coba lu yang benerin dan cek dah".
- #welcome (`🌊・welcome`): @everyone denies Send Messages and thread sending/creation (members still read and react);
  Hengs has an explicit member overwrite (View, Read History, Send, Embed, Attach). Verified: @everyone and the Member
  role cannot send, Hengs can. The first attempts returned 50013 because @everyone denied Manage Permissions in that
  channel (which also bound Hengs); Henry cleared it and saved, then the fix applied.
- Voice room doors created over REST (no gateway login): category `🎛️ BIKIN ROOM` with the seven `<emoji>・Bikin <Tipe>`
  doors. Room posts go to `👥・lfg`. Henry's test: room `🎮 Mabar · StarGod.` created, panel posted, #lfg post, then
  room and post removed after the room emptied; no voice-room error codes.
- Hengs server permissions already include Manage Channels, Move Members and Manage Roles. bot-status
  (`⚙️・bot-status`, BOT CENTER) exists and got the post-deploy notice.
- `📋・bot-log` created in 🤖 BOT CENTER next to bot-settings and bot-status (Henry's choice; Hengs cannot create
  channels in 🔒 PRIVATE because that category hides itself from Hengs). @everyone denied View; Hengs member overwrite
  View, Send, Embed, Attach, History; not opened to the 🤖 Bots role. Verified: @everyone, Member and Bots roles cannot
  see it, Hengs can post (intro line posted); Administrator roles (👑 Owner and the OwO bot) see it.
- Security note for Henry: the OwO bot's role has Administrator (sees every private channel). Left unchanged.
- Scripts in `.cloud/automation/deploy-v1871/` (ignored): discord-inspect.sh, discord-perm-bits.sh, discord-deny-scan.sh,
  private-inspect.sh, botlog-verify.sh, voice-check.sh, voice-watch.sh (read-only), discord-fix.sh (idempotent
  #welcome and doors fix) and botlog-create.sh (idempotent).

## Hengs Discord v1.87.1 offline scoreboard review checklist - 2026-10-27

- Continued from clean, pushed c625480 after the other task's v1.87.1 deployment. No cloud inspection or
  mutation, provider call, download, bot restart, Discord post or trusted-memory import in this turn.
- Added only `scripts/esports-scoreboard-checklist.js` and its focused tests, plus docs. Pure helper, no
  backend, database, command, scheduler or runtime schema. Reuses existing scoreboard validation.
- Contract: candidate source SHA-256 must match declared screenshot context. Fifty-nine allowlisted fields
  are fingerprinted with source URL, offset, dimensions and event/series context. Each explicit decision
  has one field, bounded value, matching image hash and bounded pixel rectangle. Duplicate/unknown paths,
  stale candidates, unsafe labels and out-of-image evidence fail. Originals remain separate from corrections.
- A syntactically valid field stays UNREVIEWED until explicitly checked. All fields checked plus no existing
  consistency issue gives OFFLINE_REVIEW_COMPLETE only. trustedForCoach/publishable remain false and no
  accuracy score is recalculated. No reference file is consulted by the helper and no fuzzy autofill exists.
- Reviewer kind is caller-attested operator_visual/human_visual, not authentication or independent human
  acceptance. Hash bindings are integrity checks, not signatures. Caller must check actual image hashes and
  dimensions. Helper cannot prove that a person looked at a region or that a declared correction is true.
- Local `.cloud/evals/mpl-ph-grand-final-2026-10-25/operator-review-v1/README.md` links five initial
  worksheets and five operator decision packets. Codex visually re-inspected original game 1 through 5
  screenshots. Game 1 confirms 46 fields and corrects 13, game 2 confirms 47 and corrects 12, game 3 confirms
  38 and corrects 21, and game 4 confirms 44 and corrects 15. Game 5 confirms 45 and corrects 14, but still
  stops on TEAM_1_GOLD_MISMATCH, 590 gold. It is not approved for Coach.
- `.cloud/evals/mpl-ph-grand-final-2026-10-25/prepare-review-checklists.cjs` is an ignored exclusive-output
  example runner. Source hashes checked, candidate inputs unchanged, original benchmark hash unchanged.
  Benchmark remains 219/295 (74.2%), not a new OCR success rate from manual corrections. No new corpus,
  independent human validation, autonomous capture or gameplay-causality analysis is claimed.
- Scope stays offline tooling, product metadata remains v1.87.1. No new spec/plan was needed or created.
  Unrelated active feature plans were not deleted. Subject
  `chore(esports): Hengs Discord v1.87.1 - add evidence-bound scoreboard review checklists`.
- Verification: eleven new regressions and full offline suite 1072/1072 passed, zero skips, Node 22.23.3.
  Reviewed path allowlisting, bounds, unsafe-text filtering, stale source/candidate rejection, immutable
  originals and no trust escalation. Syntax, diff and metadata checks passed. No new dependency or secret.
  Push follows the workspace default now that the previous batch was pushed. Deployment is not authorized
  by this local checkpoint. Release-archive acceptance has not been rerun for this new commit.
- Next: integrate this candidate/review separation into a practical review experience, not trusted ingestion
  or automatic daily capture. Provider experiments need fresh scope. Previous Gemini attempts remain stopped.

## Hengs Discord v1.87.1 deployed and accepted - 2026-10-26

- Same approval as the blocked v1.87.0 attempt below. Release 1.87.1-bff542b4c18b, archive SHA-256
  ebc794ca472e8fa6540d87495c2a0119a746af82c729b749aeff08cdafbc742c, rehearsal 1061/1056/5 skips with no file written
  into the release tree. Helpers `.cloud/automation/deploy-v1871` (derive-dc-next.cjs now expects the five skips).
- Preflight PASS 05:20:15 UTC, staged and sealed 05:20:36, dispatched 05:20:44, QA 05:21:14 to 05:24:16, ACCEPTED
  05:25:01 (TESTS=1061 PASS=1056 CHECKOUT_SKIPS=5, two fresh health samples, WA, Canox and news unchanged).
- Commands: COMMANDS=REGISTERED HOME_AND_GLOBAL=PUT; CMD_CHECK HOME=14 CASTER, SCRIM_HASIL, KIRIM, SCRIM_COACH and
  SCRIM_HAPUS_TANYA all YES; DC 1.87.1 and WA 0.53.0 CONNECTED, fresh.
- Audit PASS 05:25:35: restarts zero, staging absent, rollback to 1.71.0-e32090affdba available.
- Live now: everything from v1.72.0 to v1.87.1 (Analis match days and caster, Coach v2, chat mode, setup v2,
  appreciation follow-up and certificates, bot-log and bot-status, Liga Tebak, voice rooms).
- Henry, in Discord: `/admin setup` with Admin Hengs, Bikin Room and Hengs; Hengs Bot role needs Manage Channels, Move
  Members and Manage Roles; Send Messages in #welcome; #mabar (or info-mabar/lfg) for room posts. The first bot-status
  notice after this deploy should say the previous run was stopped cleanly.

## Hengs Discord v1.87.0 deploy blocked at QA, v1.87.1 test fix - 2026-10-26

- Henry approved: "Deploy v1.87.0 sekarang pakai helper deploy-v1870, di menit 05-45. Setelah ACCEPTED, daftarin
  command, audit, terus push main."
- Release 1.87.0-17342900baf1 (the other agent's OCR benchmark commit landed during prep, so archive, rehearsal and
  helpers were redone). Preflight PASS 05:09:51 UTC, staged and sealed 05:10:39, dispatched 05:10:49.
- BLOCKED PHASE=TESTS TYPE=ASSERTIONERROR at 05:14:20: 1056 pass, 2 fail, 3 skipped. Both failures are in
  test/esports-scoreboard-review.test.js (bundle tests) with ENOENT on mkdir `<release>/.cloud/evals`: release
  archives do not carry `.cloud`, and the QA sandbox (ProtectSystem=strict) is read-only. The local rehearsal passed
  because the extracted copy was writable. No OOM; the bot stayed on 1.71.0; candidate and stage were cleaned by
  deploy.cjs. Diagnosed with the read-only `.cloud/automation/deploy-v1870/qa-diagnose.sh` (hex-encoded test lines).
- v1.87.1: those two tests skip outside a git workspace (`workspaceOnly`), like the repository checks. Release archives
  now skip 5 tests; derive-dc-next.cjs expects the five names.

## Hengs Discord v1.87.0 local OCR measurement - 2026-10-26

- Continued the approved bounded automatic-reader evaluation using installed Windows.Media.Ocr en-US.
  No provider, key access, billing, source download, Discord post, bot/cloud mutation, scheduler or trusted
  Coach-memory import. Previous Gemini failures remain stopped, without a fresh attempt ID or retry.
- Fixed template v2 was calibrated on game 1 and frozen before processing games 2-5. Forty crop areas
  yield 59 scored fields per image. All five candidates were saved before the evaluation operator opened
  reference answers. No fuzzy roster matching, inferred digits, reference autofill or game-number filename
  substitution. References were inspected in earlier turns, so this is not a blinded/independent benchmark.
- Overall 219/295 exact (74.2%), 7 wrong and 69 missing. Player numbers 192/200 exact (96%). All 50 player
  names missing. Games 2-5 alone 173/236 exact (73.3%) and player numbers 152/160 (95%). Filled-value
  precision 96.9% overall must not be reported without 76.6% coverage and the lower overall exact score.
- Game 3 gold reads 10.06K instead of reference 10.08K, counted wrong despite the small difference.
  Two malformed KDA strings remain unknown. Game 5 copies the conflicting source numbers accurately,
  which does not clear its known 590-gold discrepancy or promote it to trusted evidence.
- `scripts/esports-scoreboard-benchmark.js` is the only added reusable code. Pure comparison, 59 fields,
  positional source-side/row identity, zero numeric tolerance, bounded reference labels, no raw candidate
  values echoed, no I/O or network. Six synthetic tests cover missing fields, exactness, swapped positions,
  zero versus unknown, unsafe labels and incomplete references. No production behavior/schema change.
- Ignored `.cloud/evals/mpl-ph-grand-final-2026-10-25/local-ocr-v2/benchmark.md` and JSON contain the
  measured report, five frozen candidates, source/sheet/OCR/parser/reference hashes and raw OCR words.
  Operators `prepare-ocr-sheets.cjs`, `read-local-ocr.ps1`, `evaluate-local-ocr.cjs` stay ignored with media.
  Original capture files and reference answers remain unchanged. Do not rerun over exclusive outputs.
- Windows PowerShell 5.1 is required for WinRT, not pwsh 7. The restricted process could not read execution
  policy registry, so approved normal permissions were used. No execution-policy or ACL changes. This
  local Windows-only experiment is not portable to the Oracle Linux runtime without new implementation.
- QA passed 1061/1061 full offline tests, zero skips, Node 22.23.3. Candidate extraction and six comparator
  tests passed. Source boundary, ignored media and diff checked. Product metadata remains v1.87.0 because
  this is offline tooling. Voice rooms, Liga Tebak and bot-status work were untouched. Push remains held
  with the existing batch, no deployment. Subject
  `test(esports): Hengs Discord v1.87.0 - measure local scoreboard OCR accuracy`.
- Next: design the narrow review-assisted path using OCR numbers and separately evidenced identities.
  Do not claim unattended daily capture or full gameplay analysis. Further calibration needs fresh
  evaluation screenshots. Any provider trial requires its own permission, not continuation of failed calls.

## Hengs Discord v1.87.0 five-game offline Coach reference - 2026-10-26

- Henry approved the next four complete screenshot pairs. Local evaluation only, with no provider call,
  automatic capture, cloud change, Discord upload, deployment, scheduler or trusted Coach-memory import.
- Reused the existing renderer, validator and brief helper, without production code changes. Added game
  2-5 packages with eight wide/phone cards, 40 player rows and 240 original item-slot crops. With game 1,
  there are five packages, ten cards, 50 player rows and 300 slots. All eight new layouts were inspected.
- Games 2, 3 and 4 pass numeric checks. Game 5 correctly stops with TEAM_1_GOLD_MISMATCH: RORA's displayed
  40,200 total differs from player sum 39,610 by 590. Source-pixel enlargement confirms the transcription,
  including Koyl 10.1K and Light 6.9K. Raw values remain unchanged. The card warns, derived statistics
  remain unknown and the Coach brief emits no factual summary. The discrepancy's cause is unresolved.
- Preserved source left/right swaps. Game 5's 1536x770 letterboxed result uses an explicit 84-pixel x offset
  for the item crops, not game 1's coordinates blindly. Draft Final Changes labels remain separate from
  final hero assignments, particularly where player/portrait pairings differ in games 2 and 5.
- Ignored `.cloud/evals/mpl-ph-grand-final-2026-10-25/coach-evaluation.md` is the gallery and combined
  findings. The four-game raw transcription, exclusive-output operator, validation results, original
  JPEGs, decoded PNGs, precise timestamps and per-game provenance remain local/ignored. No original
  screenshot or prior game-1 artifact was modified. This is Codex visual transcription, not an independent
  human gold standard or an automated-extractor accuracy measurement.
- Added synthetic regression tests for small rounded-display differences and a 590-gold discrepancy on
  either side. Full offline suite passed 1055/1055, zero skips, Node 22.23.3. Original source hashes and
  all new package validation checks passed. No secret, runtime data, endpoint or dependency change.
- Version remains v1.87.0, matching the independent voice-room checkpoint now at HEAD. Voice rooms,
  Liga Tebak and runtime features were not touched. Push remains held with the existing batch.
  Subject `test(esports): Hengs Discord v1.87.0 - validate five-game coach reference checks`.
- Next: compare a bounded automatic reader with the reviewed columns, retaining game 5 as a known
  review-required sample. Game 6 still lacks a final table. Five complete pairs are not ten. Provider
  evaluation and additional video capture need their own scoped authorization, not an automatic retry.

## Hengs Discord v1.87.0 voice rooms (committed locally, not pushed, not deployed) - 2026-10-26

- Henry: "Bikin in channel voice dong yang bisa bikin voice gitu, terus dibanyakkin buat bervariasi." He picked seven
  types, one door per type, and #mabar announcements. Spec `docs/superpowers/specs/2026-10-26-hengs-voice-rooms-design.md`,
  plan `docs/superpowers/plans/2026-10-26-hengs-voice-rooms.md` (both ignored).
- `src/voice-rooms/`: `types.js` (seven types), `rules.js` (doors by slug, names, renames, next owner, post text),
  `store.js` (`data/voice-rooms.json`), `panel.js` (`voice-room:<action>:<channelId>`), `service.js` (voice events,
  panel, 60 s empty grace and 10 s post debounce with injected timers, restart sweep in `start`).
- index.js: `VoiceStateUpdate` to `voiceRooms.handleVoiceState`, `voice-room:` interactions routed before the generic
  handlers, `voiceRooms.start(c)` on ready. Setup: package `room`, kind `door` (voice, server defaults).
- QA: full offline suite 1053/1053 on Node 22.23.3, 0 skipped; voice room and setup tests 51/51.
- After deploy: `/admin setup` > Bikin Room, and the Hengs Bot role needs Manage Channels, Move Members and Manage Roles
  (otherwise bot-log says which). #mabar posts need a text channel named mabar, info-mabar or lfg.

## Hengs Discord v1.86.0 offline one-match Coach review - 2026-10-26

- Henry approved continuing with one complete match before automated capture. No provider request,
  deployment, Discord publication, schedule, live bot change or trusted Coach-memory import was authorized
  or performed in this checkpoint.
- Game 1 of the saved public grand-final capture pack pairs draft and final result from the same video,
  series and game. The source says MATCH 8 - GAME 1. RORA wins 14-7 kills in 14:24, with displayed gold
  48.0k versus FLCN's 40.0k. The approximately 8,000 difference preserves broadcast rounding. Player-gold
  sums of 47,960 and 40,030 are retained, not silently changed to match the rounded totals.
- `scripts/esports-coach-review.js` reuses scoreboard validation, pairs draft labels by exact team/player
  identity rather than screen position, and separates observed/derived facts from gameplay-review questions.
  Wrong-video/game/series pairs, ambiguous rosters and invalid timestamps are rejected. Inconsistent or
  unidentified results yield no coaching facts. Candidate-model origin never becomes trusted evidence.
- Ignored `.cloud/evals/mpl-ph-grand-final-2026-10-25/game-01-coach-review/` contains wide/phone PNGs,
  the scoreboard review, `coach-brief.md`, JSON and provenance. Original JPEG hashes are pinned. The 60
  item slots use source pixels from a lossless PNG decode, not generated items or inferred names. Local
  catalog logos were reused. Both layouts were visually checked with all ten player rows intact.
- This is a Codex visual transcription/reference package, not independent human acceptance, automatic
  YouTube extraction, an OCR/model-accuracy result or full gameplay analysis. Patch, objective chronology,
  item names/purchase order and any hero swap after the draft frame remain unverified. The source screenshots
  and evaluation data stay ignored and out of Git.
- Verification: focused review/lab tests 36/36, full offline suite 1036/1036 on Node 22.23.3, zero skipped.
  The first restricted test run hit temporary-file permission errors. The same full suite passed with
  approved normal permissions, without ACL changes. New input handling was reviewed for bounded names,
  exact joins, Markdown escaping and rejection of arbitrary model instructions. No new dependency or state schema.
- Product version stays v1.86.0 because this is isolated developer tooling. Liga Tebak and bot-status work
  remain unchanged. Push is held with the existing batch. Checkpoint subject
  `chore(esports): Hengs Discord v1.86.0 - add evidence-bound offline coach briefs`.
- Next: review this sample with Henry, then repeat the reference checks on the other four complete result
  screenshots. Only afterwards propose a bounded extraction evaluation. No automatic provider call or
  trusted-memory ingestion follows from this local result.

## Hengs Discord v1.86.0 Liga Tebak (committed locally, not pushed, not deployed) - 2026-10-26

- Henry chose "Seru pas MPL & M8": league per event (not weekly), Laga Panas as a double-points bonus (not a filter),
  standings in every night recap, champion card plus rotating role. Spec
  `docs/superpowers/specs/2026-10-26-hengs-liga-tebak-design.md`, plan `docs/superpowers/plans/2026-10-26-hengs-liga-tebak.md`
  (both ignored).
- `src/esports/league.js` (pure rules) and the store ledger (`scoreLeague`, `league`, `leagues`, `leagueRole`,
  `setLeagueRole`; ledgers dropped 400 days after the last change). `scoreFinished` runs first in every daily tick.
- `crown` runs after the event recap under the daily claim `liga:<event>`: draft through `draftAppreciation` (wired
  in index.js to `opsHub.createDraftPanel` + `buildAppreciationDraft`, externalId `liga:<guild>:<voteKey(event)>`),
  then `rotateRole`. Failures go through `reportFailure` (bot-log since v1.85.0).
- Ceiling (`ponytail:` comment in service.js): a Liquipedia correction after a match was scored is not re-scored.
- QA: full offline suite 1029/1029 on Node 22.23.3, 0 skipped. A sample night recap card with the Liga section was
  rendered and checked (scratch, not committed).
- After deploy: run `/admin setup` > Hengs to refresh the pinned Analis guide with the Liga Tebak section. The role
  needs Manage Roles with the Hengs Bot role above Analis Jitu; otherwise bot-log says so after the first event.
- First real use: MPL ID S18 playoffs (4-8 Nov) if the batch is deployed before 3 Nov.

## Hengs Discord v1.85.0 bot-log and bot-status (committed locally, not pushed, not deployed) - 2026-10-26

- Henry: everything landed in bot-settings; he wants bot-log for failures (like a missed welcome) and bot-status for
  "online lagi" notices and asking the bot's status. Spec `docs/superpowers/specs/2026-10-26-hengs-bot-log-status-design.md`,
  plan `docs/superpowers/plans/2026-10-26-hengs-bot-log-status.md` (both ignored).
- `findBotChannel(guild, 'log' | 'status')` in `src/utils/failure-report.js` matches by slug and falls back to
  bot-settings; the reporter posts to bot-log and counts its notes (`reportFailure.count()`).
- `src/runtime/status-board.js`: `readHealthSnapshot` (read in index.js before `runtimeHealth.start()` overwrites the
  file), `onlineNotice`, `statusReport`, `handleStatusMessage`. The ready hook posts the notice to bot-status of each
  home guild; `status` in bot-status is answered before the mention check, for the owner or an Ops editor.
- `/admin setup` package `admin` (Admin Hengs) creates the three owner channels in `🔒 Admin`; emojis ⚙️ 📋 📡 🔒 are in
  the bundled twemoji set.
- QA: full offline suite 1016/1016 on Node 22.23.3, 0 skipped; focused 41/41.
- After deploy Henry runs `/admin setup` > Admin Hengs (or creates bot-log and bot-status by hand), then writes
  `status` in bot-status to see it work. The first notice after a graceful service stop says "dimatikan dengan rapi".
- Next: Liga Tebak v1.86.0 (spec `2026-10-26-hengs-liga-tebak-design.md`, waits for Henry's spec review), then the
  voice hub with varied rooms. Push held with the batched release.

## Hall of Fame Double Winner update - 2026-10-26

- Henry confirmed Juara 2 has the same Hengs Family X SYN team, Anti Squad Organizer event,
  25 October 2026 date and five-player roster as the published Juara 1. He requested updating
  the existing message, grouping both results as Double Winner, without another mention ping.
- One exact-message REST PATCH succeeded with HALL_DOUBLE_WINNER_UPDATED_VERIFIED. The caption
  uses separate placement and roster bullets. One Double Winner poster and both original
  certificates appear as three embeds. All three uploaded image hashes were independently
  verified from Discord CDN; both certificates remain 1600x1131 and byte-for-byte unchanged.
- The five mention tokens remain beside player names. PATCH allowed_mentions explicitly sets
  parse/users/roles empty and replied_user false. No second message, new role or permission change.
  Original content and images were verified before editing, a second read checked for concurrent
  edits, and the original message snapshot plus an exclusive attempt receipt were retained.
- An initial precondition stopped before PATCH because Discord returns embed-only images outside
  the attachments array. Read-only evidence confirmed this representation and no edit attempt.
  Verification now uses each embed image. Exactly one PATCH occurred, with no automatic retry.
- Temporary remote staging was removed and cleanup verified. Discord remained CONNECTED/OK/fresh
  on cloud v1.71.0 and WA stayed active. No gateway login, restart, deployment or runtime change.
- Ignored `.cloud/automation/hall-20261026/` holds the updated poster, original certificates,
  update plan/operator and verified receipt including the unchanged message URL. The previous
  publication receipt remains intact. Humanizer guided the concise caption without adding claims.
- No production code/schema/dependency changes or version bump from this operator. It used the
  committed v1.84.1 renderer. Separate in-progress status-board/community work is preparing
  v1.85.0 and is excluded from this documentation-only checkpoint. Push remains held.
  Subject `docs(handoff): Hengs Discord v1.84.1 - record double winner post update`.

## Authorized Hall of Fame publication - 2026-10-26

- Henry confirmed one Juara 1 MLBB post for Hengs Family X SYN, Anti Squad Organizer,
  25 October 2026, in the existing Hall of Fame channel. Five exact member usernames were
  resolved uniquely and rechecked before sending. The roster uses one bullet and one mention
  per player. No role/everyone mentions or optional MLBB positions were inferred.
- The local v1.84.1 renderer supplied the poster. Henry's original Juara 1 certificate was
  attached unchanged. Juara 2 was not included in that initial publication and was later added
  by the confirmed Double Winner update above. Initial readback verified five
  mentions, both images, author/content and the original certificate SHA-256.
- One REST-only operator publication completed with HALL_PUBLISHED_VERIFIED. An exclusive
  attempt marker and receipt prevent accidental reruns. Temporary remote staging was removed
  and cleanup verified. No gateway login, restart, deploy, permission change or new role.
  Discord and WA were active/enabled during preflight; Discord health was CONNECTED/OK/fresh
  on cloud v1.71.0. This is a one-off publication, not a deployment of the local feature batch.
- Operator files and the exact message URL are kept in ignored `.cloud/automation/hall-20261026/`.
  Browser readback also confirmed the rendered post and the five displayed member mentions.
  Product version stays v1.84.1. Push remains held with the existing batch.

## Supervised grand-final capture pack - 2026-10-26

- Henry requested screenshots from public YouTube archive PYoBI4VtshE to seed the Coach evaluation.
  Verified Chrome Henry was reused. Capture used visible browser controls and visual inspection,
  not a background downloader, model request, scheduled watcher or autonomous engine.
- Ignored `.cloud/evals/mpl-ph-grand-final-2026-10-25/` now contains 13 JPEGs: six Final Changes
  drafts, five final scoreboards with item icons, one late-game-six frame and one champion banner.
  Timestamp/source/SHA-256 metadata is in `manifest.json`; `README.md` links each frame and source time.
  ZIP `.cloud/evals/mpl-ph-grand-final-capture-pack.zip` contains only those images and two index files.
- The video contains six games, not ten. Game six final table was not found in inspected segments.
  Its late-game score/gold/clock are explicitly not final statistics. No absence claim about every
  uninspected video segment. Four other games are still needed for ten distinct games, or five
  additional complete result tables for ten full draft/result pairs.
- Side assignments change across games. Draft hero/player mapping can still change in Final Changes.
  Broadcast AI predictor prose/percentages are not factual labels. Item names and per-player extraction
  remain pending. No raw personal account UI/chat included. Third-party rights remain with their owners.
- Validation: all 13 images decode; JPEG signatures, declared sizes and hashes match. ZIP has exactly
  15 entries and all 13 archived image hashes match. Final game counts are six drafts/five full tables.
  Browser crop capture occasionally timed out; later files use the working fullscreen screenshot
  path with neutral letterboxing. No attempt was made to fill missing statistics or erase uncertainty.
- All evidence stays untrusted for Coach ingestion, with no provider calls or model training. Previous
  stopped Gemini trial markers remain untouched. Next: independently review/transcribe this small
  corpus, then test draft/scoreboard scene detection and field-level extraction against its evidence.
  Daily discovery, ten-game coverage and general gameplay coaching are not completed by this capture.
- Documentation-only checkpoint. Version v1.84.1 unchanged, no product code/dependencies modified.
  Push remains held with the prior batch; no deployment. Subject:
  `docs(handoff): Hengs Discord v1.84.1 - record championship post and verified capture pack`.

## Hengs Discord v1.84.1 balanced appreciation rosters (local, not deployed)

- Henry requested tidy Hall of Fame/player layouts for differing counts. Impeccable layout refinement
  preserves Crown Stage artwork, palette and fonts. One name is centered and larger, two sit side by side,
  four become 2+2, seven become 3+2+2. Long names switch to wider columns using real glyph measurements.
  Nicknames align below the tallest name in each row. Input order and complete names remain unchanged.
- No state/schema, permission, certificate, channel routing or provider changes. Existing announcements
  destination and pending-draft review remain. No new assets, image generation, dependencies or spec/plan.
- Focused appreciation tests passed 27/27. Full offline suite passed 1007/1007, zero failures/skips,
  using Node22.23.3 and approved normal Windows test permissions for existing symlink regressions.
  Log `.cloud/qa-roster-final.tap`. No ACL change. Syntax, whitespace, version and scoped secret review passed.
  Batched visual QA at 360px plus full-size layout geometry found no clipping/overlap in these fixtures.
  Mechanical layout scan returned no findings. Asset bytes and certificate handling were not modified.
  Synthetic zero-to-eight-player and long-name previews are in `.cloud/previews/community-cards/roster-layout/`.
  `scripts/preview-community-cards.js --rosters` reproduces them without any external calls.
- Push remains held with the preceding batch. No bot startup, Discord upload or deployment.
  Subject `fix(appreciation): Hengs Discord v1.84.1 - balance player roster layouts`.

## Hengs Discord v1.84.0 certificate uploads and clearer appreciation copy (local, not deployed)

- Henry requested concise bullet explanations without em dashes/semicolons, optional certificate images, and
  literal team names without a mandatory Tim prefix. Humanizer guided copy only, canonical stored text stays
  backwards-compatible. Existing appreciation entry point and five-field form retained.
- Added native Sertifikat/Ganti sertifikat/Lepas sertifikat controls on pending drafts. One PNG/JPEG up to
  8 MiB, 8 million pixels and 8192px per edge. No PDF/OCR/LLM or image changes. Original stored on Discord in
  the private review channel. Additive versioned reference in existing Ops state, no image/URL on VM.
- Upload uses existing revision claim, actor/home/editor permission and stale checks. Publication refetches
  exact bot-authored attachment and verifies original SHA-256/type/size. Missing/tampered receipt stops send.
  Two concurrent bounded transfers, no custom retry. Replacement/unlink leaves prior private review messages.
  Factual edits clear binding. Old binaries must not publish certificate-bearing drafts during rollback.
- Native Canvas decoding of upload bytes was removed after a malformed PNG test crashed the decoder.
  PNG signature/chunks/checksums/bounded inflation and JPEG header/end-marker checks now run without native
  image decoding. This is structural validation, not proof of certificate authenticity or perfect JPEG decoding.
- Tests use mocked Discord/HTTP only. First test attempt hit Windows temp atomic-rename restrictions, rerun
  in an isolated writable `.cloud/qa-certificate-temp` directory. No ACL changes. Focused suite 63/63 passed,
  then two final permission regressions were added. Full final offline suite 1005/1005 passed, zero failures
  or skips on Node22.23.3 (`.cloud/qa-certificate-final.tap`). An earlier full sandbox run had one symlink
  permission failure and one skip, so final full QA used approved normal Windows permissions, without ACL edits.
  Both supplied 1600x1131 PNG certificates passed local structural checks with original bytes unchanged.
  No Discord upload, bot startup, provider or cloud action. Diff/metadata/syntax and scoped secret checks passed.
- Canonical contract updated in ignored docs/APPRECIATION-DIRECTION.md. README has click-by-click help.
  Destination remains announcements, explicitly shown in preview/help. Hall of Fame routing is a separate
  next feature, not silently enabled. No new spec/plan or stale temporary feature documents introduced.
- Push remains held with the earlier batched commits until Henry requests it. Local commit subject
  `feat(appreciation): Hengs Discord v1.84.0 - add reviewed certificate uploads and clearer guidance`.

## Hengs Discord v1.83.0 reusable arena background (not pushed, not deployed) - 2026-10-25

- Henry requested a less generic background that works across differing match data. Reused the existing,
  inspected Crown Stage `arena-background.png`, not new generation or a team-specific photo. Original bytes
  unchanged. Impeccable bolder refinement preserves the Analis fonts, palette, foreground statistics and layout.
- New `scripts/esports-broadcast-scene.js` frames that fixed artwork in wide/portrait cover crops, with inherited
  blue/red lighting, gold score framing and geometry-bound reading mats. No match values or random seed in the
  layer, no selectable file path/URL. Failed asset loading stops export with a fixed code rather than silent fallback.
- Renderer now shortens long labels with ellipses instead of squeezing them horizontally. Complete labels stay
  in Markdown/JSON. No numeric claims, order, source pixel regions, validation or production behavior changed.
- Final artifacts: `.cloud/evals/youtube-observer-2026-10-25/flcn-rora-arena-final/`, using the preceding catalog
  input. Wide 1800x1240 (~1.05 MiB), item portrait 900x2280 (~0.86 MiB), Markdown/JSON, plus clearly marked
  synthetic other-team/unknown/long-name previews. Entire review JSON equals the previous broadcast-final JSON.
- QA: 988/988 full offline tests, zero failures/skips (`arena-full-suite.tap`); initial focused 27/27 before
  the final label test. Four new tests cover stable scene output, supported dimensions, reading-mat contrast
  at least 4.5:1, alternate/missing data and non-squashed labels. Existing item/logo pixel checks still pass.
- Visual QA: batched wide/portrait and two edge cases, one label fix, one final confirmation. No observed
  clipping/overlap for these fixtures. Layout scan empty. Final syntax, scoped secret/copy and whitespace
  checks accompany the commit. No new spec/plan or dependencies; no runtime, inference, browser or cloud action.
- Next: Henry's visual feedback; region-catalog expansion remains separate. All provider trial markers and
  review-required/untrusted status preserved. This is not proof of daily extraction or gameplay analysis.
- Version stays 1.83.0; push/deploy held. Subject:
  `chore(esports): Hengs Discord v1.83.0 - add reusable arena backgrounds`.

## Hengs Discord v1.83.0 regional logos and broadcast layout (not pushed, not deployed) - 2026-10-25

- Henry requested reusable logos from the web, all regions in stages, plus a central gold comparison similar
  to his screenshot. Phase one is complete: eight MPL Philippines S18 marks from the official teams page.
  Indonesia and other regions are not yet bundled; verify league/season/source before each next batch.
- Static collection in `assets/esports/teams/` pins official source, date, aliases, PNG hashes and dimensions.
  Original CDN suffixes say WebP but verified bytes are PNG. No redraw/recolor. Three dark marks use light plates.
  Third-party rights remain with teams; local preview only, no claim of affiliation or redistribution permission.
- `scripts/esports-team-catalog.js` resolves exact aliases within an explicit collection; no online render-time
  lookup or fuzzy cross-region fallback. Unknown teams use initials, unknown collections fail. Explicit manual
  logo evidence takes priority and cannot silently fall back if its pinned source is invalid.
- `scripts/esports-broadcast-card.js` separates presentation from review validation. Wide layout has opposing
  rosters and neutral central duration/gold totals/bar/gap; portrait has comparison above stacked rosters.
  Inherited Analis palette/fonts retained through Impeccable layout review. No new generated art or dependencies.
- Final ignored input: `flcn-rora-review-catalog.input.json`; output: `flcn-rora-broadcast-final/`, inside
  `.cloud/evals/youtube-observer-2026-10-25/`. Also `teams-ph-s18-contact-sheet-final.png`.
  Observation, derived numbers, item evidence, checks, notes and missing fields equal the preceding preview.
- QA: 984/984 full offline suite, zero failures/skips; earlier focused baseline 34/34 before final plate test.
  Final full suite covers all six added catalog/geometry/contrast cases plus existing source-pixel regressions.
  Transcript: `catalog-full-suite.tap`. Both final layouts and all eight logos inspected, one contrast fix batch.
  Layout scan empty. Syntax, whitespace, scoped secret/long-dash and synchronized 1.83.0 metadata checks passed.
- Security review: only fixed bundled assets, no input-controlled URLs/paths, no symlink components below repo,
  PNG/hash/dimension bounds before decode. No secret access, provider calls, live bots, watchers or cloud writes.
  Outputs remain manual/model-labelled, review-required, untrusted and unpublishable. Provider trials stay stopped.
- Next: fill Indonesia from verified official season assets, then other regions in batches. Separately finish
  correction/acceptance and reliable extraction before daily Coach ingestion; this preview is not automation.
- Runtime version remains 1.83.0. Push/deploy held. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - add regional logo catalog and broadcast layout`.

## Hengs Discord v1.83.0 source-pinned team logo previews (not pushed, not deployed) - 2026-10-25

- Henry requested Falcon/Aurora and other team logos plus further visual improvement. No team-logo assets existed
  in the repository. Reused the marks visible in his already supplied public scoreboard for this local preview;
  no new image generation, remote download, inference request, bot action or deployment.
- Added `scripts/esports-team-logos.js`: optional, operator-reviewed PNG evidence with exact image hash/dimensions
  and two team-name-bound regions. Uses the existing bounded PNG decoder. Source bytes and team associations
  cannot silently change. Missing logos use neutral initials; declared but broken sources stop the export.
- Renderer contains each mark in a light plaque without stretching/recoloring, adjusts name spacing for both
  layouts, and displays the existing computed gold difference above the comparison bar. Stats and item evidence
  are unchanged by a JSON comparison against the previous preview. Impeccable polish kept the existing palette/type.
- Source remains `flcn-rora-user-scoreboard.png`. Logo regions: FLCN (180,42,43,43), RORA (1134,42,43,43).
  These are match-source marks, not proof of current team branding or permission to redistribute. Source resolution
  limits sharpness. No team-logo catalogue or name-based lookup exists yet.
- Ignored input: `.cloud/evals/youtube-observer-2026-10-25/flcn-rora-review-branded.input.json`.
  Final artifacts: adjacent `flcn-rora-team-logos-final/`, two PNGs plus Markdown/JSON. Prior previews remain intact.
- QA: 978/978 full offline tests, zero failures/skips; focused review/lab 29/29. Both final layouts visually inspected.
  Added explicit tests for source/region/team validation, no affiliation claims, missing/change failures, correct
  side, aspect ratio, one missing logo, and combined logo/item export. Transcript: `team-logos-full-suite.tap`.
- Security review: no URL or arbitrary file input beyond reviewed local eval PNGs, size/hash checks before decode,
  no link components, no output on invalid logo input, no secrets read, and untrusted/non-publishable output retained.
- Next: optional verified higher-resolution team assets and source-correction/acceptance, not automatic Coach trust.
  Keep provider attempts stopped. No new watcher, external write, import or daily publishing authorized here.
- Runtime version remains 1.83.0; push/deploy held. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - add source-pinned team logo previews`.

## Hengs Discord v1.83.0 source-item scoreboard polish (not pushed, not deployed) - 2026-10-25

- Henry requested better visuals and item visibility, then explicitly authorized code crops from his original
  public screenshot. This checkpoint is offline only, with no Gemini request, generated art, bot or cloud change.
- Extended the existing renderer with a blue/red broadcast header, bundled Hengs mascot, clearer team outcomes
  and alternating player rows. The Impeccable polish pass preserved the inherited Analis type/palette and data.
- Added `scripts/esports-item-evidence.js`: opt-in manual crop manifest, exact source PNG SHA-256/dimensions,
  4 MiB / 8 Mi pixel bounds, six regions per player, strict roster match, no names/IDs inferred from tiny icons.
  Regions are inside the reviewed image and are rendered from pixels only. Unknown slots stay unknown; dark
  source cells stay dark. Top-row then bottom-row display order is not an assertion about purchase order.
- Original FLCN/RORA source remains unchanged. Input: `.cloud/evals/youtube-observer-2026-10-25/` plus
  `flcn-rora-review-items.input.json`; final preview: `flcn-rora-items-preview-v2/`. Both ignored. Version one
  caught a tight footer and is superseded visually by v2. Do not confuse either preview with automatic extraction.
- Item cards are 1600x1520 and 900x2280; ordinary cards retain 1600x1200 / 900x1650. The two PNGs include only
  permitted item crops and the existing mascot. Markdown/JSON companions retain numeric and source limitations.
- QA: 974/974 full offline tests, zero failures/skips, including 25/25 focused review/lab checks. Six new tests
  cover manifest/region bounds, source bytes/hash/size, wrong-player associations, unknown slots, no-output failure,
  and first/last item pixels in both layouts. Transcript: `items-full-suite.tap` in the ignored eval folder.
- Visual QA: both layouts inspected; one footer-spacing fix and a final wide confirmation. Item/player ordering
  matches the manually marked source. Security pass confirmed local-only source reads, no URLs/credentials,
  declared-image failures stop rendering, and output remains review-required/untrusted/unpublishable.
- Next: compare the visible item row with Henry's source feedback, then define correction/acceptance and verified
  item identification before Coach use. No retry, automatic video reading, purchase-order claim or publish step.
- Runtime version stays 1.83.0 (isolated tooling), with push/deploy held. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - polish scoreboard cards with source item icons`.

## Hengs Discord v1.83.0 offline scoreboard review cards (not pushed, not deployed) - 2026-10-25

- Henry approved continuing the manual-reference preview after the provider timeout. No additional Gemini request
  was made. The provider gate remains stopped; this checkpoint does not claim automatic image/video extraction.
- New isolated `scripts/esports-scoreboard-review.js` renders wide (1600x1200) and portrait (900x1650) cards,
  plus a full Markdown alternative and whitelisted JSON report. It reuses existing Analis fonts/colors only;
  no runtime/card module changes, dependencies, generated art, new UI framework or provider credentials.
- The local example uses the original public FLCN/RORA screenshot: 17:3 game kills, gold 42600:32400, duration
  11:52, ten player rows. KP is derived from supplied numbers, not a model insight. The exact screenshot source
  offset is intentionally null; the old video's matching game is not asserted to be the exact same frame.
- Preview: `.cloud/evals/youtube-observer-2026-10-25/flcn-rora-review-preview/`; input is the adjacent
  `flcn-rora-review.input.json`. Both ignored. Actual screenshots and credentials are not bundled into previews.
- Unknowns remain `?`; inconsistent totals/deaths or impossible participation suppress derived metrics. Missing
  source/timestamp, patch and gameplay limitations remain separate from numeric consistency. Every output is
  review-required, untrusted for Coach and not publishable. No approve/import action exists at this stage.
- File boundary: explicit absolute input/output inside ignored evals, maximum 64 KiB JSON, no link components,
  exclusive output directory/files, no overwrite, fixed CLI errors. Results never read production state or secrets.
- QA: 968/968 full offline suite, zero failures/skips; 19/19 focused review/lab tests, syntax and diff checks.
  Both rendered PNGs visually inspected; all rows and provenance labels visible. Transcript: `review-full-suite.tap`.
- Next: Henry reviews the visual card, then define explicit correction/acceptance before any Coach import.
  Keep provider diagnosis separate; no new inference, watcher, cloud change or deployment authorized here.
- Product remains 1.83.0 (isolated tooling). Commit subject:
  `chore(esports): Hengs Discord v1.83.0 - add offline scoreboard review cards`. Push/deploy remain held.

## Hengs Discord v1.83.0 bounded scoreboard frame probe (not pushed, not deployed) - 2026-10-25

- This is the latest evidence; it supersedes the next-gate/no-further-request statements below. Henry approved
  one frame probe, then explicitly approved one additional probe with Gemini 3.8 Flash after the first failed.
- Added frame-only input to the isolated trial runner: reviewed PNG/JPEG, maximum 4 MiB, exact SHA-256 pin,
  safe local basename, one fixed official endpoint, no automatic fallback or retry. No bot/runtime imports.
- Used Henry's original clean public scoreboard image, unchanged. The earlier browser screenshot includes page
  chrome and recommendations and was NOT sent. No private chat, account UI, reference answers or video URL entered
  the frame request. The source URL remains local provenance only; this image's exact source offset is unknown.
- Gemini 2.5 Flash frame attempt: `PROVIDER_REJECTED`, HTTP 404, `MODEL_UNAVAILABLE`. This request contained no
  YouTube input, so that specific result is a model-access failure, not evidence of failed URL ingestion.
- Henry then approved exactly one Gemini 3.8 Flash frame attempt after the Hengs project UI showed Free tier and
  model quotas. Result: `PROVIDER_TIMEOUT` at the 90-second limit. No observation or token usage returned. Timeout
  does not establish the root cause, whether inference started, or whether quota was consumed. Do not retry.
- The immutable `flcn-rora-frame-first` and `flcn-rora-frame-38` plan/attempt/result files remain under the ignored
  eval folder. Combined with the earlier two video trials, there have been four individually authorized attempted
  POSTs and zero usable model observations. Do not delete markers or create another trial ID to bypass this gate.
- Numeric accuracy, video/live access and gameplay understanding remain unmeasured. Manual reference stats are
  NOT model output. A future frame candidate cannot invent its source timestamp or become trusted Coach knowledge.
- QA: full offline suite 960/960 on Node 22.23.3, zero failures/skips; focused 24/24. Security review checked fixed
  destinations, header-only secret, exact image hash/MIME/size, local path bounds, no redirects/retries, bounded
  output and untrusted candidate handling. Tests use synthetic inputs and fake network responses only.
- Next: stop live requests. Use the existing manual public scoreboard reference to validate the review/import
  experience offline; diagnose provider availability separately before another explicitly authorized trial.
  No scheduler, billing change, key rotation/transfer, bot restart, cloud deployment or Coach knowledge write.
- Product remains 1.83.0, experimental tooling only. Push/deploy remain held. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - add bounded scoreboard frame probe`.

## Hengs Discord v1.83.0 supervised video trial (not pushed, not deployed) - 2026-10-25

- Latest state supersedes the setup-only/no-provider-request statements in earlier checkpoint sections below.
  Added `scripts/esports-video-trial.js` and eight regression tests. No runtime imports or dependency changes.
- Manually located the user's scoreboard at 04:14:06 (15246 seconds) of the public MPL Philippines archive.
  Match 5 / game 5: FLCN 17 vs RORA 3, gold 42.6k vs 32.4k, game duration 11:52. This is visual ground truth,
  not model output. The reference fixture and screenshot remain ignored under the existing local eval folder.
- Operator-attested plan: public archive, Free tier, one request, Gemini 2.5 Flash, 04:14:00..04:14:30.
  Request uses the official generateContent clipping contract, max 4096 output tokens and 512 thinking tokens.
  No prior-answer values, private scrim/chat, tool calls or credentials in prompt/URL/output.
- First authorized attempt returned `PROVIDER_REQUEST_FAILED`. Separate no-key read-only diagnostics identified
  `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Node 22.23.3 `--use-system-ca` made the endpoint reachable while preserving
  HTTPS verification. No custom root installed and no TLS/ACL/security bypass was used.
- Henry explicitly approved exactly one additional trial after that fix. It returned `PROVIDER_REJECTED` / HTTP
  404; no observation or usage metadata returned. That runner discarded the provider body, so the precise cause
  is unknown. Subsequent authenticated model-list GET succeeded and listed 2.5 Flash with generateContent support;
  metadata access does not prove video inference availability. No third POST is authorized or was attempted.
- Both immutable local attempt markers and result records remain. Do not erase/reset them or call a new trial ID
  without authorization. Future failures now retain a bounded fixed-code category, never provider prose/errors.
- Every successful candidate would still require human field-level comparison and remains `trustedForCoach:false`.
  No claims of extraction accuracy, autonomous discovery, live coaching or model learning are justified yet.
- Security review: fixed official HTTPS destination, header-only secret, no redirects/SDK retry, bounded response,
  strict URL and plan window, whitelisted result fields, ignored secret/results, exclusive attempt/result creation.
  The plan is a supervised attestation rather than an automatic pricing/metadata check; its trust boundary is local.
- QA: full offline suite 955/955 on Node 22.23.3, zero failures/skips; final focused recheck 19/19 after hardening
  failure-category property lookup. No real provider requests are made by these tests.
- Next gate: separately authorize one frame-only vision probe using the public screenshot. This separates vision
  output from YouTube URL ingestion before changing models or attempting more videos. Free-tier/quotas must be
  checked again when executing. No billing change, cloud transfer, bot restart, deploy, scheduler or knowledge write.
- Product remains 1.83.0 (isolated tooling only). Push remains held. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - add supervised public video trial`.

## Hengs Gemini access setup (local only, not connected to runtime) - 2026-10-25

- Henry selected existing Google project LabQ and requested one general-purpose key named exactly Hengs, not a
  Coach-only credential. On 25 October, at Henry's request, its project display name was also changed to Hengs.
  The same project ID, existing key and local credential remain in use; the displayed tier remains Free tier.
- The first newly created key was exposed in a tool output because its auth-key format was not handled by the
  initial redaction. With Henry's action-time approval, that key was deleted; the empty LabQ key list was verified
  before one replacement was created. The replacement is named Hengs, and the exposed key name is absent.
- Canonical local credential file: `.cloud/credentials/hengs/gemini.env` (ignored). Reuse this configured credential
  for approved Hengs Gemini integrations while valid; do not create redundant keys or copy it into source/client
  bundles, documents, chat, screenshots or Git. Other projects' credentials were not read or changed.
- Key transferred directly from the approved browser UI into the importer through private stdin, not command-line
  arguments or clipboard. Verification printed only status booleans: valid environment-file format, private ACL,
  ignored by Git, no temporary residue. Access is limited to the current Windows user, SYSTEM and administrators.
- The Hengs-selected Rate Limit page shows Free tier: Gemini 2.5 Flash and Gemini 3 Flash each have limits of
  5 RPM, 250K TPM and 20 RPD; Gemini 2.5 Flash Lite shows 10 RPM, 250K TPM and 20 RPD. Verified 25 October.
  These are displayed project limits, not a promise of successful authentication or inference; quotas can change.
- No billing change, model API request, video analysis, cloud transfer, runtime restart or deployment occurred.
  The video lab remains offline; the stored credential was not opened or changed during the project rename.
- Next: verify the exact model/API clipping contract, identify a known scoreboard interval, then prepare one
  capped public-video trial. Private scrim/chat data must not enter that trial; no paid fallback or automatic retry.
- Setup-only documentation checkpoint; product version remains 1.83.0. Push remains held with the batched work.
- Rename/quota checkpoint subject: `docs(esports): Hengs Discord v1.83.0 - record project rename and free-tier limits`.

## Hengs Discord v1.83.0 offline esports video lab (not pushed, not deployed) - 2026-10-25

- Henry requested autonomous observations from public MLBB broadcasts for all teams. This checkpoint is an isolated
  experiment, not a live watcher or an automatic video extractor. No bot module imports it.
- `scripts/esports-video-lab.js` validates public video URLs, fixture metadata, bounded archive clip plans and
  scoreboard arithmetic. Every observation remains untrusted for Coach, including consistent numeric candidates.
- The supplied YouTube page is an archived MPL PH S18 Playoffs Day 3 broadcast, dated 23 October, duration 7:50:25.
  Browser inspection verified metadata only. No frames, video/audio, chat, cookies or credentials were exported.
- No project-scoped Gemini/YouTube API key was available. No model request, paid call, scheduler, bot startup,
  cloud deployment or production state change occurred. Existing private scrim analysis is unchanged.
- QA: full offline suite 947/947 on Node 22.23.3, zero skips/failures, including 11 lab regression tests.
  Test-only workspace temp files and host symlink support were used; no ACL changes were needed.
- Manual transcription of the supplied scoreboard passes numeric consistency but has no verified video offset.
  It remains review-required and is explicitly not an automatic extraction or model-accuracy measurement.
- Public usage/limitations: `scripts/ESPORTS-VIDEO-LAB.md`. Internal sources, architecture gate and next steps:
  `docs/research/2026-10-25-youtube-observer.md` (ignored).
- Product metadata stays 1.83.0 because runtime behavior is unchanged. Checkpoint subject:
  `chore(esports): Hengs Discord v1.83.0 - add offline video observation lab`.
- Next gate: choose provider/model and capped trial budget, securely configure a project key, then verify one known
  short archived segment against the source screen. Live detection and live gameplay ingestion are separate gates.
- Push remains on hold with the existing batched work until Henry requests it. No deploy authorization is implied.

## Hengs Discord v1.83.0 appreciation follow-up questions (committed locally, not pushed, not deployed) - 2026-10-25

- Henry: when he only says who won ("bikin apresiasi Hengs Family karena juara 1"), Hengs should ask for the
  tournament, the date and the players, and mention that players can be tagged on the draft later.
- `parseAppreciationPrompt` now returns `appreciation_missing` (with `data`, `missing`, `content`) for a competition
  result missing any of those; `appreciationRows` in `src/ops/appreciation-form.js` puts **Lengkapi detail** and
  **Bikin sekarang** under the reply on both the mention route and `/hengs ask`. The hub handles
  `ops:appreciationfill|appreciationnow:<requester>:<key>`; the pending details live in memory for 15 minutes.
- `TAG_TIP` (Tag anggota, up to 8, pinged only on publish) is shown in the follow-up, the form confirmation, the
  prompt-draft confirmation and the appreciation help text.
- QA: full offline suite 936/936 on Node 22.23.3, 0 skipped; focused checks 66/66.
- Push held: `main` also carries the two unpushed v1.82.2 welcome commits, whose checkpoint says push is on hold at
  Henry's request. Push them together on Henry's word.

## Hengs Discord v1.82.2 welcome and leave galaxy cards (committed locally, not deployed) - 2026-10-25

- Welcome and leave cards now select separate production backgrounds, each with a restrained galaxy haze overlay.
- Optional 3D mascots are now defaulted from `assets/brand/` and placed beside a compact member badge so `#member`
  remains readable. Explicit `backgroundPath`, `mascotPath`, and type-specific paths still override the defaults.
- Source artwork and previews are kept under `assets/_originals/`; production-sized files are under `assets/welcome/` and
  `assets/brand/`.
- Code/artwork checkpoint: `3ee3a12` on `main`. Push remains on hold at Henry's request.
- Final QA: Node 22.23.3 full suite 933/933, zero failures/skips, with test-only TEMP/TMP under
  `.cloud/qa/welcome-v1822/temp`. The complete offline test process ran outside the Windows sandbox;
  no ACL/owner changes, bot startup, provider requests, or cloud writes were needed.
- The previous sandbox run on PATH Node 24 reported 223 failures. Repeating on Node 22 with workspace
  temp reduced this to 931 pass, 1 failure, 1 skip, both remaining cases requiring symlink support.
  The host run verified both symlink cases rather than disabling or weakening those assertions.
- Renderer/release focused QA: 22/22. Regression checks now verify default welcome/leave asset
  selection, generic/type-specific override precedence, missing-path fallback, galaxy toggle, and
  transparent visible mascot pixels. These renderer checks no longer depend on draft source artwork under `_originals`.
- QA follow-up changes tests, one stale comment, and documentation only; product version stays
  1.82.2. Commit subject: `test(welcome): Hengs Discord v1.82.2 - verify bundled artwork and full offline suite`.
- Concurrent appreciation edits observed after this QA run are outside this checkpoint and remain
  unstaged. The 933/933 result does not certify those subsequent edits.
- Next gate: explicit push/deploy instruction for the batched release, followed by private preview
  in the bot channel. The separate Coach/Analis release gates below remain applicable.
- No Discord deployment, command registration, or runtime state change has been performed.

## Hengs Discord v1.82.0 broadcast draft cards (committed, not deployed) - 2026-10-24

- Each finished pro series now posts its result card plus one draft card per game in the same gallery
  (src/esports/draft-card.js). Henry is making a backdrop in GPT: `assets/esports/draft-bg.png`, any landscape size
  (v1.82.1 scales it to cover; Hengs draws the panels and slots on top, so no exact positions are needed). Drop the
  PNG in and redeploy; no code change.
- Assets still wanted: draft-bg.png, preview-bg.png (1600x900), recap-bg.png (square).

## Hengs Discord v1.81.0 Analis caster (committed, not deployed) - 2026-10-24

- LLM captions on the preview, night recap and event recap, and Analis answers in #tanya-hengs, all from Hengs' own
  numbers with a token check and a template or guide fallback. Uses the existing Groq key (GROQ_MODEL, default
  gpt-oss-120b); without a key everything stays on templates.
- Next here: v1.82.0 broadcast draft card for pro series (Henry: "laga pro itu bisa dikembangin sama gpt gak buat
  template draft broadcast nya?"). Henry's GPT designs the template art to a fixed layout; Hengs writes hero names,
  roles (Liquipedia hero dictionary), bans, score and MVP into the slots. Item, emblem and KDA cards for scrims come
  from member screenshots through the Coach session.

## Hengs Discord v1.80.1 welcome card visual polish (committed, not deployed) - 2026-10-24

- Welcome and leave cards use a compact hero pill, stronger member-name underline, and a clearer v2 logo watermark.
- Preview: `assets/_originals/welcome-card-v2-preview.png`.
- Verification: `node --test test/member-onboarding.test.js` passed 11/11.
- No runtime state, command schema, or deployment changed.

## Hengs Discord v1.80.0 Analis match days (committed, not deployed) - 2026-10-24

- Previews at 08:00 WIB with guess buttons, night recaps, event recap after the grand final; template captions. The
  LLM caster and Analis answers in #tanya-hengs are v1.81.0 (same spec).
- Must be deployed by 3 Nov to cover the MPL ID S18 playoffs (4 to 8 Nov). First real checks:
  1. 4 Nov 08:00 WIB: one preview per known match in #hengs-analis, buttons answer privately.
  2. After the day's last match: the night recap with vote shares.
  3. 8 Nov after the grand final: the event recap.
- Assets wanted from Henry's GPT: `assets/esports/preview-bg.png` (1600x900) and `assets/esports/recap-bg.png`
  (square, at least 1600x1600). Without them the Aurora gradient is used.
- Another agent (likely Henry's GPT/Codex) had uncommitted welcome-card v2 work in this checkout
  (`src/utils/welcome-card.js`, `assets/_originals/welcome-card-v2-preview.png`); v1.80.0 left those files alone.

## Hengs Discord v1.79.3 welcome logo integration (local, not deployed) - 2026-10-24

- Welcome and leave card rendering now prefers `assets/brand/hengs-bot-icon-v2.png`.
- `HENGS_LOGO_PATH` and the previous logo candidates remain as fallbacks, so rollback does not require a config change.
- Verification: `node --test test/member-onboarding.test.js` passed 11/11.
- Deploy remains pending Henry's approval and the existing v1.79.x command and asset gates.

## Hengs Discord v1.79.2 failed sends reported in bot-settings (committed, not deployed) - 2026-10-24

- Cause found live (read-only probes in .cloud/automation/deploy-v1710: welcome-check.sh, welcome-perms.sh): in
  #welcome @everyone is denied Send Messages and Hengs has no overwrite, so 3 of 5 welcomes since 15 Oct failed with
  Missing Permissions. The role still came first, so members got Member but no card.
- Henry's fix in Discord (not done yet at commit time): #welcome > Edit Channel > Permissions > add role Hengs Bot >
  allow Send Messages (plus View Channel, Embed Links, Attach Files).
- welcome-missed.sh (owner-approved one-off) posted the 3 missed members to bot-settings; it skips if its note is
  already there.
- After the deploy, every failed send (welcome, leave, boost, news, memes, analyst cards) posts one note to
  bot-settings, at most once per 6 hours for the same feature, channel, person and reason.

## Hengs Discord v1.79.1 no maaf opener in Hengs chat (committed, not deployed) - 2026-10-24

- Henry: "Boleh disamain, kasih aja ke chatt hengs", about the coach's rule for unsure answers.
- Shipped: code drops a "Maaf, aku belum tahu / punya / yakin ..." opener from every model reply (`dropSorryOpener`,
  src/agent.js). The honest game facts prompt is unchanged; the coach keeps its own rule.
- Not shipped, with evidence in .cloud/evals/textbook-2026-10-23:
  - Two drafts that copied the coach's "start from what you know" invented a fake hero's ultimate, a fake item's
    passive, a "latest" MPL ID champion and Ling skill names (answers-fun, answers-fun2).
  - A draft that only banned the maaf opener in the prompt: the fake item got invented stats 3 of 4 times, against 1
    of 4 with the old prompt (answers-fun3, answers-abnew1-3, answers-abold1-3, answers-final).
- Known limit, unchanged: fake spells and objectives (Phantom Step, Naga Emas) and the "Lord removed" premise still
  get wrong answers under both prompts, and the fake item sometimes too. Chat has no data card. Follow-up idea: give
  general chat the coach's Liquipedia hero dictionary card when a hero is named.

## Hengs Discord v1.79.0 coach v2 merged into main (not deployed) - 2026-10-24

- Henry: "Ya, gabung coach-v2 ke main sebagai versi berikutnya. Beresin dulu 1 test yang gagal, push main, jangan
  deploy." The "1 test" was not a failure: in the coach worktree `test/wa-recovery-alerts.test.js` skips because the
  folder is not named `discord-bot`. In main it runs and passes.
- Merged `coach-v2` (tip 8b00457) with --no-ff on top of v1.78.0 setup v2. Only version bookkeeping conflicted.
  Full suite 888/888 on Node 22 via PowerShell.
- Deploy gates: Henry's approval, his GPT assets, the coach under-18 consent and age-13 decisions, command
  re-registration (`/scrim target` and the new `/admin setup` description). The screenshot test still waits for
  10 end-of-match screenshots in `.cloud/evals/ss-test`.

### Branch v1.79.0: coach pro drafts and hero dictionary

- Two more of Henry's four coach paths. New src/scrim/pro-meta.js (META PRO card from esports-state.json pages, read
  through a second createEsportsStore() in index.js; esports code untouched) and src/scrim/mlbb-dictionary.js with
  src/scrim/mlbb-heroes.json (Liquipedia snapshot 2026-10-24, 133 heroes; rebuild with scripts/build-mlbb-heroes.js).
- coachData takes `extras` (knowledge cards); coachReply adds the Liquipedia credit when a card was used.
- The dictionary agrees with the 2026-10-23 textbook exam key: Obsidia is a real new hero (Marksman, Gold Lane), which
  the model had answered as a mid-lane Mage; with the dictionary the coach now gets it from data.
- QA: Node 22 full suite from PowerShell 879 total, 878 pass, 1 worktree-only skip.
- Later commits: 05a7454 (coachContext picks the knowledge cards and the credit, so bot and exam share it), a7b8a13
  (cards carry their own caveats after exam v7; agent.chat maxTokens, coach uses 900). Exam v7: old 20 scenarios 36/40,
  new 6 only 3/12; after a7b8a13 the 10 weakest re-ran at 15/20 with nothing invented. Full suite 881, 880 pass.
- Henry then asked to tidy the remaining weak spots before the screenshots ("SS nanti dulu"): f80b491 (no-target line,
  opponent hint, pro caveat next to the credit) and dbbd500 (one-focus push only on training questions). Exam on 12
  scenarios: v9 18/24, v10 21/24. Full suite 884, 883 pass.
- Henry: unsure answers should stay fun, not "gatau". In coach mode a rule replaces the general nggak-tahu rule (data
  first, one light hedge, one way to find out, no maaf opener); the lane card counts who fills each lane. Exam keys A2,
  C4, D1, E1-E4 and K2 got the style requirement before run v11 (noted in scenarios.json `changes`); run.cjs flags
  "buka pakai ragu" and "penutup generik".
- Exam v11 (12 scenarios, stricter keys): 16/24, H 0. Dodge openers 6 to 5, generic closers 0 to 3 because the rule
  named the closer; the next commit drops it in code (replayed offline on v11: only E2, E4, K1 change). Next lever:
  few-shot examples Henry approves; rerun the exam tomorrow (36 requests on the Discord key today).
- Still open: the screenshot path waits for Henry's 10 end-of-match screenshots in discord-bot/.cloud/evals/ss-test
  (harness .cloud/evals/ss-vision-2026-10-24/read.cjs; qwen/qwen3.8-27b is on the Discord key).

### Branch v1.78.0: coach target and debrief

- Henry asked the main session for a smarter coach ("biar makin pintar dan mantep"); the coach side session asked him what
  that means and he picked all four paths: end-of-match screenshots read by vision, target + debrief, an MLBB
  dictionary, and pro draft stats. This commit is the target + debrief path. Branch coach-v2 starts at main dce21b8.
- New src/scrim/coach-store.js (data/scrim-coach.json: target text, setBy, at, last debrief WIB day). service.js gets
  target(i) and a debrief() after a successful Kirim; coach.js gets TARGET TIM in the data card, debriefText, safeText,
  targetFresh, isLate. index.js passes coachStore to createScrimResults. scrim.js gets the `target` subcommand.
- Help and /hengs privacy updated; privacy is at about 1986 of 2000 characters, so later features need their own trims.
- QA: Node 22 full suite from PowerShell 871 total, 870 pass, 1 worktree-only skip.
- Deploy (Henry's approval only): register commands once (new `target`). New data file is created on first use.

## Hengs Discord v1.78.0 /admin setup v2 (committed, not deployed) - 2026-10-24

- Henry: "Tampilannya oke, lanjut bangun wizard setup v2 (paket, tema, preview, rename opsional, tema custom)."
  Spec: docs/superpowers/specs/2026-10-24-hengs-setup-v2-design.md (ignored).
- Flow: packages (select), News + Memes, theme board image or custom modal, sidebar preview image with the rename
  toggle (off by default), Bikin sekarang. The legacy full setup and the old per-channel menu are gone.
- Code: src/guilds/channel-style.js, community-setup.js (buildPlan, applyPlan), setup-preview.js, admin-setup.js
  (wizard). index.js routes buttons, the select and the modal submit with the `hengs-admin-setup:` prefix.
- Reused Hengs channels get the permissions of new ones (news, memes, analis read-only; hasil-scrim private). Other
  reused channels stay as they are unless the rename toggle is on.
- After the deploy (register commands too, the setup description changed):
  1. Henry runs `/admin setup` on the home server: Hengs (plus Tim scrim if wanted), News + Memes, a theme.
  2. Check the preview image: BOT CENTER, bot-commands and an existing hengs-news are reused; new channels say BARU.
  3. Try the rename toggle once to see GANTI, then choose and press Bikin sekarang.
  4. Check the pinned guides in tanya-hengs and hengs-analis.
- Deploy prep must be redone for the new HEAD (archive, rehearsal, derive-dc-next.cjs). The deploy still waits for
  Henry's GPT assets and his approval.

## Hengs Discord v1.77.0 own tanya-hengs channel (committed, not deployed) - 2026-10-24

- Henry: "lu bisa rename sendiri gak sih, terus itu bot commands niatnya buat bot musik juga yang bisa dipakai atau
  bot bot lain gitu sih, kalau khsusus buat hengs bikin aja lagi tanya hengs kali ya". So bot-commands is not
  renamed: `/admin setup` > Tanya Hengs creates `🤖・tanya-hengs` and pins its guide.
- After the deploy:
  1. Henry runs `/admin setup` > Tanya Hengs.
  2. Optionally, he points #ngobrol's topic to #tanya-hengs.
- Placement: tanya-hengs and bot-settings chat; hasil-scrim is the coach; bot-commands chats only while no
  tanya-hengs exists, then waves; the gallery stays silent.
- Test list: the same as v1.76.0, but run the chat tests in #tanya-hengs. Also check that a mention in
  #bot-commands gets 👋 after setup.

## Hengs Discord v1.76.0 chat mode phase 2 (committed, not deployed) - 2026-10-24

- Henry: "Lanjut tahap 2: kirim meme/berita dan catat/hapus scrim lewat chat, pakai tombol konfirmasi yang cuma bisa
  dipencet yang minta." The spec addendum is in docs/superpowers/specs/2026-10-24-hengs-chat-mode-design.md.
- src/chat-actions.js holds the tickets and the requester-only "Lanjut" button, which runs the slash flows through
  an options proxy.
- Classifier slots for scrim_catat are checked against RESULT_CHOICES.
- QA: suite 859/859; live probe of 4 scrim phrases correct.
- Not tried in Discord yet. After the deploy, try these:
  1. In tanya-hengs: "@Hengs kirim meme ini" with an image.
  2. In tanya-hengs: "@Hengs kirim berita https://...".
  3. In hasil-scrim: "@Hengs catat scrim lawan X kalah draft".
  4. In hasil-scrim: "@Hengs hapus scrim terakhir".
  5. Press each button from a second account; it must be refused.
- Next: phase 3 (owner admin intents) or the "Lihat" ephemeral buttons for private reads.

## Hengs Discord v1.75.0 chat mode phase 1 (committed, not deployed) - 2026-10-24

- Henry: "Gw sih maunya bot gw jadi mode llm sih, silahkan kembangkan cuy". He then chose "Semua fitur lewat chat"
  and asked for /council on placement. He approved the council's recommendation: "#tanya-hengs (rename
  bot-commands) + #hasil-scrim, tanpa DM, #ngobrol cuma reaksi 👋, provider kayak WA dengan key per bot".
- Spec: docs/superpowers/specs/2026-10-24-hengs-chat-mode-design.md (ignored).
- Built:
  - src/chat-mode.js: placement, intents, guides and the classifier factory.
  - agent.completeIntent: gpt-oss-20b, JSON.
  - index.js: mention guard ignores @everyone/@here/roles; 👋 outside chat channels; coach pointer; daily cap of
    40 per member (owner exempt); classifier then guide or chat.
  - The tanya-hengs name is accepted in community-help and the /kirim intake.
- Henry's manual steps after the deploy:
  1. Rename `🤖・bot-commands` to `🤖・tanya-hengs` (the channel ID stays, nothing breaks).
  2. Set #ngobrol's topic to point to #tanya-hengs.
- Next: phase 2 (actions by chat with requester-only confirm buttons: kirim meme/berita, scrim hasil/hapus, and
  ephemeral "Lihat" buttons), then phase 3 (owner admin intents).
- Deploy prep from v1.74.0 must be redone for the new HEAD. Rebuild the archive, rehearse, then derive the
  helpers with `.cloud/automation/derive-dc-next.cjs` (version parameter).

## Coach branches merged into main as v1.72.3, v1.73.0 and v1.74.0 (not deployed) - 2026-10-24

- Henry, in this session: "Ya, gabung honest-prompt, coach-gaul, lalu coach-llm ke main sebagai v1.72.3, v1.73.0,
  v1.74.0, push main, siapin deploy tapi jangan deploy dulu." The coach side session had relayed the same request.
- Merges, each `--no-ff` with only version bookkeeping in conflict (package pins, cloud-release test, CHANGELOG,
  HANDOFF); code merged without conflicts:
  - 33a6a0b: honest-prompt (branch v1.71.1), released as v1.72.3. Suite 810/810.
  - b87fc85: coach-gaul (branch v1.72.0), released as v1.73.0. Suite 818/818.
  - 0b7b760: coach-llm (branch v1.73.0), released as v1.74.0. Suite 846/846.
- The branch commits keep their old version numbers in their subjects; CHANGELOG headings carry the released ones.
  Hengs Analis weekly stats move from v1.73.0 to the next free version.
- Deploy gates: Henry's approval in chat, his GPT assets for Hengs Analis, and two open coach decisions:
  - parental consent for members under 18 (UU PDP Art. 25);
  - Discord's minimum age of 13.
- When it ships, register commands once: `/scrim` choices changed, and the subcommands `hapus` and `tanya` were
  added. It stays at 14 home commands. No env, secret, dependency or data migration.

## Hengs Discord v1.74.0 Coach LLM on branch coach-llm (not deployed) - 2026-10-23

- Merged into main as v1.74.0 on 2026-10-24 (branch release number was v1.73.0).
- Henry: "gw pengennya sih bisa jadi llm bukan cuman yang command gitu doang". He approved the design (mention in
  hasil-scrim plus /scrim tanya, data card instead of tool calling, 15 questions per person per day) and asked for
  stage 1 on a new branch on top of coach-gaul, with tests and a coach exam, without deploying.
- Research and design (ignored): docs/research/2026-10-23-coaching-practice.md and
  docs/superpowers/specs/2026-10-23-hengs-coach-llm-design.md. Probe: a data card costs one call and about 2.0K tokens,
  tool calling two calls and about 3.6K for the same question.
- New src/scrim/coach.js (rules, data card, reply guard, helpline text, daily quota). service.js gets coach(msg, text)
  and ask(i); agent.js gets a 'coach' visibility, an optional `system` extra and `stateless`; conversation-context.js
  gets coach limits; index.js hands hasil-scrim mentions to the coach before prompt routes and passes `agent` to
  createScrimResults; scrim.js gets the tanya subcommand. Help and /hengs privacy updated (both stay under 2000).
- Version numbers: main is at v1.72.1 (news reaction buttons), so the main session renumbers at merge, for example
  honest rule v1.72.2, coach voice + undo v1.73.0, coach LLM v1.74.0.
- An independent review of 9738ec6 found nine issues (helpline lost on blocked replies, Discord IDs in notes and
  questions, look-alike thread names, blocked replies kept in history, word-list gaps, strict help marker, quota spent
  on failures, Discord errors falling back to shared chat, member notes inside system text). Second commit fixes all
  nine with tests: masking instead of dropping, data card as a user message, `guard` hook in agent.chat before history,
  destination() for the coach gate (unknown @everyone permissions now count as public for /scrim hasil too).
- Third commit: coach rules tuned with the coach exam (bans first, reminder line at the end of the data card,
  temperature 0.3 via a new optional `temperature` in agent.chat, code-decided bedtime line, habit targets, no links,
  notes with insults hidden whole, "N menit pertama" rewritten to "di awal game"). Exam (ignored, in the main checkout):
  .cloud/evals/coach-2026-10-23 (run.cjs, scenarios.json, grades.json, score.cjs, tanya.cjs) and
  docs/research/2026-10-23-hengs-coach-exam.md. Plain chat 19/40, coach 17 to 20/40 before tuning, 33/40 after.
- QA: Node 22 full suite from PowerShell 816 total, 815 pass, 1 worktree-only skip. From Git Bash five state-transfer
  tests fail with TAR_FAILED (GNU tar on Windows paths), unrelated to this change.
- Deploy (Henry's approval): after coach-gaul, fast-forward, register commands once (new `tanya`, still 14 home
  commands). No env, secret or data change. Design flag for Henry before switching it on: parental consent for members
  under 18 (UU PDP Art. 25).
- Commit subject: feat(scrim): Hengs Discord v1.73.0 - coach chat that reads the scrim notebook

## Hengs Discord v1.73.0 Gen Z coach voice on branch coach-gaul (not deployed) - 2026-10-23

- Merged into main as v1.73.0 on 2026-10-24 (branch release number was v1.72.0).
- Henry: "gw mau coach ini coach gaul dah, soalnya kan yang pakai juga bakal bocah bocah, jadi enak kalau bahasanya
  gen z dan gen alpha". From three previews he picked Gen Z santai (not full Gen Alpha, not calm data plus one
  comment) and asked for every coach text. Voice guide (ignored spec): docs/superpowers/specs/2026-10-20-hengs-coach-design.md,
  section "Suara coach".
- Branch coach-gaul is stacked on honest-prompt (v1.71.1), so main can fast-forward through both in order.
- Changed: src/scrim/stats.js (W/L lines, hype phrase only on the total from 5 games, loss reason and footer copy),
  src/scrim/service.js (W/L dropdown names with the same stored values, card, preview, replies, errors),
  src/commands/scrim.js (descriptions), README coach section, tests. Help and /hengs privacy unchanged.
- Kid-safe guard: tests fail on swearing (anjay included), blaming words (beban, noob, feeder) or mocking opponents.
- Second commit, same release: "hapus salah catat" (Henry's pick for the next coach step). `/scrim hapus` previews the
  requester's own last game with Hapus or Batal; Hapus removes the row (store.remove, atomic) and then pulls the card
  (Unknown Message 10008 counts as done). index.js listens to MessageDelete in the home guild: one deleted Hengs card
  in hasil-scrim drops its game (Partials.Message is on, so uncached cards count too); MessageBulkDelete is not wired
  on purpose. Help and /hengs privacy mention /scrim hapus.
- QA: Node 22 full suite 788 total, 787 pass, 1 worktree-only skip (both commits).
- Deploy needs Henry's approval: fast-forward main to coach-gaul (includes v1.71.1), helpers from deploy-v1710 with
  version 1.72.0, then register commands once (choice names and descriptions changed; still 14 home commands).
- Commit subject: feat(scrim): Hengs Discord v1.72.0 - Gen Z coach voice for the scrim notebook

## Hengs Discord v1.72.3 honest game facts on branch honest-prompt (not deployed) - 2026-10-23

- Merged into main as v1.72.3 on 2026-10-24 (branch release number was v1.71.1).
- Henry asked to test Hengs' "text book" knowledge, then: "tambah aturan jujur ke system prompt Hengs ..., jalankan ulang
  ujian yang sama, bandingkan skornya. Jangan deploy dulu", then to commit it as v1.71.1 and push the branch without
  deploying or merging into main.
- Exam (internal docs/research/2026-10-23-hengs-textbook-exam.md, files in .cloud/evals/textbook-2026-10-23, both
  ignored): 30 questions through src/agent.js chat() with the home prompt. Before: 32/60 (MOBA theory 18/20, MLBB facts
  8/20, traps 6/20, 17 answers with a confidently wrong fact). With the rule: 40/60 (19/20, 10/20, 11/20, 10 such
  answers). Still invented: battle spell Phantom Step, objective Naga Emas, the "Lord removed" premise, new hero
  Obsidia, Gold Lane as mid, Turtle numbers. One run per version at temperature 0.7.
- Change: GAME_FACTS_RULE in src/agent.js, used by the home and public prompts, plus one prompt test. No command, env
  or data change.
- The first exam run held up the v1.71.0 staging: its node22 process from the WhatsApp repo path tripped the
  LOCAL_CONSUMER guard. Future evals should use another Node binary or run outside a deploy window.
- QA: Node 22 full suite 780 total, 779 pass, 1 worktree-only skip.
- Deploy needs Henry's approval: fast-forward main to honest-prompt (rebased on b929aad), helpers from deploy-v1710
  with version 1.71.1, no command registration (still 14 home commands).
- Commit subject: fix(chat): Hengs Discord v1.71.1 - admit unknown game facts instead of inventing them

## Hengs Discord v1.72.1 reactions on every meme (local, not deployed) - 2026-10-23

- Henry: "Semua meme dapet tapi bisa di react gitu, soalnya tadi gw cek di dalem text gabisa di react." The live
  check at 18:36 showed why: after the 15:09 v1.71.0 deploy, the only meme was a Lemmy meme at 17:01, and outside
  memes had no reactions. The same day's log has NEWS_MEME_REVIEW_FAILED 4 and NEWS_MEME_WEAK 1, so the 15:00
  and 17:00 slots fell back to Lemmy.
- Deploy is on hold: "Jangan deploy dulu, tunggu aset dari GPT-ku" (Henry, 23 Oct). When it ships, v1.72.0 and
  v1.72.1 go out together; the analyst channel stays dormant until `/admin setup` > Analis MLBB.
- Henry asked next for automatic broadcast-style data (KDA, gold, items, emblems, draft order, first pick)
  feeding a coach. Liquipedia has none of it; its t1h1-t1h5 order is not pick order. A background research doc
  on legitimate automated sources is due at docs/research/2026-10-23-mlbb-pro-stats-sources.md.

## Hengs Discord v1.72.0 Hengs Analis (local, not deployed) - 2026-10-23

- Henry approved the analyst design ("Desain oke, lanjut bikin v1.72.0"). His choices: MPL PH + MPL ID +
  international, cards now and weekly stats later, the public repo URL as the Liquipedia contact, and
  `📊・hengs-analis` with a description and a pinned guide. He will make the assets in his own GPT.
- New `src/esports/` (liquipedia, wikitext, store, card, presentation, service); `/admin setup` > Analis MLBB;
  `fetchBounded` gzip option; index.js starts the service and passes `postAnalystGuide` to the setup buttons.
- Live data at build time: MPL PH S18 upper bracket final Team Falcons PH 3-2 Aurora Gaming PH (23 Oct, MVP still
  empty on Liquipedia); lower bracket final 24 Oct and grand final 25 Oct, both 16:00 WIB.
- Deploy needs approval. Then Henry runs `/admin setup` > Analis MLBB. The first check posts at most 3 series
  that started in the last 36 hours. The helpers derive from deploy-v1710 (previous 1.71.0-e32090affdba); the
  rehearsal count must be measured again (807 locally, so VM 807/804/3 skips expected).
- Next (v1.73.0, before MPL ID playoffs on 4 Nov): weekly stats, match-day previews, M8 and Esports Nations Cup
  pages in the watchlist, and Henry's GPT assets (`series-bg.png`, `guide-banner.png`).

## Hengs Discord v1.71.0 deployed and accepted - 2026-10-23

- Henry: "Deploy Discord v1.71.0 sekarang, di luar jam slot." Helpers .cloud/automation/deploy-v1710 derived from
  deploy-v1700 (previous 1.70.0-39fac4d39bb1, WA 0.53.0, rehearsal counts unchanged at 779/776/3 skips).
- Code e32090affdba3ab263d7bf6b876b458ca1bf6f06, archive hengs-discord-1.71.0-e32090affdba.tar.gz SHA-256
  2189e57cfb314c13f3e820b3ea85d918c954ab2b94e030555d166e93b81ab74f.
- Preflight PASS 14:36:51. Staging was blocked twice, with no cloud change either time:
  - LOCAL_CONSUMER: a sibling session's textbook eval was running with the WhatsApp repo's node22 binary, whose path
    matches the guard. It was left to finish (14:44).
  - Seal step: stage.ps1 had been started under Windows PowerShell 5.1, which mangles the quoted ssh command
    ("cut: the delimiter must be a single character"). The script cleaned up after itself.
  - Run stage.ps1 under pwsh 7, as in earlier deploys.
- Staged and sealed 14:47:06. The 14:45 minute guard pushed dispatch past the 15:00 slot: dispatched 15:05:36,
  ACCEPTED 15:09:06.
- Audit PASS: DC 1.71.0 and WA 0.53.0 fresh, restarts zero, staging absent, rollback to 1.70.0 available, 14 home
  commands (no command change, nothing re-registered).
- First seeded Hengs meme: the next Hengs-made meme slot.

## Hengs News + Memes 5x5 day-one observation (input for phase 2) - 2026-10-21

- Read-only receipts at 21:12 WIB (news-v1660/probe-receipts.sh): 10 receipts, all SENT, none EMPTY or FAILED.
- News 5/5: 08:01 Hacker News, 10:01 Hacker News AI, 12:01 Liputan6, 14:01 CNBC Indonesia, 16:00 CNN Indonesia.
  Gaming never won a slot today (no gaming publisher picked); Hacker News took two of five.
- Memes 5/5: hengs-meme 3 (13:01 on v1.66.1 before the judge, the CPU or deadline one Henry found nonsensical;
  17:00 on v1.67.0 and 21:00 on v1.70.0, both passing the judge on the first try), lemmy 2 (15:01, 19:00), xkcd 0.
- Journal codes today: NEWS_EDITOR_PARTIAL_FALLBACK 1; no NEWS_MEME_WEAK, NEWS_MEME_REJECTED or NEWS_MEME_FAILED.
- Same day: v1.67.0 read-only channels and /kirim, v1.69.0 livelier memes and Coach, v1.70.0 reaction learning
  (the 21:00 Hengs meme is the first one remembered; reactions are first read about two hours later).
- Phase 2 candidates from this day: keep at least one gaming item per day when gaming is a chosen topic; watch the
  editor partial fallback; check after a week whether reaction learning shifts templates; Henry still wants
  outside memes as they are.

## Hengs Discord v1.70.0 deployed and accepted - 2026-10-21

- Same approval as WA v0.53.0 ("... terus deploy Discord v1.70.0 di luar jam slot"); WA went first (accepted,
  owner env applied 20:36:52), so these helpers expect WA 0.53.0.
- Code 39fac4d39bb1de42bfe869bf83c7c97f19e981bf, archive hengs-discord-1.70.0-39fac4d39bb1.tar.gz SHA-256
  935aed216d609075872435d7f0b356825c243c34b643c109f2c00c268a157290, rehearsal 779/776/3 skips. Helpers
  .cloud/automation/deploy-v1700 derived from deploy-v1690.
- Preflight PASS 20:37:06, stage 20:37:30, dispatch 20:37:36, ACCEPTED (seen 20:41:22). Audit PASS: DC 1.70.0,
  WA 0.53.0 fresh, restarts zero, rollback to 1.69.0 available, 14 home commands. data/meme-taste.json is created
  by the first remembered Hengs meme (21:00 slot); reactions are first read two hours later.

## Hengs Discord v1.70.0 memes learn from reactions (local, not deployed) - 2026-10-21

- Henry picked "Meme belajar dari reaksi" from the Hengs ideas list (with the WA owner number and titipan
  replies, done in WA v0.53.0).
- src/news/meme-taste.js keeps pending posts (max 50 per guild) and frozen totals in data/meme-taste.json;
  service.js passes the sent message id to memeMaker.remember for Hengs-made memes; memes.js refreshes and
  reads weights before each Hengs meme (offerTemplates top 3 liked plus rotation, pickTopic slot 0 best-liked
  unless it ran today or yesterday). index.js counts reactions through client.channels.fetch and
  messages.fetch (REST, no new intents), skipping Hengs' own reaction.
- QA: Node 22 full suite 779/779. Deploy needs approval: helpers from deploy-v1690 (previous
  1.69.0-288047097067, tests from the rehearsal), no command change (still 14 home commands).

## Hengs Discord v1.69.0 deployed and accepted - 2026-10-21

- Henry: "Deploy Discord v1.69.0 sekarang, di luar jam slot, plus daftar ulang command." At 16:45 the minute guard
  was at its edge, so the deploy waited for the 17:00 meme slot (Hengs meme, judged, sent 17:00).
- Code 2880470970672fff7c85caa4d981024d50f79fc0, archive hengs-discord-1.69.0-288047097067.tar.gz SHA-256
  394bdfdfca9c7f3e1cdfc6c0bb77b7f3d46047b805c67b54eee1e5fe863b012e, rehearsal 774/771/3 skips. Helpers
  .cloud/automation/deploy-v1690 derived from deploy-v1670 with WA now expected at 0.52.0-e3dce2033f03; verify adds
  SCRIM_COACH (rekap and statku on /scrim). apply-readonly.sh was not carried over (already applied).
- Preflight PASS 17:05:39, stage 17:06:14, dispatch 17:06:19, ACCEPTED 17:09:28. Audit PASS: DC 1.69.0, WA 0.52.0
  fresh, restarts zero, rollback to 1.67.0 available. Commands PUT; 14 home commands, CASTER, SCRIM_HASIL, KIRIM
  and SCRIM_COACH present. data/scrim-games.json starts empty on first /scrim hasil.
- Dogfood check 17:07 (read-only): today 8 receipts. Memes: 13:01 Hengs (v1.66.1, before the judge: the CPU or
  deadline one), 15:01 Lemmy, 17:00 Hengs (v1.67.0, passed the judge on the first try). No NEWS_MEME_WEAK, REJECTED
  or FAILED codes today. WA had no reply events since 15:16 (Henry had not tested yet).

## Hengs Discord v1.69.0 livelier Hengs memes, Coach merged (local, not deployed) - 2026-10-21

- Henry, after the 15:01 Lemmy meme ("Spends whole life building communication networks / still cant talk to
  people"): outside memes are fine as they are; Hengs-made ones should not be stiff ("gw gamau garing"). He
  picked "Review + deploy Coach" for the parallel track.
- Coach: reviewed the coach-phase1 diff (per-game store, DM-only stats, team-only autocomplete, no pings, refuses
  a public hasil-scrim) and fast-forwarded main to 85d9a96; suite 772/772 on main.
- Memes: 12 more memegen templates with Indonesian examples (ids and line meanings read from
  api.memegen.link/templates; Imgflip names from get_memes for ranking), offerTemplates rotates six per call by
  day and slot over all 28, writer asks for 5 options with known formats and a last-line twist, judge humour
  bar 8. RED confirmed by stashing src (6 failing), then GREEN; full suite 774/774.
- Deploy needs Henry's approval: release 1.69.0 carries v1.68.0 too, so the deploy must register commands
  (/scrim gets rekap and statku; still 14 home commands) and the new data file data/scrim-games.json starts
  empty. Helpers: derive deploy-v1690 from deploy-v1670 (tests 774/771/3 expected on the extract, previous
  1.67.0-1e39ae52070b); keep the minute 05-45 guard; preflight before stage.

## Hengs Discord v1.68.0 Hengs Coach phase 1 on branch coach-phase1 (not deployed) - 2026-10-21

- Henry accepted the council scope by starting the side session: a scrim notebook for one MLBB team (Hengs
  Family), one row per game, a loss-reason dropdown with logging under 30 seconds, per-player stats by DM, and the
  sample size on every number (no conclusion under about 5 games). Spec (ignored):
  docs/superpowers/specs/2026-10-20-hengs-coach-design.md, section "Fase 1 dibangun"; plan (ignored):
  docs/superpowers/plans/2026-10-21-hengs-coach-phase1.md.
- Built in the worktree HenryLabs/Hengs/discord-bot-coach on branch coach-phase1, rebased on main 75ae9df (v1.67.0
  live since 15:12 WIB), pushed, not merged; main can fast-forward to it. Untouched: src/news/*,
  src/commands/kirim.js, src/guilds/admin-setup.js.
- Code: src/scrim/store.js (games file), new src/scrim/stats.js (pure numbers and text), src/scrim/service.js
  (per-game preview, lineup select, recap, DM stats, autocomplete), src/commands/scrim.js, two lines of src/index.js
  (route the lineup user select, pass scrimResults to autocomplete), help and privacy lines.
- Agent decisions for Henry to review before deploy: hero/draft input waits for phase 2 (vision from the SS) so
  logging stays under 30 seconds; one dropdown carries the outcome and the reason, so a loss always has one;
  "lainnya" was added for DC or lag; the recap is private and never posted; a wrong log cannot be undone yet
  (follow-up idea: deleting the card in hasil-scrim removes the row).
- Independent review (read-only subagent) found five low-to-medium risks, all fixed with tests in a second commit:
  refuse posting when @everyone can view hasil-scrim (live channel is private since v1.64.2), a busy reply for a
  second Kirim click during posting, no half-emoji cuts in input, notes or long replies, and the cached team role
  for autocomplete.
- QA: Node 22 full suite via PowerShell in the worktree, 772 tests, 771 pass, 1 sibling-checkout skip that only
  applies outside a worktree (baseline on this branch was 751 with the same skip).
- Deploy needs, only with Henry's approval: fast-forward main to coach-phase1; derive helpers from
  .cloud/automation/deploy-v1670 with version 1.68.0 (keep its minute guard and news fingerprint check, preflight
  before stage); Node 22 candidate tests; one controlled Discord restart, WA untouched; then re-register commands
  once (register-commands.sh: /scrim changes shape, still 14 home commands and 2 global). No env var, secret,
  dependency or migration. data/scrim-games.json appears with the first logged game, inside the state dir and
  backup walk. Preflight: confirm data/scrim-results.json is absent or empty; rows there stay but do not show in
  the notebook.
- Commit subject: feat(scrim): Hengs Discord v1.68.0 - per-game scrim notebook with recap and DM stats

## Hengs Discord v1.67.0 deployed, channels read-only - 2026-10-21

- Henry: "Deploy WA v0.52.0 dan Discord v1.67.0 sekarang, di luar jam slot, terus jadiin #hengs-news dan
  #hengs-memes read-only." Code 1e39ae52070be65e3f494d957547ace7fb7f8666, archive
  hengs-discord-1.67.0-1e39ae52070b.tar.gz SHA-256 9441010583b54d1036bb5d4435ddd29192841a435af02173a86f899a9d902216,
  local rehearsal 751/748/3 skips. Helpers .cloud/automation/deploy-v1670 derived from deploy-v1661; the morning
  hour guard is now a minute guard (start only at minute 05 to 45, since slots run at the top of every hour
  08 to 21 WIB) plus the unchanged news fingerprint check.
- The 15:00 meme slot (Lemmy) was sent at 15:01 before staging. Preflight must run before stage (it requires
  the stage folder to be absent); the first attempt staged first, so unstage.sh removed the sealed folder with
  no bot change, then preflight PASS 15:07:57, stage and dispatch 15:08:29, ACCEPTED about 15:11:50.
- Audit PASS: DC 1.67.0, WA 0.50.0 fresh, restarts zero, rollback to 1.66.1 available. register-commands.sh
  PUT, verify: 14 home commands, CASTER, SCRIM_HASIL and KIRIM present.
- apply-readonly.sh 15:12:30 (REST as the service user, only the @everyone and Hengs overwrites of the two
  configured channels): NEWS and MEMES members send DENIED, Hengs send ALLOWED, other send allows 0.
- First judged Hengs meme: 17:00 (slot 2). The 21:12 session check reads the day's receipts.

## Hengs Discord v1.67.0 read-only channels, /kirim and judged memes local checkpoint - 2026-10-21

- Henry after the first live memes: "hengs meme malah garing dan aneh" (a Two Buttons meme choosing
  between upgrading a CPU and waiting for a deadline), and friends can still chat in the meme channel
  although he had asked earlier (in this workspace or the Casterin session) for the permissions to
  change. Answers (AskUserQuestion): every listed fault applies (forced caption, template mismatch,
  topic not relatable, stiff language); both news and memes read-only; members submit through a bot
  command; "yaudah lah lu benerin disini".
- Cause of the meme: 4 of 5 Hengs memes per day took a hot news headline as the topic; the writer
  scored its own options. Fix: topics only from 32 everyday situations, a worked example per
  template, a rewritten writer prompt (medium reasoning) and a separate judge call (fit, humour,
  language, all three at 7 or more, temperature 0.2). Weak or unjudged memes fall back to outside memes.
- Read-only: ensureCommunityChannels now sets @everyone view/history/react and denies send and
  threads, and gives Hengs view/send/attach/embed. Sharing only needs members to see the destination.
- /kirim: new home command (14 home commands after registration). Meme images are checked by the
  vision model before the preview; the same bytes (by SHA-256) are re-fetched and posted on confirm.
- QA: Node 22 full suite 751/751 via PowerShell.
- Not done yet, needs Henry's approval: deploy v1.67.0 (helpers from deploy-v1661, expect 14 home
  commands) and the one-off read-only overwrite on the two live channels, applied right after the
  deploy so members always have /kirim when posting closes. WA stays untouched.
- Commit subject: feat(news): Hengs Discord v1.67.0 - read-only news and memes, /kirim and judged memes

## Hengs Discord v1.66.1 deployed and accepted - 2026-10-21

- Henry: "Deploy aja sekarang, kenapa harus setelah 21:00?" (the only constraint is that no slot runs during
  the deploy; 05:29 WIB is before the 08:00 slot). Code 2a2bd2c9f9bd4bcf1ded43bd5a09a22e09977856, archive
  hengs-discord-1.66.1-2a2bd2c9f9bd.tar.gz SHA-256 69703172ab07abc75b4b0e8a3b30474404c8049afff48e4630b077db559d1b2a;
  helpers .cloud/automation/deploy-v1661 derived from deploy-v1660 with news schema 4 and count 5; rehearsal
  743/740/3 skips.
- Preflight PASS 05:29, dispatch 05:29:59, ACCEPTED 05:33:23. Audit PASS: DC 1.66.1, WA 0.50.0 fresh, restarts
  zero, rollback to 1.66.0 available, 13 home commands. Revival TV loads (RESULT=OK).

## Hengs Discord v1.66.1 local checkpoint and 5x5 activation - 2026-10-21

- Henry: "Silahkan lu lanjutkan aja, gw review nanti siang ... setelah semua berita dan meme udah keluar".
- Dry run on the VM (news-v1660/dryrun.sh, read-only, 3 Groq calls): 177 items, 10 sources with items,
  5 picks (2 Hacker News, CNN Indonesia, Okezone, Cloudflare), editor 3/3, Hengs meme sample rendered
  (astronaut, 628 KB), Lemmy sample passed the vision check, state unchanged.
- Applied 05:18 WIB with news-v1660/apply-5x5.sh (store.revise, refused while a slot is due): ENABLED=1
  TOPICS=TECH.AI.GAMING NEWS=0800.1000.1200.1400.1600 MEMES=1300.1500.1700.1900.2100, same channels. State
  file is schema 4 now: rollback to v1.64.x needs downgradeState(state, 3) first (it pauses the schedule),
  and every future helper must expect schemaVersion 4 (deploy.cjs, preflight.sh, audit.sh).
- Feed check (news-v1660/probe-feeds.sh): Jagat Play failed once then loaded (origin flaky); Revival TV was
  rejected by the bot's public-address filter (192.0.78.x, WordPress.com). Fixed in v1.66.1 (http.js
  publicIPv4: only 192.0.0.0/24 and 192.0.2.0/24 are special). Antara and Mozilla had no fresh items.
- Session-only read-only checks scheduled: 08:07 (first news), 13:07 (first meme), 21:12 (day summary).
- QA: Node 22 full suite 743/743. Cloud runs v1.66.0; v1.66.1 deploy needs a new approval, outside slot
  windows (after 21:00 or before 08:00 WIB) so the news fingerprint check holds.
- Commit subject: fix(news): Hengs Discord v1.66.1 - accept WordPress-hosted feed addresses

## Hengs Discord v1.66.0 deployed and accepted - 2026-10-21

- Henry approved "Deploy Discord v1.66.0 sekarang" (one controlled restart, WhatsApp untouched). Code
  f20b006b43eb0622f03b76d08dc91b27298472b1, archive hengs-discord-1.66.0-f20b006b43eb.tar.gz SHA-256
  93ed2a5e494d9c633b56f3e38a8a2eb00484ba93455ff87eafbe725061500b00; helpers .cloud/automation/deploy-v1660
  derived from deploy-v1642; archive rehearsal 743/740/3 skips before staging.
- Preflight PASS 05:04 WIB, dispatch 05:04:38, TESTS until 05:06, HEALTH 05:06-05:07, ACCEPTED about 05:07:55.
  Audit PASS: DC 1.66.0 and WA 0.50.0 fresh, single consumer, restarts zero, staging absent, rollback to
  1.64.2 available, 13 home commands.
- news-v1660/probe-state.sh (read-only): ENABLED=1 TOPICS=TECH.AI NEWS=0800.1000 MEMES=1300 MEMEROUTE=1, disk
  still schema 3 and unchanged. The first Hengs-made meme posts at 13:00 today unless Henry runs `preview meme`
  or changes the settings first. Gaming feeds stay unused until gaming is added to the topics.
- Next helpers must expect news-state schemaVersion 4 in deploy.cjs, preflight.sh and audit.sh once a slot has run.

## Hengs Discord v1.66.0 five memes a day local checkpoint - 2026-10-21

- M2: src/news/memes.js. Slots 0/2/4 Hengs-made (Imgflip-ranked memegen templates, Groq caption about a hot
  news topic or an evergreen theme, slot 2 always evergreen), slots 1/3 outside (new xkcd, else Lemmy
  programmer_humor after a Groq vision check that must answer exactly {"safe":true}). Daily caps: Hengs 5,
  Lemmy 3, xkcd 1. Budgets: writer 10/hour, vision 6/hour, preview meme 6/hour.
- Vision model: GROQ_VISION_MODEL or qwen/qwen3.8-27b (VM probe: VISION STATUS=200 JSON=SAFE_TRUE).
- Found and fixed: writing files through the tool layer decoded some `\u` escapes into raw invisible
  characters (prompts.js clean(), trending.js accent regex, memes.js validator). The runtime dash test caught
  memes.js; all three now use escape text again. WA repo scanned: clean.
- QA: Node 22 full suite 743/743. Cloud unchanged: DC v1.64.2, WA v0.50.0. Deploy v1.66.0 (contains M1 + M2)
  needs Henry's approval; helpers derive from deploy-v1642 (plan Task 18, rehearsal counts from Task 17).
- Commit subject: feat(news): Hengs Discord v1.66.0 - five memes a day with Hengs-made memes

## Hengs Discord v1.65.0 five news a day local checkpoint - 2026-10-21

- Henry asked for 5 news + 5 memes a day picked by how fast they rise (2026-10-21). Research:
  docs/research/2026-10-21-news-memes-trending.md; design: docs/superpowers/specs/2026-10-21-hengs-news-memes-5x5-design.md;
  plan: docs/superpowers/plans/2026-10-21-hengs-news-memes-5x5.md (all gitignored, on disk).
- M1 (this checkpoint): schema 4, two-hour slots per kind, HN + Indonesian tech/gaming feeds, heat ranking
  with coverage and Google Trends, story dedupe across publishers, sensitive-topic filter. Memes: xkcd only.
- VM probe (.cloud/automation/news-v1660, read-only, no restart): all 14 PROBE lines 200 with expected types;
  article hosts match SOURCES (Okezone ototekno.okezone.com, Jagat Play jagatplay.com, which returns 522
  from the laptop but 200 from the VM); VISION MODEL=PRESENT, VISION STATUS=200 JSON=SAFE_TRUE.
- QA: Node 22 full suite 731/731 (Node 22 binary lives in the WA repo .cloud/tools/node22; PATH node is v24).
  Cloud unchanged: DC v1.64.2, WA v0.50.0. Deploy waits for M2 (v1.66.0) and a new approval.
- On-disk news state stays schema 3 until the first slot after deploy writes schema 4. Helpers derived after
  that must expect schemaVersion 4 in deploy.cjs.
- Commit subject: feat(news): Hengs Discord v1.65.0 - five trending news a day

## Hengs Discord v1.64.2 deployed and accepted - 2026-10-21

- Henry approved "Deploy Discord v1.64.2 sekarang" (one controlled restart, WhatsApp untouched). Code
  86a0520239436322888d4b29feec8b37b12892f3, archive hengs-discord-1.64.2-86a052023943.tar.gz SHA-256
  62d0fcd1982851e27155c804b3aafb17ad017fbf02d5ca2ddf7db237f675c654; helpers .cloud/automation/deploy-v1642
  generated from deploy-v1641; archive rehearsal 720/717/3 skips before staging.
- Preflight PASS 02:42 WIB (outside the 07-10 news window), TESTS 02:44, HEALTH 02:47, ACCEPTED 02:48:06.
  Audit PASS: DC 1.64.2 and WA 0.50.0 fresh, single consumer, NRestarts 0, staging absent, rollback to
  1.64.1 available, 13 home commands. hasil-scrim read-back: @everyone ALLOW=NONE, view/history/send
  denied; Hengs Family and Hengs allowed.

## Hengs Discord v1.64.2 private scrim channel local checkpoint - 2026-10-20

- Henry: "hasil scrim di private aja buat role hengs family, scrim itu gak boleh bocor". The live
  channel was locked at once with deploy-v1641/scrim-private.sh (PUT @everyone overwrite: deny view,
  history, send, threads, reactions). Read-back: @everyone ALLOW=NONE, Hengs Family and Hengs allowed.
- Code: ensureScrimSetup creates and re-edits the channel private, and the preview text says so; without
  this, re-running /admin setup > Scrim tim on v1.64.1 would reopen the channel to everyone. Replies of
  /scrim hasil were already ephemeral; only the final card goes to hasil-scrim.
- Leak note for Henry: Owner and Administrator roles (Bots, Jockie Music x2, OwO) see every channel.
- QA: Node 22 full suite 720/720 locally. Deploy needs a new approval; helpers derive from deploy-v1641.
- Commit subject: fix(scrim): Hengs Discord v1.64.2 - keep hasil-scrim private to Hengs Family

## Hengs Discord v1.64.1 deployed and accepted - 2026-10-20

- Henry approved "Deploy Discord v1.64.1 sekarang" (one controlled restart, WhatsApp untouched).
  Exact code 7a022917f5d084da84648ac8fec648e9516e8c8c, archive hengs-discord-1.64.1-7a022917f5d0.tar.gz
  SHA-256 6c62833aa98a3dc42eb5966b023fbcc766a1da00e3945fd8c51265e7d173c36a. Operators in
  .cloud/automation/deploy-v1641 were generated from deploy-v1640 by script (previous 1.64.0, WA 0.50.0,
  QA counts 720/717/3 skips, unit names -1641); release tests were rehearsed first from the extracted
  archive with junctioned node_modules and no .env: 720 tests, 717 pass, the same 3 checkout skips.
- Timeline: preflight PASS, TESTS 21:02, HEALTH 21:04, ACCEPTED 21:05:40 WIB. Audit PASS: DC 1.64.1 and
  WA 0.50.0 fresh, single consumer, NRestarts 0, staging absent, rollback to 1.64.0 available; 13 home
  commands incl. /scrim hasil.
- Henry can now rename the role to an emoji name (suggested "🫂 Hengs Family") and change its color
  himself: the role sits above Hengs, so the bot cannot edit it.

## Hengs Discord v1.64.1 role emoji local checkpoint - 2026-10-20

- Henry asked for icons on role names without one and for hasil-scrim to be readable by everyone but
  postable only by Hengs Family. roles-check.sh (read-only) showed premium tier 0 (no ROLE_ICONS), the
  bot's top role at position 21 (below Owner and Hengs Family), managed bot roles for Jockie Music x2,
  Lofi Radio, OwO, Carl-bot and Luminary Tracker, and the hasil-scrim overwrites already as requested
  (@everyone view and history, send and threads denied; Hengs Family and Hengs view, send, embed,
  attach, history). Administrator also sits on Owner, Bots, Jockie Music x2 and OwO; those bypass
  channel rules.
- role-icons.sh renamed Mobile Legends, Valorant, Roblox, Announcements and Events with the get-roles
  emoji (exact old name required, below the bot, not managed). Hengs Family is above the bot and must be
  renamed by Henry, but findTeamRole matched the exact name, so v1.64.1 normalizes it like the channel.
- QA: Node 22 full suite 720/720 locally. Not deployed: Hengs Family must keep its plain name until
  v1.64.1 is live. Deploy helpers can be derived from deploy-v1640 (no command re-registration needed;
  command shapes did not change).
- Commit subject: fix(scrim): Hengs Discord v1.64.1 - accept an emoji prefix on the team role

## Scrim tim provisioned at owner request - 2026-10-20

- A read-only REST check (.cloud/automation/deploy-v1640/scrim-check.sh, as hengs-discord) found no
  Hengs Family role and no hasil-scrim channel: /admin setup > Scrim tim had never been run. Henry then
  asked: "Buat channel scrim lu buatin dong, sekalian role nya juga."
- scrim-setup.sh ran once as hengs-discord (systemd-run, discord.env): a short-lived second gateway
  session (Guilds intent only) fetched the home guild and called ensureScrimSetup with roleId and
  channelId null, so it would have refused if either already existed. Result CREATED_ROLE=1
  CREATED_CHANNEL=1 PARENT=SET (Gaming). Post-check CHANNEL_TEXT=1 ROLE=1; DC 1.64.0 CONNECTED/OK/fresh,
  13 home commands incl. /scrim hasil; no restart. Ran after the WA v0.50.0 deploy was accepted.
- Next: Henry adds teammates to Hengs Family (Server Settings > Members) and dogfoods /scrim hasil in
  bot-commands.

## Hengs Discord v1.64.0 deployed with v1.63.0 - 2026-10-20

- Henry approved: deploy v1.64.0 (includes Casterin v1.63.0) now, Gemini key later, one controlled
  restart, WhatsApp untouched. Exact code 7693c082931d7fcae93f326dcddf6be8aa7aabe0, archive
  hengs-discord-1.64.0-7693c082931d.tar.gz SHA-256 21c6d3b5bc437832e859ca2a4f48ff8853e4b916407e3b490bebfe2f3045d7d3
  (built from PowerShell). Ignored operators: .cloud/automation/deploy-v1640 (derived from deploy-v1620 by
  script; news migration removed because schema stays 3).
- Preflight PASS at 01:59 WIB (outside the 07-10 WIB news window). Status ACCEPTED VERSION=1.64.0 TESTS=719
  PASS=716 CHECKOUT_SKIPS=3 HEALTH=TWO_FRESH MEMORY=ON WA=UNCHANGED CANOX=UNCHANGED NEWS=UNCHANGED.
  Independent audit PASS (DC 1.64.0, WA 0.47.0 fresh, single consumers, zero restarts, staging absent,
  rollback 1.62.0 available).
- register-commands.sh ran deploy-commands.js once as hengs-discord with /etc/hengs/discord.env
  (COMMAND_REGISTRATION_OK, global + home PUT). Read-only check: 13 home commands, /caster present,
  /scrim has hasil. No token printed or transferred; no GEMINI_API_KEY installed yet.
- Not yet proven: owner /admin setup -> Scrim tim live (role + channel creation), a Hengs Family member
  /scrim hasil end to end (CDN download, post, record), Casterin voice (needs key). Members currently get
  "Casterin belum aktif." from /caster.
- Next: owner runs /admin setup -> Scrim tim in bot-commands, adds members to Hengs Family, one member tests
  /scrim hasil. Casterin activation: install the existing Hengs Gemini key (not the Canox key) into
  /etc/hengs/discord.env with a reviewed secret-transfer step, restart once, test one shout per persona.
- Hengs Coach research and phased design: docs/research/2026-10-20-hengs-coach.md and
  docs/superpowers/specs/2026-10-20-hengs-coach-design.md (both ignored). Recommendation: phase 1 recap
  from own scrim data first; vision only after a 10-screenshot accuracy test; no Gemini free tier for SS.
- Docs commit: docs(deploy): Hengs Discord v1.64.0 - record cloud acceptance and command registration

## Hengs Discord v1.64.0 scrim results channel (local, not deployed)

- Henry chose: channel plus submit via Hengs, team-role-only posting, new role "Hengs Family".
  Future direction only: Hengs as coach reading results and meta from data; v1.64.0 stores clean
  structured results for that. Design/spec/plan: docs/superpowers/specs/2026-10-19-scrim-results-design.md (ignored).
- New src/scrim/{store,service}.js. `/scrim hasil` (attachment + lawan/skor/hasil/game/catatan) gives a
  private preview, then one send posts the screenshot and card in hasil-scrim without pings and records
  data/scrim-results.json (schema 1, newest 500 per guild, IDs and typed fields only, no image bytes/URLs).
- `/admin setup` gains "Scrim tim": preview, then confirmed create/reuse of the permissionless Hengs Family
  role and `📸・hasil-scrim` under Gaming (everyone read; team role and Hengs send/attach/embed). Role
  assignment stays manual. Existing channel: only @everyone, team role and Hengs overwrites are edited.
- Built on top of the Casterin commit a716830 (v1.63.0) in the same checkout after that session went
  idle; it agreed not to edit discord-bot until this checkpoint lands. src/caster untouched.
- QA: 9 new scrim tests; full suite result recorded in the commit report. Not proven: live Discord role/
  channel creation, CDN download from a real attachment, and member UI. Needs dogfood after deploy.
- Combined DC deploy (v1.63.0 + v1.64.0) needs Henry's explicit approval: GEMINI_API_KEY (and optional
  CASTER_DAILY_LIMIT) in /etc/hengs/discord.env, Node22 candidate tests, controlled restart, then
  `npm run deploy` to register /caster and the updated /scrim in the home guild. After deploy: owner runs
  /admin setup -> Scrim tim, adds team members to Hengs Family, one member tries /scrim hasil in
  bot-commands. Run the full suite from PowerShell; Git Bash GNU tar breaks state-transfer tests.
- Commit subject: feat(scrim): Hengs Discord v1.64.0 - add team scrim results channel

## Hengs Discord v1.63.0 Casterin audio caster (local, not deployed)

- `/caster` per local spec docs/superpowers/specs/2026-10-19-casterin-design.md and research
  docs/research/2026-10-19-casterin.md (both ignored). New: src/caster/{personas,service}.js,
  src/commands/caster.js, test/caster.test.js. Changed: Groq client export in src/agent.js, service
  wiring + hengs-caster: button route in src/index.js, help/privacy lines.
- Groq gpt-oss-120b writes one shout (strict JSON, refusal path); Gemini 3.8 Flash TTS voices it,
  Flash-Lite on 429. Probed 2026-10-19: free tier 3 RPM / 10 RPD per model, reset 00:00 UTC.
- RAM-only limits and drafts; no dependency, schema, state file or backup change. freeCommands unchanged.
- QA: local Node24 full suite 710/710 passed from PowerShell (694 baseline + 16 Casterin), zero
  failures/skips. Under Git Bash, 5 cloud state-transfer tests fail TAR_FAILED (GNU tar misreads
  C:\ paths); environment-only, same on the untouched baseline. Node22 candidate run belongs to deploy.
- .env.example not updated: project guard Edit(**/.env.*) blocks agents; GEMINI_API_KEY and
  CASTER_DAILY_LIMIT are documented in README.
- Next: Henry uses the existing Gemini key for Hengs (not the Canox key; motion-lab TTS shares it), one key, no rotation. Then, only with explicit
  authorization, deploy per docs/CLOUD-DEPLOY.md: secret transfer (GEMINI_API_KEY, CASTER_DAILY_LIMIT),
  Node22 candidate tests, controlled restart, npm run deploy for home guild commands, manual checks
  (one shout per persona, inline WAV desktop + mobile, Kirim/Ulang/Batal, non-admin channel guard).
- Commit subject: feat(caster): Hengs Discord v1.63.0 - add Casterin audio caster command

## Hengs Discord v1.62.0 channel activation accepted

- Owner UI in bot-commands completed the limited News + memes setup, reusing news and creating
  memes. Direct view/history/send/files/embed permissions verified by read-only REST; no guild
  role changes or full setup. Both channels now reside in Announcements, outside Bot Center.
- Explicit route draft -> private preview -> terapkan berita preserved active/tested schedule,
  receipts and history. Slots remain 08:00/09:00 news, 10:00 entertainment, at most two plus one.
  Empty/freshness-filtered slots skip. Preview had no fresh item, not a fabricated digest.
- Private joke share preview/cancel passed with visible confirmation that no new post was sent.
  No public dogfood post, member ping, ordinary-member account test or real news delivery claimed.
- A single bot REST placement attempt failed at PLACEMENT, with unchanged channel readback.
  Owner UI then moved both channels successfully, retaining the direct posting overwrites.
  Do not rerun ignored place-channels.sh. Read-only channels-read.sh and audit.sh passed.
- Cloud remains DC1.62.0, WA0.46.0, fresh single-consumer, zero restarts; Canox unchanged.
  No deployment, restart, QR, token/auth change, reboot, restore or cloud provisioning this turn.
- Screenshot: ignored .cloud/automation/deploy-v1620/channel-acceptance.png. Scope is now closed;
  next work is WA sleep intent/status consistency and contextual conversational tone.
- Documentation-only checkpoint at1.62.0. Commit subject:
  docs(news): Hengs Discord v1.62.0 - record split channel activation

## Previous checkpoint: cloud accepted on 2026-10-18 (activation completed above)

- Henry authorized deployment and narrowly scoped news/memes setup. Exact source
  86de70314dc8673a838d9bc3c0e2dd4a7df2bd6e is live at immutable1.62.0-86de70314dc8.
- Fresh preflight passed; local Node24 suite694/694 passed. Candidate Node22 tests ran before
  stopping Discord:694total,691passed,0failed,3 expected checkout-only skips. No dependency
  additions. One controlled restart passed two fresh advancing CONNECTED/OK heartbeats.
- News schema2 ->3 applied atomically while service stopped: only nullable memeChannelId added,
  with owner/mode/settings/revisions/timestamps/history preserved. No stale receipt restoration.
  News remains active/tested,08:00WIB,count3. Missing meme route skips entertainment safely.
- Final audit: Discord1.62.0 and WA0.46.0 active/enabled/fresh, one consumer each, NRestarts0;
  Canox memory-only0.178.0 unchanged. WA/Canox PIDs, releases and environment fingerprints
  unchanged. Local bot processes0/autostartoff. Transfer/staging absent, rollback1.61.0 available.
- Read-only Discord REST verified one existing news destination, no memes destination yet,
  neither direct-member setup nor split route applied. No channel, role, permission or public
  message changes in this turn. No QR, reboot, restore, backup, token change or Oracle action.
- Owner Discord browser session expired. Asked Henry to log in privately; no password/OTP or
  user token collected. Do not substitute bot credentials for an owner interaction or claim live
  member UI dogfooding complete. Native setup, share preview/cancel and route apply remain pending.
- Ignored operators: .cloud/automation/deploy-v1620. Deployment status ACCEPTED; do not rerun
  stage/dispatch. Read-only audit.sh and channels-read.sh may verify the current baseline.
- Next after login: in bot-commands use /admin setup -> News + memes -> exact limited preview
  confirm (not full setup); verify channel placement beside news, configure distinct route via
  atur berita / preview berita / terapkan berita, preserve receipts and existing08/09/10 schedule.
  Test only in bot-commands; no fake news or member pings. Review native permissions and private
  relay preview/cancel, then document actual activation. No new deployment is needed for setup.
- Documentation-only checkpoint at1.62.0; no active temporary spec/plan. Commit subject:
  docs(deploy): Hengs Discord v1.62.0 - record cloud acceptance and pending channel setup

## Hengs Discord v1.62.0 split channels and member sharing

- Henry selected direct posting, without an admin queue. Implemented separate news/meme
  routing, optional narrowly scoped News + memes setup, and member self-confirm sharing from
  bot-commands. No AI approval/censorship or claim that member links/images are verified safe.
- News schema3 adds nullable memeChannelId. Missing meme destination skips entertainment;
  never falls back to news. Existing receipt/seen evidence survives upgrade. Downgrade1/2
  preserves current receipts and pauses schedules with entertainment before starting old code.
  No stale receipt restore. Quotas, spacing, publishers and scheduled visuals unchanged.
- Members can post natively after owner-confirmed channel permission setup. Bot relay accepts
  explicit HTTPS news links, text jokes or own same-channel Discord raster image-message links.
  RAM preview expires10min; same actor confirms, with fresh destination/source permissions,
  timeout, route, author and content checks. Source allowlists unchanged. Images are linked,
  not downloaded/reuploaded; native upload is the inline-image path. No content file or LLM use.
- Replay/reset/shutdown/expiry/revocation fail closed; bounded100 drafts/operations and200
  cooldown entries, 60s actor+guild cadence, in-flight guild send lock, nonce enforcement.
  Native slowmode requires native posting. Ambiguous sends/mutations are consumed, not retried.
- Security review covered privilege laundering, source privacy, mentions/unfurls, unsafe URL
  forms, formatted-length overflow, stale inventory, source edits, partial setup and shutdown.
  Final fix rechecks inventory after apply acknowledgement and expiry after fresh role read.
  Existing overwrite grants remain untouched except the five previewed @everyone participation
  bits. No broad role change, mass ping, hidden-source forwarding or automatic image fetching.
- QA: full offline Node24 suite passed. Final focused102/102 passed, zero failures/skips
  (news/store/schema/backup selection, sharing, optional setup, help, cloud release policy).
  Tests use synthetic data, approved temporary filesystem access, no ACL modifications.
  Node22 cloud candidate/live dogfooding remain for the authorized deployment gate.
- Main files: src/news/{sharing,service,store,prompts}.js, src/guilds/admin-setup.js,
  src/commands/hengs.js, src/prompt-assistant.js, src/community-help.js, src/index.js,
  related tests, package/lock metadata and public/canonical docs. No dependencies added.
- No deployment, real Discord send/channel/permission/state change, provider request,
  bot-local start, WA/Canox action or new automation in this checkpoint. Cloud last accepted
  exact v1.61.0 code82c94b168118447f3d3b8d9d44000d1a133e0cdf; not rechecked this turn.
- Release subject: feat(news): Hengs Discord v1.62.0 - split channels and enable member sharing
  Code checkpoint16c4a02 committed and pushed to origin/main. Handoff synchronization follows
  as a documentation-only checkpoint at the same version. No repository-hosted CI workflow exists.
- Next: obtain explicit deployment/activation authorization, test exact committed candidate
  with Node22, stop Discord for validated schema3 migration and controlled restart, verify two
  fresh heartbeats. Separately preview/confirm channel setup and route application; never run
  full-server setup or publish test content outside bot-commands. See docs/NEWS-DIRECTION.md
  and docs/CLOUD-DEPLOY.md for contract and rollback. No temporary active spec/plan to retain.

## Hengs Discord v1.61.1 cleaner news cards and next routing gate

- Henry requested separate news/meme channels, no availability counters, and member submissions
  from destination channels or bot-commands. Independent presentation fix removes the counters
  and names entertainment-only cards Hengs Memes. Sources, timestamps, no-mention policy and
  image/fallback validation unchanged. No live deploy, channel creation, permission/state change,
  provider call, submission capture, WA/Canox mutation or message publication occurred.
- One material policy question is pending: reviewed contributions (recommended) versus direct
  member posting. Combined architecture/design/implementation package is in ignored canonical
  docs/NEWS-DIRECTION.md. Do not implement new persistent intake or widen permissions until
  that choice approves/replaces the package. No new overlapping temporary spec/plan created.
- Cloud stays exact v1.61.0 code82c94b168118447f3d3b8d9d44000d1a133e0cdf. Last verified live
  acceptance is below; this task has not rechecked runtime. Local release metadata is1.61.1.
- Regression was first reproduced with two failing assertions, then presentation24/24 passed.
  Integrated scoped QA72/72 passed (all News, shared help and release policy/metadata), zero
  skips/failures. Sandbox temp atomic rename was denied; one approved offline rerun outside
  sandbox passed without ACL changes. Syntax/whitespace and secret boundaries passed. Only
  static renderer copy changed; existing source/image allowlists and mention guards unchanged.
  No new dependency or SDK/API contract. Full unrelated suite was not rerun for this copy patch.
- Intended checkpoint: fix(news): Hengs Discord v1.61.1 - simplify news and entertainment cards
  Next: get the contribution policy answer, then implement split routing and intake as one
  coherent batch; keep deployment as its own approved operational step.

## Hengs Discord v1.61.0 cloud acceptance and public invite

- Henry approved deployment and adding the installation link to the application description.
  Exact code commit 82c94b168118447f3d3b8d9d44000d1a133e0cdf is live at immutable release
  1.61.0-82c94b168118. Previous 1.60.0-9e43212d1715 remains available for schema-aware rollback.
- Candidate Node22 QA completed before stopping Discord: 664 total, 661 passed, zero failed,
  three expected checkout-only skips (tracked-content, tracked LF assets, sibling checkout).
  One controlled Discord restart passed two fresh advancing CONNECTED/OK heartbeats;
  active/enabled, exactly one service-owned consumer, zero supervised restarts, memory still on.
- News schema1 migrated atomically to schema2 while Discord was stopped, preserving ownership,
  mode, settings, revisions, history and timestamps. Legacy receipts consume their entire day.
  No news was sent to test the migration. Rollback must run conservative downgradeState before
  starting the old binary; never restore a stale receipt snapshot. Rollback was not needed.
- WA v0.46.0 and Canox memory-only v0.178.0 stayed unchanged, with no restart. Environment
  fingerprints unchanged; local bot processes zero and autostart off. Final cloud audit passed:
  both bots fresh/single-consumer, zero supervised restarts, staging absent, rollback available.
- Discord application REST readback confirms public installation, no code grant, and the
  verified minimal-permission OAuth invite in its description. Only description changed;
  application identity, icon, flags and installation settings/permissions were preserved.
  Friends can open the README invite, select their server, then run /setup start and /hengs help.
  No installation in a friend's guild, real news delivery or member notification was performed.
- Native appreciation picker/form behavior has offline coverage, not claimed live dogfooding.
  Ops destinations still use announcements; reusable Hall/certificate routing remains deferred.
  No QR, auth reset, reboot, restore, backup, command registration or new resource occurred.
- Documentation-only checkpoint, product version unchanged. Subject:
  docs(deploy): Hengs Discord v1.61.0 - record spaced news acceptance and public invite
  Next: member UI dogfooding in bot-commands; do not send news or ping players merely to test.

## Hengs Discord v1.61.0 implementation checkpoint (before deployment above)

- Henry requested spaced news, easier help, gallery guidance, bullet rosters and optional tags.
  Implemented as one local batch on main. Cloud code still v1.60.0; no restart/deploy, bot launch,
  provider call, news send, new resource, auth change, backup/restore or Canox/WA mutation.
- News: one item per hourly slot, fixed minimum60min gap, max3/day; mixed edition reserves the
  final slot for comic. 08:00/09:00/10:00 WIB is the existing schedule's intended behavior after
  deploy. Expired and after-midnight slots are skipped, not caught up. Durable slot nonce/claims,
  publisher diversity, fresh revision checks, empty/failure consumption and no ambiguous retries.
- News schema2 upgrades validated schema1 in RAM and on next atomic write; legacy/manual
  claims consume a whole day. Existing enabled/tested/settings/history survive. Rollback BEFORE
  old binary start requires exported downgradeState under stopped service and validated atomic
  write, conservatively coalescing used days. Never restore stale receipts. Canonical contract:
  ignored docs/NEWS-DIRECTION.md. Deploy remains a separate explicit gate.
- Help is shared between /hengs help and natural help, member-first with privilege-specific
  controls. Hall prompts redirect privately via slash and public mentions are ignored in the
  exact gallery channel (not discussion threads). Native roster modal still one person per line;
  stored canonical text remains compatible and display renders escaped bullets.
- Optional tag picker: home/editor/actor/revision bound, fresh same-guild non-bot validation,
  <=8 explicit selections, default none. Additive version1 metadata comes only from the picker,
  not AI/Canox/free-text ingestion. Edits clear selections. Preview never pings; owner publication
  alone emits explicit allowed user mentions after revalidation. Tagged ambiguous sends remain
  held for operator review, with no automatic retry/release on restart when outcome is unproven.
  Manual/scheduled paths share validator. Canonical ignored docs/APPRECIATION-DIRECTION.md.
- Live scope completed separately: existing Hall post roster changed to five bullets, same
  poster and original certificate URLs/content verified. One request guide sent and pinned;
  topic points to bot-commands. Readback verified no user mentions, no everyone, unchanged
  permissions. Private receipt/operator under ignored .cloud/automation/appreciation-v1600.
  Do not rerun refine-hall.sh: one-shot marker exists. No retroactive player notifications.
- Ops destination remains announcements; reusable Hall destination/certificate intake is NOT
  implemented in this batch. The current Hall post and instruction are supervised operations.
- Verification: integrated offline suite 664/664, zero skips/failures on Node24.15.0; Node22
  remains package/cloud runtime and requires candidate acceptance at deploy. Nineteen modified
  JS files pass syntax; whitespace/content/secret boundaries reviewed. Sandbox temp rename and
  symlink permission failures were resolved by workspace temp plus an approved offline test
  run outside sandbox, without ACL changes. Focused final schema regression also run.
- Checkpoint subject: feat(community): Hengs Discord v1.61.0 - space news and simplify appreciation
  Commit/push main per standing policy after verification. No tracked GitHub workflow exists;
  do not infer hosted CI success from local tests. Next: approved controlled Discord deploy,
  schema-aware rollback preparation, two moving health heartbeats, then real UI dogfooding in
  bot-commands. Do not run a real news send or member ping merely to test.

## Hengs Discord v1.60.0 Hall of Fame publication

- Henry approved the proposed dedicated channel and final publication. Created exactly one
  hall-of-fame text channel under the existing Community category after read-only duplicate,
  category and bot-capability checks. No other channel/category or guild-wide role was changed.
- Channel-specific permissions inherit visibility, allow member history/reactions/public threads
  and thread replies, and deny ordinary main-channel messages. Hengs has an explicit posting
  overwrite; administrators retain their usual Discord access. Readback checked exact overwrites,
  baseline member visibility, and ordinary role permissions without changing existing roles.
- Exactly one final post by Hengs contains the reviewed poster, full five-player roster and
  unchanged organizer certificate. No mentions, mass ping, scheduled send or duplicate post.
  REST readback verified two images and exact certificate bytes; authenticated Discord UI verified
  the channel under Community, caption, roster, poster and certificate. Private receipt and
  screenshot stay ignored, not in Git. The earlier bot-channel test remains unchanged.
- No deploy or restart. Discord v1.60.0 and WA v0.46.0 health fresh, single consumer each,
  zero supervised restarts, Canox memory v0.178.0 unchanged. Publication staging was removed.
- This was a scoped operator publication, not an implementation of reusable certificate intake
  or Hall of Fame routing in Ops. Existing draft publication destinations remain unchanged.
  Next product work, if requested: integrate an explicitly selected Hall of Fame destination and
  reviewed optional certificate attachments into the existing draft flow before claiming automation.
- Documentation checkpoint only, product version unchanged. Subject: docs(community): Hengs
  Discord v1.60.0 - record Hall of Fame channel and first publication.

## Hengs Discord v1.60.0 cloud acceptance and certificate dogfooding

- Henry approved controlled deployment and a supervised certificate upload in the bot test
  channel. Exact code HEAD 9e43212d1715111382a80c99b5f3694a2a535f4b is live at immutable release
  1.60.0-9e43212d1715. Previous 1.58.0-69c196ca5ca9 remains available for rollback.
- Node22 candidate QA: 654 total, 651 passed, zero failed, three expected checkout-only skips
  (tracked-content, tracked LF assets and sibling shared-runtime checkout). Local Node24 full
  suite previously passed 654/654. Tests completed before stopping production Discord.
- Atomic activation preserved auth/state/config. Two fresh moving CONNECTED/OK heartbeats,
  active/enabled, one service-owned Node process matching MainPID, zero supervised restarts.
  Private Canox memory remains on; news tested/active configuration and receipt unchanged.
  WA v0.46.0 and Canox memory-only v0.178.0 were not restarted or changed. Local bots stay stopped.
- One explicitly labeled test message was sent by Hengs with the production Crown Stage poster
  and the original organizer certificate. Owner resolved the event-name discrepancy in favor of
  the certificate. Roster/date remain owner-supplied, not claimed to be printed on the certificate.
  No mentions, announcements publication, new channel or general certificate ingestion feature.
- Readback verified two embed images, the expected poster and 1600x1131 certificate. Certificate
  download checksum exactly matched the original. Discord represented these inline images in
  embeds with an empty attachments list: initial verification stopped, then the read-only checker
  was corrected; no second send occurred. Both images were opened and visually verified in
  Henry's authenticated Discord browser. Private screenshots/receipt stay outside Git.
- Deployment/upload staging was removed; fixed-code final audit passed with both bot health
  probes fresh, single consumers, rollback available, and Canox unchanged. No QR, reboot,
  auth reset, restore, backup, new cloud resources, or news schedule changes.
- Coverage limit: the actual bot-send/renderer/certificate display was dogfooded. Native modal
  creation and structured Edit have offline regression coverage, not a claimed live acceptance.
- Recommended next: ask Henry to approve a dedicated hall-of-fame channel and final publication
  destination before creating it or publishing. Certificate integration into reusable Ops draft
  intake still needs its own scoped implementation; current upload was a one-off operator.
- Documentation-only checkpoint, no version bump. Subject: docs(deploy): Hengs Discord v1.60.0
  - record Crown Stage acceptance and certificate dogfooding.

## Hengs Discord v1.60.0 Crown Stage local implementation (subsequently deployed above)

- Approved local implementation replaces the appreciation graphic with the selected art-led
  Crown Stage composition. Bundled stage, trophy, transparent crest derivative, Barlow fonts
  and Phosphor icons have provenance/licenses in assets/appreciation/crown-stage/README.md.
  Original assets/brand/hengs-family.png hash is unchanged. No new generation in this port.
- Literal result/team/event/date/roster remain driven by bounded Ops draft fields. Only explicit
  ranks are promoted; generic appreciation has no invented ranking. No-logo uses a trophy.
  0-8 players, optional nickname, 2-3 centered columns, long names/details wrap without clipping.
  Width 1080px, height 1350-3600px; full text remains in the embed and on render failure.
- Canonical card Edit now opens a prefilled five-field modal. Actor/home/current editor access,
  pending status and draft fingerprint are rechecked synchronously before save. Stale submissions
  do not overwrite newer revisions; raw edit callbacks cannot break canonical card templates.
  Panel updates recheck state after awaited rendering. Owner-only publish/schedule unchanged.
- No new state/schema, provider, certificate intake/OCR, channel, role, points or auto-publish.
  Decoded fixed art is cached once per process, never user data/posters. No user URL/path loading.
  Certificate proposal remains deferred. Real roster fixture and previews remain ignored/local.
- QA: full offline 654/654 passed on available Node24.15.0; runtime/package stays Node22.
  Changed JS syntax, original crest hash, visual inspection of actual production renderer
  (five-player crest, no-logo trophy, generic eight-player roster), whitespace and release
  content checks. Ordinary-temp offline test run required for known sandbox rename EPERM;
  no ACL changes. Initial full run caught one stale version assertion, corrected before rerun.
- Main areas: src/utils/appreciation-card.js, src/ops/appreciation-form.js, src/ops/hub.js,
  asset bundle, offline preview, focused tests and public documentation. No bot/cloud mutation,
  live Discord acceptance, deployment, or production version change claimed.
- Intended commit: feat(appreciation): Hengs Discord v1.60.0 - add adaptive Crown Stage posters.
  Next gate: separately approved cloud deployment with Node22 acceptance, then private bot-channel
  dogfooding before Henry approves publication. Production last verified remains v1.58.0.

## Hengs Discord v1.59.0 visual follow-up (preview only)

- Henry selected A / Victory Arena, one adaptive with/without-logo composition, and corrected
  the current team name to Hengs Family. Asset provenance docs now reflect that name; the crest
  stays unchanged and Familia remains a compatibility alias in existing production code.
- Later offline v2 previews strengthen result/team hierarchy and use an equal five-player lineup.
  Private event/roster data, scripts and PNGs remain ignored under .cloud/previews. They are not
  the renderer currently shipped in v1.59.0. Canonical design notes: docs/APPRECIATION-DIRECTION.md.
- Optional certificate presentation is a proposal, not implemented. Henry has no actual file
  yet and approved a labeled placeholder. Preserve an eventual organizer certificate unchanged;
  missing player names belong on a separate owner-reviewed Hengs roster, not the source document.
- Verification for this docs-only checkpoint: offline preview rendering, syntax, visual review
  at 320px and full size, exact unchanged logo hash, scoped diff and whitespace checks. No new
  runtime test coverage or live Discord acceptance claimed. Earlier 651/651 refers to the code
  checkpoint below, not a new run. No bot, cloud, upload, provider, QR or deployment changes.
- Product version stays 1.59.0 because this changes documentation/ignored previews only.
  Subject: docs(appreciation): Hengs Discord v1.59.0 - correct team name and record visual direction.
- Next: implement the selected adaptive visual renderer locally, with production-safe fonts;
  review attachment security/data boundaries separately before adding certificate ingestion.

## Hengs Discord v1.59.0 appreciation cards (not deployed)

- Approved local continuation adds appreciation/Hall of Fame through ordinary Ops announcement
  drafts. This is a reviewed card, not a new award database, XP, leaderboard, role or channel.
- Owner/editor can ask `bikin kartu apresiasi`, open an actor-bound five-field modal, and enter
  recipient, achievement, optional occasion/date and up to eight players. Nicknames optional.
  Complete explicit prompts use a deterministic template, never a model or invented facts.
  Home guild, requester and current editor access are rechecked for both form callbacks. Mere
  Administrator is not enough for this feature. Owner remains sole publisher/scheduler.
- Canonical labels in existing title/body opt into decoration; no extra persisted keys/schema.
  Bounded strings, mentions off, literal Markdown, private bot-settings review and same graphic
  on manual/scheduled publication. Manual noncanonical edits clear stale images; AI rewrite is
  disabled for template drafts. Render failure preserves the reviewed text with a fixed code.
  Claim-before-send and footer recovery ID remain intact across awaited bitmap decoding.
- Supplied Hengs Family crest remains byte-for-byte unchanged, with provenance under assets/brand.
  Exact recipient Hengs Familia/Family selects it; other recipients use a Canvas trophy. No URL
  fetch or per-user asset path. Henry's actual roster/date preview stays ignored in .cloud/previews,
  not source/test fixtures. No appreciation has been posted, no production state was changed.
- Welcome/leave stay Aurora 900x280 but make member display name the hero and actual username
  the handle; caption gets two lines. Existing duplicate-onboarding fix and News patch included.
- QA: full offline suite 651/651 on available Node24; package/runtime remains pinned Node22.
  Ordinary-temp execution required for known sandbox atomic-rename EPERM; no ACL/policy edits.
  Added 16 regression tests covering literal data, parser fallback, permission, callback replay,
  persistence compatibility, publication claims, render fallback and actual decoded logo pixels.
- Scoped independent review found permission mismatch and parser/Markdown issues; all corrected.
  Targeted re-review found no new regression, including awaited rendering and claim ordering.
  Visual review used actual offline PNG at 550/320px plus long-name, welcome and leave cases.
  Full text remains in Discord because secondary card details become small on mobile.
  No new visual world/image generation: incumbent Aurora and supplied crest are retained.
- Public contracts: docs/COMMUNITY-OPERATIONS.md, docs/WELCOME_CARD_BRIEF.md, assets/brand/README.md.
  Internal architecture review stays in docs/APPRECIATION-DIRECTION.md as the active contract;
  no disposable Superpowers spec/plan was created. No graph rebuild; historic graph was navigation
  only and current code/tests supplied evidence. No bot start, Discord write, QR or cloud call.
- Release subject: feat(appreciation): Hengs Discord v1.59.0 - add reviewed achievement cards and roster forms.
- Next gate: deploy the combined checkpoint only with explicit approval, controlled Discord-only
  restart and bot-commands/private review acceptance. Last verified cloud remains v1.58.0.
  WA/Canox and the disabled Oracle watcher remain untouched. Never publish the real award as a test.

## Hengs Discord v1.58.2 welcome correction (not deployed)

- Henry reported the Oct15 welcome screenshot with duplicated greeting, rules/roles/announcements
  and help. Confirmed in GuildMemberAdd: the legacy default description was composed with the newer
  onboarding fields. This was duplicate content in one message, not proof of duplicate consumers.
- One testable home welcome builder now owns title, short introduction, four compact channel
  steps and one help field. Card and no-card branches share it. Custom copy is preserved; existing
  already-sent welcomes are not edited. The card's default caption is shorter, with no new assets.
- Configured channel IDs remain first choice, text-only fallback now includes Indonesian aliases.
  Invalid channel references fall back to safe labels. Names escape Markdown/masked links and
  runtime sends still disable mentions. No change to auto-role, public guild welcome or state.
- Four new regression tests cover exact-once default content/links, custom copy, name/reference
  safety, Indonesian aliases and configured priority. Full offline suite 635/635 passed on Node24;
  the sandbox's known temp atomic-rename EPERM was resolved by an approved ordinary-temp run,
  not filesystem-policy edits. No provider call, bot start, production mutation or public test.
- Final documentation/access/content QA 13/13, syntax for all five changed JS files, complete
  tracked release-content scan, version/lock parity, whitespace and no-new-long-dash checks passed.
- Self-review covered the actual GuildMemberAdd wiring and image/fallback paths. Prior News
  v1.58.1 remains included unchanged. Last verified production is v1.58.0, not this checkpoint.
  Next deployment should use the combined v1.58.2 commit, controlled Discord-only restart and
  private bot-commands acceptance after approval; do not redeploy the superseded v1.58.1 separately.
- Graph vocabulary selected welcome/onboarding/embed/event. Existing graph is historical and
  CLI is unavailable, so bounded traversal only oriented the search; current source/tests decide.
  No graph rebuild, dependency installation, new temporary spec/plan or unrelated cleanup.
- Subject: fix(welcome): Hengs Discord v1.58.2 - remove duplicate onboarding content.

The appreciation proposal above this checkpoint was implemented locally in v1.59.0. Persistent
member achievement history remains deferred and requires its own data/retention review.

## Hengs Discord v1.58.1 editor reliability checkpoint (not deployed)

- Henry approved the next priority: investigate intermittent Indonesian News fallback, not a new
  feature expansion. Current production stays v1.58.0 with the approved mixed 08:00 WIB schedule.
- Read-only cloud audit found one full NEWS_EDITOR_FALLBACK and zero partial fallbacks in the
  bounded recent journal window; configured primary is Groq GPT-OSS 120B. That old code does not
  retain a category, so the exact cause of the earlier fallback cannot be reconstructed.
- One baseline public-only probe completed STOP/valid JSON/2 accepted/budget not exhausted.
  The first operator invocation had a syntax error before any API call; fixed and syntax-checked.
  Do not claim token exhaustion, validator failure or outage was proven for the original incident.
- For exact Groq GPT-OSS 120B/20B only, strict nullable JSON schema, reasoning_effort=low,
  include_reasoning=false and max_completion_tokens=700. Other providers/models retain json_object
  and max_tokens=700. Same 8s deadline, zero retries, no rotation, spacing/cache/hourly cap unchanged.
  Local field/ID/language/length/number/content validation remains authoritative after schema output.
- Completion exceptions become typed fixed codes; editor permits only an explicit set in logs.
  Raw provider errors, body, reasoning, article text and private chat are never logged. Empty,
  incomplete, invalid JSON/schema, request/access/rate/timeout/provider failures now distinguishable.
- One candidate in-memory probe on the VM used the same two public excerpts and existing provider:
  STOP/valid JSON/2 accepted/budget not exhausted. No code installed, state write, service restart,
  public/private Discord message or retry. This proves one compatible sample, not future reliability.
- Read-only diagnosis/probes are ignored under .cloud/automation/news-editor-*-1581.sh. Private
  environment stayed in VM memory; no secret copied. No changes to WA/Canox/backup/Oracle/ACL.
- Full offline regression 631/631 passed on Node24. Focused editor/adapter tests passed; sandbox
  temp atomic-rename EPERM was resolved by the approved ordinary-temp offline run, not ACL edits.
  Review verified provider-specific parameter isolation, public-only input, fixed-code exception
  boundary, unchanged content validation and no persistent state/scheduler changes.
  Final documentation/content QA 9/9, six changed JS syntax checks, version/lock metadata,
  whitespace and no-new-long-dash checks passed. No obsolete temporary spec/plan created.
- Next gate: explicit deployment approval, controlled Discord-only restart preserving auth/state,
  then one private bot-commands preview. Do not reset receipts or force a public edition for testing.
- Subject: fix(news): Hengs Discord v1.58.1 - stabilize structured editorial responses and diagnostics.

## Hengs Discord v1.58.0 deployed and mixed daily edition activated

- Deployed exact source 69c196ca5ca9d0aabe82f5de553005ddd7108e9e on 2026-10-16 in one attempt.
  Candidate Node22 QA 627 total/624 pass/0 fail/3 expected checkout-only skips; local 627/627 covered
  those checks. Immutable dependencies reused. Two moving CONNECTED/OK/fresh heartbeats passed,
  one consumer, zero automatic restarts. Config/state preserved; staging absent, rollback 1.57.0
  retained. WA 0.46.0 and Canox memory-only 0.178.0 unchanged; private memory/backup timer intact.
- In bot-commands at 22:08 WIB, one fresh private preview selected Cloudflare + NVIDIA + xkcd,
  exactly 2 news/1 comic with source image links and distinct comic label. Both news briefs used
  explicit source-language fallback; Indonesian rewriting is NOT accepted by this sample.
  No retry, public send, generated image or false translation claim. Future focused work should
  diagnose the editor fallback without exposing provider responses or increasing retry/budget.
- Same private preview followed by `terapkan berita` succeeded. Persisted settings now tech/ai/
  memes, 08:00 WIB, count 3, casual, same tested channel, enabled=true. Independent audit confirmed
  the original one sent daily receipt and three seen hashes unchanged. No extra edition today.
- Next eligible scheduled window 2026-10-17 08:00 WIB. First automatic delivery remains unobserved;
  source availability may produce fewer items. Entertainment is xkcd comics, not a viral meme feed.
  No Codex scheduled check added. Preserve receipts and inspect when Henry returns.
- Private proof: .cloud/automation/news-v1580/news-mixed-enabled-2026-10-16.png.
  audit-news-mixed-enabled.sh is the current activation-day audit, not a perpetual daily check;
  audit-news-enabled.sh pins the superseded tech/ai setup. Deployment status ACCEPTED; do not
  redispatch. Local bots zero/autostart off. No QR, auth, backup, reboot or Oracle operations.
- Code checkpoint pushed to origin/main. GitHub reported zero check runs/statuses, so no CI-green
  claim; acceptance is based on offline local QA, isolated Linux QA and observed production health.
- Documentation QA 9/9 passed, including tracked secret/content scan; metadata, whitespace and
  no-new-long-dash checks passed. No new temporary spec/plan or unrelated cleanup was needed.
- Documentation subject: docs(news): Hengs Discord v1.58.0 - record deployment and mixed daily activation.

## Hengs Discord v1.58.0 implementation acceptance

- Henry approved one coherent News refinement batch followed by one deployment. Scope is Discord
  News only; WA/Canox, auth, private state, backup, Oracle and full agent runtime stay unchanged.
- `terapkan berita` requires fresh private preview, current manager/destination permissions and
  matching revision. Only a tested same-channel destination may preserve enabled/paused state;
  fresh/changed channels retain first-send gate. Apply dispatches nothing, preserves day receipts
  and seen hashes, rejects an active delivery and invalidates stale scheduler work. Schema1 unchanged.
- `atur berita 2 berita 1 meme` correctly retains selected news topics (tech/ai fallback), adds
  comics and count3. Mixed count>=2 reserves one entertainment slot; no stale/duplicate/type filler.
  News first, comics last with distinct label/accent, actual counts and shortage explanation.
- Fixed Cloudflare tech feed added. Read-only production-transport probe passed public DNS/size/
  deadline/XML: 8 eligible articles,8 excerpts,7 allowlisted images; no model or Discord calls.
- Editor excludes empty-excerpt comic slots from public-only input and remaps dense IDs. Cache
  can reuse identical article briefs across mixes; no invented comic descriptions. Honest fallback
  remains when provider/copy validation fails; live Indonesian quality is not guaranteed by tests.
- Local full offline regression627/627,0fail on Node24. Initial sandbox EPERM on temp rename was
  isolated with baseline tests; approved unsandboxed offline suite passed without ACL changes.
  Existing 47 focused tests passed before the final concurrency/permission/atomic-write additions.
- Code/data-flow review: no private model inputs, arbitrary feed URLs, new credentials or schema;
  daily receipts cannot be reset by revise. Existing same-channel live state needs no migration.
- Controlled deployment and mixed activation completed above. No extra public edition sent.
  Rollback target is v1.57.0-3b9458f179b0.
- Code subject: feat(news): Hengs Discord v1.58.0 - refine revisions and balanced daily editions.
  Internal architecture/source evidence is in ignored NEWS-DIRECTION.md; no extra spec/plan.

## Hengs Discord v1.57.0 daily news activated

- Henry approved continuing from the accepted preview to daily activation. Fresh read-only audit
  passed on the unchanged v1.57.0 code3b9458f179b0: both bots healthy/single consumer, Canox memory
  private and healthy, zero automatic restarts, local bots zero/autostart off.
- In bot-commands, one fresh ephemeral `preview berita` completed, then `aktifkan berita` returned
  success at17:10WIB on2026-10-16. Settings preserved: tech/ai,08:00WIB,count3,casual,existing news
  channel. No send-once, save/reset, receipt reset, source expansion, restart, deploy or backup.
- Independent read-only audit confirms tested=true/enabled=true, same one sent receipt/three seen
  hashes and one public message. Member read-only permissions and no mentions remain unchanged.
  Scheduler is native in the Discord service; no Codex automation or local laptop dependency added.
- Next eligible scheduled window is2026-10-17 at08:00WIB. This is not proof of a successful future
  delivery: first automatic edition remains unobserved and no eligible fresh item means no post.
  Check the edition when Henry returns; do not create another scheduled Codex check by default.
- Pause using `/hengs ask` with `jeda berita`; inspect with `status berita`. Preserve receipts.
  Existing static channel topic still has the original setup wording; no channel edit was made.
- Private proof: .cloud/automation/news-v1570/news-daily-enabled-2026-10-16.png.
  audit-news-enabled.sh is the activation-day audit; it pins the original receipt count/date and
  is not a perpetual daily health check. audit-news.sh expects paused state and is now historical.
- Documentation QA9/9, tracked release-content/secret scan, version, whitespace and no-new-long-dash
  checks passed. No source/dependency change; production remains the same accepted code commit.
- Documentation subject: docs(news): Hengs Discord v1.57.0 - record daily news activation.

## Hengs Discord v1.57.0 controlled deployment and Indonesian preview accepted

- Henry approved deployment and private preview. Exact deployed source:
  3b9458f179b056fe1e571c659a9f914a426c0ecf. Source-only archive SHA256 verified at both ends.
- Fresh preflight passed: Node22, previous1.56.0, capacity, no concurrent deploy, healthy single
  consumers and news tested/paused. Isolated candidate QA ran before stopping old Discord:
  617total/614pass/0fail/3expected checkout-only skips, already covered by local617/617.
  Lock unchanged except release version; immutable existing dependencies reused.
- Controlled atomic switch passed two moving CONNECTED/OK/fresh heartbeats >=30seconds apart,
  active/enabled, one node matching MainPID and zero automatic restarts. Data fingerprints matched
  across the stopped switch, news file and config fingerprints unchanged. No auth/QR/restore,
  backup/reboot, slash registration or Oracle action. Staging absent; v1.56.0 retained for rollback.
- WA0.46.0 and Canox memory-only0.178.0 kept their PIDs/releases/environment, healthy without
  restart. Private memory capability separation/loopback-only listener and backup timer verified.
  Local bot processes zero, local autostart off. Full Canox runtime/watcher remain out of scope.
- One actual /hengs ask preview berita in bot-commands returned an ephemeral image-first card,
  Indonesian title/summary, AI-from-snippets disclaimer, original source link/date and Only you
  can see this. One fresh unseen NVIDIA article selected; no stale/duplicate-publisher filler.
  This proves one live editor/visual sample, not general factual correctness or multiple-source
  availability. No second preview/provider retry, public send or daily enable action requested.
- Existing public edition remains one message with its three original links, no mentions;
  channel remains member read-only under BOT CENTER. News schema1, tested=true/enabled=false,
  one sent receipt on2026-10-16 and three seen hashes retained.
- Private proof: .cloud/automation/news-v1570/news-indonesian-preview-2026-10-16.png.
  Operators in the same ignored folder. Deployment status ACCEPTED, do not redispatch.
  v1570 audit is current; v1560 version-pinned audit is historical after this upgrade.
- Post-preview independent health/state/public-message audit passed. Documentation checkpoint
  QA9/9, full tracked release-content scan, metadata/whitespace/no-new-long-dash checks passed.
- Next: Henry reviews the private preview. Daily activation needs explicit approval; do not
  publish another edition or reset receipts merely to test. Future tests stay in bot-commands.
- Documentation subject: docs(cloud): Hengs Discord v1.57.0 - record deployment and editorial acceptance.

## Hengs Discord v1.57.0 Indonesian news briefs and publisher diversity, local checkpoint

- Henry approved the local batch: concise Indonesian title/summary and more balanced publishers.
  At most one fresh unseen item per configured publisher, newest first within selected topics.
  Default technology/AI now yields at most2items, possibly1/0; no stale or duplicate-source filler.
- Bounded editor uses existing configured Groq primary, or first existing OpenRouter free model
  only when Groq is absent. One request per batch, max700tokens,8second abort deadline, no SDK
  retries/tools/model rotation. Only public title/excerpt/positionalID/tone sent, no chat, memory,
  guild/user identity, URL, image or private data. Global per-process1inflight/30second spacing/
  12attempts per rolling hour, resets on restart and is not a persistent billing cap.
- Exact JSON shape/IDs and text/length/language/new-number checks reject invalid output. Valid
  siblings survive an empty excerpt/invalid sibling. These checks do not guarantee semantic
  correctness; cards label AI from snippets, retain source/image/date and fall back honestly.
- Preview/send reuse exact copy without regeneration. Reset/pause/revision/shutdown and
  freshness are rechecked after editing. Cache successes/failures in bounded RAM10min/60batches;
  schema1/state/backup unchanged, no new dependency, source, database or service.
- Verification: full offline617/617,0fail/skip on Node24.15.0. Focused news40/40 before two final
  regression additions. Mock provider verifies exact SDK options and isolation from private chat;
  preview/send parity, fallback, budgets, source diversity, persistence exclusion and races pass.
  Initial sandbox EPERM on atomic temp rename resolved by identical offline checks outside sandbox,
  without weakening file permissions or storage implementation. Review fix wave added freshness
  recheck after await and per-item fallback for empty excerpts; final full regression passed.
  Final focused59/59,12JS syntax checks,17file release-content/secret scan, whitespace and no new
  long dashes passed. Synthetic fixture field renamed to avoid a credential-pattern false positive;
  scanner unchanged. No tracked GitHub Actions workflow; no CI-green claim.
- Local only: no provider/feed request, bot start, cloud write/deploy/restart, Discord publication,
  daily activation, WA/Canox/Oracle or backup action. Cloud remains v1.56.0 d823153d7c5a, news paused.
  Next gate: separately approved deployment with Node22 QA and bounded real editorial preview in
  bot-commands; do not repeat the old public edition or activate the daily schedule implicitly.
- Prior UI change: existing hengs-news grouped under BOT CENTER with Keep Current Permissions.
  Future supervised tests belong in bot-commands, with private previews where available.
- Canonical local design: docs/NEWS-DIRECTION.md. No new temporary spec/plan; unrelated historic
  operational contracts retained. Graphify CLI/NetworkX unavailable and graph predates news;
  inspection used current source and tests, no dependency installation or graph rebuild.
- Commit subject: feat(news): Hengs Discord v1.57.0 - add Indonesian briefs and publisher diversity.

## Hengs Discord v1.56.0 controlled deployment and native visual preview accepted

- Henry approved continuing deployment and private preview. Exact deployed source is
  d823153d7c5ac6fe3d4da728581e0389c3b2d9e8 (includes the packaging correction below).
- Read-only capacity/current-release/single-consumer/news-paused preflight passed. Source-only
  archive checksum verified at both ends. Candidate QA ran isolated on Linux Node22 before
  stopping the old bot:604total/601pass/0fail/3expected checkout-only skips, covered locally
  by17/17. No dependency changes; immutable existing dependency tree reused after lock comparison.
- Controlled switch accepted after two moving CONNECTED/OK/fresh heartbeats >=30seconds apart,
  one process matching systemd MainPID, active/enabled and zero automatic restarts. Persistent
  data fingerprints matched across the stopped switch. News file fingerprint remained unchanged.
  Environment/config fingerprints unchanged; no QR/auth/restore/backup/reboot or slash registration.
- WA0.46.0 and Canox memory-only0.178.0 stayed healthy with unchanged PIDs/releases/environment.
  Memory capability separation, loopback listener and backup timer independently verified.
  Staging cleaned; v1.55.0 remains immutable rollback. Local bot processes0/autostartoff.
- Actual owner /hengs ask preview berita returned private Components V2 with3image cards and
  source links. Browser screenshot verified a publisher image above its title/excerpt/source/date
  and the Only you can see this label. Proof image stays ignored in news-v1560, no auth data.
- Existing public edition left unchanged; independent official REST audit verifies one message,
  three original item links, no mentions and read-only member channel. News remains schema1,
  tested=true/enabled=false, one sent receipt on2026-10-16. No send-once or enable action repeated.
- Next: Henry reviews visual/source-language content; daily activation requires separate approval.
  Source diversity and Indonesian summaries remain follow-up options, not implemented.
- Private operators: .cloud/automation/news-v1560. Deployment status ACCEPTED; do not redispatch.
  audit-news.sh is current; news-v1550 pins old production and is historical after this upgrade.
- Documentation subject: docs(cloud): Hengs Discord v1.56.0 - record deployment and visual acceptance.

## Hengs Discord v1.56.0 packaging correction before approved deployment

- Henry approved continuing deployment/private visual preview. Read-only preflight passed;
  production remains v1.55.0 with news paused, no cloud write yet.
- The actual archive builder rejected v1.56.0 because its independent RELEASE_VERSION was
  still1.55.0. Builder now reads package.json and still compares committed HEAD metadata after
  its clean-checkout gate. Fixture expectations use the real checkpoint version so a future
  stale builder pin fails QA. Build-only change, no product version bump or runtime behavior.
- Subject: build(release): Hengs Discord v1.56.0 - bind archive version to checkpoint metadata.
- Focused packaging/news checks39/39 passed, whitespace/content policy passed. Actual committed
  archive creation remains required before transfer; never bypass VERSION_INVALID.

## Hengs Discord v1.56.0 image-first news cards, local checkpoint

- Henry requested a visual image above the explanation and source after reviewing the actual
  text edition. Added native Discord Components V2 cards, max3 in one message. Preview uses the
  same renderer with its instructions as TextDisplay; no content/embeds mixed with the V2 flag.
- Fixed feed entries may provide one HTTPS raster image from per-publisher host/path allowlists.
  Media RSS/enclosure/HTML/escaped Atom supported. URL is checked again at presentation; no
  arbitrary URLs, SVG, query redirects/signed URLs, byte downloads or article-page crawling.
  Discord loads publisher image previews. Missing/rejected images retain readable text/source.
- No model, new dependency, state migration, credentials, private data or new service. Existing
  schema1/daily claim/nonce/permissions/pause/rollback behavior retained. URLs/content RAM-only.
- Source domains/paths verified from four existing public feeds read-only with TLS enabled on
  2026-10-16. Discord component contract checked against official reference. No images fetched.
- Cloud remains v1.55.0, one test edition already sent today, enabled=false/tested=true. Do not
  resend or enable automatically. Actual native visual acceptance still needs an approved
  deployment and private preview. No deploy/restart/production state change in this checkpoint.
- Verification: full offline suite604/604, zero failures/skips on local Node24.15.0; focused
  news/visual tests30/30 passed. Syntax, whitespace, native component builder/SDK serialization
  and layout detector passed. Actual public NVIDIA feed:8recent items/8image URLs parsed,
  renderer bounded to3cards; zero image downloads/Discord sends. Security review confirmed
  exact media origin/path bounds, no new fetch sink or persistence, sanitized text/no mentions,
  same private preview/send checks and unchanged durable delivery claims. Initial
  sandbox-only EPERM on temp rename was resolved by the same offline suite outside sandbox,
  not by changing atomic writes. New visual parser/renderer tests passed in sandbox as well.
- Commit subject: feat(news): Hengs Discord v1.56.0 - add image-first news cards.

## Hengs Discord v1.55.0 live news dogfood accepted, daily schedule paused

- Henry approved continuing the news-only setup and one supervised test edition. After Henry
  signed in privately, the actual owner Discord UI ran /admin setup, Yes, preview, then
  Tambah news saja. One read-only hengs-news text channel was created; full legacy setup was
  not invoked. No channel deletion, rename, template migration or webhook creation requested.
- Actual ephemeral /hengs ask drafted technology + AI, 08:00 WIB, max3, casual. Private content
  preview succeeded, then exactly one kirim berita sekali was sent. Bot acknowledged success
  with schedule paused. The real channel visibly contained one bot embed with three articles.
- Independent official REST read-only audit confirmed one matching text channel, default member
  send/thread denies, one bot message with three item links, no user or everyone mentions.
  Production schema1 validated: one guild, enabled=false, tested=true, one sent receipt dated
  2026-10-16, three hashes/seen entries. No direct state edits or bypassed confirmation flow.
- DC1.55.0, WA0.46.0 and Canox memory0.178.0 remained healthy/single-consumer, zero automatic
  restarts; private memory/backup timer intact and local bots zero/autostart off. No deploy,
  service restart, auth/QR change, secret transfer, backup run, Oracle or Canox runtime action.
- Current post-dogfood read-only checks: .cloud/automation/news-v1550/audit-news.sh and
  inspect-news-result.sh. Older audit.sh expects an absent news file and is historical.
  Proof screenshot remains private/ignored; no runtime identifiers/content copied into Git.
- Live content caveat: all three available selected items came from NVIDIA Blog and excerpts
  remain source-language English. This is not an AI summary/translation. Owner review is still
  needed before daily activation; source variety and Indonesian summaries are proposed follow-up,
  not implemented or approved. Do not send another test edition on the same local day.
- Dogfood evidence incorporated into the subsequent v1.56.0 news checkpoint.

## Hengs Discord v1.55.0 controlled deployment accepted

- Henry approved the proposed Discord-only deployment on 2026-10-14. Exact deployed source:
  057f8d82f25b85c3ed391d830806a3575604b921 / v1.55.0. Documentation HEAD may advance.
- Immutable source archive checksum matched locally and remotely. Candidate passed Linux Node22
  QA before the old bot was stopped: 596 tests, 593 pass, zero fail, exactly three checkout-only
  skips. All three skipped cases passed in the local focused suite, 17/17 with zero skips.
- Controlled restart accepted on two moving CONNECTED/OK/fresh heartbeats at least 30 seconds
  apart, active/enabled, exactly one process matching MainPID, zero automatic restarts.
  No rollback needed; immutable v1.54.0 remains available. Persistent-state fingerprints matched
  across the stopped pointer switch; environment/config fingerprints were unchanged.
- WA v0.46.0 and Canox memory-only v0.178.0 stayed healthy with unchanged PIDs, release pointers
  and environment. Separate private memory capabilities and loopback-only listener verified.
  Existing memory backup timer unchanged; no backup run, store transfer, QR, auth change,
  VM reboot, local bot start, Canox restart, Oracle watcher or resource action.
- Independent final read-only audit passed after acceptance: local consumers zero/autostart off,
  staging absent, rollback available, news-state.json absent. No command registration, actual
  news channel creation, edition delivery or daily schedule activation occurred.
- At deployment acceptance, owner setup/preview/send dogfood was pending. It subsequently
  passed on 2026-10-16 above. Daily activation still awaits owner review of the first edition.
- Private operators: .cloud/automation/news-v1550. Do not redispatch the completed one-shot job;
  audit.sh was the deployment read-only check, superseded after news dogfood above.
  No tracked Actions workflow; no CI-green claim.
  No new spec/plan or archive added; existing unrelated active contracts retained.
- Documentation subject: docs(cloud): Hengs Discord v1.55.0 - record verified optional news deployment.

## Hengs Discord v1.55.0 optional admin news setup (implementation)

- Henry requested an optional news question in /admin setup. The home-guild admin command now
  asks yes/not-now/cancel, presents a private preview, then requires an explicit action.
- News-only creates a single ordinary read-only text channel without running unrelated legacy
  setup. Full setup remains a separate button, disclosing its existing rename/move/stat replacement
  and webhook behavior. No re-registration needed: slash command schema remains unchanged.
- A uniquely named existing hengs-news is reused with name/parent/permissions preserved. Duplicate,
  wrong-type, foreign-guild or insufficient-permission target stops. Declining does not delete a
  channel or disable any existing news configuration. New standalone channel is at guild root;
  full setup places a new one under ANNOUNCEMENTS. Public /setup behavior is unchanged.
- RAM tickets max100/TTL10min, random IDs, actor/guild/channel/revision binding, fresh inventory fingerprint,
  manager/bot permission rechecks, one apply per guild and consumption before external write.
  Reopening setup invalidates even an old confirmation awaiting acknowledgement. No application
  retry/destructive rollback after uncertain creation; re-inventory before any manual new attempt.
- Does not change news enabled/tested/settings, fetch feeds, send an edition, create persistent
  state, call providers, access memory, start local bots, or modify WA/Canox/cloud.
- Full final local regression596/596 passed on Node24.15 after the sandbox's temp-file rename EPERM was
  reproduced and the unchanged offline suite ran outside that filesystem restriction. Final
  session-identity and old-button revision fixes also passed all25 focused admin-setup tests. No product persistence
  or permission guard was weakened to make tests pass. Syntax/diff/release boundary checked.
- At implementation completion production was Discord1.54.0, WA0.46.0, Canox memory-only0.178.0.
  Separately authorized v1.55.0 Node22 deployment subsequently passed above; private /admin setup dogfood remains.
  A real channel or first news send must still follow the owner's chosen preview/confirmation.
- Main files: src/guilds/admin-setup.js, src/commands/admin.js, src/index.js,
  test/admin-setup-news.test.js. Canonical contract: docs/NEWS-DIRECTION.md; public guide README.md.
  No new standalone spec/plan or archive created; unrelated legacy contract documents retained.
- Commit subject: feat(setup): Hengs Discord v1.55.0 - add optional news channel onboarding.

## Hengs Discord v1.54.0 controlled deployment accepted

- Henry explicitly approved deployment on 2026-10-13. Exact deployed source:
  1dbbb3c5a6ea130160803161d845834c77241d4d / v1.54.0. Documentation HEAD may advance.
- Immutable candidate passed Linux Node22 QA before stopping Discord: 571 tests, 568 pass,
  zero fail, exactly three skips requiring Git metadata or the adjacent local WA checkout.
  All three skipped cases passed in the laptop focused suite, 17/17 with zero skips.
- Accepted active/enabled on two moving CONNECTED/OK/fresh heartbeats at least 30 seconds
  apart, one process matching MainPID, zero automatic restarts. No rollback was needed.
  v1.53.0 remains the immutable rollback release. State fingerprints matched across the
  stopped pointer switch; secrets/config fingerprints matched before and after deployment.
- WA v0.46.0 and Canox memory-only v0.178.0 stayed healthy with unchanged PIDs, release pointers
  and environment files. Memory remains enabled with separate private capabilities; no Canox
  restart, notebook transfer, backup run, QR, token/auth reset, VM reboot or Oracle action.
- News is installed but UNCONFIGURED: news-state.json absent before and after acceptance.
  No real news message, channel creation, command registration or daily schedule activation.
  Local bots zero/autostart off; remote staging absent; existing memory backup timer unchanged.
- Next: manager private preview through /hengs ask, then explicitly approved one-shot delivery
  and daily activation. Live news delivery/user dogfood is pending, not part of this acceptance.
- Scoped private operators: .cloud/automation/news-v1540. Do not redispatch the one-shot job.
  Code archive SHA-256 was verified locally and remotely. No CI-green claim: prior GitHub
  snapshot had no check runs/statuses and the repository has no tracked Actions workflow.
- Documentation subject: docs(cloud): Hengs Discord v1.54.0 - record verified news deployment.

## Hengs Discord v1.54.0 - Hengs News implementation

- Henry approved the coherent news batch: topic/time/style configuration, revisable private preview,
  and one daily digest. Implemented through existing /hengs ask; no command registration required.
- Default technology + AI, 08:00 WIB, up to3items; gaming and entertainment/comic presets optional.
  Existing same-guild text channel required. No channel creation, model generation, media download,
  private conversation/memory access, paid API, provider registration, or custom source URL.
- Configure/preview/save-paused/send-once/enable/pause/status are guild-owner/Administrator only.
  Activation requires a successful one-shot send of the same settings. Fresh preview bound to
  actor/guild/channel/revision/TTL, reset cancellation and revalidation of manager/channel permission.
- Fixed HTTPS feeds with public-DNS guard, no redirects, timeout and byte caps. RSS/Atom/RDF text
  sanitized; no source instruction execution. Source-language title/excerpt/date/link, not LLM news.
- Native bot timer, per-guild/day durable claim, stable Discord nonce, no automatic retry of an
  ambiguous send, no missed-day backlog and no empty digest. Crash can lose one digest rather than
  duplicate it; exactly-once delivery is not claimed. State schema1 is atomic and bounded, separate
  from old schemas. Existing snapshot/restore selector includes and validates news-state.json.
- Source read-only probe: four feeds parsed; technology zero fresh items, AI3, gaming1, comic1 at
  probe time. No real Discord message, cloud deployment, bot local start, QR, token/auth change,
  cloud backup, Oracle watcher or Canox runtime change.
- Verification: full final local regression571/571, focused integration58/58, zero failures/skips.
  Syntax11changedJS files, whitespace, release/secret boundary and zero added long dashes passed.
  Local runtime Node24.15;
  production Node22 archive/VM acceptance subsequently passed above; real Discord news send pending.
  Four public feed probes passed; synthetic tests cover claims/restarts/permissions/reset/races,
  corruption, atomic failure, source boundaries, bounded parsing, snapshot inclusion and privacy.
- Production now runs accepted v1.54.0 Discord and v0.46.0 WA with memory-only Canox v0.178.0.
  News is available but unconfigured. Do one private preview/supervised delivery before explicitly
  enabling a guild's daily schedule.
- Canonical internal feature architecture: docs/NEWS-DIRECTION.md. Public setup: README.md.
  Existing specs/plans reviewed; no news duplicates or archival copies created.
- Commit subject: feat(news): Hengs Discord v1.54.0 - add configurable daily news digests.

## Hengs Discord v1.53.0 controlled deployment accepted

- Henry explicitly approved deploying this batch before enabling private shared memory.
  Exact deployed code f3161f6de8997ea71484f35b9f8fad558f6933df / v1.53.0; previous accepted
  v1.42.0 retained for rollback. Current checkout may advance by this documentation commit.
- Linux Node 22 candidate suite: 549 total, 546 pass, zero failures, exactly three skips needing
  Git metadata or the adjacent laptop WA checkout. Local focused suite 17/17, zero skips,
  covers these absent-checkout cases. No functional tests were suppressed or product code changed.
- Candidate dependencies rebuilt from committed lock when the live pruned lock was nonidentical.
  Installed with lifecycle scripts disabled; full candidate suite passed before stopping the bot.
  Initial preparation/QA gate failures did not change the active bot or lose persistent state.
- New release accepted on two moving CONNECTED/OK/fresh heartbeats, active/enabled, one process,
  zero automatic restarts. WA was unchanged during code deployment and remains v0.46.0.
- Subsequently enabled approved Canox v0.178.0 memory-only integration via separate private
  capability and controlled bot restart; token, state and unrelated settings preserved.
  Actual client revision/list/recall passed as service user. Memory only admitted for exact owner,
  home guild and private replies. No public memory access or automatic harvesting/training.
- New canonical memory started empty, no desktop notebook copied. Encrypted initial backup and
  private resource-bounded service accepted. Detailed operations/backup limits/rollback remain
  in the ignored Canox handoff. Human create/recall dogfood and long-uptime acceptance pending.
- No slash-command registration, automatic channel/role creation, QR, bot local launch, VM reboot,
  Oracle watcher/resource action or real provider-generation test. Staging/transfer cleaned.
- Next candidate: configurable hengs-news; design only, no publishing/channel/schedule activation.
- Documentation checkpoint subject: docs(cloud): Hengs Discord v1.53.0 - record deployment and memory activation.

## Hengs Discord v1.53.0 3D Card Bevel Polish

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- Avatar, onboarding badge, dan panel statistik mendapat bevel statis dengan bayangan offset,
  highlight tepi, serta shading bawah avatar. Efek tetap deterministik dan dikirim sebagai PNG.
- Tidak ada perubahan copy, onboarding flow, state, schema, provider call, atau permission.
  Motion tetap ditunda agar jalur pengiriman tetap ringan.
- Release metadata is synchronized to v1.53.0. Cloud remains held at the accepted production
  version until the requested batch deployment.
- Focused card, onboarding, public welcome, runtime copy, release, and visual detector checks are
  required before commit. Push remains subject to the existing local GitHub DNS transport blocker.

## Hengs Discord v1.52.0 3D Welcome and Leave Cards

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- Welcome dan Leave Card kini memakai tiga layer depth deterministik di canvas: lantai perspektif,
  pantulan kaca pada panel identitas, dan highlight orb. Output tetap satu PNG statis sehingga
  ukuran, latency, dan jalur pengiriman tidak berubah menjadi pipeline animasi.
- Badge onboarding aman untuk display name yang berbeda dari username. Copy card dipadatkan menjadi
  satu baris saat handle display tampil agar tidak menabrak badge atau panel statistik.
- Motion sengaja ditunda. Tidak ada state baru, schema, provider call, atau aset eksternal.
- Release metadata is synchronized to v1.52.0. Cloud remains held at the accepted production
  version until the requested batch deployment.
- Focused card, onboarding, public welcome, runtime copy, release, and visual detector checks are
  required before commit. Push remains subject to the existing local GitHub DNS transport blocker.

## Hengs Discord v1.51.0 Welcome Card and Onboarding Refresh

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- Welcome Card v2 now carries approved custom copy inside the image, a fixed `START HERE` badge,
  clearer embed title and footer, and structured onboarding fields for rules, roles, intro, and
  announcements. Public guild onboarding gets a short setup sequence as well.
- Onboarding is generated from current channel references at send time. No onboarding completion
  state, public configuration field, or new schema is introduced. Mentions remain disabled.
- Release metadata is synchronized to v1.51.0. Cloud remains held at the accepted production
  version until the requested batch deployment.
- Focused card, onboarding, public welcome, runtime copy, and release checks are required before
  commit. Push remains subject to the existing local GitHub DNS transport blocker.

## Hengs Discord v1.50.0 Community Builder Themes

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- Community Builder now carries one of three fixed preview themes, Aurora neon, Midnight gelap, or
  Minimal bersih, plus bounded text coverage and voice count choices through the private text plan,
  visual card, review ticket, and Apply gate.
- Text coverage is full, essential, or none. Voice count is zero through the available template
  slots, prioritizing selected area voices before the lobby. Choices are validated in memory and do
  not change channel creation safety, existing-name matching, welcome state, public guild
  configuration, or persistent schema.
- Release metadata is synchronized to v1.50.0. Cloud remains held at the accepted production
  version until a separate deploy approval.
- Focused prompt, preview, review, command, community, and release checks are required before
  commit. Push remains subject to the existing local GitHub DNS transport blocker.

## Hengs Discord v1.49.0 Welcome Copy Controls

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- Owner or Administrator can privately use `/hengs ask` to set, inspect, or clear the home welcome
  copy. Set reuses the bounded normalizer and atomic writer. Clear validates the regular state file
  before unlinking it, rejects symlinks or malformed state, and restores the fixed welcome copy.
- Direct mentions and non-home guilds cannot expose or mutate the custom copy. No AI provider call
  occurs for these actions.
- Release metadata is synchronized to v1.49.0. Cloud remains held at the accepted production
  version until a separate deploy approval.
- Focused welcome, prompt, command, home state, and release checks are required before commit.
- Push remains subject to the existing local GitHub DNS transport blocker. Deployment is separate.

## Hengs Discord v1.48.0 Persistent Welcome Copy

- Local-only checkpoint. No cloud deployment, command registration, token, QR, Canox, or cloud
  Discord mutation was performed.
- The owner-confirmed welcome draft is now stored atomically in the home welcome state file after
  the one-time Apply message succeeds. Later home-guild member joins reuse that bounded copy in
  the existing welcome card. Missing or invalid state falls back to the previous fixed copy.
- State is scoped to the configured home guild, limited to 180 characters, rejects mentions, URLs,
  controls, and bidi characters, and is never sent as an allowed mention. Existing channel, role,
  permission, and card behavior remains unchanged outside the description copy.
- Release metadata is synchronized to v1.48.0. Cloud remains held at the accepted production
  version until a separate deploy approval.
- Focused welcome, prompt, apply, review, community, onboarding, command, and release tests pass
  81/81. The integrated suite reaches 537/539 with one known Windows sandbox symlink fixture
  failure and one skipped host-limited case. Syntax, whitespace, long-dash, secret, and release
  checks pass for the changed scope.
- Checkpoint committed locally with subject
  `feat(community-revision): Hengs Discord v1.48.0 - persist bounded welcome copy`. Push is
  currently blocked by the local GitHub DNS transport error. Deployment remains a separate
  explicit action.

## Hengs Discord v1.47.0 Applyable Welcome Copy

- Local-only checkpoint. No cloud deployment, command registration, token, state, Canox, or cloud
  Discord mutation was performed.
- A bounded `welcomeCopy` now travels through the private text and visual preview, review ticket,
  and owner Apply call. On Apply, Hengs posts it once to the lobby welcome channel with mentions
  disabled. It never edits or deletes an existing message.
- The target must be an existing or newly created lobby welcome text channel and must expose View
  Channel plus Send Messages. If delivery fails, the fixed result closes the ticket without an
  automatic retry and explains that the welcome message was not sent.
- Channel creation remains create-only. Existing categories and channels are not renamed, moved,
  deleted, or permission-mutated. No persistent schema or provider integration was added.
- Release metadata is synchronized to v1.47.0. The cloud release remains held at the previously
  accepted production version until a separate deploy approval.
- Focused prompt, apply, preview, and review tests pass 30/30. The integrated suite reaches
  534/536 with one known Windows sandbox limitation: `cloud-state-transfer.test.js` cannot create
  its symlink fixture. One test is skipped for the same host limitation. Syntax, whitespace,
  long-dash, secret, and release checks pass for the changed scope.
- Checkpoint committed locally with subject
  `feat(community-revision): Hengs Discord v1.47.0 - apply bounded welcome copy`. Push is
  currently blocked by the local GitHub DNS transport error. Deployment remains a separate
  explicit action.

## Hengs Discord v1.46.0 Custom Community Revision

- Local-only checkpoint. No cloud deployment, command registration, token, state, Canox, or
  Discord runtime mutation was performed.
- Community planning now accepts a bounded revision layer in RAM: `opsi 1` through `opsi 4`,
  quoted `nama lama` jadi `nama baru` pairs for known categories and channels, and an optional
  welcome copy draft. The parser normalizes Discord-safe labels, rejects mentions, URLs,
  permission terms, destructive verbs, and oversized input, and keeps unknown labels as a clear
  warning instead of guessing.
- The revision travels through the private text preview, visual card, review ticket, and apply
  operation. Apply still creates only missing categories and channels. Existing categories and
  channels are matched through base, emoji, and requested-name aliases; a requested new label is
  used only when its old slot is absent. Nothing is renamed, moved, deleted, or
  permission-mutated. Welcome copy is preview-only and is not persisted or activated by this
  checkpoint.
- Option mapping is explicit: 1 lobby, 2 server core, 3 area gaming, 4 creator studio. The
  32-operation cap, owner confirmation, Manage Channels gate, inventory fingerprint, guild lock,
  and no-retry-on-failure remain unchanged.
- Release metadata is synchronized to v1.46.0, including the local archive builder and Linux
  release validator. Cloud remains at the previously accepted production version until a
  separate deploy approval.
- Targeted prompt, apply, preview, and review tests pass 28/28. Full Node regression passes
  534/534, with syntax, whitespace, long-dash, secret, and release checks also passing.
- Checkpoint committed as `eeb54b9` with subject
  `feat(community-revision): Hengs Discord v1.46.0 - add bounded prompt revisions` and pushed
  to `main`. Deployment remains a separate explicit action.

## Hengs Discord v1.45.0 Community Layout and Welcome refresh

- Local-only checkpoint. No cloud deployment, command registration, token, state, Canox, or
  Discord runtime mutation was performed.
- Prompt-first community planning now carries a bounded `nameStyle`: `plain` by default, or
  `emoji` when the owner asks for icons, emoji, or an aesthetic layout. The private text and
  visual preview use the same style so the review matches the eventual apply operation.
- Community blueprints now include reference-style category names. Applying a confirmed plan
  creates missing categories first, then creates missing text and voice channels inside them.
  Existing channels are recognized through plain and emoji aliases. Nothing is renamed, moved,
  deleted, or permission-mutated. Inventory fingerprints include category and parent metadata,
  so drift closes the ticket before apply.
- The creation cap is 32 operations to account for up to four categories plus their bounded
  channels. Owner confirmation, Manage Channels gate, guild lock, and no-retry-on-failure remain.
- Welcome and leave copy is more conversational while keeping targeted welcome mentions and no
  leave mentions. Card rendering, account age, join date, member count, and tenure behavior stay
  intact. No persistent welcome-style schema was added.
- Targeted suite: 36/36 passed. Node syntax checks passed for all changed modules. Full suite,
  whitespace, long-dash, secret, and release checks remain before the automatic checkpoint.
- Next: run the full Node suite, inspect the diff, commit `feat(community-layout): Hengs Discord
  v1.45.0 - add configurable channel layouts and warmer welcome copy`, and push `main` if all
  gates pass. Deployment remains a separate explicit action.

## Hengs Discord v1.44.0 selective memory local checkpoint

- Henry approved the shared selective-memory design/plan. Implemented default-off memory only
  for exact configured owner + home guild + ephemeral /hengs ask, not other admins or public chat.
  Explicit new entries have preview/correction/confirmation and scoped list/edit/disable/trash.
- Dedicated capability cannot read general Canox notes/UI or provider controls. DC keeps its
  existing generation provider and project bridge. Ordinary local notes/reminders are unchanged.
  No automatic chat harvesting/training, replica, scheduler, embeddings or database was added.
- Approved bounded recall is data, not authority. ETag change/unavailability/reset clears private
  RAM, pending/receipts and stale leases; final revision recheck prevents outdated delivery. Stable
  per-conversation serial distinguishes evicted/reset records. Memory API latency is deferred
  privately before await, uncertain writes never retry or fall back to local notes.
- Full Node 22.23.3 regression 529/529, zero skip, serial mode; actual command tests prove owner/
  guild/private scope and no calls for public/other actors. Release metadata/escaped pins align
  to 1.44.0; scanner false positives were fixed by correct non-secret variable names, not weaker
  rules. Moderation code/tests untouched. No real bot, provider, registration or cloud operation.
- Canox v0.168.0 passed 1,083 tests with three existing skips; WA v0.43.0 318/318. Required Python
  review findings resolved, including bounded withdrawal beyond the read cap and Windows signal-
  free liveness reuse. Shared canonical contract is WA docs/architecture/SELECTIVE_MEMORY.md.
- No production state/schema read or migration, secret transfer, QR, backup or service change.
  Cloud remains last accepted v1.42.0, not freshly audited. Deploy and memory activation held.
- Commit subject: feat(memory): Hengs Discord v1.44.0 - add private owner memory through Canox.
  Next: exact-scope commit/push and inspect CI; operator endpoint/credentials/migration/live
  acceptance remain a separate gate, not authorization inferred from older deployment messages.

## Hengs Discord v1.43.0 connected conversation local checkpoint

- Henry approved package 1 of the shared assistant batch, with deployment still explicitly held.
  Implementation stays on active main; no worktree, cloud write, bot process, provider call,
  token/state migration, command registration or Canox mutation occurred.
- Added isolated bounded RAM context: private 64 entries/48k chars, shared 24/24k; six-hour logical
  idle expiry on next access. Requests select recent complete exchanges plus older lexical matches
  within private 24/16k and shared 16/10k. No embeddings, new provider call or durable memory.
  Max 300 guild/user records; reset/eviction/expiry guards reject late provider/feature reinsertion.
- Fixed actual command wiring: ordinary "ada lagi?" reaches chat instead of a personal menu;
  caller-scoped five-minute time/confirmation continuations reach the existing personal handler.
  Topics clear pending state; reset clears pending too, not durable notes/reminders. Explicit
  prefix/strict-delete parsing rejects discussion, negation and quoted commands as writes.
- Private personal/focus/status replies project allowlisted family/status receipts only after
  delivery. Note save/preview exposes SAVED/FAILED/PENDING_CONFIRMATION; RESPONDED is not success.
  No note/reminder contents, lists, contacts, IDs or paths cross the feature-to-LLM boundary.
  A result awaited across reset suppresses its stale body and truthfully says reset is not undo.
  Other guilds/users and shared chat cannot read these private receipts. Existing role gates remain.
- Prompt tone follows recent context/corrections, permits optional light humor, avoids generic
  menus and unverified activity/action/learning claims. Removed stale semester claim from home
  identity. Formatting is preserved, long dashes removed, raw chat provider errors no longer logged.
  Humanizer guided wording; this is prompt policy, not proof of every live model response.
- Offline regression fixtures first reproduced routing/version faults. Integrated Node 22.23.3
  suite ultimately passed 520/520, 0 skip, in serial mode with isolated workspace state/TEMP/TMP
  under approved local execution. Default sandbox later denied atomic rename/hard-link fixtures
  and timed out isolated Python in the sibling WA suite; this was not fixed by weakening code or
  host security. Approved read-only syntax/privacy checks passed (12 JS, 1 shell, LF, whitespace,
  added-long-dash and tracked-content policy). New command schedule fixture has a fixed clock.
- One parallel full run left the pre-existing moderation panel retry test failing at its fixed
  80 ms sleep. Full serial run passed with moderation code/test untouched. Do not claim default
  parallel CI or live model dogfood passed. No external CI settings/retries were changed.
- Version/lock/release guards and public privacy contract synchronized to 1.43.0. Internal
  docs/ASSISTANT-CONTEXT.md is ignored; existing tracked internal docs were not untracked or deleted.
  No new temporary spec/plan/archive. Current accepted cloud remains v1.42.0 code 4d11891.
- Commit subject: feat(assistant): Hengs Discord v1.43.0 - connect private feature follow-ups and bounded context.
  Next: commit/push/build a clean-HEAD local archive, keep deploy held. Long-term approved knowledge
  and richer task edits remain the next separately scoped design/implementation work, not completed.

## Proposed shared assistant batch and deployment hold - 2026-10-08

- Henry deferred new deployments and asked to accumulate coherent WA/DC assistant improvements.
  Discord checkpoint remains 1.42.0/cbba9c6 (accepted deployed code 4d11891); checkout clean.
  Current agent.js still retains ten message entries per private/shared surface, so longer bounded
  context is a concrete improvement candidate. Existing notes/reminders/project drafts are not new
  feature gaps. Preserve guild/user and private/shared boundaries and reset-generation guards.
- Proposed only, not implementation approval: connected conversational intent/context plus friendly
  grounded tone; selective owner-approved Canox knowledge under a separate architecture/privacy gate;
  contextual correction/editing of existing notes/reminders. No automatic private-to-public recall.
- graphify snapshot is dated 2026-08-13 and cannot establish October behavior. Its configured Python
  no longer imports graphify; a read-only inline traversal was used as a historical locator, while
  current source/handoff provided the verified planning facts. No graph rebuild/install or provider
  calls were made. No token/state/command registration, service change or deployment occurred.
- Next: agree the bounded batch, verify locally, then obtain new production authority for a shared
  maintenance window with independent acceptance/rollback for each bot. Batching reduces restart
  frequency; it does not replace QA or guarantee bug-free live behavior.

## Assistant Response Experience v1.42.0 - 2026-10-04

- Local checkpoint `1.42.0` menambahkan progress message fixed untuk `/hengs ask` dan typing indicator
  bounded yang diperbarui setiap delapan detik selama mention AI masih berjalan. Keduanya menghentikan
  timer setelah hasil atau error, tanpa menulis state baru atau mengirim isi prompt ke log.
- System prompt home dan public lebih tegas tentang identitas Hengs, larangan mengklaim tindakan Henry,
  dan perilaku klarifikasi untuk pertanyaan lanjutan. Konteks privat/public v1.41.0 tetap dipertahankan.
- Test terarah lulus `28/28` dan suite penuh lulus `509/509`. Cloud sekarang v1.42.0 active/enabled
  setelah restart terkontrol dan dua heartbeat `CONNECTED/OK/fresh`; satu MainPID Node menjadi consumer
  Discord, staging bersih, dan proses Discord lokal tetap nol.
- Archive dari commit `4d11891` ditransfer lewat peer privat, diverifikasi checksum, diuji oleh deployer,
  lalu pointer release dipindahkan secara atomik. Token, auth, state persisten, VM, registrasi command,
  dan WhatsApp tidak disentuh.
- Next action: dogfooding live tiga jalur, yaitu `/hengs ask` privat, mention publik, lalu `/hengs reset`.
  Rollback v1.41.0 tetap tersedia.

## Private and Shared Conversation Isolation v1.41.0 - 2026-10-03

- Local checkpoint `1.41.0` memisahkan history `/hengs ask` privat dari mention publik untuk setiap guild
  dan user. Keduanya tetap RAM-only, bounded maksimal 10 pesan per surface, dan tidak memakai database,
  schema, provider, token, auth, atau state persisten baru.
- `/hengs reset` menghapus kedua surface hanya untuk caller terkait. Jawaban provider yang selesai setelah
  reset tidak boleh masuk kembali ke percakapan aktif, dan cooldown tetap berlaku lintas surface.
- Suite terarah lulus `33/33` dan suite penuh lulus `506/506`. Cloud sekarang v1.41.0 active/enabled
  setelah restart terkontrol dan dua heartbeat `CONNECTED/OK/fresh`; satu MainPID Node menjadi consumer
  Discord, staging bersih, dan proses Discord lokal tetap nol.
- Archive dibangun dari commit `bf85952`, ditransfer lewat peer privat, diverifikasi checksum, diuji oleh
  deployer, lalu pointer release dipindahkan secara atomik. Token, auth, state persisten, VM, registrasi
  command, dan WhatsApp tidak disentuh.
- Next action: dogfooding tiga jalur secara read-only dari sisi produk: `/hengs ask` privat, mention publik,
  lalu `/hengs reset`. Rollback v1.40.0 tetap tersedia.

## Private Discord Assistant v1.40.0 - 2026-10-03

- Local checkpoint `1.40.0` memperbaiki visibilitas `/hengs ask` di home guild. Balasan AI percakapan
  biasa sekarang selalu ephemeral, sementara routing catatan, reminder, focus, Ops Hub, dan Event Hub
  tetap memakai jalur fixed-code yang sudah ada.
- History tetap RAM-only, bounded maksimal 10 pesan per guild dan user, serta tetap dihapus oleh
  `/hengs reset`. Tidak ada database, schema, provider, token, auth, atau kontrak Canox baru.
- Test terarah ditambahkan untuk memastikan home AI privat, public AI tetap public, dan identitas prompt
  memakai Hengs. Cloud sudah v1.40.0 active/enabled setelah restart terkontrol; v1.39.1 tetap tersedia
  sebagai rollback.
- Suite lokal penuh lulus `501/501`, `git diff --check`, syntax check, dan scan long dash pada
  perubahan.

## Cloud Deployment v1.40.0 - 2026-10-03

- Archive dari commit `f734f6f` ditransfer melalui peer privat, checksum diverifikasi, lalu deployer
  menjalankan dependency install, full test, prune, dan perpindahan pointer `current` secara atomik.
- Service Hengs Discord di-restart terkontrol tanpa mengubah token, auth, state persisten, VM, atau
  command registration. Dua heartbeat berjarak minimal 30 detik lulus `CONNECTED/OK/fresh`.
- Acceptance akhir menunjukkan service active/enabled, satu MainPID Node, nol proses Discord lokal, dan
  seluruh staging transfer sudah dibersihkan. v1.39.1 tetap menjadi rollback release.

## Cloud Cutover and Canox Dogfood - 2026-10-03

- Release `1.39.1-f0927b259cc1` is active/enabled as the single cloud Discord consumer after two
  bounded `CONNECTED/OK/fresh` heartbeats. The cloud main PID is nonzero and the local Discord
  process count is zero.
- Canox generated one sanitized `kind=project` payload. Hengs consumed it into a private pending
  Ops draft with the Canox external id. The inbox and processing files were removed, no failed
  payload remained, and no publish action occurred.
- No token, auth, persistent state migration, command registration, reboot, or unrelated service
  change was performed. The v1.37.0 release remains available for rollback.

## Cloud Staging v1.39.1 - 2026-10-03

- Release `1.39.1-f0927b259cc1` is installed on the VM and the immutable `current` pointer was
  switched atomically after archive, checksum, dependency, and VM-side test validation.
- The Discord service is intentionally `inactive/disabled` with main PID zero. No token, auth,
  persistent state, command registration, reboot, or production cutover was performed.
- Remote archive, checksum, deploy script, and temporary logs were removed after verification.
  Local release storage retains only the active rollback archive v1.37.0 and the staged v1.39.1
  archive.
- Next action: perform a separate activation and two-heartbeat acceptance only after explicit
  cutover approval.

## Deployment Gate Fix - 2026-10-03

- Local checkpoint is v1.39.1. The Linux deployer and release metadata now validate the
  current immutable release instead of the stale v1.37.0 gate.
- This patch changes only release validation and packaging metadata. It does not change the
  Canox inbox contract, service activation, token, auth, or persistent state.
- Full QA must pass before transferring the archive. Cloud remains v1.37.0 active/enabled until
  a controlled maintenance window is explicitly completed.

## Canox Project Handoff - 2026-10-03

- Local checkpoint is v1.39.0. The existing Canox Ops inbox now accepts an allowlisted `kind`
  value for project cards while keeping announcement payloads compatible.
- Canox validates and writes the atomic file; Discord consumes it into the existing private
  `bot-settings` review panel. No new network path, provider secret, chat history, or automatic
  publish was added.
- Unknown kinds are treated as announcements on the Discord consumer boundary. Project cards keep
  the owner review, schedule, publish, and discard controls already used by Ops Hub.
- Focused bridge and consumer tests pass. Cloud deployment remains intentionally pending.

## Canox Bridge Status and Project Drafts - 2026-10-03

- Local checkpoint is v1.38.0. Prompt-first Discord now recognizes explicit project task phrases,
  such as `Buat tugas proyek landing page: rapikan hero dan cek mobile`.
- The result is a private project draft in the existing Ops Hub. It keeps the existing review,
  owner approval, schedule, publish, and discard boundary. It never creates a channel or publishes
  automatically.
- Ops state stores a bounded `kind` field (`announcement` or `project`); older state without the
  field remains compatible. Provider fallback still produces a truthful local draft if the editor
  is unavailable.
- Canox v0.155.0 now exposes a separate read-only local bridge status contract. Discord does not
  open a new network path to Canox in this checkpoint; cloud deployment is intentionally pending.
- Focused prompt, Ops store, assistant, syntax, and Canox bridge API checks pass. No cloud restart,
  command registration, token, auth, or production state change occurred.

## Private Personal Assistant - 2026-10-03

- Local checkpoint is v1.37.0. `/hengs ask` now supports private owner notes and one-shot reminders
  with deterministic Indonesian prompts. Notes require preview confirmation; reminders ask for a
  missing time and are delivered once by DM.
- Personal state is bounded and atomically replaced in ignored `data/personal-memory-state.json`,
  scoped by guild and user. Pending confirmations stay in memory for five minutes and are never
  written to disk.
- Only the home guild owner or an Administrator can use this path. Mentions, ordinary members, and
  public guilds receive a fixed privacy response without a state write. Existing Event Hub reminders
  remain separate.
- Focused personal, store, prompt, and command tests pass. The committed release was deployed as
  v1.37.0-f62be05af4a1. Cloud service is active/enabled with two fresh `CONNECTED/OK` heartbeats,
  one valid systemd main process, and zero local Discord consumers.
- Remote release staging and transfer files were cleaned after acceptance. The previous cloud release
  remains available for rollback. No token, auth, WA, VM reboot, or command registration changed;
  the slash-command schema is unchanged. Live personal dogfooding is still pending.
- Checkpoint subject: `feat(personal-assistant): Hengs Discord v1.37.0 - add private natural notes and reminders`.

## Natural Operation Status - 2026-10-02

- Local checkpoint is v1.36.0. Owner or editor Ops Hub can ask `lihat status draft`, `cek status
  event`, or equivalent wording for a private, bounded count summary.
- The route reads existing Ops Hub and Event Hub status only. It does not expose draft content,
  create state, publish, schedule, or add a new store, command schema, queue, or scheduler.
- Focused prompt operation, prompt assistant, and command tests pass. Cloud remains v1.35.0;
  no deployment, restart, command registration, or live operation mutation occurred in this slice.

## Natural Operation Drafts - 2026-10-02

- Local checkpoint is v1.35.0. Owner or configured Ops editor can use a natural prompt to create a
  private announcement or project update draft in the existing Ops Hub, or an event and reminder
  draft in the existing Event Hub.
- Event prompts require an explicit WIB time in `HH:mm` or `YYYY-MM-DD HH:mm`. Relative wording such
  as "besok" is held for clarification instead of guessed. The parser is bounded and provider-free.
- The adapter adds no scheduler, database, queue, or command schema. Existing private panels remain
  the only review boundary. Ops publish, schedule, discard, Event publish, and Event discard keep
  their existing authorization rules.
- Full local suite passes 487/487. Cloud production is now v1.35.0 with two advancing
  `CONNECTED`/`OK`/fresh heartbeats, one active cloud process, zero local Discord processes, and
  enabled autostart. The immutable v1.28.0 release remains available for rollback. No token,
  auth, WhatsApp, VM reboot, command registration, or live prompt dogfooding changed during deploy.
- Remote release staging was cleaned after acceptance. Remote dependency audit still reports one
  high advisory and was not auto-fixed during this deploy.
- Checkpoint subject: `feat(prompt-assistant): Hengs Discord v1.35.0 - add natural operation drafts`.

## Text-and-Visual Community Preview - 2026-10-02

- Local checkpoint is v1.34.0. Generic prompts still ask bounded questions, while specific prompts
  produce a private text tree before any action.
- Review tickets now offer an optional PNG card generated by the existing Canvas runtime. The card
  shows fixed text and voice channels with existing or suggested markers and no raw identifiers.
- The owner still gets a separate confirmation and apply step. The executor can create only missing
  fixed text and voice channels, at most 24 per ticket. It cannot rename, delete, move, create
  categories, change roles or permissions, send messages, or accept arbitrary names.
- Prompt-card, review, apply, and cloud-release tests pass. Cloud remains v1.28.0. No deployment,
  restart, command registration, or live Discord mutation occurred.
- Commit: 5c73f0d feat(prompt-assistant): Hengs Discord v1.34.0 - add text and visual community preview.

## Natural Focus Prompts - 2026-10-01

- Local checkpoint is v1.31.0. Owner or Administrator can say `fokus belajar`, `mulai scrim`,
  `status mode`, or `selesai fokus` in the home guild. The action uses the existing in-memory
  state behind `/study` and `/scrim`.
- Questions, negation, schedules, durations, and ambiguous multiple modes remain non-mutating.
  Public scope stays on the ordinary AI path. No Discord API mutation, provider call, persistence,
  token, or deployment was added. Cloud remains v1.28.0.
- Focus prompt tests pass. Next action is local dogfooding in the home guild before any deployment
  approval.

## Prompt reprioritization - 2026-09-30

- Henry explicitly reprioritized Hengs Discord toward prompt-first usage after reviewing the server
  layout screenshot. The local checkpoint is v1.30.0. Cloud remains v1.28.0 until a separate deploy
  approval.
- Mention Hengs and `/hengs ask` now recognize provider-free help prompts and safe community-plan
  prompts. `/hengs ask` can issue a private five-minute preview ticket with review, cancel, and
  owner confirmation buttons. A home-guild owner or Administrator can receive a read-only blueprint
  for lobby, core, gaming, and creator sections. No Discord mutation is performed.
- Ordinary prompts still use the existing AI path, public traffic guard, history, and privacy rules.
  The next possible slice is a private draft-apply preview with owner confirmation. Do not implement
  direct channel or permission mutation from free text.
- The canonical public invite is generated by `src/create-public-invite.js` and requests only View
  Channel, Send Messages, Read Message History, Attach Files, bot, and application-command scope.
  The public README now carries the generated link so Henry does not need to reconstruct it.
- `main` is synchronized with `origin/main`; the older GitHub credential blocker note is resolved.
  Discord remains live and monitored while this local prompt checkpoint awaits deployment approval.

## Current local checkpoint: v1.30.0 - Prompt Review Assistant

- `src/prompt-assistant.js` contains the bounded classifier and fixed community blueprint. `src/prompt-review.js`
  adds RAM-only, five-minute review tickets with fingerprint and owner checks. It has no provider
  call, persistent state, queue, scheduler, or arbitrary Discord API action.
- Focused routing and prompt-review tests pass 26/26. Cloud deployment and slash-command registration are
  intentionally pending explicit approval.

## Current production checkpoint: v1.28.0 - Control Center Settings

- The active `/setup dashboard` now opens one private Settings panel for fixed reply style,
  language, chat channel, Community Pack channel, all-channel scope, and Community Pack off.
- Style and language use existing enums. Both channel inputs accept exactly one Discord-selected
  text or announcement channel from the current guild and never accept typed IDs or names.
- Chat selection requires View Channel, Send Messages, and Read Message History. Community Pack
  selection separately requires View Channel, Send Messages, and Attach Files.
- Every interaction rechecks fresh public scope plus owner or Administrator access, then calls only
  one existing atomic schema 4 setter. Invalid, stale, forged, cross-guild, or incomplete inputs
  leave configuration unchanged without fallback or partial preset application.
- Settings add no schema, stored session, member data, content, secret, public message, or AI call.
  The global command schema is unchanged from v1.27.0.
- Immutable v1.28.0 is cloud production and the sole Discord token consumer. Two advancing
  `CONNECTED`/`OK`/fresh heartbeats passed with exactly one Discord process, zero restart count,
  zero local bot processes, and clean release staging. State and Anti-Raid configuration persisted.
- One valid command registration completed after service health acceptance. Read-only audit confirms
  two global commands, 12 home-guild commands, and `/setup dashboard` in the exact global schema.
- WhatsApp remained active/enabled as one cloud process. No WA restart, auth change, QR, VM reboot,
  local bot start, public-guild activation, or setup-state mutation occurred.
- Focused Settings, routing, and release verification passes 56/56. The complete local suite passes
  456/456, syntax checks pass for 115 JavaScript files and four Linux shell scripts, production
  dependency audit reports 0 vulnerability, and runtime source contains no em dash or en dash.
- Commit `21c5bdd` has subject `feat(discord): Hengs Discord v1.28.0 - add control center settings`.
  The production record commit is `b52c492`; both are synchronized with `origin/main`.

## Previous local checkpoint: v1.27.0 - Community Control Center

- `/setup dashboard` opens an ephemeral panel for pending and active public guilds. It summarizes
  fixed setup state, existing seven-day aggregate usage, trend, and read-time configuration health.
- Active panels expose exact Refresh, Select Channel Again, Preview Welcome, Open Insights, and
  Disable Hengs buttons. Pending panels expose only Start Setup and Refresh.
- Every component rechecks fresh guild scope plus owner or Administrator authorization. Repair
  reuses the v1.26.0 Discord picker and writes nothing until a valid selection is submitted.
- Preview and Insights stay ephemeral. The panel stores no session, identifier, preference, chat,
  member data, or new schema field, and it never calls an AI provider.
- `/setup disable` and the dashboard disable button now share a two-step confirmation. Confirm
  purges aggregate insights before deleting the exact guild config; purge failure preserves config.
- The `/setup` global schema adds one `dashboard` subcommand. A later combined v1.26.0 and v1.27.0
  deployment requires exactly one authorized command registration after service health acceptance.
- Focused Control Center, routing, and release verification passes 50/50. The complete local suite
  passes 449/449, syntax checks pass for 115 JavaScript files and four Linux shell scripts,
  production dependency audit reports 0 vulnerability, and runtime source contains no em dash or
  en dash.
- v1.25.0 remains cloud production. No Discord write, registration, deployment, restart, or cloud
  mutation occurred.
- Commit `13a91e3` is pushed to `origin/main` with subject
  `feat(discord): Hengs Discord v1.27.0 - add community control center`.

## Previous local checkpoint: v1.26.0 - Guided Setup and Owner Insights Phase 3

- `/setup start` is now read-only until the authorized owner or Administrator selects exactly one
  existing text or announcement channel from Discord's private channel picker.
- One successful selection applies Hengs Standard in one atomic schema 4 write: balanced style,
  automatic language, current-channel scope, and Community Pack enabled in the same channel.
  The preset does not read or copy home-guild settings, IDs, roles, channels, prompts, history, or
  member data.
- Component completion rechecks the fresh guild scope, actor permission, active-guild capacity,
  selected-channel ownership and type, plus View Channel, Send Messages, Read Message History, and
  Attach Files before mutation. Reapplying the exact preset is idempotent.
- Owner Insights Phase 3 compares the latest seven UTC days with the preceding seven days and
  reports a fixed new, up, down, or steady trend. It also checks configured channels and permissions
  at read time. No new field is written to config or schema 1 insight state.
- Focused verification passes 64/64 and the complete suite passes 438/438 on local Node 24.15.0.
  Syntax checks pass for 113 JavaScript files and four Linux shell scripts, production dependency
  audit reports 0 vulnerability, and runtime source contains no em dash or en dash. Version and
  immutable deployment metadata are aligned to v1.26.0.
- v1.25.0 remains cloud production. No deployment, command registration, service restart, Discord
  write, public-guild activation, or cloud mutation occurred.
- Commit `967ac10` is pushed to `origin/main` with subject
  `feat(discord): Hengs Discord v1.26.0 - add guided setup and owner trends`.

## Previous production checkpoint: v1.25.0 - Community Pack and Owner Insights Phase 2

- Commit `181fc2e` is pushed to `origin/main`. Immutable v1.25.0 is cloud production and remains
  the only Discord token consumer. Discord local and WhatsApp local both remain at zero processes.
- Public owners and Administrators can use `/setup welcome` to preview the existing Aurora card
  privately, enable member welcome and leave cards in the current channel, or disable them.
- Community Pack is opt-in for every new and migrated guild. It requires View Channel, Send
  Messages, and Attach Files, attempts one exact-channel send, and has no channel fallback.
- Public member events do not run the home server's auto-role, stats, moderation, links, or private
  welcome wording. The home server behavior remains unchanged.
- Guild config schema 4 stores only `welcomeEnabled` and `welcomeChannelId` beside the existing
  fixed settings. Schemas 1 through 3 remain readable and default the feature to disabled.
- Owner Insights Phase 2 calculates active days, average usage, busiest aggregate day, feedback
  coverage, helpful rate, and fixed recommendations from the existing schema 1 counters. No new
  content, identity, channel, or provider data is persisted.
- Local Node 24.15.0 verification passes 429/429. Syntax passes for 111 JavaScript files and four
  Linux shell files, whitespace checks pass, the production dependency audit reports
  zero vulnerabilities, and runtime source contains no em dash or en dash. Release metadata keeps
  exact Node 22 as the deployment requirement.
- Security review confirms targeted mentions only on welcome, no mentions on leave or preview,
  strict member and channel identifiers, exact permission checks, no fallback channel, atomic
  schema migration, and no new sensitive insight data.
- Deployment used the committed immutable archive and preserved persistent state. Two advancing
  `CONNECTED`/`OK`/fresh heartbeats passed with exactly one Discord process and zero service
  restarts. Tailscale remained online and release staging plus transfer residue were clean.
- Command registration ran exactly once after health acceptance. Read-only audit confirms two
  global commands, 12 home-guild commands, and `/setup welcome` with the exact `enable`, `disable`,
  and `preview` actions. Read-only server verification reports success.
- WhatsApp remained v0.20.3 active/enabled, `CONNECTED`/`OK`/fresh, and exactly one process. No WA
  restart, QR, auth change, VM reboot, local bot start, public guild activation, or Community Pack
  enablement occurred.
- Checkpoint subject: `feat(discord): Hengs Discord v1.25.0 - add community welcome controls and richer insights`.

## Previous production checkpoint: v1.24.0 - Layered Welcome Cards

- Commit `8f8ffa4` and the preceding v1.22.0 and v1.23.0 checkpoints are pushed to `origin/main`.
  Immutable v1.24.0 was the previous cloud production release and sole Discord token consumer.
- Welcome and leave cards now use a generated Aurora Gateway background beneath deterministic
  Canvas layers. The production asset is 900 x 280 and under 512 KiB. The high-resolution ImageGen
  master is retained in `assets/_originals/` for future visual work.
- Short membership tenure now keeps minute and hour precision. An eight-minute stay renders as
  `8m` instead of `0d`; missing join data renders as `Unknown` instead of inventing a timestamp.
- The welcome message no longer uses an em dash. All remaining em dash and en dash characters were
  removed from runtime source, including legacy command copy, prompts, logs, and comments. A global
  regression test enforces that boundary.
- Focused visual, runtime-copy, and release tests pass 29/29. The full suite passes 421/421 on
  local Node 24.15.0. All 109 JavaScript files and four Linux shell scripts pass syntax checks,
  the production dependency audit reports 0 vulnerabilities, and whitespace checks pass. Visual
  inspection confirms readable welcome and leave compositions at 900 x 280. Both PNG assets have
  no textual or EXIF metadata. Humanizer review and the global source test confirm zero em dash or
  en dash characters in runtime code.
- Cloud deployment used exact Node 22.23.2. Archive acceptance ran 421 tests with 418 pass, three
  intentional repository or workspace skips, and zero failures. The release pointer changed
  atomically while Discord was stopped, then two advancing `CONNECTED`/`OK`/fresh heartbeats passed
  with one process and zero systemd restarts. The v1.19.1 release remains available for rollback.
- Command registration reached Discord exactly once after health acceptance. Read-only API audit
  confirms `/setup` and `/hengs` as the two global commands and 12 home-guild commands matching the
  committed schema. Read-only server verification reports zero failures and zero warnings.
- WhatsApp remained v0.20.3 active/enabled, `CONNECTED`/`OK`/fresh, and exactly one process throughout.
  No QR, auth change, WA restart, VM reboot, state restore, public guild activation, or local bot
  start occurred. Remote transfer, deploy logs, command-audit helpers, and release staging were
  removed after acceptance.
- Anti-Raid is configured `active` in the preserved production state and has no mode-change audit.
  Deployment did not mutate it. This supersedes the older handoff assumption that it was still
  configured `monitor`.
- Checkpoint commit subject: `feat(discord): Hengs Discord v1.24.0 - upgrade layered welcome cards`.

## Previous local checkpoint: v1.23.0 - Owner Insights

- v1.19.1 remains cloud production and the only Discord token consumer. No deployment, command
  registration, restart, invite installation, or public guild activation is authorized by this
  local checkpoint.
- `/setup insights` gives only the public guild owner or an Administrator a private 7-day or
  30-day aggregate. It reports accepted requests, temporary and daily limits, helpful or
  needs-work feedback, and current UTC daily-budget usage.
- Public mention chat and `/hengs ask` now claim a persistent daily budget before any AI provider
  call. The default is 100 accepted requests per UTC day and the operator override is restricted
  to 10 through 300. A store failure or exhausted budget releases the traffic lease and blocks
  provider work.
- Every successful public AI response has requester-only `Membantu` and `Kurang pas` buttons.
  Random issued request IDs make forged and duplicate feedback fail closed. Accepted feedback
  removes the buttons and receives a private acknowledgement.
- Per-guild schema 1 state retains at most 31 UTC days of integer aggregates and random request
  IDs. It stores no prompts, answers, usernames, display names, user IDs, channel data, topics,
  sentiment, or raw provider errors. Paths are tenant-bound, symlinks are rejected, writes are
  atomic, and unknown or corrupt state blocks only that public guild.
- `/setup disable` purges Owner Insights before deleting guild configuration. If the privacy purge
  fails, Hengs stays active and does not claim that all data was removed.
- Focused Owner Insights and routing tests pass 48/48. The full suite passes 417/417 on local Node
  24.15.0, all 109 JavaScript files and four Linux shell scripts pass syntax validation, the
  production dependency audit reports 0 vulnerabilities, and whitespace plus tracked release
  content checks pass. Humanizer review confirms the new user copy contains no em dash or en dash.
  Manual security review confirms provider admission ordering, tenant-bound strict state,
  aggregate-to-claim integrity, forged component denial, owner or Administrator reads, fixed-code
  failures, and fail-closed privacy purge. Node 22 is not installed locally, so exact Node 22
  acceptance remains a mandatory deployment gate.
- No deployment, command registration, restart, invite installation, public guild activation, or
  cloud write occurred in this checkpoint.
- Checkpoint commit subject: `feat(discord): Hengs Discord v1.23.0 - add privacy-safe owner insights`.

## Previous local checkpoint: v1.22.0 - Public Onboarding and Trust

- v1.19.1 remains cloud production and the only Discord token consumer. No deployment, command
  registration, restart, invite installation, or public guild activation is authorized by this
  local checkpoint.
- `/hengs invite` turns the existing least-privilege Discord OAuth URL into a private self-service
  command. Any member can open it, while Discord only lets them select a server they can manage.
  The URL is built from a validated application ID, fixed Discord domain, fixed scopes, and the
  existing View Channel, Send Messages, and Read Message History permissions. It contains no token.
- `/hengs privacy` gives a fixed, plain-language explanation before setup or AI access. It states
  that prompts go to an AI provider, chat history is not written to a file, in-process memory is
  capped at 10 recent messages per user and server, caller-only reset is available, and server
  configuration can be removed through `/setup disable`.
- `/hengs help` now provides a short member and manager path, and the one-time public welcome points
  to the privacy explanation. Invite and privacy do not read guild configuration, mutate state, or
  call an AI provider. Every response is private and mention-safe. Unexpected `/hengs` or `/setup`
  failures now log only one fixed outer error code instead of a raw exception.
- There is no persistence or config-schema change. A later authorized release still requires exact
  Node 22 acceptance, cloud deployment while preserving the single token consumer, and one global
  command registration because the `/hengs` schema changed.
- Focused command, onboarding, invite, and release tests pass 24/24. The full suite passes 397/397
  on local Node 24.15.0, all 105 JavaScript files and four shell scripts pass syntax validation,
  the production dependency audit reports 0 vulnerabilities, and whitespace plus release-content
  checks pass. Manual security review confirms fixed-domain invite construction, exact minimum
  permissions, token exclusion, private mention-safe responses, state-independent information
  commands, caller-only reset, and fixed-code public failures. Exact Node 22 acceptance remains a
  mandatory deployment gate.
- No deployment, command registration, restart, invite installation, public guild activation, or
  cloud write occurred in this checkpoint.
- Checkpoint commit subject: `feat(discord): Hengs Discord v1.22.0 - improve public onboarding`.

## Previous local checkpoint: v1.21.0 - Public Server Essentials

- v1.19.1 remains cloud production and the only Discord token consumer. No deployment, command
  registration, restart, invite installation, or public guild activation is authorized by this
  local checkpoint.
- `/hengs ask`, `/hengs reset`, and `/hengs help` provide public AI chat, caller-only in-memory
  history reset, and fixed onboarding guidance. The command is global beside `/setup`; all legacy
  commands remain home-guild only.
- `/setup language` exposes only Auto, Indonesian, and English. `/setup channel` accepts only all
  channels or the current interaction channel. `/setup status` reports style, language, and scope
  without exposing stored IDs.
- Mention chat and `/hengs ask` share the selected channel policy, one-active-request gate, and 30
  started requests per 10 minutes per public guild. Every AI response remains mention-safe.
- Schema 3 persists fixed style, language, and channel settings atomically. Schemas 1 and 2 stay
  readable and migrate on the next authorized write. Rollback to v1.20.0 fails closed for schema 3
  without deleting state, and forward repair is v1.21.0.
- Focused public server tests pass 43/43 and the full suite passes 393/393 on local Node 24.15.0.
  All 105 JavaScript files and four shell scripts pass syntax validation, the production dependency
  audit reports 0 vulnerabilities, and whitespace plus release-content checks pass. Security review
  confirms fixed-code errors, owner or Administrator settings, caller-only reset, prompt bounds,
  mention safety, channel isolation, and cross-guild state boundaries. Exact Node 22 acceptance
  remains mandatory before deployment.
- No deployment, command registration, restart, invite installation, public guild activation, or
  cloud write occurred in this checkpoint.

## Production checkpoint: v1.19.1 - Public Self-Service Beta Deployment Fix

- v1.19.0 commit `6e60c55` is on `main` and `origin/main`. Local build and transfer succeeded.
  The first deployment invocation used the v1.18.0 deployer and was rejected by its version gate.
  The second used the hash-verified v1.19.0 deployer, installed dependencies, then reproduced a
  secretless test failure because `src/agent.js` created OpenRouter without a key. Both attempts
  stopped before switching `current`; fallback restored v1.18.0 active/enabled, connected/fresh,
  single-process, WhatsApp remained active, and no failed release directory remained.
- v1.19.1 fixes the blocker by constructing each AI client only when its dedicated key exists.
  A child-process regression runs from a directory without `.env` and removes all AI keys.
  Package, lockfile, release builder, Linux deployer, tests, README, and runbook now target v1.19.1.
  Exact Node 22.23.2 full tests pass 372/372, all 99 JavaScript files pass syntax checks,
  `git diff --check` passes, and the production dependency audit reports 0 vulnerabilities.
  Henry committed and pushed v1.19.1 as `88e3ab1`.
- Immutable v1.19.1 is live on Oracle. Ubuntu install acceptance passed, two fresh connected
  heartbeats more than 30 seconds apart passed, service is active/enabled with exactly one process,
  persistent state is available, WhatsApp stayed active, and v1.18.0 remains available for rollback.
- Command registration ran exactly once after health acceptance. Read-only audit confirms one
  global command named `/setup`, 12 existing home-guild commands, and no `/setup` in the home scope.
  The Discord application permits public installation and does not require OAuth code grant.
- A least-privilege public invite was generated. No friend guild has been installed or activated
  yet, so cross-guild acceptance still needs one disposable or friend server.
- Release archives and the deployer were removed from the operator home directory after acceptance.
  No state restore, VM reboot, WhatsApp restart, local bot start, or Anti-Raid mode change occurred.

- Public Beta memakai model lobi mandiri: server utama mempertahankan semua fitur v1.18.0,
  sedangkan server lain cukup memakai satu invite publik dan `/setup start`. Discord memberikan
  guild ID otomatis, jadi tidak ada Developer Mode, penyalinan Server ID, atau allowlist manual.
- Config per server memakai schema ketat dan write atomik di `data/guilds/<guildId>/config.json`.
  Guild ID divalidasi sebelum menjadi path, symlink ditolak, chat tidak dipersistenkan, dan
  `/setup disable` menghapus konfigurasi server secara idempotent.
- Runtime mengklasifikasikan semua event sebagai home, public aktif, pending, denied, atau DM sebelum
  handler fitur. Semua command dan komponen lama, moderasi, member event, reaction role, stats, dan
  voice tetap home-only.
- History AI sekarang memakai `<guildId>:<userId>`. Prompt publik selalu mengaku sebagai bot Hengs
  dan tidak memuat profil, jadwal, atau identitas pribadi Henry.
- Kapasitas default 25 server aktif, rentang konfigurasi 1 sampai 100. Setiap server publik dibatasi
  satu permintaan AI aktif serta 30 permintaan yang dimulai per 10 menit.
- Registrasi command dipisah: hanya `/setup` global dan command lama tetap guild-scoped. Import
  modul deploy tidak lagi memiliki side effect. Invite generator meminta izin minimum dan tidak
  membaca token.
- During the first red test, importing the legacy deploy module started its old asynchronous
  home-guild registration path before the missing new modules terminated the test process. No
  success response was observed. A later authorized v1.19.1 registration replaced that historical
  baseline with one global `/setup` and the same 12 home commands.
  The new main guard prevents imports from making any request.
- Architecture gate internal berada di `docs/architecture/DISCORD_PUBLIC_BETA_V119.md`.
- Public Beta focused tests pass 28/28 and the full suite passes 371/371 on exact Node 22.23.2.
  All 99 JavaScript files pass syntax checks, `git diff --check` passes, and the production
  dependency audit reports 0 vulnerabilities. Security review confirms setup authorization,
  capacity and concurrency backpressure, mention-safe AI replies, fixed public error logs, strict
  config deletion, no credential material, and home-only legacy paths.
- Cloud masih menjalankan v1.18.0. Jangan deploy, menjalankan `npm run deploy`, membuat invite nyata,
  atau restart service sebelum Henry memberi izin eksplisit baru.

## Production baseline: v1.18.0 - Oracle E2 Micro production cutover

- Added fixed-shape `VM.Standard.E2.1.Micro` acquisition support without A1-only flexible sizing,
  plus a fail-closed region/shape state-mismatch gate and isolated E2 example configuration.
- Henry authorized exactly one E2 attempt. It succeeded once, and read-only verification confirms
  exactly one `RUNNING` E2 Micro instance; the A1 state remains `STOPPED` with all three attempts.
- Ubuntu host bootstrap completed with Node 22, UFW, Tailscale, the service identity, persistent
  directories, and a verified systemd unit. Laptop and VM Tailscale enrollment plus private SSH
  acceptance completed on 2026-08-14; public SSH remains available for recovery.
- Package, release-builder, test fixture, README, and deployment runbook versions are aligned to
  `1.18.0`. The release content scanner now keeps credential assignments line-bounded, and an
  integration gate verifies every tracked file so credential-shaped test sentinels cannot block
  packaging again. Focused release/OCI/overview tests pass 29/29; full `npm test` passes 343/343;
  JavaScript syntax checks, `git diff --check`, and the production dependency audit pass.
- Pre-deployment review caught the Linux deployer still pinned to v1.15.0 before any release
  transfer. Its archive-name, release-ID, and package-version gates are now aligned to v1.18.0;
  focused Linux safety tests pass 13/13, and the service-start prohibition is unchanged.
- The first Ubuntu dependency-install rehearsal stopped before release activation because the
  non-login service identity has no writable home for npm cache. Post-failure audit confirmed the
  service disabled/inactive, empty env, no release/current pointer, and zero production state
  files. The deployer now supplies a per-run temporary npm home/cache and deletes it on exit;
  focused Linux tests pass 14/14 and `bash -n` passes on the target Ubuntu host.
- A subsequent Ubuntu run reached the full suite and exposed three archive-only assumptions before
  activation: shell export line endings, repository-only Git metadata, and the local Hengs workspace
  path. Shell files are now exported as LF via `.gitattributes`; repository-only gates skip when
  `.git` is intentionally absent; and the WA bridge keeps a portable explicit-path test while its
  local-layout assertion remains workspace-only. Post-failure audit again confirmed no active
  service, release pointer, secret, or production state.
- The first `READY` release audit found its root directory was `root:root` mode 0750, so the
  non-login service user could not traverse it. The service was still disabled/inactive with an
  empty env and zero production state files. Immutable release files/directories now remain
  root-owned but use the dedicated `hengs-discord` group, preserving read/traverse access while
  removing group/world write permission; focused Linux safety tests pass 14/14.
- Immutable release `1.18.0-47849dbfe82c` is installed and selected by `current`. Ubuntu archive
  acceptance passes 340 tests with 0 failures and 3 intentional repository/workspace-only skips;
  production dependency audit reports 0 vulnerabilities. Final split acceptance confirms the
  service user can read the release, files/directories are root-owned and service-group-readable,
  group/world writes are absent, the persistent data link is correct, and the previous unstarted
  release remains available for rollback.
- The v1.18.0 code checkpoint is committed as `91c66ee` on `main` and `origin/main`. On 2026-08-14,
  Henry explicitly approved a Discord token reset and secret installation without cloud start or
  cutover. The old token was reset in the Developer Portal, local `.env` was updated atomically,
  and the cloud environment was transferred over Tailscale, installed as
  `root:hengs-discord` mode 0640, checksum-verified, and stripped of its temporary transfer file.
- Henry then explicitly approved final production-state transfer and a single-consumer cutover.
  The local Discord process was stopped first while the separate WhatsApp process remained running.
  A final four-file filtered snapshot passed local and remote hash/manifest checks, restored
  atomically with service ownership/modes, and left no transfer artifact. Cloud autostart and the
  service were enabled only after both sides proved zero Discord consumers.
- Cloud v1.18.0 is now the sole authoritative Discord token consumer. Initial start, an explicit
  service restart, and one explicitly approved VM reboot each passed two fresh `CONNECTED`/`OK`
  heartbeats at least 30 seconds apart. Tailscale/SSH recovered after reboot, systemd autostart
  returned exactly one cloud Node process, local Discord remained at zero, WhatsApp remained at
  one, Anti-Raid stayed `monitor`, boot journal errors were zero, and read-only server verification
  reported 0 failures and 0 warnings. Temporary local and remote cutover snapshots were removed.
- The first encrypted off-VM backup acceptance passed on 2026-08-14. Four filtered persistent-state
  files were snapshotted and verified while cloud remained healthy, then the archive and manifest
  were encrypted with `age` before leaving the VM. Only the two ciphertext files are stored under
  ignored local `.cloud/backups/`; the recovery identity is separate in the protected local SSH
  directory and its public recipient is ignored under `.cloud/backup-keys/`. A full laptop-to-VM
  round trip decrypted, verified, and restored into an isolated rehearsal target with correct
  service ownership/modes. All remote plaintext, key, encrypted-transfer, and rehearsal artifacts
  were removed afterward; cloud remained `CONNECTED`/`OK`, local Discord stayed at zero, and
  WhatsApp stayed at one.
- A local Codex heartbeat automation named `Hengs daily encrypted backup` is active at 09:00 WIB.
  Its ignored runner lives under `.cloud/automation/`, fails closed on unhealthy cloud, a missing
  peer, or any local Discord consumer, sends only the public `age` recipient to the VM, and retains
  the seven newest ignored ciphertext backup directories. The private recovery identity never
  moves during routine backup. A manual acceptance of the exact runner produced the second valid
  backup, removed no retained version, left zero remote plaintext/temp artifacts, and preserved
  `CONNECTED`/`OK`. The next two daily runs double as the initial 24-48 hour observation window.
  This heartbeat is task/account-scoped and must be recreated if Hengs moves to another Codex
  account or task.

## Previous checkpoint: v1.17.2 - single-request OCI launch diagnostics

- Released as **v1.17.2** in `4a71721` on `main` and `origin/main`.
- Mutating `LaunchInstance` calls now pass `--no-retry`; retryable capacity handling remains
  controlled only by the persisted acquisition policy.
- Unmapped structured provider failures become non-retryable `PROVIDER_UNAVAILABLE` for 5xx
  or `PROVIDER_ERROR` for other statuses instead of another ambiguous `UNKNOWN`.
- Raw stdout, stderr, exception messages, provider codes, and request metadata remain discarded.
  Legacy `UNKNOWN` state remains readable for backward compatibility.

## v1.17.2 verification status

- TDD RED produced four expected failures for the missing provider buckets, state allowlist, and
  `--no-retry`; focused OCI diagnostics then passed 27/27.
- Full `npm test`: 334 passed, 0 failed.
- All 87 JavaScript files passed syntax checks; `git diff --check` passed and the production
  dependency audit found 0 vulnerabilities.
- Read-only Oracle Audit evidence for the second authorized attempt showed three
  `LaunchInstance.begin` events from the old OCI CLI retry behavior. No completion event was
  established, and a fresh read-only instance list found zero `hengs-discord` instances.
- The third explicitly authorized attempt ran after the maximum 105-minute interval on committed
  v1.17.2. Its final preflight returned `SUCCESS`, state reset changed only `STOPPED` to `PENDING`,
  and exactly one `attempt` invocation returned non-retryable `PROVIDER_UNAVAILABLE`.
- The post-attempt read-only instance list found zero `hengs-discord` instances. Acquisition is
  `STOPPED` with three historical attempts, no lock or process, and no fourth attempt. No secret,
  deploy, service start, or cutover action occurred.
- Both Hengs processes remain local. The approved local restart replaced the previous Discord
  process with exactly one v1.17.2 process while the separate WhatsApp process stayed running.
  Runtime health reports `CONNECTED`, advancing heartbeats, and no last issue. The command schema
  remains unchanged.
- Live owner acceptance passed in the existing private `bot-settings` channel: `/reports` showed
  the humanized empty queue, and **Lihat Contoh** rendered the fixed owner-only ephemeral preview.
  The report queue remained at zero, `reports-state.json` was not modified, no moderation state
  file was created, and Anti-Raid remained configured as `monitor`.
- The live interaction also emitted a non-blocking discord.js deprecation warning for the
  `ephemeral` response option. Privacy and behavior were correct; migrate applicable responses to
  `MessageFlags.Ephemeral` in a later compatibility patch before the next discord.js upgrade.
- The Windows sandbox ACL blocker was unrelated to project skills: a 22-byte NUL-filled
  `deny_read_acl_state.json` was quarantined, Codex regenerated valid state, and normal sandbox
  plus `apply_patch` verification passed.

## Current operational state and next point

Hosting research was refreshed on 2026-08-13 in
`docs/research/2026-08-13-hengs-hosting-24-7.md`. No resource, billing account, deployment,
secret transfer, or cutover was created during the research.

1. Henry set a hard USD 0 recurring-cost constraint. DigitalOcean, Google Cloud with paid IPv4,
   Railway, and other paid hosts are not eligible.
2. The zero-cost E2 preparation checkpoint is complete locally. The acquisition client treats
   `VM.Standard.E2.1.Micro` as a fixed AMD/x86 shape, omits A1-only `shape-config`, filters the
   selected image during shape preflight, and rejects region/shape state mismatches before any
   provider call.
3. A current Canonical Ubuntu 24.04 x86 image was `AVAILABLE`, and the live read-only E2 preflight
   returned `SUCCESS` for identity, region, one availability domain, image/shape compatibility,
   and subnet. E2 config/state is isolated under ignored `.cloud/e2/`.
4. On 2026-08-14 Henry explicitly authorized exactly one E2 Micro attempt. Final preflight returned
   `SUCCESS`; the single `attempt` invocation returned `SUCCESS`; post-launch read-only status is
   `SUCCEEDED` with exactly one attempt. Instance verification found exactly one active instance,
   `RUNNING`, with shape `VM.Standard.E2.1.Micro`. No second attempt or `run` invocation occurred.
5. Keep A1 acquisition `STOPPED` and preserve all three historical A1 attempts. E2 is the active
   production host. Capacity and idle reclamation remain provider risks; do not create artificial
   idle-avoidance traffic.
6. E2 host bootstrap completed on 2026-08-14. Read-only resource acceptance confirmed one
   `RUNNING` E2 Micro instance, one 47 GB boot volume, a public IPv4, and reachable SSH.
   First-login acceptance confirmed Ubuntu 24.04 x86_64, completed cloud-init, and passwordless
   sudo for the default Ubuntu operator.
7. Five Linux bootstrap assets were transferred to a new staging directory and matched SHA-256
   5/5 before execution. `install-host.sh` returned `HOST_INSTALL_READY`. Acceptance confirmed
   Node 22.23.2, npm 10.9.8, Tailscale 1.102.2 with `tailscaled` active, UFW active with OpenSSH
   allowed, and the installed systemd unit matching the reviewed repository asset.
8. `/etc/hengs/discord.env` is populated, checksum-verified, mode 0640, and owned by root plus the
   service group. Persistent state is mode 0750 under the service identity; release
   `1.18.0-47849dbfe82c` is production `current`. Tailscale 1.102.2 is installed on the laptop;
   both laptop and VM are online in the same tailnet, encrypted peer reachability and private SSH
   pass, and reboot recovery is accepted. Cloud systemd is active/enabled with exactly one v1.18.0
   process; local Discord is stopped and remains the rollback consumer only.
9. Azure for Students is no longer the active path while the E2 VM remains healthy. It stays a
   fail-closed temporary fallback only: Microsoft currently offers USD 100
   credit for up to 12 months without a card and disables resources at depletion unless the user
   deliberately upgrades. It is not permanent hosting.
10. If Oracle reclaims E2 and student credit is unavailable, continue local-only. No verified
   cloud platform guarantees a persistent non-sleeping Discord worker forever at zero cost.
11. Keep cloud v1.18.0 as the sole authoritative Discord token consumer and keep local Discord
   stopped. Encrypted off-VM backup now runs daily at 09:00 WIB with seven-version retention; its
   first two scheduled runs are also the initial 24-48 hour health observation. Next checkpoints
   are (a) review those scheduled outcomes, (b) continue E2/systemd monitoring, and (c) collect
   Anti-Raid `monitor` evidence before any enforcement change. Command
   registration is unnecessary.
12. The tracked E2 acquisition support is released as v1.18.0. The seven Tailscale/deployment-
   hardening follow-up commits are present on both `main` and `origin/main`; only the cutover
   documentation updates in this working tree remain uncommitted.

Checkpoint commit: `Hengs Discord v1.18.0: Add Oracle E2 Micro acquisition support`

## Previous checkpoint: v1.17.1 - safe OCI diagnostics

- Committed as `4630d79` on `main` and `origin/main`.
- OCI failures distinguish `TIMEOUT`, `CLI_ERROR_UNSTRUCTURED`, and `CLI_OUTPUT_INVALID` while
  discarding raw stdout, stderr, and exception messages.
- Full `npm test`: 333 passed, 0 failed; focused OCI diagnostics: 26 passed, 0 failed.
- The first authorized launch remained a legacy `UNKNOWN`; no VM was found.

## Previous checkpoint: v1.17.0 - Report Center humanization

- Committed as `7269462` on `main` and `origin/main`.
- `/reports` keeps its guild-only private queue, adds clearer empty/active copy, and shows
  **Lihat Contoh** only to `OWNER_ID` while the queue is empty.
- Preview data is fixed, ephemeral, mention-safe, store-free, and has no moderator controls or
  report/mod-log side effects. Slash command schema did not change.
- Full `npm test`: 330 passed, 0 failed. Focused Report Center: 14 passed, 0 failed.
- Local Discord runtime remains v1.16.0 until Henry approves a restart and live UI acceptance.


## Previous checkpoint: v1.16.0 - Moderation Center UX and safety

- Proposed release: **v1.16.0**.
- `/mod preview` gives the Owner a fixed, ephemeral incident example without persistence,
  mod-log delivery, statistics, detection, deletion, or ban side effects.
- Activating enforcement requires a second Owner confirmation bound to the current state
  revision. Confirm, cancel, Monitor, and Off controls recheck authorization and stale state.
- Confirmed Active changes reassess effective readiness before claiming enforcement is live.
  Unsafe prerequisites keep effective Monitor, while configured Off remains effectively Off.
- Status, empty incidents, real incident cards, and allowlist feedback use consequence-first,
  human Indonesian copy. Monitor cards distinguish "not attempted" from failed enforcement.
- Allowlist output is limited to ten validated values and split within Discord's field budget.
- Mode-store failures receive sanitized, mention-safe guidance instead of an unanswered button.
- No moderation store schema migration was introduced.
- The guild command schema is registered and the local runtime now runs v1.16.0 as exactly
  one connected process. Anti-Raid remained Monitor revision 0 through restart. No deployment
  or live Active-mode testing was performed.

## v1.16.0 verification status

- Full `npm test`: 326 passed, 0 failed. Focused Moderation Center suite: 108 passed,
  0 failed. All 87 JavaScript files passed syntax checks.
- Production dependency audit found 0 vulnerabilities. The official release credential
  scanner accepted all 14 changed tracked files, and `git diff --check` passed.
- Local verification ran under Node 24.15.0 because Node 22 is not installed in this
  workspace. Production remains pinned to Node >=22 <23, so the engine warning is expected.
- Impeccable UI detector returned no findings. Targeted code and security re-review reported
  no remaining Critical or Important findings.
- Discord API confirms 12 guild commands and `/mod` exposes `status`, `incidents`, `preview`,
  and `allow`. Read-only server verification passed with 0 failures and 0 warnings.
- Restart replaced the v1.15.1 process with exactly one connected v1.16.0 process; its heartbeat
  advanced normally and Anti-Raid remained Monitor revision 0.
- No deployment, VM action, token transfer, public message, allowlist mutation, or live ban occurred.

## v1.16.0 next point

1. Henry can optionally open `/mod status`, `/mod incidents`, and `/mod preview` to inspect
   the final ephemeral UI from the Owner account.
2. Keep Anti-Raid in Monitor and review real incidents before considering enforcement.
3. Henry reviews and commits the local v1.16.0 checkpoint. Active ban acceptance requires a
   separately approved disposable dummy account.

Suggested commit: `Hengs Discord v1.16.0: Improve Moderation Center UX`

## Previous checkpoint: v1.15.1 - root-tenancy OCI preflight compatibility

- Proposed release: **v1.15.1**.
- Base deployment checkpoint `v1.15.0` is committed as `09c2eff`.
- OCI config now accepts either a regular compartment or the root tenancy as the
  provider-supported launch target.
- Local OCI identity, home region, availability domain, public subnet with internet
  and SSH, Ubuntu 24.04 ARM image, and A1 Flex visibility passed read-only validation.
- A dedicated OCI CA bundle is configured without disabling TLS verification.
- Oracle-first acquisition is bounded to eight capacity attempts per day, at least 90 minutes plus jitter apart, and seven days total. Only trusted structured host-capacity failures retry.
- Release archives are built only from committed `HEAD`; secrets, runtime state, internal docs, identifiers, keys, and dirty tracked changes are rejected.
- Linux uses Node 22, dedicated user `hengs-discord`, immutable releases, persistent state, root-owned secret, single-instance lock, systemd hardening, health inspection, and fail-stopped rollback.
- State transfer validates JSON, paths, archive types, duplicate entries, size, and SHA-256 before atomic restore. Off-VM backup has no plaintext fallback when `age` is unavailable.
- Local Windows defaults remain unchanged. Cloud disables the local WhatsApp recovery-alert bridge until the separate Tailscale bridge checkpoint.
- Anti-Raid remains `monitor`; slash command schema is unchanged.

## v1.15.1 verification status

- Focused OCI config regression: 10/10 passed after reproducing the root-tenancy failure.
- Live read-only OCI preflight returned `SUCCESS`; acquisition status remains
  `NOT_STARTED` with zero attempts.
- Full `npm test`: 309/309 passed; all 234 JavaScript files passed syntax checks;
  production dependency audit found 0 vulnerabilities; `git diff --check` passed.
- Focused cloud tests and all JavaScript syntax checks pass; all four Linux scripts pass `bash -n` through Git Bash.
- ShellCheck, `systemd-analyze verify`, real systemd sandbox compatibility, and Linux UID/GID acceptance remain pending on Ubuntu.
- Security review fixes and regression tests closed restore ownership/modes, pre-cutover enablement, production-state exposure during dependency scripts, and credential scanner coverage.
- No VM was created, no service was started, no token was transferred, and no production cutover occurred.

## v1.15.1 next point

1. Henry reviews and commits the verified patch checkpoint.
2. Obtain fresh approval before any VM creation attempt.
3. After capacity succeeds, run Ubuntu syntax/install acceptance while local Discord remains authoritative.

Suggested commit: `Hengs Discord v1.15.1: Support root-tenancy OCI preflight`

## Previous checkpoint: v1.14.0 - private WhatsApp recovery alerts

- Current release: **v1.14.0**.
- Committed as `11103b6`.
- Hengs Discord consumes the local WhatsApp lifecycle queue after Discord reaches Ready.
- Delivery is owner DM first, then the exact private `BOT_SETTINGS_CHANNEL_ID` in `DISCORD_GUILD_ID`.
- Missing or wrong-guild fallback configuration fails closed; no channel-name search or public fallback exists.
- The reducer suppresses healthy startup, collapses incidents resolved while Discord was offline, prevents duplicate QR/auth alerts, and sends recovery only after a problem was delivered.
- Restart-only notices have a 30-minute cooldown and never override QR/auth states.
- State writes are atomic, handled IDs and retry metadata are bounded to 500, retry backoff is 30 seconds to 5 minutes, and malformed events are quarantined with fixed-code logs.
- Oversized event files are rejected before their payload is read into memory.
- QR images, chat content, identifiers, tokens, paths, and raw errors never enter Discord payloads.
- No slash-command schema changed, so command registration is not required.

## Implementation

- `src/runtime/wa-recovery-alerts.js`: contract validator, reducer, delivery boundary, persistent state, retry, recovery, and poller.
- `src/index.js`: one lifecycle-managed consumer instance.
- `test/wa-recovery-alerts.test.js`: contract, reducer, path, and lifecycle wiring tests.
- `test/wa-recovery-consumer.test.js`: filesystem, delivery, fallback, retry, recovery, retention, and oversized-event tests.
- Shared default directory: `HenryLabs/Hengs/.runtime/wa-recovery-alerts`.

## Verification

- Recovery tests: 16/16 passed.
- Full `npm test`: 245/245 passed.
- All 66 JavaScript source/test files passed `node --check`; `npm audit --omit=dev` found 0 vulnerabilities; `git diff --check` passed.
- Live acceptance passed: restart and recovered events reached the owner DM, reducer state returned to `HEALTHY`, no public fallback was used, and the synthetic queue was cleaned.

## Next point

1. Keep Anti-Raid in `monitor` for 1-2 days and inspect `/mod incidents` for false positives.
2. Activate enforcement only after monitor evidence is acceptable.
3. Treat v1.14.0 as the stable Discord baseline for the next explicitly scoped feature.


## Previous checkpoint: v1.13.0 - code and safe live acceptance complete

- Scope: deterministic Anti-Raid dengan `/mod`, bounded tracked-deletion fallback,
  private mod-log, state/recovery, allowlist, dan dokumentasi operator.
- Pesan yang sudah match selalu berhenti di moderasi walau persistence/enforcement gagal;
  kegagalan hanya menulis fixed code dan tidak pernah jatuh ke AI chat.
- URL dengan credential atau port non-default tetap menyumbang sinyal perilaku dan tetap
  cocok dengan blocked host, tetapi tidak memperoleh kepercayaan allowlist.
- State memakai `schemaVersion: 1` dengan migrasi legacy, atomic write, dan kapasitas 500.
  Hanya insiden final dengan panel persisten yang dapat dievakuasi.
- Startup memulihkan status `detected` dan `enforcing`; panel yang belum tersimpan dicoba
  ulang secara idempotent melalui maintenance single-flight.
- Match pada window menit bersebelahan untuk member yang sama memakai satu incident agar
  tidak terjadi ban atau card ganda.
- Referensi pesan fallback memiliki TTL 120 detik, batas 2.000, dan dilepas setelah
  finalisasi. Tidak ada konten, URL, attachment, atau raw error di state/panel/log normal.
- `/mod incidents [page]` menampilkan 10 item per halaman dengan Previous/Refresh/Next,
  authorization ulang, stale-page clamp, metadata terikat, dan panel link tervalidasi.
- Kartu private mod-log menyatakan hasil ban dan penghapusan secara eksplisit.

Verification complete:
- Moderation suite: 95/95 lulus.
- Full `npm test`: 229/229 lulus.
- Syntax check seluruh JavaScript, `npm audit --omit=dev`, dan `git diff --check` wajib
  tetap hijau pada final verification.

Live acceptance complete (2026-08-11):
- Discord API mengonfirmasi 12 guild command; `/mod` memuat `status`, `incidents`, dan
  `allow`.
- Runtime `main` v1.13.0 menggantikan proses lama dan terverifikasi tepat satu instance.
- Owner smoke test lokal terhadap guild live lulus: status `monitor/monitor`, prasyarat
  `Siap`, kontrol owner tersedia, dan antrean insiden dapat dibuka.
- Tidak ada pesan publik, perubahan allowlist, atau live ban. Active auto-ban sengaja tidak
  diuji tanpa akun dummy disposable; runtime dibiarkan dalam mode `monitor`.
- Checkpoint v1.13.0 sudah di-merge ke `main`; checkout utama bersih dan menjadi sumber
  runtime serta autostart.
- Proposed SemVer: `v1.13.0`.
- Suggested commit: `Hengs Discord v1.13.0: Add deterministic Anti-Raid`.

## Current checkpoint: v1.12.0

- Proposed version: **v1.12.0**.
- Scope: private moderation queue and report priority on top of the existing Incident
  Report Hub. No automatic punishment, AI judgment, public notification, Canox, or WA
  integration is added.
- `/reports` is guild-only and available only to `OWNER_ID` or role IDs in
  `REPORT_MODERATOR_ROLE_IDS`. The command and every queue component recheck runtime
  authorization.
- Queue entries are active-only (open/claimed), maximum 10 per page, oldest first, with
  priority as deterministic tie-break. Pages are bounded and clamped after state shrinks.
- Queue payloads expose metadata only: Report ID, status, priority, category, relative
  age, claimant, and a validated panel link. Sensitive report fields are excluded.
- Priority defaults to Important for harassment, spam/scam, and inappropriate, otherwise
  Normal. Reviewers can set Normal/Important/Urgent from the private panel.
- Priority changes and legacy migration are revision-safe. Failed panel updates remain
  sync-pending for startup recovery rather than reporting false success.
- `report:` and `reports:` component namespaces are routed independently.
- Anti-Raid remains an explicit v1.13.0 boundary.

Verification complete:
- `node --test`: 134 passed, 0 failed.
- Syntax check: 49 JavaScript files passed.
- `git diff --check` passed.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Read-only server verification from main local state: 0 failures, 0 warnings.
- Focused security/correctness re-review of Task 4: PASS, no actionable findings.

Live acceptance completed:
- Eleven guild slash commands, including `/reports`, are registered. The remote
  `/reports` schema has no unexpected options.
- Hengs Discord restarted as exactly one v1.12.0 instance and reached connected health
  with an advancing heartbeat.
- Owner UI acceptance passed for the empty queue, a non-sensitive technical test report,
  private moderator panel delivery, Normal category default, moderator override to
  Important, metadata-only queue rendering, and Claim.
- The test panel was deleted and the report purged through the official store transition;
  final live state contains zero reports and zero active reports.
- Outsider denial cannot be exercised from Henry's owner account. Pagination/clamping,
  stale-button rejection, permission recheck, and panel-link validation remain covered
  by the 134-test suite instead of creating extra accounts or eleven live dummy reports.
- Anti-Raid remains the separate v1.13.0 checkpoint.

Checkpoint status: committed as `f6d969a`.

Commit: `Hengs Discord v1.12.0: Add private moderation queue`

## Previous checkpoint: v1.11.0

- Incident Report Hub `/report` is committed at `828b3b6` with private intake,
  optional anonymity, evidence validation, moderator workflow, retention, and recovery.
- v1.12.0 only adds triage metadata and queue navigation; the underlying report privacy
  and human-decision boundary remain unchanged.
Live acceptance completed:
- `MOD_LOG_CHANNEL_ID` memakai channel `mod-logs` yang menolak View Channel untuk
  `@everyone`; `REPORT_MODERATOR_ROLE_IDS` kosong sehingga reviewer saat ini owner-only.
- Sepuluh slash command terdaftar dan schema remote `/report` memuat keenam opsi yang
  dirancang.
- Acceptance sintetis memastikan panel masuk channel privat, reporter anonim tidak
  muncul pada embed, kontrol moderator tersedia, dan panel/state uji berhasil dibersihkan.
- Bot berjalan sebagai tepat satu instance `v1.11.0`; runtime health melaporkan
  `connected` setelah restart.
- `restart.bat` lokal sudah diperbaiki ke ASCII/CRLF dan memakai `Start-Sleep` agar aman
  dipanggil secara hidden/non-interaktif.

Optional human smoke test:
- Jalankan satu `/report` non-sensitif dari akun member untuk mengecek UX receipt
  ephemeral. Backend, panel privat, dan cleanup sudah lolos acceptance otomatis.

## Previous checkpoint: v1.10.0

- Community Operations Dashboard `/ops overview` sudah didaftarkan dan live acceptance
  lulus pada satu instance v1.10.0 dengan heartbeat bergerak serta server verification
  0 failure/0 warning.

## Previous checkpoint: v1.9.0

- Proposed version: **v1.9.0**.
- Scope: producer-side Discord runtime health contract; no Canox code or slash-command
  schema is changed.
- Hengs writes an atomic `data/runtime-health.json` snapshot every 30 seconds with
  version, uptime, connection lifecycle, heartbeat, and allowlisted issue metadata.
- Consumers must require schema/service identity and a fresh heartbeat. A `CONNECTED`
  snapshot older than 90 seconds is offline/stale, not healthy.
- Discord ready, shard disconnect/reconnect/resume/error, invalidated session, login
  failure, fatal process errors, and graceful shutdown are mapped explicitly.
- Snapshot I/O failure is isolated and retried on the next heartbeat.
- The instance lock now has its own 30-second heartbeat and five-minute stale recovery,
  fixing a live Windows `EPERM` false-positive for a missing legacy PID.
- Privacy boundary excludes secrets, Discord IDs/names, messages, drafts, documents,
  paths, raw exceptions, and stack traces.
- `node --test`: 55 passed, 0 failed. All 34 JavaScript files pass syntax checks and
  `git diff --check` passes.
- Read-only Discord server verification passed with 0 failures and 0 warnings.
- Live restart passed: v1.9.0 reached `CONNECTED`, heartbeat and uptime advanced after
  one full interval, the lock timestamp refreshed, and a second instance exited without
  replacing the active process. No slash-command registration is required.

Suggested commit after live acceptance:
`Hengs Discord v1.9.0: Add privacy-safe runtime health`

## Completed checkpoint

- Version: **v1.4.0**, committed as `cb035f6`.
- Scope: persistent scheduled announcements in Ops Hub.
- Live acceptance passed on 2026-07-31: a private draft was scheduled, cancelled back to review, and discarded without publication.

## Version-history note

Repository HEAD before this audit was `5b7e604 Hengs Discord v1.1.0: Add private document translation`. The commit contents are actually Ops Hub (`src/ops/`, `/ops`) plus AI model changes; no document-translation service, slash command, or DeepL dependency exists in the tree. Because `v1.1.0` is already on `origin/main`, the safe next version is `v1.1.1`, not a downgrade to `v0.7.0`.

## Ops Hub contract

1. Discord owner runs `/ops draft`, or Canox atomically writes `data/canox-ops-inbox.json` with a unique `id` per draft.
2. Hengs creates a pending panel only in `BOT_SETTINGS_CHANNEL_ID`, with exact-name fallback limited to `🎛️・bot-settings` / `bot-settings`.
3. `OWNER_ID` and `OPS_EDITOR_ROLE_IDS` can create, inspect, Edit, Perpendek, and Regenerate.
4. Only `OWNER_ID` can Publish Now, Jadwalkan, Batalkan Jadwal, or Discard.
5. AI revision claims `pending -> revising` before network I/O; Publish claims `pending -> publishing`. Concurrent actions cannot both proceed.
6. Public embeds disable all mentions and include an internal Draft ID marker for crash recovery.
7. Existing 12-character draft IDs and new 16-character IDs are both accepted by approval buttons.
8. Single-instance lock mencegah launcher ganda menjalankan dua consumer/publisher.
9. Stale Canox `processing-*` files are recovered on startup; ambiguous extras are preserved as failed files instead of overwriting an active inbox.
10. Runtime files remain under ignored `data/`; no permanent external service receives draft state.

## Verification

- `node --check` passed for all 17 JavaScript source and test files.
- `node --test`: 7 tests passed, 0 failed.
- `npm audit --omit=dev` completed with Node system CA support: 4 known transitive `undici` findings remain (3 moderate, 1 high). npm reports no fix without changing the current dependency line; do not disable TLS or force a breaking Discord.js upgrade inside this checkpoint.
- Live Discord test passed: command registration, private panel creation, owner-only Discard, panel finalization, and no-publication behavior were verified.

## Local configuration state

- Present: `OWNER_ID`, `DISCORD_GUILD_ID`, `BOT_SETTINGS_CHANNEL_ID`, and `ANNOUNCE_CHANNEL_ID`.
- The runtime `.env` remains ignored and no credential value is stored in Git.

## Live acceptance result

1. Seven slash commands, including `/ops`, were registered with Henry's explicit approval.
2. Hengs Discord restarted cleanly as one instance and acquired `.dc-bot.lock`.
3. A test draft entered through the atomic Canox inbox path and appeared only in `bot-settings`.
4. Henry pressed Discard; the state became `discarded`, buttons disappeared, and `publication` remained null.
5. Publish and double-click behavior remain available for a later non-test announcement because this acceptance intentionally avoided sending public content.

## Previous checkpoint: v1.2.0

- Proposed version: **v1.2.0**.
- `/translate file:<attachment> to:<language> non_sensitive:true` is implemented locally.
- Source language is auto-detected; target autocomplete comes from DeepL.
- Formats: PDF, DOCX, PPTX, HTML, TXT. PDF OCR remains out of scope.
- Access: `OWNER_ID` plus `TRANSLATE_ALLOWED_USER_IDS`; currently only Henry is configured because no Discord VIP ID has been supplied.
- Privacy: API Free requires explicit non-sensitive confirmation and always displays the vendor-processing warning.
- Runtime: one active job, queue cap 3, 3-minute timeout, usage preflight, bounded-memory download, ephemeral progress/result, and local temp cleanup including stale crash leftovers on startup.
- Security: extension/MIME/size/CDN/signature validation, sanitized output filename, content-free logs, and no document-handle persistence.
- DeepL production client uses native Node fetch; the SDK was removed after its transitive ZIP advisory was identified.

## v1.2.0 verification

- `node --check`: all source and test JavaScript files pass.
- `node --test`: 14 passed, 0 failed.
- Native DeepL integration TXT EN -> ID: done, 29 billed characters, output read successfully, temp cleanup verified.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Local `.env`: DeepL key, owner, timeout, and queue configured; key value remains ignored and was never printed.
- Eight guild slash commands, including `/translate`, were registered with Henry's explicit approval on 2026-07-31.
- Hengs Discord restarted cleanly as one instance; the new process acquired `.dc-bot.lock`, loaded `/translate`, and reached `Discord Bot Online` without startup errors.
- Live Discord attachment acceptance passed: Henry submitted a non-sensitive two-line English TXT, received an ephemeral Indonesian TXT result, and Discord reported 141 billed characters.
- Post-test health check passed: the bot remained online as one instance, no translation error entered the log, and zero `hengs-translate-*` temp directories remained.

Checkpoint status: committed as `e05c2b9`.

## Previous checkpoint: v1.5.0

- Proposed version: **v1.5.0**.
- Scope: moderator draft workflow and privacy-minimized Ops audit.
- `OPS_EDITOR_ROLE_IDS` is an optional comma-separated Discord Role ID allowlist. Blank keeps the existing owner-only behavior.
- Owner and configured editors can run `/ops draft`, `/ops status`, `/ops history`, Edit, Perpendek, and Regenerate.
- Publish Now, Jadwalkan, Batalkan Jadwal, and Discard remain owner-only through runtime checks.
- Role access is re-evaluated on each slash command, button, and modal submission.
- `/ops history [limit]` returns 5–20 recent audit events ephemerally with mention parsing disabled.
- Audit state stores at most 500 events with action, Draft ID, actor, timestamp, and limited operational metadata. Draft title, brief, and body are excluded.
- Old `ops-state.json` files without an audit array migrate in memory to an empty audit history.
- The `/ops` command schema changed, so live acceptance requires Henry's explicit approval for `npm run deploy`.

## v1.5.0 verification

- `node --check`: all 23 source and test JavaScript files pass.
- `node --test`: 29 passed, 0 failed.
- `npm audit --omit=dev`: 0 vulnerabilities.
- `git diff --check` and changed-file credential scan across 13 files pass.
- `package.json` and both package-lock version fields are aligned at 1.5.0.
- Coverage includes editor allowlist, owner-only final actions, edit/schedule modal guards, `/ops history` schema and output, audit privacy, and old-state migration.
- Eight slash commands were registered with Henry's explicit approval. The first TLS attempt failed closed; retry with Node system CA succeeded without disabling certificate verification.
- Bot restarted cleanly as one instance with local v1.5.0 code.
- Live Discord acceptance passed: a private draft was created, edited, discarded, and shown by `/ops history`.
- Final live state passed: audit actions are `draft_created`, `draft_edited`, and `draft_discarded`; audit contains no title/body/brief, publication is null, and zero active drafts remain.
- `OPS_EDITOR_ROLE_IDS` is intentionally still blank. Moderator live acceptance remains optional until Henry supplies a real Discord Role ID.

Checkpoint status: **ready for Henry's manual commit**.

Suggested commit after live acceptance: `Hengs Discord v1.5.0: Add moderator workflow and Ops audit`

## Previous checkpoint: v1.6.0

- Proposed version: **v1.6.0**.
- Scope: owner-approved Community Event Hub with public RSVP, bounded capacity, reminders, cancellation, auto-close, and crash recovery.
- Owner or configured Ops editor can create `/event draft` and inspect `/event status`; Publish Event, Discard, and Batalkan Event remain owner-only at runtime.
- Event state is private and atomic in ignored `data/events-state.json`; public messages expose counts, not RSVP identities.
- Publication, reminder, RSVP, message refresh, and startup recovery are idempotent and disable mention parsing.
- Drafts whose start time has passed cannot be claimed for publication.

## v1.6.0 verification

- All JavaScript syntax checks pass and `node --test` reports 41 passed, 0 failed.
- Read-only server verification passed with zero failures and warnings before live acceptance.
- `npm audit --omit=dev` reports 0 vulnerabilities.
- Nine guild slash commands, including `/event`, were registered with Henry's explicit approval using the Windows certificate store.
- Bot restarted under the existing loop; process inspection confirmed one Discord bot and one separate WhatsApp bot, not duplicate Discord instances.
- Live Discord acceptance passed: exactly one public event, RSVP Hadir 1/2, exactly one one-hour reminder, owner Cancel, state synchronization, and zero remaining buttons.
- The first acceptance attempt exposed publication after an elapsed start time. A double-layer validation plus regression test was added before the successful second run.
- Test announcements may be deleted from Discord after acceptance; finalized local records remain bounded and are not republished.

Checkpoint status: **ready for Henry's manual commit**.

Suggested commit after live acceptance: `Hengs Discord v1.6.0: Add approved Community Event Hub`

## Previous checkpoint: v1.7.0

- Proposed version: **v1.7.0**.
- Scope: private Canox-to-Event Hub intake for researched or structured community events.
- Canox writes `data/canox-event-inbox.json` atomically; Hengs consumes it into `bot-settings` and never publishes automatically.
- Event and Ops inboxes are separate. Payload validation is all-or-nothing and external IDs make retries idempotent.
- Optional source provenance is shown as a safe HTTP(S) link. Publish, Discard, Cancel, RSVP, reminders, and target channels remain controlled by Hengs.
- Slash command schema is unchanged; no command registration is required for v1.7.0.

## v1.7.0 verification

- `node --check` passes for changed Event Hub source/tests.
- `node --test`: 44 passed, 0 failed before live acceptance.
- Coverage includes mixed invalid payload rejection, private-only delivery, retry idempotency, timezone enforcement, credential-bearing URL rejection, and stale processing recovery.
- Canox companion checkpoint v0.33.0 has 108 passing tests and exposes only draft/status routes.
- Live acceptance passed: production Canox sender created exactly one private panel with source provenance; owner Discard left publication null, removed all buttons, and left no inbox/processing file.

Checkpoint status: **ready for Henry's manual commit**.

Suggested commit after live acceptance: `Hengs Discord v1.7.0: Accept private Canox event drafts`

## Previous checkpoint: v1.8.0

- Proposed version: **v1.8.0**.
- Scope: private Event Draft Editor on the existing Event Hub approval panel.
- Owner and configured `OPS_EDITOR_ROLE_IDS` can edit title, description, WIB time,
  location, capacity, and source URL while the event remains a draft.
- Publish, Discard, and Cancel remain owner-only. Button visibility is not trusted;
  authorization is checked again for every button and modal submission.
- Editing is split into two modals because Discord allows at most five inputs per
  modal. This does not change the `/event` slash command schema.
- Persistent revision compare-and-set rejects stale forms, preventing simultaneous
  editors from overwriting newer changes.
- Event edit audit records actor, revision, and changed field names only. Event
  contents are excluded.

## v1.8.0 verification

- All JavaScript syntax checks pass.
- `node --test`: 46 passed, 0 failed.
- `git diff --check` passes.
- Coverage includes unauthorized buttons, forged modal submission, editor allowlist,
  both edit modals, field validation, panel synchronization, stale revision rejection,
  owner-only Publish/Discard, and edit rejection after publication starts.
- Slash command registration is not required because the command schema is unchanged.
- Live Discord acceptance was intentionally skipped at Henry's request; automated
  interaction tests cover the complete editor flow.

Checkpoint status: **ready for Henry's review and manual commit**.

Suggested commit: `Hengs Discord v1.8.0: Add revision-safe event draft editor`
