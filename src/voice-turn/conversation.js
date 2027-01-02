'use strict';

const { cueText } = require('../adaptive-persona');
const { dialogueKind } = require('../conversation-context');
const { shouldStandBy, spokenContent } = require('./audience');

const HOLD_MS = 30_000;
const MAX_TEXT = 600;
const PREFIX = /^(?:(?:hei|hey|eh|oke|ya|tolong|hengs bot|hengs|bro|sekarang|udah|sudah)[ ,.!]+)*/;
const LISTEN = [
  /^(?:gw|gue|gua|aku|saya) (?:cuma |hanya )(?:mau|pengen|ingin) (?:didengerin|didengarkan|curhat|cerita)\b/,
  /^(?:gw|gue|gua|aku|saya) (?:mau|pengen|ingin) (?:cerita|curhat)[ ,]+(?:tolong )?(?:dengerin|dengarkan) (?:aja|dulu)\b/,
  /^(?:(?:lu|lo|kamu) )?(?:cukup |cuma )?(?:dengerin|dengarkan|denger|dengar)(?: (?:gw|gue|gua|aku|saya|cerita(?:ku)?))? (?:aja|saja|dulu)\b/,
  /^(?:(?:lu|lo|kamu) )?cukup (?:dengerin|dengarkan|denger|dengar)\b/,
  /^(?:(?:lu|lo|kamu) )?(?:jangan|belum usah|(?:ga|gak|nggak|enggak|tidak) (?:usah|perlu)) (?:langsung )?(?:di)?(?:jawab|balas|tanggapi|respon)(?:in)? dulu\b/,
  /^(?:gw|gue|gua|aku|saya) (?:cuma |hanya )?(?:mau|pengen|ingin) (?:curhat|cerita|didengerin|didengarkan) (?:aja|saja|dulu)\b/,
];
const NO_REPLY = /^(?:(?:lu|lo|kamu) )?(?:(?:ga|gak|gk|ngga|nggak|enggak|tidak) (?:usah|perlu)|jangan) (?:langsung )?(?:di)?(?:jawab|balas|tanggapi|respon|(?:ikut )?nimbrung|nyaut|nyela)(?:in)?\b/;
const RELEASE = [
  /^(?:(?:lu|lo|kamu) )?(?:boleh |bisa |silakan |coba )?(?:jawab(?:in)?|tanggapi|(?:kasih|beri) (?:saran|pendapat|solusi))\b/,
  /^(?:gimana |bagaimana |kalau )?menurut (?:lu|lo|kamu|anda)\b/,
  /^(?:gimana|bagaimana|apa) (?:saran|pendapat)(?:mu| (?:lu|lo|kamu|anda))\b/,
  /^(?:gw|gue|gua|aku|saya) (?:minta|butuh) (?:saran|pendapat|solusi)\b/,
];
const PAUSE = /^(?:(?:tunggu(?:in)?|sebentar|bentar|entar dulu|sabar dulu)(?: ya)?[ ,]+)?(?:tunggu(?:in)?|sebentar|bentar|entar dulu|sabar dulu|(?:gw |gue |gua |aku |saya )?(?:belum (?:kelar|selesai)(?: ngomong)?|masih (?:mikir|ngomong)|mikir dulu))(?: (?:dulu|sebentar|bentar|ya|dong|nih|hengs))*$/;
const ACK = /^(?:h+m+|e+m+|e+h+|uh+|anu|oh+|iy+a+|ya+|oke+y?|ok|siap|sip|paham|ngerti|makasih|thanks|deh|dong|mantap|bro|hengs)$/;
const DANGLING = /\b(?:karena|soalnya|kalau|kalo|misalnya|tapi|cuman|sedangkan|terus aku|terus gue|dan|atau|kayak|yaitu|maksudnya itu|mau (?:nanya|tanya|bilang)|pengen (?:nanya|tanya|bilang)|h+m+|e+m+|anu)$/;

// Consult the current utterance only. Never take a command from quoted material,
// a previous fragment, a model answer or another member's voice settings.
function intent(text) {
  const cue = cueText(text);
  const plain = cue.replace(/[.!?,… ]+$/, '');
  const command = plain.replace(PREFIX, '');
  for (const rule of LISTEN) {
    const match = rule.exec(command);
    if (match) {
      const offset = plain.length - command.length + match[0].length;
      // Only strip the directive if normalization preserved its exact position.
      const rest = cue === text.toLowerCase() ? text.slice(offset) : '';
      return { kind: 'listen', rest: rest.replace(/^(?:[ ,.!?]+(?:ya|dong|aja|dulu)\b)*[ ,.!?]*/i, '') };
    }
  }
  const request = spokenContent(plain).replace(PREFIX, '');
  if (NO_REPLY.test(request) || /^(?:diem|diam)(?: (?:aja|dulu|ya|dong)){0,3}$/.test(request)) return { kind: 'discard' };
  if (PAUSE.test(command)) return { kind: 'wait' };
  const words = plain.replace(/\b(?:terima kasih|thank you|oh+ gitu)\b/g, 'ok').split(/[ ,]+/);
  if (!cue.endsWith('?') && plain !== 'hengs' && words.every(word => ACK.test(word))) return { kind: 'skip' };
  if (!cue.endsWith('?') && (DANGLING.test(plain) || /(?:\.{3}|…)$/.test(cue))) return { kind: 'fragment' };
  for (const rule of RELEASE) {
    const match = rule.exec(command);
    if (match) {
      const rest = command.slice(match[0].length).trim();
      return { kind: 'invite', bare: /^(?:gimana|bagaimana|dong|ya|sekarang|aja|deh|soal tadi)?$/.test(rest) };
    }
  }
  return { kind: 'answer' };
}

function createConversation({ speaker, now = Date.now }) {
  let listening = false;
  let pending = '';
  let since, timer;
  function clear() {
    clearTimeout(timer);
    timer = undefined;
    pending = '';
  }

  function hold(text) {
    if (!text) return;
    const joined = pending ? pending + ' ' + text : text;
    if (joined.length > MAX_TEXT) { clear(); throw Error('VOICE_FLOW_TOO_LONG'); }
    if (!pending) {
      since = now();
      timer = setTimeout(clear, HOLD_MS);
      timer.unref();
    }
    pending = joined;
  }

  function decide(id, text, audience = {}) {
    if (id !== speaker || typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT) {
      throw Error('VOICE_FLOW_INVALID');
    }
    if (pending && (now() < since || now() - since >= HOLD_MS)) clear();
    const goal = dialogueKind(spokenContent(text));
    const { kind, rest, bare } = intent(text);
    if (audience.automatic && shouldStandBy(text, audience, { kind, goal, bare, listening, pending: Boolean(pending) })) {
      return { status: listening ? 'quiet' : pending ? 'waitingMore' : 'standby' };
    }
    if (pending && goal === 'retract') {
      clear();
      return { status: listening ? 'quiet' : 'acknowledged' };
    }
    if (['switch', 'resume', 'change'].includes(goal)) clear();
    if (kind === 'listen') {
      listening = true;
      hold(rest);
    } else if (kind === 'skip' || kind === 'discard') {
      if (kind === 'discard') clear();
      return { status: listening ? 'quiet' : pending ? 'waitingMore' : 'acknowledged' };
    } else if (kind === 'wait' || kind === 'fragment' || (listening && kind !== 'invite')) {
      if (kind !== 'wait') hold(text);
    } else if (listening && !pending && bare) {
      // Do not let an expired story turn a generic invitation into a guess.
      listening = false;
      return { status: 'repeat' };
    } else {
      const question = pending ? pending + ' ' + text : text;
      const afterListening = listening && Boolean(pending);
      const historyText = listening ? text : question;
      clear();
      listening = false;
      if (question.length > MAX_TEXT) throw Error('VOICE_FLOW_TOO_LONG');
      return { status: 'answer', question, historyText, afterListening };
    }
    return { status: listening ? 'quiet' : 'waitingMore' };
  }

  return { decide, clear };
}

module.exports = { createConversation, HOLD_MS };
