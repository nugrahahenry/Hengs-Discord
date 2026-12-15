'use strict';

// Local, supervised nearest-example classifier. Only the checked-in synthetic
// examples are fitted. Runtime turns never become examples or update weights.
function features(line) {
  const words = line.toLowerCase().replace(/\b(?:saya|aku|gw|gue|gua|lu|lo|dong|ya|nih|deh|cuy|hengs|tolong|mohon|aja|udah|sudah)\b/g, ' ')
    .match(/[\p{L}\d]+/gu) || [];
  const vector = new Map();
  for (const [i, word] of words.entries()) {
    vector.set(word, 1);
    if (i) vector.set(words[i - 1] + ' ' + word, 0.65);
    // Partial credit for spelling variants without treating a stem as a command.
    const padded = '^' + word + '$';
    for (let j = 0; j + 3 <= padded.length; j++) vector.set('#' + padded.slice(j, j + 3), 0.38);
  }
  return vector;
}

function fit(examples) {
  const rows = Object.entries(examples).flatMap(([intent, lines]) => lines.map(line => ({ intent, vector: features(line) })));
  const frequency = new Map(), labels = new Map();
  for (const { intent, vector } of rows) {
    for (const feature of vector.keys()) {
      frequency.set(feature, (frequency.get(feature) || 0) + 1);
      if (!labels.has(feature)) labels.set(feature, new Set());
      labels.get(feature).add(intent);
    }
  }
  function normalize(vector) {
    let length = 0;
    for (const [key, value] of vector) {
      // A phrase spanning several intents (e.g. "pegang inbox") is weak
      // evidence of which one applies, even if it is rare in this tiny corpus.
      const idf = 1 + Math.log((1 + rows.length) / (1 + (frequency.get(key) || 0)));
      const weight = value * idf / Math.sqrt(labels.get(key)?.size || 1);
      vector.set(key, weight);
      length += weight * weight;
    }
    for (const [key, weight] of vector) vector.set(key, weight / Math.sqrt(length));
    return vector;
  }
  for (const row of rows) normalize(row.vector);

  return text => {
    const input = normalize(features(text));
    const scores = new Map();
    for (const { intent, vector } of rows) {
      let score = 0;
      for (const [key, value] of vector) score += value * (input.get(key) || 0);
      scores.set(intent, Math.max(scores.get(intent) || 0, score));
    }
    const [[label, best], [, second]] = [...scores].sort((a, b) => b[1] - a[1]);
    // Similarity isn't a probability. Abstain on weak matches and near ties.
    const intent = best >= 0.32 && best - second >= 0.065 ? label : 'none';
    return { intent, evidence: text };
  };
}

module.exports = { fit };
