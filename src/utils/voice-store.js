// ─── voice-store.js ─────────────────────────────────────────────────────────
// Legacy destinations are cleared on startup. Never persist a new invitation.
const fs   = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '../../data/voice-state.json');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { return {}; }
}

function save(data) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
  } catch { console.error('[voice] CLEAR_DESTINATION_FAILED'); }
}

function clearVoiceChannel(guildId) {
  const d = load(); delete d[guildId]; save(d);
}

function getVoiceChannel(guildId) {
  return load()[guildId] || null;
}

module.exports = { clearVoiceChannel, getVoiceChannel };
