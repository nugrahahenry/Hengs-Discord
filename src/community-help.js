'use strict';

const { slugOf } = require('./guilds/channel-style');

// The bot channel: Hengs' own tanya-hengs when it exists (v1.77.0), else the shared bot-commands. Names in any theme
// match by slug.
function botCommands(guild) {
  const all = [...(guild?.channels?.cache?.values?.() || [])];
  for (const label of ['tanya-hengs', 'bot-commands']) {
    const channels = all.filter(channel => channel.type === 0 && slugOf(channel.name) === label);
    if (channels.length === 1 && /^\d{17,20}$/.test(channels[0].id)) return `<#${channels[0].id}>`;
  }
  return '`tanya-hengs`';
}

// Achievement intake prefers the shared commands room even when chat has its own room.
function achievementRoom(guild) {
  const all = [...(guild?.channels?.cache?.values?.() || [])];
  for (const name of ['bot-commands', 'tanya-hengs']) {
    const rooms = all.filter(c => c.type === 0 && slugOf(c.name) === name);
    if (rooms.length) return rooms.length === 1 ? rooms[0] : null;
  }
  return null;
}

function achievementChannel(guild) {
  const id = achievementRoom(guild)?.id;
  return /^\d{17,20}$/.test(id || '') ? `<#${id}>` : '`bot-commands`';
}

function isGalleryName(name) {
  return ['hall-of-fame', 'hengs-hall-of-fame', 'member-achievements'].includes(slugOf(name));
}

function isHallGallery(channel) {
  const base = channel?.isThread?.() ? channel.parent : channel;
  return base?.type === 0 && isGalleryName(base.name);
}

function hallGuide(guild) {
  return [
    '🏆 **Hengs Hall of Fame** untuk tim Hengs.\n🌟 **Member Achievements** untuk prestasi anggota di luar tim Hengs.',
    `Keduanya khusus galeri. Di ${achievementChannel(guild)}, ketik **@Hengs Bot pengen upload achievement** atau gunakan **/hengs ask** dengan kalimat yang sama.`,
    'Lampirkan sertifikat PNG/JPG di kolom pertama jika ada. Tulis nama tim atau pemain di baris pertama kolom nama. Tambahkan roster di bawahnya, satu per baris, misalnya Raka (Sky). Isi hasil, turnamen dan tanggal.',
    'Di pratinjau privat, pilih **Tag pemain** untuk memasangkan akun per baris jika perlu. Pilih **Kirim ke owner** dalam 10 menit.',
    'Owner punya 24 jam untuk meninjau. Buka **Cek status** untuk melihat hasil dan alasan jika ditolak. Kamu bisa mengajukan lagi setelah ditolak atau kedaluwarsa.',
  ].join('\n\n');
}

function buildCommunityHelp({ home = false, manager = false, editor = false, guild } = {}) {
  const lines = [
    '👋 **Kenalan sama Hengs**',
    `Ngobrol di ${home ? botCommands(guild) : 'channel yang diizinkan pengelola'}. Mention Hengs + pertanyaanmu, atau pakai \`/hengs ask\` untuk balasan privat.`,
    '',
    '**Coba bilang**',
    '• "Jelasin konsep ini pakai contoh sederhana."',
    '• "Kasih ide kegiatan komunitas dong."',
    '', '**News dan memes**',
    'Di tanya-hengs pakai `/hengs ask` dengan `bagikan berita: link HTTPS` atau `bagikan joke: teks`. Cek sendiri sebelum kirim.',
    ...(home ? ['🎧 Masuk VC, lalu tulis `@Hengs Bot join vc` atau `@Hengs Bot keluar vc`. Hengs diam, tidak mendengarkan.', '', '**Casterin**',
      `\`/caster\` di ${botCommands(guild)}: tulis momen + pilih persona, dengerin preview privat, baru Kirim. Suara AI, jangan tulis data pribadi.`] : []),
    ...(home ? ['', '**Catatan scrim**',
      `Khusus role Hengs Family, di ${botCommands(guild)}: \`/scrim hasil\` tiap game. \`/scrim rekap\` buat rekap tim, \`/scrim statku\` kirim statistikmu lewat DM. Salah catat? \`/scrim hapus\`. Ngobrol sama coach: mention Hengs di hasil-scrim, atau \`/scrim tanya\` (privat). Target tim: \`/scrim target\`.`] : []),
    ...(home ? ['', '**Punya pencapaian?**',
      `Ketik “@Hengs Bot mau upload achievement” di ${achievementChannel(guild)}. Sertifikat opsional. Cek pratinjau dan kirim ke owner.`] : []),
    '', '**Tombol bantuanmu**',
    '• `/hengs reset`: hapus konteks percakapanmu, bukan catatan tersimpan.',
    ...(home ? ['• `/hengs memory` untuk mengatur preferensi privat dan izin pemakaian di VC.'] : []),
    '• `/hengs privacy`: lihat penggunaan data. Jangan kirim password atau OTP.',
    '• `/hengs invite`: undang Hengs ke server yang kamu kelola.',
  ];
  if (manager || (home && editor)) lines.push('', '**Khusus pengelola**',
    ...(manager ? ['• `/setup`: aktifkan dan pilih channel yang boleh dipakai.',
      '• News terpisah: `atur berita 2 berita 1 meme ke #hengs-news, meme ke #hengs-memes`. Preview dulu; jeda otomatis minimal satu jam.'] : []),
    ...(home && manager ? ['• Rancang struktur server, preview opsi lalu konfirmasi. Contoh: "rancang server gaming".',
      '• Fitur privat: "ingatkan aku besok jam 7 pagi", "catat ...", "fokus belajar", atau "ubah welcome" lewat `/hengs ask`.'] : []),
    ...(home && editor ? ['• Pengaju memilih tag di pratinjau. Owner bisa menerbitkan atau menolak dengan alasan di ruang review.'] : []));
  return lines.join('\n');
}

module.exports = { botCommands, achievementRoom, achievementChannel, isGalleryName, isHallGallery, hallGuide, buildCommunityHelp };
