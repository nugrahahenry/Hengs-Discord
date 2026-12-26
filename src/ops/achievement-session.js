'use strict';

// Tokens and interaction edit handles live only until the preview is consumed.
const TTL = 10 * 60_000;
const MAX = 200;
const previews = new Map();
const offers = new Set();
const noPing = { parse: [] };
const retry = '⏳ Sesi pengajuan sudah berakhir. Ketik “mau upload achievement” untuk mulai lagi.';
const deadline = ms => '<t:' + Math.floor(ms / 1000) + ':R>';
const closed = content => ({ content, components: [], embeds: [], allowedMentions: noPing });

async function replaceOutput(edit, content) {
  try { await edit(closed(content)); }
  catch { console.warn('[ops] AWARD_OUTPUT_UPDATE_FAILED'); }
}

function trackOffer(until, edit) {
  if (!Number.isFinite(until) || !edit) return;
  if (offers.size >= MAX) {
    // Retire the oldest invitation early rather than keeping unbounded message handles.
    const first = offers.values().next().value;
    clearTimeout(first.timer);
    first.close();
  }
  const entry = { close() {
    if (offers.delete(entry)) return replaceOutput(edit, retry);
  } };
  offers.add(entry);
  entry.timer = setTimeout(entry.close, Math.max(0, until - Date.now())).unref();
}

function consume(scope, item) {
  if (previews.get(scope) !== item) return false;
  clearTimeout(item.timer);
  previews.delete(scope);
  return true;
}

async function retire(scope, item, content = retry) {
  if (!consume(scope, item)) return;
  // If a tag update is already in flight, the closing edit must reach Discord last.
  if (item.pendingEdit) await Promise.allSettled([item.pendingEdit]);
  return replaceOutput(item.edit, content);
}

function current(scope, now) {
  const item = previews.get(scope);
  if (item && now >= item.expires) {
    void retire(scope, item);
    return null;
  }
  return item;
}

function remember(scope, item, now) {
  const prior = current(scope, now);
  if (prior) void retire(scope, prior, 'Pratinjau ini sudah diganti. Gunakan pratinjau terbaru.');
  if (previews.size >= MAX) return false;
  previews.set(scope, item);
  item.timer = setTimeout(() => retire(scope, item), item.expires - now).unref();
  return true;
}

module.exports = { TTL, MAX, closed, deadline, trackOffer, current, remember, consume, retire };
