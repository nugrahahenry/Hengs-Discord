'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { validPreferences } = require('./preferences');

const LIMIT = 1000;
const MAX_BYTES = 512 * 1024;
const FILE = 'smart-memory-v1.json';
const invalid = () => Error('PREFERENCES_UNAVAILABLE');

function validate({ version, records, ...rest }) {
  if (version !== 1 || Object.keys(rest).length || !Array.isArray(records) || records.length > LIMIT) throw invalid();
  const rows = new Map();
  for (const { key, updatedAt, ...value } of records) {
    if (typeof key !== 'string' || !/^\d{17,20}:\d{17,20}$/.test(key) || rows.has(key)
        || !Number.isSafeInteger(updatedAt) || updatedAt <= 0 || Object.keys(value).length !== 4
        || !validPreferences(value) || typeof value.voice !== 'boolean') throw invalid();
    rows.set(key, { updatedAt, value: Object.freeze(value) });
  }
  return rows;
}

// Single bot writer. Publish the new in-memory snapshot only after atomic replacement.
function createPreferenceStore({
  directory = process.env.PERSONAL_DATA_DIR || path.join(__dirname, '..', '..', 'data'),
  io = fs, now = Date.now,
} = {}) {
  const file = path.resolve(directory, FILE);
  let rows, snapshot;
  let conflict = false;
  function readSnapshot() {
    const info = io.lstatSync(file, { throwIfNoEntry: false });
    if (!info) return undefined;
    if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_BYTES) throw invalid();
    return io.readFileSync(file, 'utf8');
  }

  function load() {
    if (conflict) throw invalid();
    if (rows) return rows;
    try {
      snapshot = readSnapshot();
      rows = snapshot === undefined ? new Map() : validate(JSON.parse(snapshot));
      return rows;
    } catch { throw invalid(); }
  }

  function change(key, value) {
    const current = load();
    if (value === null && !current.has(key)) return false;
    const next = new Map(current);
    if (value === null) next.delete(key);
    else next.set(key, { updatedAt: now(), value });
    const temp = file + '.tmp-' + randomBytes(10).toString('hex');
    let owned = false;
    try {
      const records = Array.from(next, ([id, row]) => ({ key: id, updatedAt: row.updatedAt, ...row.value }));
      const state = { version: 1, records };
      const checked = validate(state);
      const data = JSON.stringify(state);
      if (Buffer.byteLength(data) > MAX_BYTES) throw invalid();
      io.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      const fd = io.openSync(temp, 'wx', 0o600);
      owned = true;
      try {
        io.writeFileSync(fd, data, 'utf8');
        io.fsyncSync(fd);
      } finally { io.closeSync(fd); }
      // Refuse to clobber a replaced or deleted file using our cached grants.
      if (readSnapshot() !== snapshot) {
        conflict = true;
        throw invalid();
      }
      io.renameSync(temp, file);
      owned = false;
      snapshot = data;
      rows = checked;
      return true;
    } catch {
      if (owned) {
        try { io.unlinkSync(temp); } catch { throw Error('PREFERENCES_CLEANUP_FAILED'); }
      }
      throw invalid();
    }
  }

  return {
    get size() { return load().size; },
    has: key => load().has(key),
    get: key => load().get(key)?.value,
    set(key, value) {
      if (!value || Object.keys(value).length !== 4 || !validPreferences(value) || typeof value.voice !== 'boolean') throw invalid();
      return change(key, value);
    },
    delete: key => change(key, null),
  };
}

module.exports = { createPreferenceStore, FILE, LIMIT };
