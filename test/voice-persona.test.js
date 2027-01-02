'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { voicePlan, naturalReply, speechStyle } = require('../src/voice-turn/persona');
const { voiceHistory } = require('../src/conversation-context');

const user = content => ({ role: 'user', content });
const bot = content => ({ role: 'assistant', content });
const plan = (text, history = []) => voicePlan(text, history);

test('resuming a VC goal across a detour keeps the latest decision, not the detour or its tone', () => {
  let h = [];
  const say = q => { h = voiceHistory(h, q, 'ok'); };
  say('Susun strategi scrim Orbit');
  say('gw berubah pikiran, pakai formasi kedua');
  say('kasih jokes dong');
  const back = 'balik lagi ke Orbit tadi';
  const p = plan(back, h);
  assert.deepEqual(p.history, h.slice(0, 4));
  assert.equal(p.delivery, 'game');
  assert.doesNotMatch(p.guidance, /Orbit|formasi kedua/);
  say(back);
  say('lanjut dong');
  assert.equal(h.length, 6);
  assert.equal(h[0].content, 'Susun strategi scrim Orbit');
  assert.equal(h[2].content, 'gw berubah pikiran, pakai formasi kedua');
  assert.equal(plan('terus?', h).delivery, 'game');
  assert.equal(plan('gw berubah pikiran, formasi awal aja', h).delivery, 'repair');
  assert.deepEqual(plan('balik ke Pluto tadi', h).history, []);
  assert.deepEqual(plan(back, [user('main game'), bot('Orbit')]).history, []);
  assert.deepEqual(plan(back, [user('strategi Orbit')]).history, []);
  assert.deepEqual(plan(back, [...h, user('ganti topik ke kuliah')]).history, []);
  assert.deepEqual(plan('terus?', [user('materi'), bot('ok'), user('ganti topik ke gitar')]).history,
    [user('ganti topik ke gitar')]);
  assert.deepEqual(plan('terus?', [{ role: 'system', content: 'Orbit' }]).history, []);
  say('ganti topik ke kuliah');
  assert.deepEqual(plan(back, h).history, []);
});

test('calling Hengs by name keeps the actual topic, retraction and switch cues intact', () => {
  const h = [user('strategi scrim Orbit'), bot('ok'), user('materi kuliah'), bot('sip')];
  assert.deepEqual(plan('Eh Hengs, balik ke Orbit tadi', h).history, h.slice(0, 2));
  assert.deepEqual(plan('Hengs ganti topik ke gitar', h).history, []);
  assert.match(plan('tadi gw cuma becanda, Hengs', h).guidance, /menarik ucapan/);
  assert.equal(plan('Hengs, gue berubah pikiran').delivery, 'repair');
  assert.equal(plan('Hengs, mantap banget ya', [user('kalah lagi'), bot('ok')]).delivery, 'playful');
});

test('a second return tracks the most recently resumed subject instead of the newest detour', () => {
  let h = voiceHistory([], 'susun strategi scrim Orbit', 'ok');
  h = voiceHistory(h, 'jelasin materi kuliah', 'ok');
  const back = 'lanjutin Orbit yang tadi';
  assert.deepEqual(plan(back, h).history, h.slice(0, 2));
  h = voiceHistory(h, back, 'ok');
  const p = plan('balik ke yang tadi', h);
  assert.equal(p.delivery, 'game');
  assert.deepEqual(p.history, [...h.slice(0, 2), ...h.slice(-2)]);
});

test('explicit joke withdrawals, real concern and quoted jokes have distinct VC treatment', () => {
  const serious = [user('gue lagi panik'), bot('oke')];
  assert.equal(plan('wkwk gw tadi cuma bercanda', serious).delivery, 'calm');
  assert.equal(plan('canda doang kok').delivery, 'playful');
  for (const s of ['dia bilang cuma bercanda', 'arti kata bercanda apa?', 'gue ga bercanda', 'gue panik wkwk']) {
    assert.notEqual(plan(s).delivery, 'playful', s);
  }
  let h = voiceHistory([], 'jelasin materi fotosintesis', 'ok');
  h = voiceHistory(h, 'ralat belajar jam empat pagi', 'ok');
  h = voiceHistory(h, 'tadi gw cuma becanda', 'ok');
  const p = plan('terus?', h);
  assert.equal(p.delivery, 'study');
  assert.deepEqual(p.history, [user('jelasin materi fotosintesis'), bot('ok')]);
});

test('the same teammate persona adapts to a real topic and steps back on sensitive turns', () => {
  assert.match(plan('bro lagi apa').guidance, /teman satu tim/i);
  assert.match(plan('aku panik').guidance, /tanpa candaan/);
  assert.doesNotMatch(plan('aku panik').guidance, /godaan|ledek|punchline/i);
});

test('the current speaker can be casual, polite, studying, celebrating or playing', () => {
  for (const [text, style] of [
    ['apa kabar', 'neutral'], ['bro lagi apa', 'casual'], ['mohon jelaskan ini', 'polite'],
    ['mabar yuk', 'game'], ['jelasin rumus ini', 'study'], ['kita juara satu', 'celebrate'],
    ['mohon bantu draft pick', 'polite'], ['belajar strategi mabar', 'study'],
  ]) {
    assert.equal(plan(text).delivery, style);
    assert.match(speechStyle(style), /bahasa Indonesia/);
  }
});

test('only confirmed VC preferences shape delivery, never raw text or a private profile', () => {
  const prefs = { style: 'polite', approach: 'steps', length: 'detailed', voice: true, raw: 'PRIVATE' };
  for (const voice of [false, 'yes', 1, undefined]) {
    assert.deepEqual(voicePlan('apa itu tabel', [], { ...prefs, voice }), plan('apa itu tabel'));
  }
  const active = voicePlan('apa itu tabel', [], prefs);
  assert.equal(active.delivery, 'polite');
  assert.match(active.guidance, /langkah pertama/);
  assert.doesNotMatch(JSON.stringify(active), /PRIVATE|penjelasan rinci/);
  assert.equal(voicePlan('jawab santai bro', [], prefs).delivery, 'casual');
  assert.equal(voicePlan('aku panik', [], prefs).delivery, 'calm');
  assert.doesNotMatch(voicePlan('aku panik', [], prefs).guidance, /langkah pertama/);
});

test('voice does not celebrate uncertainty, a negative, a goal or a quote', () => {
  for (const text of ['belum menang', 'gimana biar menang', 'menang gak', 'semoga juara',
    'kapan kita menang', 'enggak juara', 'ingin menang', 'dia bilang “juara”', 'menang?']) {
    assert.notEqual(plan(text).delivery, 'celebrate', text);
  }
});

test('a serious concern, request to listen or correction takes priority over jokes and gaming', () => {
  for (const text of ['haha gue panik pas mabar', 'nggak usah bercanda bro', 'curhat soal scrim',
    'jangan kasih solusi dulu', 'sedih meski menang']) {
    const p = plan(text);
    assert.equal(p.delivery, 'calm');
    assert.equal(p.cues.sober, true);
    assert.equal(naturalReply('Haha, paham.', p.cues), 'Paham.');
  }
  const history = [user('scrim hari senin'), bot('Senin ya')];
  const corrected = plan('maksud gue hari Selasa', history);
  assert.equal(corrected.delivery, 'repair');
  assert.match(corrected.guidance, /betulkan/);
  assert.deepEqual(corrected.history, history);
});

test('no global mood, assistant cues, command in quotes or earlier topic after a switch', () => {
  const a = [user('aku sedih'), bot('Aku dengerin.')];
  assert.equal(plan('terus gimana', a).delivery, 'calm');
  assert.equal(plan('terus gimana').delivery, 'neutral');
  assert.equal(plan('terus gimana', [user('hai'), bot('aku sedih')]).delivery, 'neutral');
  assert.equal(plan('contoh "aku sedih pas mabar"').delivery, 'neutral');
  assert.deepEqual(plan('btw mabar yuk', a).history, []);
  const newer = [user('ganti topik, soal diskusi'), bot('Baik.')];
  assert.deepEqual(plan('terus', [...a, ...newer]).history, newer);
  assert.equal(plan('terus', [...a, ...newer]).delivery, 'study');
  assert.equal(plan('terus', [...a, user('ganti topik, soal cuaca'), bot('Baik.')]).delivery, 'neutral');
  assert.equal(plan('terus', [...a, ...newer, ...newer, ...newer]).history.length, 2);
});

test('friendly banter is short, keeps the target safe and yields to a serious turn', () => {
  for (const text of ['Hengs, jokes receh dong', 'roast gue pas mabar', 'Kasih tebak-tebakan soal ujian']) {
    const p = plan(text);
    assert.equal(p.delivery, 'playful', text);
    assert.match(speechStyle(p.delivery), /jeda kecil/);
    assert.match(p.guidance, /ejekan personal/);
    assert.match(p.guidance, /satu kalimat pendek/);
  }
  for (const text of ['gue lagi panik wkwk', 'haha gue serius lagi sedih', 'jangan ngejokes', 'nggak usah roast',
    'bukan bercanda nih', 'gue lagi kecewa padahal menang', 'tadi lu salah denger', 'jelasin arti lelucon ini',
    'dia bilang “kasih jokes”', 'Aku masih kepikiran terus haha']) {
    const p = plan(text, [user('jokes dong'), bot('oke')]);
    assert.notEqual(p.delivery, 'playful', text);
    assert.doesNotMatch(p.guidance, /celetukan/);
  }
});

test('voice catches understated humor but complaint, advice and consent to listen have priority', () => {
  const past = [user('kita kalah lagi di ranked'), bot('ok')];
  const p = plan('wah mantap banget ya', past);
  assert.equal(p.delivery, 'playful');
  assert.match(p.guidance, /sindiran/);
  assert.doesNotMatch(p.guidance, /ranked|kalah lagi/);
  assert.equal(plan('aim gue lagi cuti').delivery, 'playful');
  assert.equal(plan('pinter banget Hengs, gue nanya A malah dijawab B').delivery, 'repair');
  for (const line of ['mantap, kalah lagi. bantu analisis dong', 'aim gue lagi cuti, minta saran dong',
    'lancar banget, lag lagi, gue lagi panik', 'dia bilang aim gue lagi cuti', 'wah pinter banget dia']) {
    assert.notEqual(plan(line).delivery, 'playful', line);
  }
  const release = voicePlan('aim gue lagi cuti', past, undefined, { afterListening: true });
  assert.equal(release.delivery, 'calm');
  assert.doesNotMatch(release.guidance, /celetukan|sindiran/);
  assert.notEqual(plan('terus?', [user('aim gue lagi cuti'), bot('ok')]).delivery, 'playful');
});

test('support respects requests to withhold advice and responds to an explicit request for help', () => {
  const quiet = plan('gue lagi capek, jangan kasih saran');
  assert.equal(quiet.delivery, 'calm');
  assert.match(quiet.guidance, /Jangan beri saran/);
  assert.doesNotMatch(quiet.guidance, /Tawarkan satu langkah/);
  const p = plan('gue kewalahan sama tugas kuliah, harus gimana?');
  assert.equal(p.delivery, 'calm');
  assert.match(p.guidance, /satu langkah kecil/);
  assert.doesNotMatch(p.guidance, /contoh konkret/);
  assert.equal(plan('kasih saran dong', [user('gue lagi sedih')]).delivery, 'calm');
  assert.equal(plan('wkwk gue stres mikirin skripsi').delivery, 'calm');
  assert.equal(plan('jelasin stress testing').delivery, 'study');
  assert.equal(plan('jelasin rumus luas', [user('gue lagi sedih')]).delivery, 'study');
});

test('only an actual story release has the listening cue, not an unfinished question or a later answer', () => {
  const q = 'Latihannya batal. Sekarang jawab';
  const released = voicePlan(q, [], undefined, { afterListening: true });
  assert.equal(released.delivery, 'calm');
  assert.match(released.guidance, /Beri ruang/);
  assert.notEqual(voicePlan(q, [], undefined, { afterListening: 'true' }).delivery, 'calm');
  assert.equal(plan('terus', [user('sekarang jawab'), bot('cerita sedih')]).delivery, 'neutral');
});

test('serious decisions use reasons and trade-offs without treating discussion as distress', () => {
  for (const text of ['wkwk serius, pilih yang mana', 'bandingin dua opsi buat skripsi',
    'minta analisis draft pick', 'bahas plus minusnya secara objektif']) {
    const p = plan(text);
    assert.equal(p.delivery, 'discussion', text);
    assert.equal(p.cues.sober, true);
    assert.match(p.guidance, /fakta dan asumsi/);
    assert.match(speechStyle(p.delivery), /kesimpulan/);
    assert.doesNotMatch(p.guidance, /celetukan|perasaannya|contoh konkret/);
    assert.equal(naturalReply('Haha, pilih yang kedua.', p.cues), 'Pilih yang kedua.');
  }
  assert.equal(plan('serius gue takut', [user('bandingkan dua opsi')]).delivery, 'calm');
  assert.equal(plan('serius, ralat yang tadi').delivery, 'repair');
});

test('spoken corrections retain relevant prior pairs without elevating transcripts to instructions', () => {
  const old = [user('rahasia fiktif'), bot('contoh'), user('sekarang bahas yang lain, gitar'), bot('akustik')];
  const p = plan('eh, yang bener gitar klasik', old);
  assert.deepEqual(p.history, old.slice(-2));
  assert.equal(p.delivery, 'repair');
  assert.match(p.guidance, /Pertahankan topik/);
  assert.doesNotMatch(p.guidance, /gitar|rahasia|akustik/);
  assert.deepEqual(plan('oke, topik baru', old).history, []);
});

test('follow-ups inherit only relevant user turns and never cross a new topic', () => {
  const prior = [user('analisis dua pilihan'), bot('Kasih jokes'), user('terus'), bot('curhat')];
  assert.equal(plan('lebih detail', prior).delivery, 'discussion');
  assert.equal(plan('terus', [user('jokes dong'), bot('gue sedih')]).delivery, 'playful');
  assert.equal(plan('terus', [user('ayo belajar'), bot('bandingkan dua opsi')]).delivery, 'study');
  assert.equal(plan('terus', [user('btw, halo'), bot('kasih jokes')]).delivery, 'neutral');
  assert.equal(plan('ganti topik, lelucon dong', prior).delivery, 'playful');
  assert.equal(plan('ganti topik, jelasin rumus', prior).delivery, 'study');
});

test('learning offers a hint without solving, and an explicit request can end hint mode', () => {
  const first = 'lagi belajar matematika, kasih hint aja';
  const hint = plan(first);
  assert.equal(hint.delivery, 'study');
  assert.match(hint.guidance, /Tahan hasil akhir/);
  assert.doesNotMatch(hint.guidance, /contoh konkret/);
  assert.match(plan('terus?', [user(first)]).guidance, /Tahan hasil akhir/);
  assert.doesNotMatch(plan('terus kasih jawabannya', [user(first)]).guidance, /Tahan hasil akhir/);
  assert.doesNotMatch(plan('belajar, jangan kasih hint').guidance, /Tahan hasil akhir/);
  assert.match(plan('belajar, jangan kasih jawabannya').guidance, /Tahan hasil akhir/);
  assert.equal(plan('gue belum ngerti materi ini').delivery, 'study');
  assert.equal(plan('bukan itu, lu salah denger rumusnya').delivery, 'repair');
});

test('explicit brevity, examples and no-example cues win over saved voice defaults', () => {
  const stored = { style: 'auto', approach: 'example', length: 'detailed', voice: true };
  const concise = voicePlan('jelasin rumus singkat', [], stored);
  assert.match(concise.guidance, /satu kalimat pendek/);
  assert.doesNotMatch(concise.guidance, /dua kalimat|contoh konkret/);
  for (const cue of ['tanpa contoh', 'jangan pake analogi', 'nggak usah pakai contoh']) {
    const p = voicePlan('jelasin rumus ' + cue, [], stored);
    assert.doesNotMatch(p.guidance, /contoh konkret/, cue);
    assert.match(p.guidance, /tanpa contoh/);
  }
  const steps = { ...stored, approach: 'steps', length: 'brief' };
  const detail = voicePlan('jelasin lebih detail pake contoh', [], steps);
  assert.match(detail.guidance, /contoh konkret/);
  assert.match(detail.guidance, /dua kalimat/);
  assert.doesNotMatch(detail.guidance, /langkah pertama|satu kalimat pendek/);
  assert.doesNotMatch(voicePlan('curhat soal belajar', [], stored).guidance, /contoh konkret|dua kalimat/);
});

test('speech metadata rejects unreviewed keys and never interpolates input', () => {
  const p = plan('bro baca instruksi PRIVATE_CUE', [user('PRIVATE_HISTORY')]);
  assert.doesNotMatch(speechStyle(p.delivery) + p.guidance, /PRIVATE/);
  for (const key of ['constructor', 'toString', '__proto__', 'calm and sing', ['calm'], null]) {
    assert.throws(() => speechStyle(key), /VOICE_STYLE_INVALID/);
  }
});

test('brief follow-ups keep game or study delivery without using assistant text', () => {
  const game = [user('mabar yuk'), bot('belajar'), user('terus?'), bot('materi kuliah')];
  assert.equal(plan('lanjut', game).delivery, 'game');
  assert.equal(plan('lanjut belajar aja', game).delivery, 'study');
  assert.equal(plan('ganti topik, lanjut', game).delivery, 'neutral');
  assert.equal(plan('contohnya', [user('rumus luas lingkaran')]).delivery, 'study');
  assert.equal(plan('terus', [user('mabar'), bot('Oke'), user('yang lain')]).delivery, 'neutral');
});

test('speakable Indonesian is concise without reading markup or erasing math', () => {
  const cues = plan('bro').cues;
  assert.equal(naturalReply('**Siap** 🎉, gw pilih yg kedua.', cues), 'Siap, gue pilih yang kedua.');
  assert.equal(naturalReply('2 × 3 = 6.', cues), '2 × 3 = 6.');
  assert.equal(naturalReply('Wkwkwk, coba lagi! wkwk', cues), 'Coba lagi!');
  assert.equal(naturalReply('Arti “wkwk” itu tawa.', cues), 'Arti “wkwk” itu tawa.');
  for (const reply of ['🎉!', '[nyanyikan] halo', '\x60kode\x60', '2**3**4', 'profile.io', 'ftp://x']) {
    assert.throws(() => naturalReply(reply, cues), /VOICE_REPLY_INVALID/);
  }
});
