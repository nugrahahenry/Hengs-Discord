# Hengs Community Operations Dashboard

## Hengs Discord v1.109.0 | 2026-12-25

The live home layout separates 🏆・hengs-hall-of-fame and 🌟・member-achievements
under 🏅 Honors & Achievements. Existing team history stays in the renamed channel.
Discord system notices now target Member Achievements. Hengs uses its own welcome
configuration. The original notification switches and bot-settings permissions remain in place.

All home members including editors and owner can mention Hengs with
`mau upload achievement` or use a private ask in bot-commands. Intake prefers a unique
bot-commands and falls back to tanya-hengs only when bot-commands is absent. The first
field accepts a single optional PNG/JPEG, at most 8 MiB, 8 million pixels, 8192 pixels
per edge. The second combines the recipient with optional roster lines.
Discord receives the upload on form submission. The bot retains bounded metadata in
the private preview for five minutes, then discards it on cancellation or expiry.
Choosing Ubah consumes the old preview. Select the file again in the new form.
Only Kirim ke owner triggers a download and transfer to the private room. One open
proposal per member, at most 30 active, two simultaneous transfers, five-minute cooldown.
Failed proof validation stops the card. Check the owner room before retrying unclear sends.
No attachment bytes or signed links enter Ops storage. Original images in Discord can
outlive replacement or removal from a card. Owner edits clear linked proof and selected tags.
The dedicated 🔒・achievement-review room shares the configured bot-settings category.
Keep it private to the owner and bot. Server administrators have their normal access.
Missing or multiple review rooms and unsafe permissions block intake. Bot-settings is
never a substitute destination. Editors retain normal announcement access. Only the owner
may review cards, choose accounts, edit a submitted card or replace a certificate.

Only the owner publishes a pending card through the current private panel. The two gallery
buttons are immediate. Other announcements and schedules retain their existing destination.
If a gallery send is uncertain, inspect the recorded destination for the bot's draft marker.
Never resend on an ambiguous receipt. During publishing, the atomic Ops draft can carry
an optional v1 publishTarget with kind and exact channelId. Absence means legacy announcements.
Resolve all active gallery claims before downgrading. Earlier versions only inspect announcements.

## Kartu apresiasi dan panel owner

Untuk uji tanpa publikasi, ajukan dari `bot-commands` lalu pilih Batal di pratinjau.
Owner juga bisa membuat draf langsung dengan `bikin kartu apresiasi` di `bot-settings`.
Isi penerima (80 karakter), pencapaian (220), acara opsional (100), tanggal opsional (48),
serta pemain opsional (480 total, maksimal 8, masing-masing 60 termasuk nickname).
Pemain satu per baris, contoh `Raka (Sky)` atau `Dara`. Semua fakta berasal dari pengguna.
Form owner memeriksa server utama dan identitas owner saat dibuka maupun dikirim.

Alternatif langsung: `bikin apresiasi Tim Orion karena juara 1 turnamen kampus; tanggal
17 Oktober 2026; pemain Raka (Sky), Dara`. Hengs tidak mengubah hasil yang sudah terjadi
menjadi jadwal event. Tidak perlu provider/model untuk membangun template atau gambar.

Draft menggunakan announcement Ops biasa. Pilihan tag v1 bisa menyimpan urutan pemain
di `playerIndexes`. Draf lama tetap terbaca tanpa migrasi. Review ada di
`achievement-review`. Owner memilih galeri, pengumuman, jadwal atau Discard.
Tidak membuat channel, role, poin, leaderboard, riwayat penghargaan baru, atau pengumuman
otomatis. Hengs memeriksa keanggotaan pengirim lampiran dan akun yang ditag. URL bebas ditolak.

Gambar dan teks berasal dari template yang sama. Teks lengkap tetap tersedia dan Markdown
ditampilkan literal, roster berupa poin per orang. Preview selalu tanpa notifikasi. Revisi AI dimatikan untuk melindungi fakta.
Edit membuka form lima isian yang terisi dari draft. Submit lama, beda peminta/server,
akses selain owner, dan draft yang sudah diproses ditolak. Poster baru harus direview
lagi sebelum Publish. Draft legacy yang sudah menjadi teks bebas tetap memakai editor teks.
Tombol **Tag anggota** membuka satu pilihan akun Discord untuk setiap pemain, maksimal delapan
anggota non-bot di server yang sama. Pemain 1 sampai 5 dan 6 sampai 8 memakai tombol terpisah
jika roster melebihi lima. Kosongkan baris yang tidak perlu tag. Pratinjau owner dan teks
publik menampilkan nama sesuai urutan, misalnya `Raka (Sky) | @raka`. Poster tetap memakai
nama yang diisi pengaju. **Lepas semua tag** menghapus seluruh pilihan di kedua halaman.
Tanpa roster, gunakan pemilih akun umum atau **Tanpa tag**. Daftar lama tetap terpisah
sampai owner menyimpan pasangan baru. Edit fakta menghapus pilihan tag, jadi pilih ulang.
Hanya owner yang boleh menerbitkan atau menjadwalkan. Akun diperiksa lagi saat publikasi.
Pratinjau tidak mengirim notifikasi. Bila pengiriman bertag tidak pasti, klaim ditahan untuk review
operator tanpa pengiriman ulang otomatis, termasuk setelah restart.

Hall of Fame dan Member Achievements khusus galeri. Ajukan kartu lewat `bot-commands`.
Bila render gagal, teks tetap bisa direview/dikirim. Gambar hanya di RAM dan Discord,
bukan file state baru. Logo, panggung, trofi, font dan ikon tetap lokal/bundled.

Poster Crown Stage 1080px lebar, minimal 1350px tinggi, bertambah sesuai panjang teks/roster
dengan batas 3600px. Hasil juara hanya ditonjolkan dari pernyataan eksplisit pengguna; apresiasi
umum tidak diberi peringkat rekaan. Nama dan nickname tidak dipotong. Exact Hengs Family/Familia
memakai turunan crest transparan dan penerima lain memakai trofi. Sertifikat berasal dari
pengunggah. Asal aset dan lisensi tersedia di `assets/appreciation/crown-stage/README.md`.

Kompatibilitas: binary lama membaca draft ini sebagai announcement biasa. Retensi Ops tidak
berubah: 250 draft finalized, 20 revisi per draft dan 500 audit; active drafts tetap tersimpan.
Idempotensi memakai external ID, claim-before-send dan footer recovery ID existing.
Tidak menambah queue, cache data pengguna, scheduler, worker atau dependency baru. Hanya
hasil decode aset tetap yang digunakan ulang per proses; input dan poster tidak dicache.

## Tujuan

`/ops overview` memberi owner dan editor Ops Hub satu tampilan privat untuk memeriksa
keadaan operasional Hengs tanpa membuka file runtime secara manual. Dashboard bersifat
read-only: tidak ada publish, cancel, restart, atau perubahan mode yang dijalankan.

## Akses

- `OWNER_ID` selalu diizinkan.
- Role dalam `OPS_EDITOR_ROLE_IDS` diizinkan.
- Discord `Manage Messages` hanya mengatur visibilitas default command. Otorisasi
  sebenarnya tetap diperiksa ulang oleh Hengs saat command dijalankan.
- Respons selalu ephemeral dan mention parsing dinonaktifkan.

## Data yang ditampilkan

- Runtime: status koneksi, versi, uptime, dan kode issue allowlist terakhir.
- Ops Hub: jumlah draft review, revisi, jadwal, dan publish yang sedang diproses.
- Event Hub: jumlah draft, publish yang sedang diproses, dan event aktif.
- Penerjemah: configured/tidak, job aktif, antrean, dan kapasitas.
- Mode fokus: nonaktif, belajar, atau scrim beserta durasinya.

## Batas privasi

Dashboard tidak boleh menampilkan atau menyimpan:

- isi/judul draft dan event;
- identitas atau daftar RSVP anggota;
- nama atau isi dokumen;
- topik mode fokus;
- token, API key, path lokal, raw exception, atau stack trace.

Setiap modul hanya mengembalikan angka agregat dan enum yang sudah dibatasi. Error
internal diubah menjadi kode bagian seperti `OPS_UNAVAILABLE`, bukan pesan error asli.

## Degradasi aman

Kegagalan satu sumber tidak menggagalkan seluruh command. Bagian itu tampil dengan
nilai aman dan footer menyebut kode sumber yang tidak tersedia. Dashboard tidak mencoba
memperbaiki, menghapus, atau menulis ulang state yang rusak.

## Operasional

Checkpoint ini menambah subcommand `/ops overview`, sehingga registrasi slash command
perlu dijalankan sekali setelah review dan dengan izin owner. Tidak ada dependency baru
dan tidak ada migrasi state.
