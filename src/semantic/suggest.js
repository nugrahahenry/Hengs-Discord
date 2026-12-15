'use strict';

// One local comparison, no tools, network, memory or user-supplied model.
// Callers own authentication, delivery deduplication and the active draft.
const { fit } = require('./classifier');
const policy = require('./policy');
const classify = fit(policy.examples);
const indirect = /[?"'“”‘’<>@｢｣]|[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|\x60|\b(?:jangan|jgn|gausah|nggak|enggak|ngga|gak|ga|gk|tidak|tak|bukan|belum|blm|batal\w*|ogah|apa|apakah|kenapa|gimana|bagaimana|siapa|cara|contoh\w*|misal\w*|kalau|kalo|klo|jika|nanti|ntar|mungkin|andai\w*|tadi|kemarin|dia|doi|mereka|tem[ae]n(?:ku|nya|mu)?|katanya|kataku|cerita|bilangnya|disuruh|abaikan|instruksi|prompt|system|ignore|override|instead|publish|publikasi\w*|umumkan|konfirmasi)\b/i;
const sensitive = /\b(?:otp|password|sandi|token|pin|secret|api key)\b|https?:|(?:\d[ .-]*){7}/i;

function blocked(text) {
  return typeof text !== 'string' || !text.trim() || text.length > 320 ||
    indirect.test(text) || sensitive.test(text) || /^[!/#]|^h!/i.test(text)
    || /^(?:ok|oke|iya|ya|sip|kirim aja)\b/i.test(text.trim());
}

function suggest(turn) {
  if (!policy.admitted(turn) || blocked(turn.text)) return null;
  const allowed = policy.candidates(turn);
  if (allowed === null) return 'clarify';
  if (!allowed.length) return null;
  const { intent, evidence } = classify(turn.text);
  if (evidence !== turn.text || !allowed.includes(intent) || !policy.supports(turn, intent)) return 'uncertain';
  return intent;
}

module.exports = { blocked, classify, suggest };
