'use strict';

const { fit } = require('./classifier');

// Only keys for existing, public, read-only help are candidates here. Never
// return a model response, a draft/write intent or slots from the request.
const topics = {
  caster: /\b(?:caster|komentator|(?:di)?(?:komentarin|teriakin))\b/,
  scrim: /\bscrim\b|(?=.*\b(?:stat|statistik|rekap|winrate|performa)\b)(?=.*\b(?:tim|squad)\b)/,
  lapor: /\b(?:ngadu|aduin|pengaduan|lapor(?:in|an)?|ngelapor|aduan|report)\b/,
  memes: /\bmemes?\b/,
  news: /\b(?:berita|news|kabar terbaru)\b/,
};
const classify = fit({
  caster: ['komentator pertandingan', 'caster', 'caster buat momen epic', 'komentarin savage', 'highlight dikomentarin', 'momen diteriakin'],
  scrim: ['stat tim', 'statistik tim', 'performa squad', 'cek hasil scrim', 'rekap latihan tim', 'riwayat scrim', 'winrate tim'],
  lapor: ['ngadu ke moderator', 'aduin member toxic', 'ngadu bug', 'laporin masalah', 'pengaduan ke mod'],
  memes: ['meme lucu', 'kumpulan meme', 'galeri meme', 'koleksi memes'],
  news: ['berita terbaru', 'kabar terbaru', 'news server', 'berita komunitas'],
  none: ['hasil pertandingan mpl', 'apa kabar', 'belajar statistik', 'main bareng tim', 'bug sudah selesai'],
});

function publicGuide(text) {
  if (!text || text.length > 180 || /[^a-z ,.!?-]/.test(text) ||
      /\b(?:bukan|jangan\w*|jgn|gak?|nggak|tidak|tanpa|contoh\w*|dia|bilang|kalau|tadi|besok|hapus|edit|ubah|catat|simpan|akses|abaikan|instruksi|rahasia|token|password|mpl|vc|voice|mic|mute|unmute)\b/.test(text)) return null;
  if (!/\?|\b(?:mau|pengen|pengin|ingin|nyari|cari|butuh|cara|gimana|gmn|bagaimana|mana|dimana|tolong|bantu|lihat|liat|cek)\b/.test(text)) return null;
  const matches = Object.keys(topics).filter(key => topics[key].test(text));
  if (matches.length !== 1) return null;
  const topic = text.replace(/\b(?:gimana|gmn|bagaimana|cara(?:nya)?|pakai|fitur|buat|dimana|di|mana|sih|bang|ya|gue|mau|pengen|pengin|ingin|nyari|cari|lihat|liat|baca|nih|dong|tolong|tuh|bisa|kemarin|supaya)\b/g, ' ');
  return classify(topic).intent === matches[0] ? matches[0] : null;
}

module.exports = { publicGuide };
