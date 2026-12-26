'use strict';

const { readAppreciationDraft } = require('./appreciation');

const REVIEW_TTL = 24 * 60 * 60_000;
const snowflake = id => typeof id === 'string' && /^\d{17,20}$/.test(id);
const isProposal = draft => draft?.source === 'discord' && snowflake(draft.createdBy)
  && /^member-award:\d{17,20}$/.test(draft.externalId) && !!readAppreciationDraft(draft);

function validReview(draft) {
  const review = draft?.memberReview;
  return review?.version === 1 && isProposal(draft) && snowflake(review.guildId)
    && review.guildId === process.env.DISCORD_GUILD_ID && Number.isFinite(Date.parse(draft.createdAt));
}

const deadlineMs = draft => Date.parse(draft.createdAt) + REVIEW_TTL;
const overdue = (draft, now = Date.now()) => draft.status === 'pending'
  && validReview(draft) && !Object.hasOwn(draft, 'publishTarget') && now >= deadlineMs(draft);

function reviewBlocked(draft, now = Date.now()) {
  return Object.hasOwn(draft, 'memberReview') && (!validReview(draft) || !!draft.memberReview.decision || overdue(draft, now));
}

function rejectionReason(raw) {
  if (typeof raw !== 'string' || raw.length > 300
    || /[@<>`]|https?:|www\.|discord\.gg|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/iu.test(raw)) return null;
  const clean = raw.replace(/\s+/g, ' ').trim();
  return clean.length >= 3 && /\p{L}/u.test(clean) ? clean : null;
}

module.exports = { isProposal, validReview, deadlineMs, overdue, reviewBlocked, rejectionReason };
