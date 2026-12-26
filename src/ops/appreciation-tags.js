'use strict';

const { createHash } = require('node:crypto');
const { readAppreciationDraft } = require('./appreciation');
const { ComponentType, LabelBuilder, ModalBuilder, UserSelectMenuBuilder } = require('discord.js');
const PAGE_SIZE = 5;
const validId = value => typeof value === 'string' && /^\d{17,20}$/.test(value);
const validIds = ids => Array.isArray(ids) && ids.length <= 8 && new Set(ids).size === ids.length && [...ids].every(validId);
const contentHash = draft => createHash('sha256').update(JSON.stringify([draft.title, draft.body, draft.lastRevisedAt || ''])).digest('hex');

function roster(draft) {
  return readAppreciationDraft(draft)?.players?.split('; ') || [];
}

function validatePositions(draft, ids, indexes) {
  const count = roster(draft).length;
  if (!Array.isArray(indexes) || indexes.length !== ids.length || !indexes.length
    || ![...indexes].every((index, i) => Number.isInteger(index) && index >= 0 && index < count
      && (!i || index > indexes[i - 1]))) throw new Error('APPRECIATION_TAGS_INVALID');
}

function tagSelection(draft) {
  const tags = draft.appreciationTags;
  const empty = { memberIds: [], byPlayer: new Map() };
  if (!tags) return empty;
  if (tags.version !== 1 || !validIds(tags.memberIds) || !validId(tags.selectedBy)
    || (Object.hasOwn(draft, 'memberReview') && (tags.selectedBy !== draft.createdBy || !Array.isArray(tags.playerIndexes)))
    || !/^[a-f0-9]{64}$/.test(tags.contentHash)) throw new Error('APPRECIATION_TAGS_INVALID');
  // A factual edit requires a new explicit choice, never a guess based on roster names.
  if (tags.contentHash !== contentHash(draft) || !readAppreciationDraft(draft)) return empty;
  // Earlier v1 lists were unordered. Never infer a pairing, even when the counts match.
  if (!Object.hasOwn(tags, 'playerIndexes')) return { ...empty, memberIds: tags.memberIds };
  validatePositions(draft, tags.memberIds, tags.playerIndexes);
  return { memberIds: tags.memberIds, byPlayer: new Map(tags.playerIndexes.map((index, i) => [index, tags.memberIds[i]])) };
}

function selectedTags(draft) {
  return tagSelection(draft).memberIds;
}

function pageRows(draft, page) {
  const start = page * PAGE_SIZE;
  const rows = roster(draft).slice(start, start + PAGE_SIZE);
  if (!rows.length) throw new Error('APPRECIATION_TAGS_INVALID');
  return rows.map((name, i) => ({ name, index: start + i, id: 'player-' + (start + i) }));
}

function rosterModal(draft, page, suffix) {
  const { byPlayer, memberIds } = tagSelection(draft);
  const legacy = memberIds.length && !byPlayer.size;
  return new ModalBuilder().setCustomId('ops:tagroster:' + page + ':' + suffix)
    .setTitle(legacy ? 'Ganti daftar tag lama' : 'Pasangkan akun Discord')
    .addLabelComponents(pageRows(draft, page).map(({ name, index, id }) => {
      const text = (index + 1) + '. ' + name;
      const label = new LabelBuilder();
      if (text.length <= 45) label.setLabel(text);
      else label.setLabel('Pemain ' + (index + 1)).setDescription(name);
      const select = new UserSelectMenuBuilder().setCustomId(id).setMinValues(0).setMaxValues(1)
        .setRequired(false).setPlaceholder('Cari akun atau kosongkan tanpa tag');
      if (byPlayer.has(index)) select.setDefaultUsers(byPlayer.get(index));
      return label.setUserSelectMenuComponent(select);
    }));
}

function readRosterSelection(draft, page, fields) {
  const { byPlayer } = tagSelection(draft);
  const rows = pageRows(draft, page);
  if (fields.fields.size !== rows.length) throw new Error('APPRECIATION_TAGS_INVALID');
  for (const { index, id } of rows) {
    const { values } = fields.getField(id, ComponentType.UserSelect);
    if (!validIds(values) || values.length > 1) throw new Error('APPRECIATION_TAGS_INVALID');
    if (values.length) byPlayer.set(index, values[0]);
    else byPlayer.delete(index);
  }
  // An empty row never moves another player's account. Preserve choices on the other page.
  const indexes = [...byPlayer.keys()].sort((a, b) => a - b);
  return { ids: indexes.map(index => byPlayer.get(index)), indexes: indexes.length ? indexes : undefined };
}

async function validateMembers(guild, ids) {
  if (!validIds(ids)) throw new Error('APPRECIATION_TAGS_INVALID');
  for (const id of ids) {
    let member;
    try { member = await guild.members.fetch({ user: id, force: true }); }
    catch { throw new Error('APPRECIATION_MEMBER_UNAVAILABLE'); }
    if (!member || member.id !== id || member.guild?.id !== guild.id || member.user?.bot !== false) {
      throw new Error('APPRECIATION_MEMBER_UNAVAILABLE');
    }
  }
  return [...ids];
}

module.exports = { validIds, contentHash, selectedTags, tagSelection, validateMembers, validatePositions,
  roster, rosterModal, readRosterSelection, PAGE_SIZE };
