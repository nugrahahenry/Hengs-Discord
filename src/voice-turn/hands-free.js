'use strict';

// No default authorization. A member cannot choose or widen the operator's scope.
function handsFreePolicy(scope) {
  if (scope === 'opener') return Object.freeze({
    notice: 'Hanya suara pembuka sesi yang bisa dikirim otomatis.',
    allows: (opener, speaker) => opener === speaker,
  });
  if (scope === 'participants') return Object.freeze({
    notice: 'Suara setiap peserta bisa dikirim otomatis, satu orang per giliran.',
    allows: () => true, // Session enforces exact roster, permission and unanimous consent.
  });
  return null;
}

// SpeakingMap emits start before Discord delivers the first Opus packet. Do not await
// anything between this notification and an authorized capture. Never queue speakers.
function watchStarts({ connection, signal, eligible, begin, fail, ignore = () => false }) {
  signal.throwIfAborted();
  const speaking = connection.receiver?.speaking;
  if (!speaking?.users?.has || !speaking.on || !speaking.off) throw Error('VOICE_ACTIVITY_UNAVAILABLE');
  let busy = false;
  function disarm() {
    speaking.off('start', start);
    signal.removeEventListener('abort', disarm);
  }
  function failed() {
    disarm();
    fail();
  }
  function start(id) {
    if (signal.aborted || busy) return;
    try {
      if (!speaking.users.has(id) || !eligible(id) || ignore(id)) return;
      for (const other of speaking.users.keys()) if (other !== id && !ignore(other)) return;
      busy = true;
      Promise.resolve(begin(id)).then(() => { busy = false; }, failed);
    } catch { failed(); }
  }
  speaking.on('start', start);
  signal.addEventListener('abort', disarm, { once: true });
}

module.exports = { watchStarts, handsFreePolicy };
