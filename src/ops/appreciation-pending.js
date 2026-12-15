'use strict';

// Appreciation details Hengs already has while it asks for the rest (tournament, date, players). RAM-only for five
// minutes and bound to the requester. Chat revisions also bind the room and visible question.
const crypto = require('node:crypto');

const TTL = 5 * 60_000;
const SWEEP_INTERVAL = 5 * 60_000;
const MAX = 200;
const pending = new Map();

function sweep(now) {
  for (const [key, entry] of pending) if (now >= entry.expires) pending.delete(key);
}

function remember(requesterId, data, now = Date.now(), scope = null) {
  sweep(now);
  if (scope) {
    const previous = current(scope, now);
    if (previous) pending.delete(previous.key);
  }
  if (pending.size >= MAX) pending.delete(pending.keys().next().value);
  let key;
  do { key = crypto.randomBytes(4).toString('hex'); } while (pending.has(key));
  pending.set(key, { key, requesterId, data, scope, expires: scope?.expires ?? now + TTL });
  return key;
}

function current({ guildId, channelId, requesterId }, now = Date.now()) {
  sweep(now);
  return [...pending.values()].find(entry => entry.scope && entry.requesterId === requesterId
    && entry.scope.guildId === guildId && entry.scope.channelId === channelId);
}

function matches(key, { guildId, channelId, user }, now = Date.now()) {
  sweep(now);
  const entry = pending.get(key);
  return !!entry && entry.requesterId === user?.id && (!entry.scope
    || Boolean(entry.scope.promptId && entry.scope.guildId === guildId && entry.scope.channelId === channelId));
}

function clear(guildId, requesterId) {
  for (const [key, entry] of pending) {
    if (entry.requesterId === requesterId && entry.scope?.guildId === guildId) pending.delete(key);
  }
}

function recall(key, requesterId, now = Date.now()) {
  sweep(now);
  const entry = pending.get(key);
  return entry && entry.requesterId === requesterId ? entry.data : null;
}

const forget = key => { pending.delete(key); };

const sweepTimer = setInterval(() => sweep(Date.now()), SWEEP_INTERVAL);
sweepTimer.unref?.();

const scoped = key => Boolean(pending.get(key)?.scope);
module.exports = { TTL, SWEEP_INTERVAL, remember, recall, forget, sweep, current, matches, clear, scoped };
