'use strict';

// No Discord client, microphone, user strings, provider or runtime download.
const path = require('node:path');
const fs = require('node:fs');
const { setTimeout: pause } = require('node:timers/promises');
const { createLocalSpeech } = require('../src/voice-turn/local-speech');

const corpus = [
  "Santai, gue masih di sini. Mau lanjut main, atau istirahat dulu?",
  "Kalau delapan tim bertemu sekali, totalnya dua puluh delapan pertandingan.",
  "Wajar kok kalau lo capek. Mau cerita dulu?",
  "Tunggu sebentar, gue cek dulu.",
  "Sore ini kita latihan jam empat, ya.",
  "Kalau mereka mulai menyerang dari kanan, kamu bisa mundur sedikit. Tunggu teman satu tim datang sebelum masuk lagi."
];

const leads = new Map([
  ['--capture-overlap', 1400], ['--short-turn', 2500], ['--consent', 4000], ['--immediate', 0],
  ['--cooldown', 4000],
]);

async function benchmark(engine, scenario, { wait = pause, now = () => performance.now(), report = console.log, first } = {}) {
  if (scenario !== undefined && !leads.has(scenario)) throw Error('SCENARIO');
  const single = first !== undefined;
  if (single && (!Number.isInteger(first) || first < 0 || first >= corpus.length)) throw Error('FIXTURE');
  const samples = single ? [corpus[first]] : corpus;
  const overlap = leads.get(scenario);
  const smart = scenario === '--consent' || scenario === '--immediate';
  const cold = [], warm = [];
  let maxLate = 0, worst = 0;
  for (let session = 0; session < 2; session++) {
    const lifetime = new AbortController();
    // Reverse the order for a known limit when the file cache is cold.
    const known = scenario === '--cooldown' ? session === 0 : smart && session === 1;
    const cooldown = known ? 60000 : 0;
    try {
      for (const [index, text] of samples.entries()) {
        const signal = AbortSignal.timeout(24000);
        const begin = now();
        if (overlap !== undefined && !index) {
          // Fixed simulated lead only. Unfinished prep counts towards OPUS_MS.
          void engine.prepare(lifetime.signal, cooldown);
          if (overlap) await wait(overlap);
        }
        const start = now();
        const audio = await engine.speak(text, signal);
        let frames = 0, ready, late = 0;
        for await (const packet of audio) {
          if (!packet.length || packet.length > 1275 || ++frames > 750) throw Error('PACKET');
          const at = now() - start;
          if (frames === 6) ready = at;
          if (frames > 6) late = Math.max(late, at - ready - (frames - 1) * 20);
        }
        if (ready === undefined) throw Error('INCOMPLETE');
        // Only the scheduled overlap can be excluded. Synchronous setup and
        // oversleep still count, even for the zero-lead cold-start probe.
        const total = start - begin + ready;
        const charged = Math.ceil(Math.max(ready, total - (index ? 0 : overlap ?? 0)));
        worst = Math.max(worst, charged);
        (index ? warm : cold).push(Math.ceil(ready));
        maxLate = Math.max(maxLate, Math.ceil(late));
        report('BENCH SESSION=' + session + ' KNOWN=' + Number(known) + ' TURN=' + index + ' SAMPLE=' + (first ?? index)
          + ' LEAD_MS=' + Math.round(start - begin) + ' OPUS_MS=' + Math.ceil(ready) + ' TOTAL_MS=' + Math.ceil(total)
          + ' GATE_MS=' + charged
          + ' FRAMES=' + frames + ' LATE_MS=' + Math.ceil(late));
        if (single) return worst >= 3000 || maxLate >= 400 ? 2 : 0;
        await wait(1400);
      }
    } finally { lifetime.abort(); engine.close(); }
    await wait(1800);
  }
  warm.sort((a, b) => a - b);
  report('BENCH COLD_MS=' + cold.join(',') + ' WARM_N=' + warm.length +
    ' P50_MS=' + Math.ceil((warm[4] + warm[5]) / 2) + ' P95_MS=' + warm[9] + ' MAX_LATE_MS=' + maxLate);
  return worst >= 3000 || maxLate >= 400 ? 2 : 0;
}

// Use a fresh, dedicated cgroup v2 per sample. No cache eviction, service
// discovery or host configuration changes are performed by this CLI.
function measureCold(root, read = file => fs.readFileSync('/sys/fs/cgroup/' + file, 'utf8'),
  size = file => fs.statSync(path.join(root, file)).size) {
  function number(raw) {
    const value = Number(raw);
    if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(value)) throw Error('METRICS');
    return value;
  }
  function disk() {
    const counts = [...read('io.stat').matchAll(/\brbytes=(\d+)(?=\s|$)/g)];
    return counts.reduce((sum, m) => sum + number(m[1]), 0);
  }
  const limit = number(read('memory.max'));
  if (!limit || limit > 250 * 1024 ** 2 || number(read('memory.swap.max')) !== 0) throw Error('LIMIT');
  const weights = ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']
    .reduce((sum, part) => sum + size(part + '.ort'), 0);
  const before = disk();
  return () => {
    const bytes = disk() - before;
    const peak = number(read('memory.peak'));
    if (!Number.isSafeInteger(bytes) || bytes < weights || !Number.isSafeInteger(weights) || weights <= 0) {
      throw Error('COLD_READ_UNVERIFIED');
    }
    if (!peak || peak > limit || !/^oom_kill 0$/m.test(read('memory.events')) ||
        number(read('memory.swap.current')) !== 0) throw Error('MEMORY');
    return { bytes, peak };
  };
}

async function run() {
  const [mode, scenario, sample, metrics] = process.argv.slice(2);
  const match = /^--first=([0-5])$/.exec(sample);
  if (process.argv.length > 6 || (sample !== undefined && (!match || mode !== '--local')) ||
      (metrics !== undefined && (metrics !== '--cgroup' || scenario !== '--immediate' || !match)) ||
      !['--local', '--installed'].includes(mode) ||
      (scenario !== undefined && !leads.has(scenario))) {
    console.log('node scripts/voice-eco-lab.js --local | --installed [' + [...leads.keys()].join(' | ') + '] [--first=0..5 (local)] [--cgroup (immediate)]');
    process.exitCode = 1;
    return;
  }
  const root = mode === '--local' ? path.resolve(__dirname, '../.cloud/evals/local-id-tts/economy') : undefined;
  const engine = createLocalSpeech('supertonic3-eco', { root });
  if (!engine) throw Error('RUNTIME');
  const finish = metrics && measureCold(root);
  let result;
  const report = finish ? line => { result = line; } : console.log;
  process.exitCode = await benchmark(engine, scenario, { first: match ? Number(match[1]) : undefined, report });
  if (finish) {
    const { bytes, peak } = finish();
    console.log(result + ' READ_KIB=' + Math.ceil(bytes / 1024) + ' PEAK_KIB=' + Math.ceil(peak / 1024));
  }
}

if (require.main === module) run().catch(() => { console.error('LAB ECO_FAILED'); process.exitCode = 1; });

module.exports = { benchmark, measureCold };
