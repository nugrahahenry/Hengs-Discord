'use strict';

const { spokenText } = require('./providers');

// Spelling for the Indonesian voice only. Avoid translating generic words
// (push, rank, tank, lord) or parts of names, handles and code identifiers.
const gaming = new Map([
  ['push rank', 'push rengk'], ['exp lane', 'eks pi lane'], ['teamfight', 'team fight'],
  ['jungler', 'jangler'], ['roamer', 'romer'], ['cooldown', 'kuldaun'],
  ['mlbb', 'em el be be'], ['afk', 'a ef ka'], ['gg', 'ge ge'],
]);
const term = new RegExp('(?<!\\S)(' + [...gaming.keys()].join('|') + ')(?=$|\\s|[.,!?;:](?:\\s|$))', 'gi');
const gameCue = /(?:^|\s)(?:mlbb|mabar|push rank|team ?fight|jungler|(?:gold|mid|exp) lane)(?=$|\s|[.,!?;:](?:\s|$))/i;

function pronounce(text, delivery) {
  if (delivery !== 'game' && !gameCue.test(text)) return text;
  const spoken = text.replace(term, word => gaming.get(word.toLowerCase()));
  // Never discard a final word to make room for an expanded abbreviation.
  return spoken.length <= 240 ? spoken : text;
}

const transition = /^(?:tapi|tetapi|lalu|terus|baru|supaya|biar|kalau|jadi|karena|setelah|sebelum|sambil|dan|atau)\b/i;
const weakEnd = /\b(?:di|ke|dari|untuk|jangan|belum|nggak|yang|dan|atau|kalau|dengan|sama|pakai|baru|biar|karena|sambil|sebelum|setelah)$/i;
// Preserve compound terms and spelled-out initials across inference calls.
const linked = new Set();
for (const phrase of [...gaming.keys(), ...gaming.values(), 'gold lane', 'mid lane']) {
  const words = phrase.split(' ');
  for (let i = 1; i < words.length; i++) linked.add(words[i - 1] + ' ' + words[i]);
}

// Each native inference has its own pitch contour. Keep short questions intact
// and prefer a complete thought to a mechanical break every N characters.
function boundary(text) {
  if (text.length <= 48) return -1;
  let best = -1, score = -Infinity;
  for (const { index } of text.matchAll(/ /g)) {
    const left = text.slice(0, index), right = text.slice(index + 1);
    if (index > 50 && best !== -1) break;
    if (index < 9 || right.length < 10) continue;
    const before = left.slice(left.lastIndexOf(' ') + 1);
    const after = right.split(/[ .,!?;:]/, 1)[0];
    if (linked.has((before + ' ' + after).toLowerCase())) continue;
    const sentence = /[.!?]$/.test(left);
    const clause = /[,;:]$/.test(left);
    if (!sentence && !clause && text.length <= 54) continue;
    const priority = sentence ? 100 : clause ? 65 : transition.test(right) ? 35 : 0;
    const weight = priority - Math.abs(index - 31) - (weakEnd.test(left) ? 40 : 0);
    if (weight > score) { best = index; score = weight; }
  }
  return best;
}

function phrases(value, delivery) {
  let rest = pronounce(spokenText(value, 240).replace(/\s+/gu, ' '), delivery);
  const parts = [];
  while (parts.length < 7) {
    const cut = boundary(rest);
    if (cut < 0) break;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut + 1);
  }
  parts.push(rest);
  return parts;
}

module.exports = { phrases };
