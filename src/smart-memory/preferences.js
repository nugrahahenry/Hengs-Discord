'use strict';

// Closed vocabulary. Free text and Discord identifiers never become instructions.
const CHOICES = Object.freeze({
  style: { auto: 'Adaptif', casual: 'Santai', polite: 'Sopan' },
  length: { balanced: 'Seimbang', brief: 'Singkat', detailed: 'Rinci' },
  approach: { auto: 'Adaptif', direct: 'Inti dulu', example: 'Contoh dulu', steps: 'Langkah demi langkah' },
});

function validPreferences(p) {
  return Boolean(p && Object.entries(CHOICES).every(([key, choices]) =>
    typeof p[key] === 'string' && Object.hasOwn(choices, p[key])));
}

function describe(p) {
  if (!validPreferences(p)) throw Error('PREFERENCE_INVALID');
  const options = Object.entries(CHOICES).map(([key, choices]) => choices[p[key]]);
  if (typeof p.voice === 'boolean') options.push(p.voice ? 'VC diizinkan' : 'VC tidak diizinkan');
  return options.join(' · ');
}

function guidance(p, cues, { voice = false } = {}) {
  if (!validPreferences(p) || cues.sober || (voice && p.voice !== true)) return '';
  const lines = [];
  if (!cues.style && p.style === 'polite') lines.push('Gunakan bahasa sopan tanpa slang.');
  if (!cues.style && p.style === 'casual') lines.push('Gunakan bahasa santai yang wajar.');
  if (!cues.detail && p.length === 'brief') lines.push('Utamakan jawaban singkat.');
  if (!cues.detail && !voice && p.length === 'detailed') lines.push('Berikan penjelasan rinci bila sesuai.');
  if (cues.detail !== 'brief') {
    if (p.approach === 'direct') lines.push('Sampaikan inti terlebih dahulu.');
    if (p.approach === 'example') lines.push('Saat menjelaskan, mulai dari contoh konkret.');
    if (p.approach === 'steps') lines.push(voice ? 'Sampaikan langkah pertama yang bisa dicoba.' : 'Jelaskan dalam langkah berurutan.');
  }
  return lines.length ? 'Jika sesuai dan tidak bertentangan dengan permintaan terbaru, ikuti preferensi ini. ' + lines.join(' ') : '';
}

module.exports = { CHOICES, validPreferences, describe, guidance };
