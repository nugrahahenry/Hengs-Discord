'use strict';

const { createShadow } = require('../src/semantic/shadow');
const { scenario, positives, negatives, probes, holdout, probeStates } = require('./semantic-cases');

async function evaluate() {
  const run = createShadow();
  const elapsed = [];
  let sequence = 0;
  async function measure(rows) {
    const counts = { total: rows.length, baselineCorrect: 0, correct: 0, classified: 0, missed: 0, wrongIntent: 0 };
    for (const [text, expected, facts] of rows) {
      const start = performance.now();
      const result = await run(scenario(String(++sequence), text, facts));
      elapsed.push(performance.now() - start);
      if (result.inferred) counts.classified++;
      if (result.baseline === expected) counts.baselineCorrect++;
      if (result.suggestion === expected) counts.correct++;
      else if (result.suggestion === 'none') counts.missed++;
      else counts.wrongIntent++;
    }
    return counts;
  }
  const positive = await measure(positives);
  const negative = await measure(negatives.map(([text, facts]) => [text, 'none', facts]));
  const regression = await measure(probes);
  const unseen = await measure(holdout);
  elapsed.sort((a, b) => a - b);
  const percentile = p => Number(elapsed[Math.ceil(p * elapsed.length) - 1].toFixed(3));
  return { mode: 'offline-shadow', positive, negative, regression, holdout: unseen,
    localMs: { p50: percentile(.5), p95: percentile(.95) } };
}

// Run one synthetic sentence through a fixed scenario, without echoing the
// sentence or accepting arbitrary actor, authorization or model parameters.
async function probe(option) {
  const state = probeStates[option];
  if (!Object.hasOwn(probeStates, option)) throw new Error('INVALID_SCENARIO');
  let text = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    text += chunk;
    if (text.length > 322) throw new Error('INPUT_LIMIT');
    if (text.includes('\n')) break;
  }
  return createShadow()(scenario('probe', text.trim(), state));
}

if (require.main === module) {
  const option = process.argv[2];
  (option ? probe(option) : evaluate()).then(result => {
    console.log(JSON.stringify(result, null, 2));
    if (!option && (result.positive.correct < 19 || result.positive.wrongIntent || result.negative.wrongIntent
        || result.regression.wrongIntent || result.holdout.wrongIntent)) {
      process.exitCode = 1;
    }
  }).catch(() => {
    console.error('SEMANTIC_EVALUATION_FAILED');
    process.exitCode = 1;
  });
}

module.exports = { evaluate };
