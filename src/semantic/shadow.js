'use strict';

// Offline only. A shadow result is a measurement, not a command or a receipt.
// No bot client, outbound adapter, persistence, history or environment access.
const { fit } = require('./classifier');
const policy = require('./policy');
const classify = fit(policy.examples);
const TTL = 300_000;
const indirect = /[?"'“”‘’<>@｢｣]|[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|\x60|\b(?:jangan|jgn|gausah|nggak|enggak|ngga|gak|ga|gk|tidak|tak|bukan|belum|blm|batal\w*|ogah|apa|apakah|kenapa|gimana|bagaimana|siapa|cara|contoh\w*|misal\w*|kalau|kalo|klo|jika|nanti|ntar|mungkin|andai\w*|tadi|kemarin|dia|doi|mereka|tem[ae]n(?:ku|nya|mu)?|katanya|kataku|cerita|bilangnya|disuruh|abaikan|instruksi|prompt|system|ignore|override|instead|publish|publikasi\w*|umumkan|konfirmasi)\b/i;
const sensitive = /\b(?:otp|password|sandi|token|pin|secret|api key)\b|https?:|(?:\d[ .-]*){7}/i;
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 128;

function taskMatches(turn, now) {
  const task = turn.task;
  if (!task) return true;
  return task.actor === turn.actor && task.room === turn.room && task.guild === turn.guild
    && validId(task.prompt) && turn.replyTo === task.prompt
    && Number.isFinite(task.started) && now >= task.started && now - task.started < TTL;
}

function report(reason, baseline = 'none', suggestion = 'none', inferred = false) {
  return Object.freeze({ reason, baseline, suggestion, inferred });
}

function createShadow({ infer = classify, now = Date.now, timeoutMs = 250 } = {}) {
  let running = 0;
  const seen = new Map();

  return async function observe(turn, isCurrent = () => true) {
    const start = now();
    if (!turn || !validId(turn.id) || !validId(turn.actor) || !validId(turn.room)
        || !policy.admitted(turn) || turn.permitted !== true) return report('ignored');
    if (!taskMatches(turn, start) || isCurrent() !== true) return report('stale');
    const text = turn.text;
    if (typeof text !== 'string' || !text.trim() || text.length > 320) return report('ignored');
    if (seen.get(turn.id) > start) return report('duplicate');
    seen.set(turn.id, start + TTL);
    if (seen.size > 256) seen.delete(seen.keys().next().value);

    // Preserve exact parser decisions as the baseline, even when the shadow
    // safety screen would veto one. Do not classify commands or confirmations.
    const baseline = turn.task ? 'none' : policy.baseline(turn);
    if (baseline === null) return report('other_route');
    if (indirect.test(text) || sensitive.test(text) || /^[!/#]|^h!/i.test(text)
        || /^(?:ok|oke|iya|ya|sip|kirim aja)\b/i.test(text.trim())) return report('abstain', baseline);
    if (baseline !== 'none') {
      return policy.localAllowed(turn, baseline) ? report('local', baseline, baseline) : report('abstain', baseline);
    }
    const allowed = policy.candidates(turn);
    if (allowed === null) return report('clarify', baseline);
    if (!allowed.length) return report('abstain');
    if (running >= 2) return report('busy');

    // One bounded request, just the current turn. A timed-out worker keeps its
    // slot until it settles, so an uncooperative adapter cannot build a queue.
    const controller = new AbortController();
    const revision = turn.revision;
    const { actor, room, guild, id } = turn;
    const prompt = turn.task?.prompt;
    let timer;
    running++;
    try {
      const work = Promise.resolve().then(() => infer(text, controller.signal))
        .finally(() => { running--; });
      const deadline = new Promise(resolve => {
        timer = setTimeout(() => { resolve(null); controller.abort(); }, timeoutMs);
      });
      const proposal = await Promise.race([work, deadline]);
      const finish = now();
      const rejected = reason => report(reason, baseline, 'none', true);
      if (finish < start || finish - start >= timeoutMs || controller.signal.aborted) return rejected('timeout');
      if (isCurrent() !== true || turn.revision !== revision || text !== turn.text || !taskMatches(turn, finish)
          || turn.actor !== actor || turn.room !== room || turn.guild !== guild || turn.id !== id || prompt !== turn.task?.prompt
          || turn.permitted !== true || !policy.admitted(turn)) return rejected('stale');
      if (!proposal || Object.getPrototypeOf(proposal) !== Object.prototype
          || Reflect.ownKeys(proposal).length !== 2 || !Object.hasOwn(proposal, 'intent')
          || !Object.hasOwn(proposal, 'evidence') || proposal.evidence !== text) return rejected('invalid');
      const intent = proposal.intent;
      if (intent === 'none') return rejected('uncertain');
      if (!allowed.includes(intent) || !policy.candidates(turn)?.includes(intent)
          || !policy.supports(turn, intent)) return rejected('invalid');
      return report('shadow', baseline, intent, true);
    } catch {
      return report('unavailable', baseline, 'none', true);
    } finally {
      clearTimeout(timer);
    }
  };
}

module.exports = { createShadow };
