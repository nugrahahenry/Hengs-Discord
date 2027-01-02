# 🤖 Hengs Discord Bot — Henzzz
> Bot komunitas serba-bisa untuk server Discord: AI chat, mode fokus, welcome card custom, reaction roles, dan auto-setup struktur server.

**Hengs Discord v1.143.0** · Hands-Free bisa menunggu saat kamu sedang bicara dengan teman.

Di chat dan VC, “mantap banget, kalah lagi” bisa dibalas dengan humor tentang situasinya. Kalau kamu protes karena jawaban Hengs meleset, ia diarahkan untuk memeriksa jawabannya. Kata “mantap” saja tetap bisa berarti pujian. Hengs memakai petunjuk dari teks dan transkripsi, tanpa menganalisis nada suara.

Misalnya kamu membahas strategi scrim Orbit, mengubah formasinya, lalu sempat membahas hal lain. Coba bilang “lanjutin Orbit yang tadi”. Hengs mencari bahasan itu dari ucapanmu beserta revisinya. Kalau maksudmu bercanda, bilang “tadi gue cuma bercanda”. Ini tidak membatalkan aksi yang sudah dilakukan.

Konteks VC terbatas pada tiga pasang tanya jawab per pembicara dalam sesi. Kalau topiknya sudah lewat, sebutkan lagi detail pentingnya. Mengubah pilihan di panel VC tetap perlu klik konfirmasi.

### Ngobrol saat VC ramai

Di Hands-Free grup, panggil “Hengs” atau langsung minta bantuan, misalnya “tolong jelasin bedanya roam sama jungler”. Setelah jawaban selesai diputar, pembicara yang sama bisa langsung menyambung dengan “terus?” dalam 30 detik, selama belum ada giliran lain. Untuk obrolan antarteman, instruksi tim seperti “ayo push mid”, atau tawa saja, Hengs bisa memilih diam.

Keputusan diam dibuat **setelah audio dikirim untuk transkripsi**. Giliran tetap dihitung. Ucapan yang dikenali sebagai obrolan sampingan tidak masuk ke riwayat, model penjawab, atau pembacaan suara. Jika panel menunjukkan Hengs sedang diam, panggil namanya untuk memperjelas tujuan. Gunakan **Stop** untuk menghentikan sesi.

1. Panggil `/voice join` kalau Hengs belum ada di VC. Jalankan `/voice ngobrol` atau klik **Mulai ngobrol** di balasan Hengs.
2. Sebelum sesi aktif, pilih **Cuma aku**. Hanya pemanggil yang bisa memilih mode ini. Pada panel baru, klik **Setuju Hands-Free** sekali lalu tunggu **🎙 Siap**. Setelah itu, langsung bicara tiap giliran. Obrolan biasa juga bisa terkirim tanpa kata pemicu.
   Kalau ingin mengatur tiap giliran sendiri, klik **Setuju** saja. Tekan **Bicara** tiap giliran, tunggu tulisan **Silakan bicara**, lalu mulai.
3. Hanya mic pemanggil yang diproses. **Seluruh VC tetap mendengar balasan**, termasuk bot lain. Suara sekitar bisa ikut masuk lewat mic kamu. Untuk obrolan privat, gunakan VC terkunci berdua dengan Hengs.

Peserta lain bisa membuka **Detail** secara privat dan menekan **Stop**. Mic Discord mereka tidak membuka giliran atau menyela jawaban. Beralih ke **Cuma aku** membatalkan persetujuan sebelumnya dan tetap memakai tenggat awal dua menit. Untuk mengganti mode setelah aktif, tutup sesi lalu mulai lagi. Batas sesi lima menit atau enam giliran.

Jika Hengs diam, baca status di panel. Setelah giliran manual, Hengs mematikan lagi mic dan pendengarannya. Kalau belum ada audio masuk, periksa input dan mute di Discord. Jika pemutaran gagal, periksa koneksi dan izin Speak. Panel juga membedakan kegagalan transkripsi, jawaban dan pembuatan suara.

**Sesi selesai, Hengs masih di VC.** Setelah 5 menit, 6 giliran atau Stop, sesi suara ditutup. Gunakan `/voice ngobrol` untuk memulai sesi baru. Di VC biasa, selama ada orang meskipun sedang mute, Hengs tidak keluar karena sepi. Setelah 15 menit tanpa manusia, Hengs keluar. Bot musik tidak dihitung. Begitu ada orang kembali, hitungan dibatalkan. Ruang sementara tetap mengikuti aturan penghapusan ruang. Perintah keluar, kick, koneksi putus dan kegagalan menutup audio dengan aman tetap bisa mengakhiri koneksi.

**Gemini membatasi suara.** Jika operator sudah menyiapkan suara lokal, Hengs tetap membacakan jawaban saat Puck mengembalikan HTTP 429 sebelum mulai mengirim audio. Warna suara berubah dan giliran pertama bisa lebih lambat. Panel memberi tahu saat suara lokal dipakai. Hengs melewati Gemini selama jeda `Retry-After` (maksimal 24 jam, default satu menit), lalu mencoba Puck pada giliran baru. Tidak ada pengulangan audio yang terpotong, tambahan kuota giliran atau salinan teks di chat.

Tanpa suara lokal atau bila pembuatan suara cadangan gagal, sesi ditutup dan panel menampilkan waktu untuk mencoba lagi. Setelah jeda, mulai lagi dengan `/voice ngobrol` dan berikan persetujuan baru.

### Satu pertanyaan dalam beberapa pesan

Di `tanya-hengs` server utama, panggil Hengs sekali dengan mention atau reply yang memberi notifikasi. Coba kirim empat pesan ini berurutan.

> @Hengs Bot jelasin bedanya
>
> overfitting
>
> sama underfitting
>
> pakai contoh sederhana

Kamu bisa langsung mengetik sambungannya. Hengs memberi jeda sekitar 0,5 detik untuk sapaan singkat, 0,9 detik untuk pertanyaan lengkap yang diakhiri tanda tanya, dan 1,5 detik untuk pesan biasa. Kalimat yang menggantung, ajakan VC dan rangkaian pesan bisa ditunggu sampai 2,5 detik setelah potongan terakhir. Ini jeda sebelum menjawab, di luar waktu moderasi, jaringan dan model.

Maksimal 8 detik sejak pesan pertama, 5 pesan termasuk panggilan awal dan 1.800 karakter. Satu pertanyaan gabungan memakai satu jatah chat. Ketik `batal` saat masih menunggu untuk membatalkan. Kalau Hengs sudah menjawab sapaanmu, langsung reply untuk menyambung.

Hanya lanjutan yang dinilai terkait dari akun dan channel yang sama yang ikut ke AI. Kalau kamu menyapa atau membalas orang lain, Hengs melewatkan pesan itu dan menutup kesempatan menyambung tanpa mention. Penilaian lokal bisa keliru. Jangan tulis data sensitif. Kalau jedanya panjang atau sambungan terlewat, panggil lagi. Gunakan `/hengs ask` untuk pertanyaan privat.

Di chat VC yang kamu ikuti dan `bot-commands`, gabungan pesan diproses secara lokal. Misalnya, kirim "masuk", "dc", lalu "gw mau ngobrol" setelah memanggil Hengs. Konfirmasi lewat tombol dan baca panel persetujuan sebelum berbicara. Kirim perintah fitur, formulir dan lampiran secara terpisah.

### Koreksi tanpa mengulang topik

Di `tanya-hengs`, mention atau balas Hengs dalam channel yang sama. Untuk pertanyaan privat, lanjutkan lewat `/hengs ask`. Misalnya, minta tiga opsi latihan untuk Jumat, lalu bilang "eh, maksud gue Sabtu", "yang kedua aja", dan "lebih singkat". Hengs memprioritaskan permintaan awal dan perubahan terbaru selama masih ada di riwayat. Kalau acuannya kurang jelas, Hengs diarahkan untuk menanyakan detail yang kurang. Hasil akhirnya tetap bergantung pada model.

Setelah selingan, sebut nama topik seperti "balik ke Orbit tadi". Hengs mencari kecocokan unik dari ucapanmu dan membawa revisi terkait. Kalau ada beberapa kemungkinan atau riwayatnya sudah habis, Hengs diarahkan untuk minta satu petunjuk. "Gw berubah pikiran, Minggu aja" merevisi pilihan dalam obrolan. "Tadi gw cuma bercanda" menarik ucapan terakhir dari konteks berikutnya, kecuali cerita sensitif atau hasil fitur. Tawa saja tidak membatalkan apa pun. Perubahan pikiran di chat tidak mengubah jadwal atau persetujuan.

Awali dengan "ganti topik" untuk memisahkan obrolan baru. Riwayat privat, chat per channel, coach dan suara tiap peserta tetap terpisah. Sesi suara mempertahankan maksimal tiga pasang tanya jawab per pembicara. `/hengs reset` menghapus konteks percakapanmu dan membatalkan pilihan VC yang masih terbuka.

Kalau Hengs menawarkan dua pilihan VC, balas "eh, yang kedua aja" untuk memperjelas maksudmu. Hengs mengganti tombol lama dan tetap menunggu klikmu dalam batas 90 detik sejak tawaran pertama. Semua peserta perlu menyetujui sesi sebelum Hengs mendengar suara.

### Panggil Hengs ke VC

Sapa dengan `@Hengs Bot oi` atau reply ke Hengs di chat VC, `bot-commands` atau `tanya-hengs` server utama. Sapaan singkat dijawab dengan teks secara lokal. Ucapan terima kasih di ruang bersama cukup dibalas 👋. Untuk percakapan teks lengkap, gunakan `tanya-hengs` atau `/hengs ask` untuk jawaban privat.

Saat kamu memanggil Hengs lewat chat VC, tombol **Mulai ngobrol** di balasan join diam berlaku 90 detik khusus pemanggil. Panel yang terbuka menawarkan **Cuma aku** atau Hands-Free untuk grup. Untuk Hands-Free grup, tiap peserta punya 2 menit untuk membaca dan menekan **Setuju Hands-Free** sendiri. Mengetik “setuju” tidak membuka mic. Kalau tombol terlewat, gunakan `/voice ngobrol handsfree:true`.

Kalau Hengs diam, balas pesannya di chat VC dengan pertanyaan seperti "kok masih mute?". Hengs bisa menjelaskan langkah yang belum selesai, mulai dari persetujuan sampai giliran bicara. Pertanyaan ini tidak membuka mic. Untuk memilih tindakan, tekan tombolnya. Membalas "iya" ke pilihan hanya memberi petunjuk. Balas "gak jadi" untuk menutup pilihanmu.

Di chat VC dan saat `bot-commands` dipakai bersama bot lain, mention Hengs atau balas pesannya untuk mencari cara memakai fitur. Misalnya `stat main tim gw lihat di mana?` mengarahkanmu ke akses privat scrim. `Momen savage gw pengen dikomentarin dong` menampilkan panduan caster. Hengs juga bisa menunjukkan cara mencari meme, berita dan bantuan moderator. Pencocokan ini berjalan lokal dan hanya menampilkan petunjuk publik.

Selama tombol masih aktif, balas panel itu atau mention Hengs di channel yang sama untuk mengoreksi tujuan. Misalnya `eh maksud gw temenin sambil diem aja` atau `pengen sekalian ngobrol` dengan awalan `ralat`. Pilihan baru menggantikan yang lama tanpa menambah waktu. `Eh gajadi deh` menutup pilihan, termasuk saat Hengs masih menafsirkan permintaan. Untuk menghentikan sesi aktif, gunakan tombol **Stop**.

Untuk ajakan santai seperti `@Hengs Bot boleh ga lu nimbrung bentar di VC kita?`, Hengs mencocokkan maksud dengan contoh lokal dan posisi VC. Kalau maksudnya cukup jelas, kamu dapat satu saran dan tombol batal. Hanya pemanggil yang bisa memilih selama 90 detik. Memilih ngobrol membuka panel persetujuan. Mic tetap mati sampai izin sesi lengkap. Permintaan ambigu yang memenuhi filter masih bisa memakai Groq untuk menyarankan pilihan.

Kalau kamu dan Hengs sudah satu VC tetapi chat VC lain di server yang sama sedang terbuka, sebut `@Hengs Bot keluar` atau balas langsung pesan Hengs dengan `keluar dari voice`. Perintah jelas seperti `tolong keluar DC dulu` juga dikenali saat terhubung. Pesan biasa tanpa sapaan langsung tidak memutus panggilan.

Di chat VC yang sedang kamu ikuti, kamu juga bisa membalas pesan Hengs dengan `masuk` atau `masuk DC, gue mau ngobrol`. Kata DC dalam ajakan berarti Discord. Kalau Hengs sudah di sana, ajakan ngobrol langsung membuka panel persetujuan. Untuk memutus sambungan, gunakan `keluar VC` atau `/voice leave`.

Di server utama, mention Hengs atau balas pesannya di bot-commands, tanya-hengs atau chat VC kamu. Misalnya, `@Hengs Bot join voice sini` untuk masuk diam atau `@Hengs Bot masuk vc sini ngobrol` untuk sekalian membuka panel. Kamu juga bisa menaruh mention di akhir. Saat bot sudah di ruangan, cukup balas `yuk ngobrol`.

Hengs membaca permintaan yang jelas secara lokal. Untuk permintaan VC yang ambigu, Hengs bisa mengirim teks permintaan saat itu saja ke Groq tanpa riwayat. Ini memakai kuota chat. Pilih tindakan lewat tombol dalam 90 detik. Hanya pengirim di ruang yang sama yang bisa mengonfirmasi. Jika Groq tidak tersedia, Hengs bisa menawarkan pilihan lokal. Semua peserta tetap harus setuju sebelum sesi suara dimulai.

### Smart Memory untuk anggota

Di server utama, jalankan `/hengs memory` untuk melihat preferensimu secara privat. Pilih **Atur** untuk mengubah gaya, panjang atau cara menjelaskan. Misalnya, pilih **Santai**, **Singkat** dan **Contoh dulu**.

Pilihan **Sarankan dari chat privat** mencari petunjuk bahasa pada enam pasang percakapan privat terbaru yang masih aktif. Permintaan seperti “jelasin pakai contoh” bisa menghasilkan saran **Contoh dulu**. Pemeriksaan dilakukan lokal, tanpa permintaan model tambahan. Kamu bisa memeriksa hasilnya sebelum menekan **Simpan**. Pratinjau berlaku lima menit, satu kali, untuk akun dan kanal yang sama.

Preferensi yang dikonfirmasi berlaku untuk jawaban AI privat `/hengs ask` milikmu dan tetap tersimpan setelah restart. Permintaan terbaru dan kehati-hatian pada topik sensitif tetap diutamakan. Profil tidak dipakai untuk mention publik, coach atau server lain. Saat Hengs menerima pemberitahuan bahwa kamu keluar dari server, profil dihapus.

Pemakaian di VC awalnya mati. Jika ingin memakai pilihanmu saat ngobrol, jalankan `/hengs memory suara:true`, periksa pratinjau lalu tekan **Simpan**. Cabut lewat `/hengs memory suara:false` dan **Simpan**. Mengubah profil dengan izin suara aktif atau mengubah izin tersebut menutup sesi suara yang sedang berjalan. Kamu tetap perlu menyetujui setiap sesi baru. Isi chat privat tidak dibawa ke VC. Bot lain yang hadir bisa mendengar jawaban.

**Hapus** meminta konfirmasi. Menyimpan atau menghapus preferensi mengosongkan riwayat tanya jawab privat yang lama. `/hengs reset` menghapus konteks dan membatalkan pratinjau, dengan preferensi yang dikonfirmasi tetap berlaku. Ingatan owner, catatan dan pengingat dikelola terpisah.

Untuk operator, gunakan satu proses penulis dan direktori privat `PERSONAL_DATA_DIR` yang bertahan di luar rilis. `smart-memory-v1.json` dibuat setelah penyimpanan pertama. Berkas ini memuat identitas server dan anggota, waktu perubahan, tiga pilihan jawaban dan izin suara. Tidak memuat chat, audio atau transkrip. Batasnya 1.000 profil dan 500 pratinjau aktif di RAM. Jika penyimpanan gagal, izin lama dapat kembali setelah restart. Periksa penyimpanan dan konfirmasi ulang pencabutan sebelum memakai VC. Salinan cadangan lama bisa tetap berisi preferensi lama.

### Hands-Free Voice untuk grup

Mode manual tetap bawaan. Setelah `/voice join`, jalankan `/voice ngobrol handsfree:true` di VC berisi 1 sampai 5 orang. Semua peserta perlu membaca cakupan pada panel di chat VC lalu menekan **Setuju Hands-Free** untuk sesi ini. Tekan **Stop** kapan saja. Pindah, putus koneksi, perubahan peserta, panel dihapus atau reset akan menutup sesi.

Setelah tanda 🎙 muncul, bicara bergiliran. **Tanpa kata pemicu, obrolan biasa bisa ikut dikirim.** Aliran pertama yang memenuhi izin diproses hingga 10 detik. Hengs menunggu jeda 1 detik pada ucapan lancar, 1,4 detik pada awal yang singkat dan 1,6 detik jika sebelumnya sudah sempat ada jeda. Ucapan saat pemrosesan atau pemutaran bisa memotong jawaban dan tidak masuk antrean. Setelah menyela, ulangi lanjutanmu saat panel siap. Batas enam upaya atau lima menit tetap berlaku. Bunyi terlalu singkat dibuang sebelum transkripsi tetapi tetap memakan satu upaya.

### Natural Conversation Flow

Cara Hengs mengambil giliran berlaku di sesi manual dan Hands-Free. Tunggu tanda 🎙 setiap kali ingin lanjut. Untuk mode manual tekan **Bicara** lagi.

| Yang kamu ucapkan | Respons Hengs |
| --- | --- |
| “Gue bingung karena…” lalu “besok ujian tapi belum belajar” | Menunggu, lalu menjawab sekali berdasarkan kalimat lengkap. |
| “Bentar, gue belum selesai” atau “hmm” | Memberi waktu untuk lanjut tanpa menyela. |
| “Oke, makasih” | Diam. “Oke, tapi kenapa?” tetap dijawab. |
| “Dengerin dulu”, lalu ceritamu | Menahan jawaban sampai diminta, termasuk saat ada pertanyaan retoris. |
| “Sekarang jawab” atau “Menurut lu gimana?” | Menanggapi cerita yang masih tersedia. Kalau sudah lewat, panel meminta kamu mengulang intinya. |

Aturan bahasa Indonesia ini berjalan lokal dan bisa keliru membaca maksud atau hasil transkripsi. **Selama sesi berlangsung, audio giliran yang valid tetap dikirim ke Groq untuk transkripsi**, termasuk saat Hengs diam. Setiap upaya tetap dihitung. Hengs tidak meminta jawaban model atau sintesis suara saat menunggu. Fragmen ditahan di RAM sesi sampai 30 detik sejak bagian pertama, dengan batas gabungan 600 karakter. Mengganti topik membuang fragmen lama. Waktu habis tidak memicu jawaban otomatis. Saat kamu meminta tanggapan, cerita yang masih tersedia disertakan dalam pertanyaan ke model. Isi cerita yang ditahan tidak disalin ke Smart Memory. Tekan **Stop** untuk mengakhiri sesi dan membuang konteks suara.

Untuk operator, saat fitur suara aktif, `HENGS_HANDSFREE_SCOPE` yang tidak disetel mengikuti `participants`. Nilai `opener` membatasi giliran otomatis ke pembuka sesi. Grup selalu memerlukan persetujuan semua peserta. Kedua nilai mengizinkan Hands-Free di **Cuma aku** dengan persetujuan khusus pemanggil. Nilai kosong eksplisit atau tidak dikenal menonaktifkan kedua pilihan otomatis. Sinkronisasi perintah dan aktivasi terpisah dari pengembangan lokal.

### Kontrol sesi manual

Node 22.12+ (22.x). Di server utama, gunakan `@Hengs Bot join vc` atau `/voice join` di bot-commands. Hengs masuk dengan mic dan pendengaran mati. Sebut `@Hengs Bot keluar vc` atau gunakan `/voice leave` untuk mengeluarkannya. Owner dan admin bisa meminta Hengs keluar dari ruang lain. Anggota biasa harus berada di VC yang sama. Hanya admin yang bisa memindahkan Hengs dari VC lain. Setelah disconnect, kick atau restart, undang lagi secara eksplisit.

1. Masuk VC biasa berisi 1 sampai 5 orang. Bot musik boleh ikut dan tidak dihitung.
2. Jalankan `/voice ngobrol`. Untuk grup manual, semua peserta perlu menekan **Saya setuju** dalam dua menit. Untuk satu pembicara, pemanggil pilih **Cuma aku** lalu **Setuju**.
3. Tekan **Bicara**, tunggu tanda 🎙 lalu tanyakan satu hal. Hingga 10 detik suara penekan tombol dikirim ke Groq untuk transkripsi dan jawaban. Jeda 1 sampai 1,6 detik mengakhiri pengambilan. Gemini menerima teks jawaban untuk disuarakan ke seluruh VC. Jangan sebut data pribadi. Kebijakan penyedia berlaku untuk data yang sudah dikirim.
4. Puck mulai bicara setelah enam paket awal siap. Pembicara tadi bisa menyela dengan bicara lagi saat Puck sedang menjawab. Tombol **Potong** juga bisa dipakai saat menunggu jawaban, setelah rekaman selesai.
5. Tunggu panel menampilkan **Jawaban dipotong**. Tekan **Bicara** lagi dan tunggu 🎙 untuk menyampaikan koreksi. Ucapan saat menyela tidak ditranskripsi. Giliran yang dipotong tetap terhitung dalam kuota. Pasangan tanya jawab yang terpotong tidak masuk riwayat.
6. Semua peserta bisa menekan **Stop** untuk menutup sesi. `/hengs reset` oleh peserta, perubahan peserta, putus koneksi, enam giliran atau lima menit juga mengakhiri sesi. `/voice leave` mengeluarkan Hengs.

Interupsi memakai tanda aktivitas suara Discord dari pembicara terakhir selama sekitar 300 milidetik saat pemutar aktif. Tidak ada pengambilan audio tambahan. Suara peserta lain tidak memotong jawaban. Gema atau suara latar dari mikrofon pembicara bisa memicu interupsi. Bila tanda aktivitas tidak tersedia, gunakan **Potong**.

Setiap orang punya konteks sendiri sampai tiga pasang tanya jawab di RAM, terpisah dari riwayat chat. Tidak ada rekaman di disk atau transkrip di panel.

#### Smart Voice Persona

Hengs memilih cara menjawab dari kata-kata pembicara dan konteks sesi. Puck mendapat arahan tempo dan intonasi untuk tiap giliran. Kamu bisa langsung ganti gaya tanpa memilih mode.

| Coba ucapkan | Respons yang dituju |
| --- | --- |
| “Hengs, kasih jokes receh soal mabar.” | Satu celetukan ringan tentang situasinya, tanpa menyerang orang. |
| “Gue kewalahan sama tugas, jangan kasih saran.” | Menanggapi satu detail dengan tenang. Pakai “dengerin dulu” kalau ingin Hengs diam sampai diminta menjawab. |
| “Gue belajar peluang. Kasih hint aja.” | Satu petunjuk supaya kamu bisa mencoba sendiri. Lanjutkan dengan “terus kasih jawabannya” kalau sudah siap. |
| “Bandingin dua pilihan ini secara serius.” | Menimbang konsekuensi, menjelaskan alasan dan membedakan fakta dari asumsi. |

“Terus gimana?” bisa mengikuti topik sebelumnya. Awali dengan “ganti topik” untuk memisahkan konteks. “Satu kalimat” atau “tanpa contoh” diutamakan di atas preferensi VC yang tersimpan. Jawaban dibatasi 240 karakter. Jumlah kalimat dan gaya merupakan arahan untuk model, sehingga hasilnya bisa bervariasi.

Pemilihan gaya memakai aturan lokal pada transkrip. Suara asli tidak dianalisis untuk menebak emosi atau identitas. Tidak ada panggilan model tambahan untuk memilih gaya. Transkripsi, jawaban dan suara tetap memakai kuota penyedia.

Gemini menerima teks jawaban beserta arahan nada dari daftar tetap. Jawaban mengalir dari Gemini Flash TTS melalui FFmpeg. Saat sesi berhenti, Hengs membuang sisa audio. Kalimat yang sudah terdengar tidak bisa ditarik. Jika koneksi putus di tengah, Hengs tidak mengulangi permintaan dan tidak menambahkan jawaban terputus ke riwayat.

Untuk operator, aktifkan hanya setelah memeriksa izin View Channel, Connect, Speak dan Send Messages, akses chat VC peserta, Discord Voice, FFmpeg dengan libopus, biaya dan kebijakan penyedia. Konfigurasi perlu `HENGS_VOICE_TURNS=1` dan `HENGS_VOICE_STT_MODEL` yang mendukung audio Ogg Opus melalui klien Groq yang sudah dikonfigurasi. Jawaban suara memakai Groq dan model TTS utama Gemini milik fitur caster. Tidak ada pengalihan transkrip ke OpenRouter. Perubahan slash command perlu sinkronisasi terpisah. Maksimal lima pembukaan per orang dan 12 upaya suara per server per hari WIB, ikut memakai kuota chat pemanggil. Batas lokal di RAM kembali kosong saat restart. Periksa juga batas biaya di penyedia.

#### Suara lokal opsional untuk VC

Pilihan **Eco** memakai worker Linux x64, empat langkah sintesis dan suara Indonesia preset 8. Jawaban panjang dipecah di batas kata atau klausa. Worker memeriksa durasi seluruh jawaban sebelum mengirim audio. Pemutar menerima paket Opus 20 ms langsung dan tetap mengecek persetujuan tiap paket.

**Natural Speech Flow** berlaku untuk Eco dan Compact. Hengs menjaga pertanyaan pendek tetap utuh dan memberi jeda ringan saat kalimat panjang harus disambung. Dalam konteks game, ejaan khusus membantu pembacaan istilah seperti `MLBB`, `push rank` dan `jungler`. Hanya teks untuk sintesis lokal yang disesuaikan. Riwayat dan teks yang dikirim ke Puck tetap seperti semula. Kalau ejaan baru melewati 240 karakter, Hengs memakai ejaan asli secara utuh.

**Smart Voice Warmup** membuka satu worker Eco kosong segera setelah semua izin sesi lengkap. Di Cuma aku, cukup pemanggil yang setuju. Di grup, semua peserta harus setuju. Worker memetakan bobot sendiri. Persiapan memakai RAM sementara meski Puck tersedia, tanpa menerima teks, audio, identitas peserta atau riwayat. Puck tetap menjadi pilihan pertama.

Setelah 20 detik tanpa pemakaian, worker kosong ditutup. Saat giliran sah dimulai, Hengs memperpanjang batas waktu itu atau menyiapkan ulang worker sambil mendengarkan. Jika Puck sudah dibatasi, batas waktu mengikuti sisa masa tunggu sampai maksimal 20 detik. Bila tersisa kurang dari 5 detik, Hengs melewati persiapan baru. Sintesis lokal hanya dimulai untuk pembatasan Puck sebelum audio pertama. Stop, perubahan peserta dan akhir sesi menutup worker.

##### Membangun dan mengukur Eco

**Eksperimental dan mati secara default.** Opsi Compact memadatkan bobot 41 lapisan konvolusi pada dua model. Ukuran empat file ORT turun dari 137,58 menjadi 107,50 MiB. Preset, prediksi durasi, empat langkah sintesis, vocoder dan format Opus tetap sama. Pembulatan bobot bisa mengubah bunyi. Dengarkan hasil bahasa Indonesia di lab sebelum mengaktifkan opsi ini.

Dalam enam proses Linux terpisah di Docker lokal dengan satu core tanpa swap, Compact membaca 140,7 MiB per sampel dibandingkan sekitar 170,7 MiB untuk build standar. Audio siap dalam 1,07 sampai 1,65 detik sejak persiapan dimulai, tanpa jatah waktu tambahan. Puncak memori cgroup Compact 215,5 MiB. Ini pengukuran lokal di luar waktu penyedia dan pemutaran Discord. Kecepatan disk dan CPU server bisa berbeda. Uji terdahulu di server dengan build standar melewati tiga detik dan memicu pengaman swap.

1. Gunakan mesin build x64 terpisah. Siapkan folder lab `.cloud/evals/local-id-tts`. Ekstrak arsip Supertonic INT8 di bawah dengan nama asli dan simpan [lisensi model](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE) sebagai `MODEL_LICENSE`. Periksa pembatasan penggunaan, pemberitahuan pengguna dan syarat distribusi sebelum aktivasi.
2. Simpan [ONNX Runtime CPU Linux x64 1.32.0](https://github.com/microsoft/onnxruntime/releases/download/v1.32.0/onnxruntime-linux-x64-1.32.0.tgz) sebagai `ort-linux.tgz`. Verifikasi SHA-256 `bb169b7e374731730d2ae406fb39de7be4b315f413a9132efe896261c31bb503` sebelum ekstraksi, pertahankan folder `onnxruntime-linux-x64-1.32.0`. Siapkan Zig 0.14.1 dan Python dengan `onnxruntime==1.32.0`. Bila perlu atur `HENGS_BUILD_ZIG` dan `HENGS_BUILD_PYTHON` ke executable absolut di mesin build.
3. Jalankan `node scripts/voice-native/build.js --build` sekali dari repo. Tool offline menolak tujuan yang sudah ada. Simpan hasil `eco-build` dengan lisensi dan `SHA256SUMS`. Saat memindahkan hasil, verifikasi hash arsip lewat kanal tepercaya dan jalankan `sha256sum -c SHA256SUMS` di folder hasil. Konversi ulang ORT dapat menghasilkan checksum berbeda. Jangan menukar file antar-build.
   Untuk Compact, tambahkan ONNX 1.20.1 dan NumPy 2.6.0 ke interpreter build yang sama. Jalankan `python -I -B test/voice-compact.py`, lalu `node scripts/voice-native/build.js --build --compact`. Hasil terpisah di `eco-compact-build`. Mesin produksi tetap memakai worker dan konfigurasi Eco yang sama.
4. Untuk tes Linux x64 gunakan direktori fisik `.cloud/evals/local-id-tts/economy` berisi hasil build, glibc 2.31 atau lebih baru dan `libopus.so.0`. Izinkan eksekusi `voice-eco`. File harus dapat dibaca dan tidak boleh dapat ditulis oleh grup atau publik. Jalankan `node scripts/voice-eco-lab.js --local`. Ulangi dengan `--capture-overlap` untuk simulasi jeda mic 1,4 detik dan `--short-turn` untuk simulasi bicara 1,5 detik ditambah jeda satu detik.

Gunakan `--consent` untuk simulasi empat detik sejak persetujuan sampai teks siap. Bandingkan dengan `--immediate` untuk respons tanpa waktu persiapan. Kedua opsi memakai dua sesi sintetis dengan enam giliran per sesi. Sesi pertama menyimulasikan pembatasan Puck yang baru diketahui saat menjawab. Sesi kedua berawal dengan sisa masa tunggu satu menit. Gunakan `--cooldown` untuk membalik urutannya sehingga pembatasan sudah diketahui sejak sesi pertama. KNOWN=1 menandai sesi yang dimulai saat masa tunggu masih aktif. Tidak ada permintaan ke penyedia atau audio pengguna. Membuka worker baru tidak otomatis mengosongkan cache file.

Tambahkan `--first=0` sampai `--first=5` setelah nama skenario dengan `--local` untuk menjalankan satu kalimat sebagai giliran pertama dalam proses baru. Contoh perintahnya `node scripts/voice-eco-lab.js --local --capture-overlap --first=0`. Ulangi dengan `--immediate` untuk menghitung seluruh proses sejak persiapan. CLI tidak mengosongkan cache. Untuk menguji dari disk, gunakan salinan model khusus lab dan keluarkan hanya file salinan itu dari cache sebelum tiap sampel. Jangan kosongkan cache host secara global.

Catat LEAD_MS (waktu persiapan aktual), OPUS_MS (teks siap hingga paket keenam), TOTAL_MS (jumlah keduanya), LATE_MS (keterlambatan paket terhadap durasi audio) dan puncak memori cgroup. GATE_MS hanya mengurangi waktu persiapan sesuai skenario dan tidak pernah lebih kecil dari OPUS_MS. Kode keluar 2 berarti GATE_MS mencapai 3 detik atau keterlambatan paket mencapai 400 ms.

Untuk memeriksa pembacaan disk, jalankan `node scripts/voice-eco-lab.js --local --immediate --first=0 --cgroup` di cgroup v2 Linux baru khusus satu sampel. Gunakan proses init di container, batas memori maksimal 250 MiB, swap nol, dan salinan file khusus lab. Ulangi untuk 0 sampai 5. CLI membaca penghitung cgroup tanpa mengubah cache. Hasil ditolak jika pembacaan I/O lebih kecil dari total ukuran empat file bobot, ada OOM kill, atau batas memori dilanggar. READ_KIB mencakup I/O lain di cgroup seperti pustaka native. Pengukuran ini tidak memastikan cache perangkat fisik ikut kosong.
5. Untuk instalasi yang telah disetujui, gunakan direktori fisik `/opt/hengs/discord-tts-eco` milik operator dan hanya bisa dibaca serta dieksekusi oleh layanan. Tes dengan `--installed`. Pilih `HENGS_VOICE_FALLBACK=supertonic3-eco` hanya sesudah lolos pemeriksaan kapasitas. Hapus opsi dan mulai ulang layanan untuk kembali ke perilaku bawaan. Pilihan `supertonic3` lama tetap terpisah dan tidak otomatis menjadi cadangan kedua.

##### Supertonic dengan sherpa-onnx

Default mati. Tetap perlu konfigurasi Gemini dan Groq di atas. Cadangan ini hanya untuk sesi ngobrol, tidak mengubah `/caster`. Proses CPU menerima teks jawaban tervalidasi maksimal 240 karakter, satu permintaan tiap saat. Model dimuat sesuai kebutuhan dan dilepas saat sesi ditutup. Batas pembuatan suara dan durasi audio masing-masing 15 detik. Hentikan dengan **Potong** atau **Stop** seperti biasa.

1. Siapkan direktori terpisah dari rilis. Untuk lab gunakan `.cloud/evals/local-id-tts` di repo, untuk instalasi Linux gunakan `/opt/hengs/discord-tts` milik operator, hanya dapat dibaca oleh akun layanan. Pasang `sherpa-onnx-node@2.0.4` di `node_modules` direktori itu dengan dependensi opsional platform yang sesuai. Gunakan lockfile terpisah dan `npm ci --ignore-scripts` setelah meninjau dependensi.
2. Periksa [lisensi model Supertonic 3](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). Verifikasi [arsip INT8 sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2) dengan SHA-256 `82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427`. Ekstrak dengan nama folder aslinya di samping `node_modules`. Bot tidak mengunduh atau memasang apa pun.
3. Dari repo, jalankan `node scripts/voice-fallback-lab.js --local` atau `--installed` untuk instalasi Linux. Periksa FFmpeg/libopus, waktu pertama, median dan p95 dari 10 giliran sintetis sampai paket Opus keenam. Uji CPU dan ruang memori bersama proses bot sebelum aktivasi. Lab tidak login Discord, merekam mic, atau memanggil API.
4. Setelah lolos pemeriksaan host, pilih `HENGS_VOICE_FALLBACK=supertonic3` untuk mengaktifkan. Hapus opsi untuk menonaktifkan saat proses dimulai lagi. Jika aset tidak tersedia, periksa `LOCAL_TTS_UNAVAILABLE`. `TTS_LIMIT_LOCAL` menandai pengalihan, `TURN_LOCAL_TTS_PLAYED` menandai pemutaran selesai dan `TURN_LOCAL_TTS_FAILED` menandai kegagalan sintesis.

### Meninjau model chat

Jalankan `npm run models:review` untuk melihat daftar bawaan dan enam kasus uji sintetis, tanpa jaringan. Untuk membandingkan daftar model secara manual, jalankan salah satu perintah berikut dari terminal operator. CLI tidak otomatis membaca file konfigurasi atau mengirim isi percakapan.

```powershell
npm run models:review -- --live groq
npm run models:review -- --live openrouter
Get-Content -Raw .\catalog.json | node scripts/chat-review.js --stdin groq
```

Groq menggunakan kredensial dari lingkungan proses. Pemeriksaan OpenRouter hanya membaca katalog publik dan menampilkan ID berakhiran `:free`. Gunakan JSON berisi `data` berupa array objek `id` untuk pemeriksaan lokal. Kode keluar 2 berarti ada model yang tidak terlihat dalam katalog, 1 berarti pengecekan gagal. Posisi model di `missingSlots` mulai dari 1. Urutan kandidat mengutamakan tanggal pembuatan jika tersedia. `reviewOnly` bisa memuat model selain chat. Tetap periksa jenis model, harga, retensi, latensi dan kualitas bahasa Indonesia secara manual. Label atau tanggal tidak membuktikan harga dan kualitas.

Bandingkan model aktif dan kandidat dengan kasus yang sama. Tolak bila mengarang aksi, membocorkan data, salah mengikuti koreksi atau gagal memenuhi batas biaya. Pemeriksaan katalog tidak mengubah pilihan apa pun.

Jika operator tidak mengunci model, obrolan ringan memakai Qwen 3.8 27B. Analisis, hitungan, coaching dan topik sensitif mengutamakan GPT-OSS 120B, termasuk saat diminta menjawab singkat. Setelah persetujuan operator, `GROQ_CHAT_MODEL` atau `GROQ_VOICE_MODEL` dapat mengunci pilihan pertama masing-masing. Keduanya mengikuti `GROQ_MODEL` bila nilai khusus kosong. Untuk kembali, pulihkan konfigurasi atau versi terdahulu.

Chat teks punya batas tiga percobaan dalam 18 detik. Cadangan OpenRouter hanya memakai model `:free` yang ditinjau di `src/chat-models.js`, harga input, output dan permintaan dibatasi nol. VC hanya mencoba satu model Groq per giliran. Bila model sibuk, giliran berikutnya bisa memakai cadangan. GPT-OSS 20B tetap menjadi cadangan Groq terakhir. Jawaban terpotong tidak masuk riwayat. Cek paket Groq dan Gemini sebelum aktivasi karena batas akun tetap berlaku.

#### Provider Benchmark Lab

Gunakan Node 22. Tanpa argumen, `npm run models:lab` menampilkan rencana. Simulasi lokal berikut memakai angka buatan tanpa jaringan, kredensial atau proses bot.

```powershell
node scripts/provider-lab.js --demo
```

Untuk pengukuran nyata, operator memilih **satu** batch secara manual setelah memeriksa paket dan kuota. Alat ini hanya membaca kredensial penyedia yang dipilih dari lingkungan proses. Pilihan batch adalah `openrouter` (maksimal 30 pertanyaan), `openrouter-extra` (12), `groq` (18) dan `mistral` (6). OpenRouter perlu sepuluh permintaan gratis tersisa setelah batch dan hanya menerima kandidat teks gratis dengan batas harga nol. Groq dan Mistral perlu tambahan argumen `--free-plan-verified` setelah nama batch. Konfirmasi operator tidak menjamin tagihan nol. Bukti biaya pada respons menghentikan batch setelah permintaan tersebut.

Contoh satu batch OpenRouter dan pembacaan laporan di PowerShell

```powershell
New-Item -ItemType Directory -Force logs | Out-Null
node scripts/provider-lab.js --live openrouter | Add-Content -Encoding UTF8 logs/lab.jsonl
Get-Content logs/lab.jsonl | node scripts/provider-lab.js --compare
```

Tambahkan hasil batch lain untuk membandingkan kandidat. Setiap baris berisi waktu, model, kode hasil dan durasi tanpa isi pertanyaan atau jawaban. Jangan gabungkan periode berbeda saat versi alias seperti `mistral-small-latest` berubah. Batas impor 100 baris dan 1 MiB. Kode keluar 1 berarti input atau batch gagal, 2 berarti batch dihentikan karena akses, paket atau biaya.

Periksa kolom `completed`, `passed`, `review` dan `failures` sebelum membandingkan median dan p95 dalam milidetik. Waktu dihitung dari jawaban lengkap saja. Hasil yang hilang tetap mengurangi cakupan. Hanya tiga batch penuh atau lebih yang semuanya lolos pemeriksaan sederhana mendapat `REVIEW_ONLY`. Periksa kualitas secara manual sebelum mengganti model. Tidak ada promosi otomatis, penjadwalan atau perubahan konfigurasi bot.

Untuk membandingkan baris JSON dari pengukur suara di bawah, simpan terpisah lalu gunakan `Get-Content logs/voice.jsonl | node scripts/provider-lab.js --voice`. Waktu hanya dihitung dari sampel dengan transkripsi dan angka jawaban yang tepat. Percobaan yang gagal sebelum alat suara menghasilkan JSON tidak masuk laporan. Nilai keluwesan suara perlu didengar sendiri.

#### Membandingkan hasil chat per kasus

`node scripts/chat-benchmark.js` hanya menampilkan rencana. Untuk pengukuran langsung, pilih satu batch dengan `--live groq`, `--live openrouter` atau `--live openrouter-extra`. Jalankan dari lingkungan operator dengan kredensial penyedia yang sesuai setelah memeriksa paket dan sisa kuota. CLI tidak membaca chat, riwayat privat, atau konfigurasi bot.

Satu batch memakai enam pertanyaan sintetis untuk setiap kandidat, maksimal 18, 30 atau 12 panggilan sesuai urutan di atas. OpenRouter harus memiliki kuota gratis yang cukup ditambah sepuluh permintaan cadangan. Harga input, output dan permintaan dibatasi nol. Groq memakai model yang tersedia di paket gratis saat evaluasi. Pastikan paket akun masih sesuai sebelum mengulang.

`PASS` berarti jawaban memenuhi pola sederhana. `CHECK` perlu penilaian lebih lanjut. Respons terpotong, timeout atau kuota habis dilaporkan terpisah. Waktu diukur sampai jawaban lengkap dari mesin penguji. Tidak ada pergantian model atau pemanggilan Discord. Bandingkan juga tingkat keberhasilan dan kebijakan data sebelum memakai kandidat untuk komunitas.

#### Mengukur waktu balasan suara

`node scripts/voice-benchmark.js` menampilkan petunjuk secara offline. Contoh pengukuran langsung untuk operator dengan FFmpeg, Groq dan Gemini yang sudah disiapkan

```powershell
node scripts/voice-benchmark.js --live baseline wav turbo
node scripts/voice-benchmark.js --live baseline flash turbo
node scripts/voice-benchmark.js --live candidate lite full
```

Setiap perintah langsung membuat satu pertanyaan sintetis, mengubahnya menjadi Opus dan melakukan transkripsi tanpa membuka mikrofon. Jika transkrip sesuai, satu jawaban singkat dibuat dan diperiksa sebelum dibacakan. Per percobaan, siapkan kuota untuk dua sintesis suara, satu transkripsi dan satu chat. Pastikan paket akun masih gratis. Kode keluar 2 berarti pemeriksaan isi belum lolos, 1 berarti percobaan gagal.

`baseline` memakai GPT-OSS 120B dan `candidate` memakai Qwen 3.8 27B. Pilihan `wav` menunggu seluruh berkas Flash. Pilihan `flash` atau `lite` mencoba streaming dengan suara Puck. `turbo` dan `full` memilih varian Whisper Large V3. `playableMs` dihitung dari awal transkripsi sampai paket Opus pertama tersedia di pemutar lokal. Angka ini tidak mencakup penyangga awal pemutar VC, jeda deteksi akhir ucapan, koneksi VC atau penerimaan di perangkat pendengar.

### Fitur komunitas

Pengaju bisa memasangkan akun Discord dengan nama pemain di pratinjau privat. Owner meninjau dan bisa menolak dengan alasan. Lihat [panduan prestasi](#sertifikat-di-kartu-apresiasi).

Hengs menyesuaikan nada untuk obrolan santai, serius, dan koreksi pendek. Untuk permintaan seperti `@Hengs Bot sini merapat ke voice bareng kita`, Hengs bisa tanya dulu. Balas `join vc` atau `keluar vc` untuk menjalankan perintah. Tiap giliran perlu mention atau reply. Tebakan lokal tidak pernah menyambungkan VC atau menerbitkan kartu.

Jalankan `npm run semantic:eval` untuk membandingkan aturan VC dan apresiasi dengan usulan model lokal dari contoh sintetis. Untuk mencoba satu kalimat buatan, jalankan `npm run semantic:eval -- --probe`, ketik kalimat tanpa mention dan tekan Enter. Gunakan `--same-vc` sebagai pengganti `--probe` untuk simulasi saat Hengs sudah di VC. Hasil `suggestion` hanya perkiraan. Tidak ada audio, koneksi Discord, pembuatan draf, atau publikasi.

Owner juga bisa mengisi draf bertahap di `bot-settings` dengan `@Hengs Bot bikinin kartu apresiasi`. Balas pertanyaan terbaru atau koreksi dengan `ganti nama tim jadi Hengs Family`. Balas `batal` untuk berhenti. Jawaban chat terlihat di channel. Sesi berlaku lima menit.

Node 22.12+ (22.x). Di server utama, masuk VC lalu tulis `@Hengs Bot join vc` di bot-commands, tanya-hengs, atau chat VC kamu. Gunakan `@Hengs Bot tugas gw udah kelar, silahkan keluar vc` kalau sudah selesai. Mention Hengs atau balas langsung pesannya setiap kali memanggil. Kalau maksudnya belum jelas, gunakan `/voice join` atau `/voice leave` di bot-commands. Hengs masuk dengan mic dan pendengaran mati. Anggota hanya bisa memanggil ke VC sendiri. Hanya admin yang bisa memindahkan Hengs dari VC lain.

Server stats use a fresh member list on startup, joins, leaves and every ten minutes. For the three voice counters, allow **View Channel**, **Connect** and **Manage Channels** for Hengs Bot. Keep Connect denied for everyone else. Run `npm run verify:server` to locate permission gaps. No bot permission is automatically elevated.

**Audit pesan** · Owner atau admin bisa menjalankan `h!audit on` di satu channel teks server utama. Peringatan harus berhasil dikirim di sana. Hanya pesan baru di channel itu yang masuk cache sementara (maksimal 1.000 pesan, satu jam sejak diterima). Laporan edit atau hapus dikirim ke `bot-logs` privat, termasuk metadata lampiran tanpa mengunduh file. Pesan laporan di Discord tetap ada sampai dihapus. Cek dengan `h!audit status`. Gunakan `h!audit off` untuk membersihkan cache. Restart juga mematikan audit. Auto-kick tetap nonaktif kecuali diatur dengan `ANTI_NSFW_AUTO_KICK=1`.

Recovery checks interrupted scheduled posts and never automatically resends or pings members. Liga Tebak recaps show each finished
pick by display name and participants who have not reached three guesses yet. Builds on v1.93.0: welcome and leave
events add a small one-tap reaction, `👋` for a new member and `🫡` for a member who leaves. The reaction is best-effort,
so a missing Add Reactions permission never blocks the card or onboarding message. Builds on v1.92.0: the evening before an event's first match day
(from 19:00 WIB, or until 08:00 on the day after a late start), Hengs Analis posts the event's full schedule card in
#hengs-analis with how to join Liga Tebak and Nobar and the 🔔 Ingetin aku button, so members can opt in to the Nobar
pings before the first preview. Open bracket slots read in Indonesian (Pemenang Round 1A, Kalah UB Final); no pings.
v1.91.0 is live since 30 Oct: more variety in Hengs News and Memes, steered by
the reactions members leave. Memes walk 10 themes in a shuffled daily order with 14 days of topic memory, the 6 newest
templates rest, a judge tie goes to the least used template, and a template with zero reactions no longer counts as
liked. A notable MPL result from Hengs Analis (sweep, upset, final, comeback) becomes a meme in the next meme slot (team
names only), a word at least 3 members used in public chat within 24 hours can become the third meme's topic (counted in
memory only), and lemmy.world memes join with a stricter image check. News spreads over desks (tech, AI, gadget, gaming,
esports, pop culture, kampus) with 10 new Indonesian feeds: one slot per desk a day, a lift for a desk missing for three
days, and 🔥 menarik / 😴 biasa under every news post feeding a per-desk taste. v1.90.0 added the playoff kickoff
reminders with the 🔔 Nobar role, 📢 Mode siaran in Nobar rooms and the **Akademik** setup package. v1.89.0 added Coach Buku Pintar. Builds on v1.88.0: Belajar rooms get a Pomodoro timer on the owner panel (Klasik 25/5 with
a 15-minute break after every 4th round, 8 rounds; Panjang 50/10, 4 rounds). Each phase change mentions only the members
inside, and the panel's end time counts down by itself. Focus minutes (only time inside during a focus phase) feed the
weekly **Rajin Belajar** board in the new `📚・belajar-bareng`: Monday 07:00 WIB, the top 10 from 25 minutes, a private
**Menitku** button and the rotating Rajin Belajar role. Open Belajar rooms are posted there too, and the **Bikin Room**
package creates the channel. Local checkpoint, not deployed. Builds on v1.87.2: joining another door while you own an empty room closes it and opens the
new type (the same door still brings you back; a room with people stays with them), and failure notes go to an existing
`bot-logs` channel. Builds on v1.87.0 voice rooms: seven "Bikin" doors (Mabar 5 slots, Scrim 10, Diskusi,
Belajar push-to-talk, Nobar, Karaoke, Privat locked) make a room on join, with an owner panel (rename, slot, lock,
invite), cleanup 60 seconds after the room empties, and #mabar posts for open Mabar and Scrim rooms. The
**Bikin Room** package in `/admin setup` creates the doors. Builds on v1.86.0 Liga Tebak: the match-day guesses become a
league per event. A right
guess is 1 point, the day's Laga Panas (the voted match with the most voters, at least 3) is 2; members are ranked
from 3 guesses. Every night recap shows the standings so far with a private **Lihat posisiku** button; the event
recap shows the final table, and the champion gets an appreciation draft in bot-settings plus the rotating
**Analis Jitu** role. The pinned Analis guide explains it (an existing guide is updated by `/admin setup`). Builds on
v1.85.0, which splits the owner channels: failure notes go to `bot-log`, an online
notice after every start (how long Hengs was down, a tidy or an abrupt stop, a new version) and the `status` reply go
to `bot-status`, and `bot-settings` keeps only what needs a decision. `/admin setup` gains the **Admin Hengs**
package. Builds on v1.84.0, which adds optional PNG/JPEG certificates to appreciation drafts through
a native upload button, with private review and unchanged original bytes on publication. Team names stay literal,
guidance uses short bullets, and certificates can be replaced or unlinked before publishing. Local checkpoint,
not a deployment claim. Builds on v1.83.0 - an appreciation for a win that leaves out the tournament, the date or
the players makes Hengs ask for just those, with **Lengkapi detail** (the form, name and achievement filled in) and
**Bikin sekarang**, plus a note that players can be tagged on the draft with **Tag anggota**. Builds on v1.82.2
(welcome and leave galaxy cards with an optional 3D mascot) and v1.82.0: every finished pro series also gets a
broadcast-style draft card per
game (blue and red side, hero roles, bans) in the same gallery, ready for Henry's GPT frame. Builds on v1.81.0: the
Analis caster: an LLM writes caster-style lines for the match-day
cards and answers Analis questions in #tanya-hengs, only from Hengs' own Liquipedia numbers (every number, hero and
team it names is checked; otherwise the template or the guide). Builds on v1.80.1: welcome and leave cards now have a
compact hero pill, stronger member
focus, and a clearer Hengs logo watermark. Preview: `assets/_originals/welcome-card-v2-preview.png`. Builds on
v1.80.0 Hengs Analis match days: at 08:00 WIB a broadcast-style preview card
per match (season record, go-to heroes) with buttons to guess the winner, a night recap card (results, hero numbers,
how many guessed right) and an event recap card after the grand final; the watchlist adds MPL ID S18, the Esports
Nations Cup 2026 and M8. Night and event recaps also list each finished pick by display name and keep a visible
participant list for members who have not reached three guesses yet. Builds on v1.79.3 (welcome and leave cards use the new Hengs bot logo with a safe legacy
fallback), v1.79.2 (failed sends reported in bot-settings with the missing permissions named, once per 6 hours per
failure), v1.79.1: Hengs
chat no longer opens an unsure answer with "maaf" (code drops
the apology; the honest game facts prompt stays). Builds on v1.79.0 Hengs Coach v2: one team practice target with
`/scrim target` and a
debrief nudge after the third game of a day, pro draft stats and a Liquipedia hero dictionary in the coach's data
card, and unsure answers that start from the data instead of "gatau". Builds on v1.78.0 `/admin setup` v2 (a guided
community setup: packages, News + Memes, a theme picked from an image board or written as a custom pattern, a
sidebar preview image, optional rename of old channels; the old menu and the legacy full setup are gone), v1.77.0 (own `🤖・tanya-hengs` channel,
`bot-commands` stays shared with other bots), v1.76.0 chat mode phase 2 (send
memes and news, log or undo a scrim by chat, each through a requester-only "Lanjut" button into the slash flow),
v1.75.0 chat mode phase 1
(Hengs chats in `tanya-hengs`, coaches in `hasil-scrim`, waves 👋 elsewhere), v1.74.0
Coach LLM, v1.73.0 Gen Z coach voice and `/scrim hapus`, v1.72.3 honest game facts rule, and v1.72.0-v1.72.2 Hengs
Analis with reaction buttons under every meme. Committed and pushed, not deployed: the deploy waits for Henry's
GPT assets and his approval. Cloud-live is v1.71.0 (one-tap meme votes) since 2026-10-23 15:09 WIB (includes v1.70.0 memes that learn from members' reactions, v1.69.0 livelier memes and Hengs Coach phase 1, v1.67.0 read-only news
and meme channels with `/kirim`, v1.66.1 WordPress feeds, v1.66.0 five memes a day, v1.65.0 trending news,
v1.64.2 private hasil-scrim, v1.63.0 Casterin)

Hengs-made memes have 28 templates with irony and twist formats (rotating by day), five options per call and a
judge that needs humour 8, and they learn from members' reactions, offering the best-liked templates and
situations first. Hengs adds 😂 😐 💀 as real reactions under every meme (Hengs-made, Lemmy and xkcd) so a vote
is one tap; on Hengs memes 😐 counts against in the taste store. Hengs Coach phase 1 is a scrim notebook for Hengs Family: `/scrim hasil` logs one MLBB
game (one dropdown for the result and loss reason, lineup prefilled), `/scrim rekap` gives a private team recap
and `/scrim statku` sends a player's own numbers by DM. Every number shows its sample size.

Owner channels (home server, v1.85.0):
- `bot-settings`: what needs your decision (drafts, setup previews, review queues).
- `bot-logs` (an existing `bot-log` also works): failure notes (welcome, leave, boost, news, memes, Analis) with the missing permission named, at most
  once per 6 hours per failure, and a failed voice auto-rejoin.
- `bot-status`: after every start Hengs posts how long it was down and whether it was stopped cleanly or abruptly
  (and a new version when there is one). Write `status`, `status?` or `cek status` there (owner or Ops editor) for
  uptime, connection and ping, the last news and meme, the last Analis check and the failure count since the start.
- Without `bot-logs` or `bot-status` those notes go to `bot-settings`. Create them with `/admin setup` > **Admin
  Hengs** (private `🔒 Admin` category; an existing bot-settings is reused), or by hand next to bot-settings with
  synced permissions.
- Hengs cannot report while it is down; it reports how long it was gone once it is back. A live down alert needs an
  outside watcher (a separate feature).

Chat mode (home server, phase 1): mention Hengs in its own `🤖・tanya-hengs` or in `bot-settings` to chat.
`/admin setup` with the Hengs package creates the channel in the Hengs category (an existing `BOT CENTER` counts),
with members on the server's own permissions and a pinned guide. `bot-commands` stays shared with other bots: Hengs' slash commands work there, but
once `tanya-hengs` exists direct greetings there get a short local reply and unresolved requests receive local guidance. Explicit achievement requests still open the form. Until then Hengs still chats in `bot-commands`. Keyword rules go first. Otherwise a small Groq model (gpt-oss-20b, JSON, only the
message text) picks an intent. Feature intents (news, memes, analis, scrim, kirim, lapor, caster, event, help) get
a fixed guide with channel links and the slash command, never posted feature content, and team data stays in
`hasil-scrim`. In `hasil-scrim` only the coach answers. Voice chats can answer a direct request or a verified reply. Ordinary social channels keep the wave and galleries stay silent.
`@everyone`, `@here` and role pings no longer wake Hengs. Each member gets 40 LLM chats per WIB day; the owner is
exempt. No DM chat.

Chat actions (phase 2):
- In `tanya-hengs`, "kirim" with an attached image (meme) or an HTTPS link (news) gets a "Lanjut" button.
- In `hasil-scrim`, "catat scrim lawan X menang/kalah karena ..." or "hapus scrim terakhir" gets one too, before
  the coach. A missing opponent or result gets a question instead of a guess.
- Only the requester can press the button. It lasts 10 minutes, works once and only in that channel. Anyone else
  gets a private "bukan buat kamu".
- The click runs the existing `/kirim` or `/scrim hasil` / `/scrim hapus` flow with the chat values. Its checks,
  image review, private preview and final confirm are unchanged.

Hengs Analis posts one card per finished MLBB pro series (MPL PH and MPL ID playoffs for now) in the read-only
`📊・hengs-analis` channel, made by `/admin setup` with the Hengs package, which also posts and pins a guide. Data comes
from the Liquipedia API (query only, gzip, one request per 2 seconds at most, a User-Agent with the public repo
URL, checks every 20 minutes while a series is live and every 3 hours otherwise). Hengs draws the card itself:
score, per game winner, side, length, objective, picks and bans, MVP and up to two notes counted from the
games; no logos, hero art or screenshots, and no AI-written facts. Cards follow Liquipedia corrections for 72
hours; a member's ⚠️ sends the server owner one DM. Henry's backgrounds go in `assets/esports/`
(`series-bg.png` square, at least 1600x1600, scaled to cover cards 900 to about 1600 px tall; `guide-banner.png`
1600x500); without them the card uses the Aurora gradient.

Offline Coach evaluation uses `scripts/esports-coach-review.js` to turn a validated scoreboard into a
review brief. Optional final-draft labels must match the video, series, game and player names. Observed
numbers and derived statistics are separate from questions that require watching the gameplay. Missing
or contradictory results produce no coaching facts. This helper makes no provider calls, does not publish
anything, and never imports a screenshot or model candidate into trusted Coach memory automatically.

`scripts/esports-scoreboard-benchmark.js` compares a candidate with a complete operator reference across
59 fields. Missing values stay in the denominator, numeric values require exact matches, and names only
allow trimming and case-folding. It reports coverage separately from filled-value precision. It makes no
file or network requests, does not fix values from the reference and never marks results as trusted.
The local Windows OCR experiment is layout-assisted developer tooling, not an automatic cloud reader.

`scripts/esports-scoreboard-checklist.js` provides the offline review step. Each of the 59 fields needs
an explicit visual-review decision with a source-image hash and in-bounds evidence rectangle. Decisions
are bound to the original candidate and source context. Original values remain separate from corrections,
and arithmetic conflicts still block completion after all fields are reviewed. Reviewer labels are caller
attestations, not verified human identities. Callers must verify actual image bytes and dimensions before
using the helper. It performs no I/O or publication, never promotes trust, and does not change OCR accuracy.

For a clickable offline review, use `scripts/esports-review-workbench.js`. It builds one self-contained
HTML file with screenshot evidence, per-field confirmation, and partial review download/resume. Source
bytes and dimensions are checked before embedding. Original OCR stays unchanged and no bot connection
or automatic upload exists. Run its Node validator after review, since confirming every field does not
resolve arithmetic conflicts. See the [local workbench guide](scripts/esports-review-workbench/README.md).

News and meme channels are read-only for members, who send memes and links with `/kirim meme` and
`/kirim berita` in bot-commands (private preview, own confirmation, images checked by the vision model).
Hengs-made memes come from everyday situations only and must pass a second Groq judge before they are
posted. No admin queue or AI fact-check certification. Availability counters remain removed.
Cloud deployment was accepted on 2026-10-18 and separate routing has been live since 2026-10-19.
On 2026-10-21 both channels became read-only for members, who now send with `/kirim`.
Both channels sit in Announcements, outside Bot Center. Private sharing preview/cancel passed;
no test item was published. Native permissions were audited, not tested with another member account.

Cloud-live since 2026-10-17: News sends one item at a time, at least one hour apart (for example
08:00, 09:00, 10:00 WIB). `/hengs help` separates member features from privileged controls.
Applicants can pair up to eight roster names with Discord accounts in their private preview.
Previews never notify players. Editing the facts clears selections.
Existing Hall of Fame roster and pinned request instructions have already been updated live.

Appreciation drafts now use the reviewed Crown Stage artwork, with an adaptive logo/trophy,
literal tournament and result text, and up to eight players with optional nicknames. Edit
opens a prefilled form and refuses stale revisions. Review remains private before owner
publication. The poster plus an unchanged organizer certificate were
verified in the bot test channel during the earlier supervised publication. v1.84.0 adds reusable certificate
intake locally. Its native upload and delivery have offline tests, not yet live Discord acceptance.
The home server has two galleries under 🏅 Honors & Achievements. 🏆 Hengs Hall of Fame
keeps the original channel and its team history. 🌟 Member Achievements hosts other member
milestones and Discord system updates. The custom Hengs welcome card stays in welcome.
The server layout is independent of the bot release. Optional uploads in the initial achievement form require v1.108.0.

Selective Canox memory is available only to the configured owner through ephemeral `/hengs ask`
in the home guild. `ingat: ...` opens a preview, `oke simpan ingatan` confirms it, and
`daftar ingatan`, `ubah ingatan ID: ...`, `lupakan ID`, or confirmed `hapus ingatan ID` manage
only explicitly approved memory entries. Other administrators, guilds and public mentions cannot
retrieve them. Ordinary local notes and the Canox project bridge keep their existing behavior.
Canox must be reachable and configured with a dedicated capability after an approved schema
migration. Memory is default off; reset clears RAM, not saved notes, revisions or backups.

**Current cloud production:** v1.66.0 accepted on 2026-10-21 05:07 WIB after one controlled restart:
Node22 candidate QA 740 passed, zero failed, three checkout-only skips (743 total), two fresh heartbeats,
WhatsApp v0.50.0 and Canox untouched, news state unchanged on disk (it becomes schema 4 at the first slot).
The live schedule reads as news 08:00 and 10:00 (tech + AI) and one meme at 13:00 until a manager sets 5 + 5.
v1.64.2 remains available for rollback. Before it, v1.64.2 was accepted on 2026-10-21 02:48 WIB (hasil-scrim
stays private after the restart) and v1.64.1 on 2026-10-20 21:05 WIB,
private Canox memory connected. Node22 candidate QA: 717 passed, zero failed, three checkout-only skips
(720 total); command shapes unchanged, so no re-registration. v1.64.0 (accepted earlier the same day): Two fresh advancing heartbeats passed; WhatsApp and Canox were not restarted; news state unchanged.
Home guild commands re-registered (13, including `/caster` and `/scrim hasil`). Casterin stays inactive
("belum aktif") until a Gemini key is installed. v1.64.1 remains available for rollback. On 2026-10-20
Scrim tim was provisioned at Henry's request: the permissionless `Hengs Family` role and
`📸・hasil-scrim` under Gaming, created by the bot's own setup code without a restart. Teammates still
get the role manually. The public bot invite is also included in Hengs' application description.

**Development status:** local feature work continues in bounded checkpoints. Cloud is the single
Discord token consumer; local Discord remains stopped as rollback only.

## Setup komunitas (`/admin setup` v2)

Sejak v1.78.0, pemilik server atau Administrator di server utama menjalankan `/admin setup`, lalu:

1. **Paket**, boleh lebih dari satu: Lobby (welcome, rules, ambil-role), Komunitas (ngobrol, media), Gaming
   (mabar, info-scrim), Hengs (tanya-hengs, hengs-analis), Tim scrim (hasil-scrim privat), Creator (live-stream,
   showcase), Voice (Lounge, AFK).
2. **News + Memes**: tambah `hengs-news` dan/atau `hengs-memes` ke kategori Hengs. Jadwal berita tidak ikut nyala.
3. **Tema** dari gambar contoh: Emoji + titik (`🤖・tanya-hengs`), Garis tegak (`🤖︱tanya-hengs`), Panah pohon
   (`╰┈➤tanya-hengs🤖`), Kurung neon (`ˌ🤖ˈtanya-hengs`), Polos, atau **Tema custom** dengan pola `{emoji}` dan
   `{nama}`.
4. **Preview** berupa gambar sidebar: BARU = dibuat, GANTI = ganti nama. Tombol **Samakan nama lama** (mati secara
   bawaan) menamai ulang channel dan kategori lama yang berikon ke tema yang sama; ID, izin dan isinya tetap.
5. **Bikin sekarang**. Hengs mengecek dulu server belum berubah sejak preview, lalu membuat kategori, channel dan
   izin, mem-pin panduan tanya-hengs dan hengs-analis, dan melaporkan yang gagal tanpa mencoba ulang.

Channel yang slug-nya sudah ada (nama tanpa hiasan depan dan belakang) dipakai lagi, tidak dobel. Tanpa ganti
nama, setup tidak mengganti nama, memindah atau menghapus apa pun. Izin: welcome, rules dan ambil-role cuma dibaca
anggota; hengs-analis, hengs-news dan hengs-memes cuma Hengs yang posting (yang sudah ada ikut dirapikan);
hasil-scrim privat untuk role Hengs Family; ngobrol, media dan voice ikut pengaturan server. Setup lengkap versi
lama (channel statistik, webhook GSA, template Henzzz) sudah dihapus. Gambar preview memakai Twemoji (CC-BY 4.0)
dan DejaVu Sans, lihat `assets/setup/README.md`.

## Catatan scrim (Hengs Coach fase 1)

Admin/owner: `/admin setup` -> paket **Tim scrim** -> tema -> preview -> **Bikin sekarang**. Hengs membuat role
`Hengs Family` (tanpa izin server tambahan) dan channel privat `hasil-scrim` di kategori Hengs, atau memakai yang
sudah ada dan merapikan izinnya jadi privat. Cuma Hengs Family dan Hengs yang bisa melihat dan kirim. Anggota tim
ditambahkan ke role secara manual lewat Server Settings > Members.

Anggota Hengs Family di bot-commands, satu perintah per game (target di bawah 30 detik):
`/scrim hasil lawan hasil [ss] [catatan]`. `lawan` punya autocomplete dari lawan yang pernah dicatat; `hasil`
satu dropdown: W, atau L plus alasan utama (early game, objective, teamfight, draft, lainnya). Preview
privat menampilkan kartu, skor hari ini vs lawan yang sama dan pilihan lineup (maks 5, otomatis terisi lineup
game terakhir yang masih Hengs Family), lalu Kirim/Batal (hangus 10 menit). Hengs memposting kartu (plus SS kalau
ada) tanpa ping dan mencatat game itu. Kalau hasil-scrim ternyata bisa dilihat semua member, Hengs menolak memposting.

`/scrim rekap [lawan]`: rekap tim privat (semua game, 7 dan 30 hari, form 5 game terakhir, alasan kalah, 5 lawan
teratas, 3 catatan terakhir); dengan `lawan` jadi ingatan sebelum ketemu lawan yang sama. `/scrim statku`:
statistik game yang mencantumkan kamu di lineup, dikirim lewat DM saja. Semua angka ditulis "W X dari N game";
persen baru muncul mulai 5 game dan "paling sering" mulai 5 kekalahan. Suara coach: Gen Z santai buat anak-anak
(W/L, slang secukupnya, tanpa kata kasar, tanpa nyalahin pemain atau ngeledek lawan).

Salah catat: `/scrim hapus` menampilkan game terakhir yang kamu catat secara privat; "Hapus game ini" menghapusnya dari
rekap dan menarik kartunya di hasil-scrim. Admin yang menghapus satu kartu Hengs di hasil-scrim juga ikut menghapus
game-nya; purge massal tidak menyentuh data.

Ngobrol sama coach: anggota Hengs Family yang mention Hengs (atau reply balasannya) di hasil-scrim ngobrol sama
coach. Sebelum AI dipanggil, program menyiapkan kartu data dari buku catatan (rekap tim, rekap lawan yang disebut,
waktu WIB); AI tidak pernah melihat ID Discord atau data mentah. Aturannya dari riset coaching: satu fokus per jawaban
(target, posisi sekarang, satu langkah konkret), target proses yang dicatat di `/scrim hasil` berikutnya, pertanyaan
refleksi, bahas keputusan main bukan orangnya, tanpa stat pemain lain. `/scrim tanya pertanyaan` menjawab privat,
sekali tanya sekali jawab, ditambah stat penanya sendiri. Riwayat coach terpisah dari chat biasa (maks 12 pesan).
Program mengecek tiap jawaban sebelum disimpan atau dikirim: kata kasar atau label nyalahin pemain disensor (`n***`),
dan kalau AI menulis penanda bantuan atau pertanyaannya menyebut tanda bahaya (dibully, bunuh diri), teks tetap berisi
SAPA 129 dan Healing119 ikut dikirim. Coach cuma jawab di hasil-scrim asli (atau thread di dalamnya). Batas 15
pertanyaan yang dijawab AI per orang per hari.

Target dan debrief: `/scrim target isi: ...` memasang satu target latihan tim (kebiasaan main yang bisa dicek sendiri),
diumumkan di hasil-scrim tanpa ping; `/scrim target` tanpa isi menampilkannya. Coach ikut membaca target itu. Setelah
game ketiga yang dicatat di hari yang sama (bukan jam 22.00 sampai 05.00 WIB), Hengs mengirim satu ajakan debrief: satu
hal yang jalan, satu keputusan yang mau dibenerin, dan target berikutnya. Data: `data/scrim-coach.json`.

Pengetahuan coach dari Liquipedia (CC-BY-SA, dikredit di bawah jawaban): pertanyaan soal meta, pick, ban, atau draft
menambah statistik draft pro dari halaman MPL yang sudah dibaca Hengs Analis (selalu dengan jumlah game), dan pertanyaan
yang menyebut hero menambah role, lane, dan spesialis hero itu dari `src/scrim/mlbb-heroes.json` (dibangun ulang dengan
`node scripts/build-mlbb-heroes.js` kalau ada hero baru).

Data: `data/scrim-games.json`, satu baris per game (ID pesan, waktu, ID pencatat, lawan, menang/kalah, alasan,
lineup berupa ID Discord, catatan), maksimal 500 game terbaru per server. Gambar tetap di Discord. File lama
`data/scrim-results.json` (per seri, v1.64) tidak dibaca lagi.

## Casterin

`/caster` (server utama; member biasa di bot-commands): tulis momen maksimal 150 karakter, pilih persona,
lalu Hengs membalas teriakan caster AI berupa file suara. Persona fiksi: Bang Jago Esport, Bapak-bapak
Bola, Wibu Ngegas, Caster Galau. Preview privat dulu (Kirim, Ulang, Batal; hangus 10 menit). Postingan
publik diberi label "Suara AI, persona fiksi" dan nama pemesan tanpa ping.

Naskah ditulis Groq `openai/gpt-oss-120b`, suara dari Gemini TTS `gemini-3.8-flash-tts` dengan cadangan
`gemini-3.8-flash-lite-tts`. Free tier Gemini dibatasi 10 request per hari per model, jadi
`CASTER_DAILY_LIMIT` default 20, ditambah 3 per member per hari, reset 07:00 WIB. Tidak ada file yang
disimpan, tidak ada kloning suara, dan teks momen tidak dicatat di log. Butuh `GEMINI_API_KEY` dari
project Google khusus Hengs; tanpa key, `/caster` menjawab "Casterin belum aktif."

## Hengs News

### Pisahkan news dan memes, kontribusi anggota

Dari v1.62.0 sampai v1.77.0, `/admin setup` di server utama memiliki pilihan **News + memes**; sejak v1.78.0
pilihan itu jadi langkah 2 wizard (lihat Setup komunitas).
Preview menjelaskan pembuatan/pemakaian dua channel dan pembukaan izin kirim/file/link bagi anggota.
Konfirmasi hanya menyentuh kedua channel itu, bukan setup server lengkap. Nama/kategori channel
lama dan overwrite role/anggota lain tetap; channel meme baru mengikuti kategori news.
Pembuatan channel tidak mengubah tujuan atau mengaktifkan jadwal bot.

Mulai v1.65.0, pengelola memilih tujuan dengan `/hengs ask`:
`atur berita teknologi AI gaming 5 berita jam 08:00 ke #hengs-news` lalu
`atur berita meme 5 jam 13:00 ke #hengs-memes`, kemudian `preview berita` dan `terapkan berita`
untuk channel utama yang sudah teruji. Konfigurasi baru tetap perlu uji dan aktivasi. Berita dan
meme punya jumlah (berita 1-5, meme 0-5), jam, dan channel sendiri; channel keduanya harus berbeda.
Satu item per kiriman, tiap dua jam. Berita dipilih dari yang lagi panas: poin per jam di Hacker
News, jumlah media berbeda yang memuat cerita yang sama dalam 12 jam, dan Google Trends Indonesia.
Kartu media Indonesia tanpa foto penerbit. Tanpa tujuan meme, slot meme dilewati, bukan dikirim ke
news.

Mulai v1.66.0, meme 5 per hari: 3 buatan Hengs (template meme yang lagi sering dipakai menurut Imgflip,
teks AI bahasa Indonesia soal topik yang lagi rame atau tema sehari-hari mahasiswa/gamer, dirender
memegen.link) dan 2 dari luar (komik xkcd baru, atau post Lemmy programmer_humor yang lolos cek
gambar oleh model vision Groq). `preview meme` menampilkan satu contoh privat. Opsional
`GROQ_VISION_MODEL` di env (default `qwen/qwen3.8-27b`).

Anggota dapat mengirim sendiri di news/memes jika izin Discord mengizinkan, tanpa antrean admin.
Untuk lewat Hengs, gunakan `/hengs ask` di bot-commands (atau channel yang diizinkan server publik):

- `bagikan berita: https://contoh.com/artikel` untuk satu link HTTPS. Hengs tidak membuka link.
- `bagikan joke: teks leluconmu` untuk teks tanpa link atau mention.
- `bagikan meme: https://discord.com/channels/.../.../...` untuk link pesan milikmu di channel
  perintah yang sama, dengan satu gambar PNG/JPG/WebP/GIF maksimal 8 MB. Hengs meneruskan link,
  bukan mengunggah ulang gambar. Untuk gambar langsung tampil, unggah sendiri ke channel meme.

Preview privat berlaku 10 menit; pengirim menekan **Kirim kirimanku** atau **Batal**. Izin
source/tujuan, timeout, kepemilikan pesan, dan pengaturan dicek lagi saat konfirmasi. Hasil diberi
nama pengirim tanpa ping dan label kiriman komunitas, bukan verifikasi fakta/keamanan. Tidak ada
URL fetch, pemeriksaan AI atau penyimpanan isi ke file. Tidak otomatis meneruskan posting biasa.
Relay dibatasi satu per menit per anggota dan server. Jika tujuan memakai slowmode, anggota
diminta posting langsung agar tidak melewati batas Discord. Hasil kirim yang tidak pasti tidak
dicoba ulang otomatis; cek tujuan dahulu. Reset/restart membatalkan preview.

Schema news v3 menambah tujuan meme; upgrade mempertahankan pengaturan dan bukti kiriman lama.
Rollback ke runtime lama memerlukan downgrade tervalidasi saat service berhenti, bukan restore
receipt lama. Jadwal yang memuat hiburan dijeda pada downgrade agar tidak kembali tercampur.

v1.58.1 memperketat format editor pada Groq GPT-OSS 120B/20B dengan schema JSON,
penalaran rendah dan output penalaran disembunyikan. Provider/model lain tetap memakai kontrak
JSON sebelumnya. Batas tetap 700 token, 8 detik, tanpa retry atau rotasi model. Pemeriksaan
bahasa, panjang, angka dan konten tetap dilakukan setelah jawaban diterima.
Kegagalan kini dibedakan melalui kode tetap untuk akses, rate limit, timeout, request, provider,
jawaban terpotong/kosong, JSON dan schema, tanpa mencatat respons mentah atau secret.
Probe kandidat dengan dua cuplikan publik lolos validasi; ini bukan jaminan semua output akan
berhasil. Perbaikan editor ini sudah termasuk dalam deployment v1.61.0.

v1.58.0 memisahkan revisi isi dari pemasangan channel baru. Setelah channel berhasil diuji,
ubah topik/jam/jumlah/gaya, `preview berita`, lalu `terapkan berita`: jadwal aktif tetap aktif,
jadwal jeda tetap jeda, dan riwayat kiriman tidak direset. Tidak mengirim saat menerapkan revisi;
pengaturan baru dipakai pada jadwal berikutnya yang masih punya slot. Pindah channel tetap perlu uji.
Gunakan `atur berita 2 berita 1 meme` untuk maksimal dua berita dari topik pilihan + satu komik.
Jika topik berita belum dipilih, teknologi + AI dipakai. Dalam campuran dengan dua item, bagiannya
menjadi satu berita + satu hiburan. Berita tampil dulu, komik terakhir dengan warna/label berbeda.
Slot yang kosong tidak diganti jenis lain; sejak v1.61.1 jumlah tersedia tidak lagi ditampilkan.
Cloudflare Blog ditambahkan sebagai sumber teknologi. Komik tanpa cuplikan tidak dikirim ke AI
untuk ditebak, dan tidak menggagalkan ringkasan berita lain. Versi ini sudah live; komposisi
dua berita + satu komik dimulai pukul 08:00 WIB. Sejak v1.61.0 setiap item mendapat slot
terpisah pukul 08:00, 09:00 dan 10:00 WIB, tanpa kiriman tambahan saat revisi diterapkan.

v1.57.0 menambahkan judul dan ringkasan pendek bahasa Indonesia dari cuplikan feed,
dengan gaya santai atau netral sesuai pengaturan. Hasil diberi label ringkasan AI, bukan
verifikasi fakta atau hasil membaca artikel penuh. Tautan sumber, gambar dan tanggal tetap asli.
Jika provider tidak tersedia, output ditolak atau anggaran terpakai, cuplikan bahasa sumber tetap
ditampilkan dengan keterangan bahwa ringkasan Indonesia belum tersedia. Tidak ada klaim bebas halusinasi.
Pilihan dibatasi maksimal satu artikel per penerbit, terbaru lebih dulu. Jumlah berita adalah
batas atas, bukan target wajib. Dalam v1.58.0, teknologi + AI memiliki tiga penerbit; pilihan
tetap dapat lebih sedikit jika bahan baru tidak tersedia. Tidak menambah topik otomatis.
Pada deployment v1.57.0 tanggal 2026-10-16, preview privat di bot-commands menampilkan gambar,
judul/ringkasan Indonesia dan sumber untuk satu artikel baru. Jadwal home guild kemudian diaktifkan
dengan persetujuan Henry: teknologi + AI, pukul 08:00 WIB, gaya santai, maksimal tiga item dan satu
artikel per penerbit. Aktivasi tidak mengirim ulang edisi hari itu. Pengujian tetap di bot-commands.

v1.56.0 menampilkan satu kartu per artikel: gambar dari feed penerbit di atas, lalu judul,
cuplikan singkat, tautan sumber dan tanggal WIB. Maksimal tiga kartu tetap berada dalam satu
pesan, bukan tiga kiriman terpisah. Preview privat dan kiriman memakai susunan yang sama.
Jika feed tidak punya gambar yang lolos pemeriksaan, kartu tetap berisi teks dan sumber.
Gambar memakai URL HTTPS pada domain/path penerbit yang sudah ditentukan, bukan hasil AI,
scraping halaman artikel, unggahan ulang, atau URL dari pengguna. Discord memuat preview gambar;
Hengs tidak mengunduh atau menyimpan byte gambar. Tampilan gambar bergantung pada penerbit,
Discord dan pengaturan tampilan media pengguna. Cuplikan fallback tetap mengikuti bahasa sumber.
Perubahan visual sudah dideploy dan preview privat nyata lulus pada 2026-10-16. Edisi teks yang
sudah terkirim tidak diubah/dikirim ulang. Jadwal home guild aktif sejak 2026-10-16; server lain
tetap harus mengatur, menguji dan mengaktifkan jadwal sendiri. Pakai `jeda berita` untuk menjeda.

Pada v1.55.0, `/admin setup` di server utama menanyakan **Mau tambahkan Hengs News sekarang?**
Pilih **Ya** untuk melihat preview, **Belum sekarang** untuk melewati penambahan, atau **Batal**.
Untuk server yang sudah tertata, tombol **Tambah news saja** membuat satu channel baca-saja tanpa
menjalankan template setup lama. Jika channel `hengs-news` sudah ada, namanya, kategori dan izinnya
dipertahankan. Channel ganda/jenis yang salah atau izin kurang akan menghentikan tindakan.
**Setup lengkap + news** tetap menjalankan seluruh template lama dan baru dilakukan setelah
konfirmasi preview. Melewati news tidak menghapus channel atau mematikan konfigurasi news lama.
Pembuatan channel tidak otomatis mengaktifkan jadwal, mengambil feed, atau mengirim berita.
Sejak v1.78.0 menu ini diganti wizard setup v2, dan setup lengkap lama dihapus.

Pemilik server atau Administrator bisa menyiapkan bacaan harian lewat `/hengs ask`.
Fitur tidak aktif otomatis saat update. Pilih channel teks yang sudah ada di server yang sama.

1. `atur berita teknologi AI jam 08:00 ke #hengs-news` membuat draft privat.
2. `preview berita` memperlihatkan isi tanpa mengirim ke channel.
3. Revisi: `kurangi AI, tambahin gaming`, `lebih santai`, atau `ubah jam 09:00, 2 berita`.
   Revisi membatalkan persetujuan preview lama. Waktu memakai format 24 jam WIB.
4. `simpan berita` menyimpan pengaturan dalam keadaan jeda. Ini opsional sebelum kiriman uji.
5. Setelah preview terbaru, `kirim berita sekali` menyimpan pengaturan dan menguji satu kiriman.
6. Setelah uji berhasil, `preview berita` lalu `aktifkan berita` menyalakan jadwal harian.
7. `jeda berita` untuk pause; `status berita` untuk pengaturan dan hasil pengiriman terakhir.
8. Untuk revisi di channel teruji: ubah draft, `preview berita`, lalu `terapkan berita`.
   Tidak perlu uji kirim lagi meskipun slot hari ini sudah terpakai. Preview tetap wajib.

Mulai v1.61.0, maksimal 3 item per hari dikirim terpisah, jeda minimal satu jam. Contoh:
08:00 berita, 09:00 berita, 10:00 hiburan. Satu kiriman uji hanya berisi satu item dan menutup
sisa slot hari itu. Slot kosong tidak diganti jenis lain. Sumber saat ini:
[Mozilla Hacks](https://hacks.mozilla.org/feed/) dan [Cloudflare Blog](https://blog.cloudflare.com/rss/) untuk teknologi,
[NVIDIA Blog](https://blogs.nvidia.com/feed/) untuk AI,
[Steam News](https://store.steampowered.com/feeds/news.xml) untuk gaming, dan
[xkcd](https://xkcd.com/atom.xml) untuk hiburan/komik, bukan berita faktual atau katalog meme umum.
Sumber boleh tidak punya berita baru setiap hari. Artikel berumur lebih dari 72 jam, tanpa tanggal,
dari masa depan, atau yang sudah dikirim tidak dipilih. v1.56.0 mengikuti bahasa sumber;
v1.57.0 dapat meringkasnya dengan AI. Tidak ada pengunduhan media oleh Hengs atau tag massal.
Topik dan URL sumber bebas belum didukung. Publisher feed bukan jaminan klaimnya selalu benar.

Editor v1.57.0 hanya mengirim judul dan cuplikan publik yang sudah dibatasi, bukan riwayat chat,
memori Canox, ID pengguna/server, gambar atau token. Memakai Groq yang sudah dikonfigurasi;
jika Groq tidak dikonfigurasi, memakai model OpenRouter free pertama yang sudah tersedia.
Satu request per batch, timeout 8 detik, tanpa retry/rotasi model. Batas global per proses:
satu request berjalan, jeda minimal 30 detik dan 12 percobaan per jam. Batas reset saat restart,
bukan jaminan biaya nol. Cache hasil dan kegagalan hanya RAM selama 10 menit, maksimal 60 batch.
Preview menyimpan salinan ringkasan yang sama sampai konfirmasi, tidak menghasilkan ulang saat kirim.

Preview berlaku 10 menit untuk pemanggil, server dan channel yang sama. Konfirmasi tidak dapat
dipakai ulang. `terapkan berita` mempertahankan status untuk channel yang sudah diuji; `simpan berita`
tetap menjeda/reset uji. Channel baru selalu perlu uji sebelum aktif. Revisi saat kiriman masih
berjalan ditolak sampai selesai; izin pengelola/tujuan dan revisi diperiksa kembali saat konfirmasi.
Bot memeriksa jadwal tiap menit, dengan jendela satu jam per slot pada hari WIB yang sama, bukan
mengejar slot yang terlewat. Slot yang melewati tengah malam dilewati. Jika hasil kiriman tidak
pasti, bot tidak mencoba ulang slot itu; slot berikutnya tetap menunggu jeda satu jam.
receipt persisten dan nonce Discord mengurangi risiko duplikat. Pause tidak menarik kiriman
yang sudah berangkat. Jadwal juga berhenti saat Hengs dinonaktifkan di server publik.

`data/news-state.json` menyimpan pengaturan per server, receipt serta hash URL,
bukan chat privat atau isi artikel. Receipt/hash dibersihkan pada perubahan state setelah 30 hari;
saat jadwal dijeda, metadata lama bisa bertahan sampai perubahan berikutnya. File ikut snapshot Discord terenkripsi yang sudah ada dan
divalidasi saat backup/restore. Restore dari backup lama dapat kehilangan receipt terbaru, jadi
pause dan review jadwal sebelum mengaktifkan ulang sesudah restore. Schema v2 mempertahankan
receipt lama sebagai klaim satu hari penuh. Sebelum rollback ke binary sebelum v1.61.0, hentikan
service dan konversi state memakai `downgradeState` di `src/news/store.js` dengan write atomik
tervalidasi. Adapter menggabungkan slot menjadi hari terpakai, bukan menghapus bukti pengiriman.
Tidak perlu mendaftarkan slash command baru.

**Public invite:** [Add Hengs to a Discord server](https://discord.com/oauth2/authorize?client_id=1512417103138000948&permissions=101376&scope=bot+applications.commands)

## ✨ Fitur Utama

- **AI chat via mention:** tinggal mention bot, dia bales kontekstual (history terpisah per server dan user)
- **Private Discord assistant:** `/hengs ask` di server utama menjawab ephemeral, jadi percakapan LLM
  tidak tampil di channel. Konteks privat dan mention publik memakai ruang memori terpisah, masing-masing
  dibatasi maksimal 64 pesan privat/48.000 karakter dan 24 pesan publik/24.000 karakter per user,
  dengan kedaluwarsa enam jam. Konteks terbaru dan topik lama yang relevan dipilih dalam batas
  request, bukan seluruh riwayat. `/hengs reset` menghapus kedua konteks dan permintaan personal
  yang masih menunggu, bukan catatan/pengingat yang sudah tersimpan.
- **Connected feature follow-up:** "ada lagi?" melanjutkan chat biasa jika tidak ada permintaan
  personal yang menunggu. "Jam 9 malam" dan "oke catat" tersambung ke pengingat/catatan yang tepat.
  Hasil fitur privat memberi status minimal ke konteks AI, tanpa isi catatan atau pengingat.
- **Assistant response experience:** `/hengs ask` menampilkan status proses yang privat atau sesuai scope,
  mention menjaga typing indicator selama fallback model, dan prompt Hengs lebih tegas soal identitas,
  klaim tindakan, serta pertanyaan lanjutan.
  Humor ringan boleh saat sesuai, tetapi topik serius tetap jelas dan empatik. Konteks sesi bukan
  pembelajaran permanen. Checkpoint ini tidak mengubah Canox atau menjalankan provider live.
- **Prompt-first community planning:** owner atau Administrator dapat menulis prompt natural untuk
  merancang struktur lobi, gaming, dan creator. Hengs memberi blueprint teks serta kartu visual
  privat sebelum ada perubahan. Prompt dapat memilih nama channel polos atau memakai ikon, memilih
  opsi 1 sampai 4, lalu merevisi nama kategori atau channel dengan pasangan "nama lama" jadi
  "nama baru". Copy sapaan dapat ditulis sebagai draft. Setelah owner meninjau dan menekan Apply,
  Hengs dapat memasang pesan itu satu kali di channel sambutan lobi dengan mention dinonaktifkan,
  lalu menyimpan copy yang sudah disetujui untuk welcome otomatis berikutnya.
  Owner atau Administrator dapat mengubah, melihat, atau mematikan copy tersimpan lewat `/hengs ask`
  secara privat tanpa mengubah channel yang sudah ada.
  Preview privat kini menawarkan tema Aurora neon, Midnight gelap, atau Minimal bersih tanpa
  mengubah struktur channel atau menambah state persisten baru. Kamu juga bisa memilih text
  lengkap, text inti, atau tanpa text, lalu membatasi jumlah voice room dari area yang dipilih.
- Welcome Card v2 menampilkan custom welcome copy langsung di kartu, badge `START HERE`, dan embed
  onboarding berurutan untuk rules, role, intro, serta pengumuman. Public onboarding juga memberi
  alur tiga langkah yang ringkas tanpa state baru.
  Welcome home memakai satu sapaan, satu panduan empat langkah, dan satu bantuan tanpa pengulangan
  template lama. Link mendukung nama channel Indonesia, misalnya `aturan-server`, `ambil-role`,
  `kenalan`, dan `pengumuman`; ID konfigurasi tetap didahulukan. Copy custom tidak ditimpa.
  Perbaikan v1.58.2 dan v1.59.0 masih lokal, tidak mengedit pesan welcome yang sudah terkirim.
  Nama tampilan member menjadi judul utama kartu; `@username` menjadi identitas pendamping.
- **Kartu apresiasi** bisa diajukan semua anggota lewat formulir di `bot-commands`.
  Setelah konfirmasi, owner mendapat draf PNG, teks lengkap dan sertifikat jika ada di
  `achievement-review`. Owner memutuskan tujuan publikasi atau jadwal.
  Edit manual tetap tersedia; AI rewrite dimatikan agar fakta penghargaan tidak berubah.
  Jika format teks diubah bebas, gambar lama dihapus dan draft menjadi teks biasa.
  Logo Hengs Family dipakai untuk tim Hengs Familia/Family, penerima lain memakai ilustrasi trofi.
  Nama tidak otomatis ditambah kata Tim. Isi `Hengs Family` atau `Hengs Family X SYN` sesuai nama sebenarnya.
  Susunan pemain menyesuaikan jumlahnya. Satu nama di tengah, dua berdampingan, empat jadi dua baris.
  Lima sampai delapan pemain dibagi seimbang. Nama panjang mendapat ruang lebih lebar tanpa dipotong.
  Urutan pemain tetap mengikuti isian, dan nickname tetap opsional.

  Preview offline sintetis: `node scripts/preview-community-cards.js`; hasil di `.cloud/previews/`.
  Tambahkan `--rosters` untuk membandingkan contoh nol sampai delapan pemain tanpa mengirim ke Discord.
  Hengs membuat kategori lalu menempatkan channel text dan voice yang masih kurang di dalamnya.
  Channel lama tidak di-rename, dipindah, dihapus, atau diubah permission-nya.
- **Prompt Review privat:** tombol Tinjau sekarang membuka preview privat dengan TTL lima menit.
  Owner dapat melihat kartu visual, mengonfirmasi, lalu menerapkan channel text dan voice yang masih
  kurang dari blueprint tetap
- **Prompt fokus natural:** owner atau Administrator dapat menulis "fokus belajar", "mulai scrim",
  "status mode", atau "selesai fokus" tanpa slash command. Perintah ambigu tetap meminta klarifikasi
- **Prompt operasi natural:** owner atau editor Ops Hub dapat menulis pengumuman, tugas proyek, atau event
  dengan bahasa biasa. Hengs membuat draft privat di Ops Hub atau Event Hub, lalu review dan publish
  tetap mengikuti approval yang sudah ada
- **Canox project handoff:** kartu tugas dari Canox masuk melalui inbox file lokal yang sama dan
  tetap menunggu review privat di `bot-settings`.
- **Status operasi natural:** owner atau editor Ops Hub dapat menulis "lihat status draft" untuk
  melihat jumlah draft dan event secara privat tanpa membuka isi, mengubah state, atau memicu publish
- **Catatan dan pengingat pribadi:** owner atau Administrator dapat memakai `/hengs ask` dengan
  bahasa biasa. Hengs memberi preview catatan sebelum menyimpan, menanyakan jam jika pengingat belum
  lengkap, lalu mengirim pengingat satu kali melalui DM tanpa menulis ke channel publik
- **Public Server Essentials:** owner cukup menjalankan `/setup start` lalu memilih satu channel
  dari menu Discord. Hengs Standard mengaktifkan gaya Santai, bahasa Otomatis, cakupan channel
  tersebut, dan Community Pack dalam satu langkah tanpa Server ID atau Channel ID manual
- **Community Control Center:** `/setup dashboard` membuka panel privat untuk melihat status,
  kesehatan konfigurasi, tren penggunaan, memperbaiki channel, preview kartu, membuka Insights,
  atau menonaktifkan Hengs melalui konfirmasi kedua
- **Control Center Settings:** menu privat menyediakan preset gaya dan bahasa, pemilih channel chat,
  pemilih channel Community Pack, mode semua channel, serta tombol mematikan Community Pack tanpa
  command tambahan atau ID manual
- **Owner Insights:** owner atau Administrator dapat membuka ringkasan penggunaan privat lewat
  `/setup insights`. Laporan menampilkan hari aktif, rata-rata, hari tersibuk, cakupan feedback,
  tingkat membantu, tren tujuh hari, kesehatan konfigurasi, dan saran tetap tanpa menyimpan isi
  chat atau identitas member
- **Community Pack publik:** owner dapat memakai `/setup welcome` untuk preview privat, lalu
  mengaktifkan kartu masuk dan keluar di channel saat ini tanpa mencari Server ID atau Channel ID
- **Mode fokus** — `/study on/off/status`, `/scrim on/off`
- **Utility** — `/announce`, `/fun` (quote · 8ball · roll · flip · meme)
- **Ops Hub** — `/ops draft` menyusun pengumuman dengan AI; editor allowlist dapat membuat dan merevisi draft, sedangkan owner memegang Publish Now, jadwal, pembatalan, dan Discard
- **Community Event Hub** — `/event draft` membuat event ber-approval dengan RSVP, kapasitas, reminder, cancel, dan auto-close
- **Restricted document translation** — `/translate` menerjemahkan PDF, DOCX, PPTX, HTML, atau TXT non-sensitif melalui DeepL, khusus owner/VIP
- **Private WhatsApp recovery alerts** - owner DM first, exact private `BOT_SETTINGS_CHANNEL_ID` fallback, with deduplication and bounded retry
- **Always Free deployment support** - bounded OCI acquisition, privacy-safe fixed diagnostics, immutable Linux releases, persistent state, systemd hardening, health inspection, and rollback; operator guide: [`docs/CLOUD-DEPLOY.md`](docs/CLOUD-DEPLOY.md)
- **Runtime health contract** — heartbeat lokal atomik untuk status connected, reconnecting, stale, failed, dan recovery tanpa data privat
- **Community Operations Dashboard** — `/ops overview` merangkum health, draft, event, antrean terjemahan, dan mode fokus secara privat
- **Incident Report Hub** — semua member dapat memakai `/report`; laporan opsional anonim masuk ke panel moderator privat dengan Claim, Resolve, Dismiss, Reopen, dan Purge
- **Moderation Queue** - `/reports` memberi owner/moderator antrean privat metadata-only dan panduan tindakan yang jelas; owner dapat membuka contoh sintetis saat antrean kosong
- **Deterministic Anti-Raid** - `/mod` memantau atau menangani pola raid berkeyakinan tinggi tanpa klasifikasi AI; detail operator ada di [`docs/ANTI-RAID.md`](docs/ANTI-RAID.md)
- **Setup komunitas** - `/admin setup`: pilih paket dan tema, lihat preview gambar sidebar, baru channel dibuat; yang sudah ada dipakai lagi
- **Reaction roles** — `/admin rolereact` (persist ke `data/`)
- **Layered welcome / leave cards:** background aurora hasil ImageGen dipadukan dengan glass layer,
  avatar glow, member count, umur akun, tanggal join/keluar, dan durasi member berpresisi menit
  melalui `@napi-rs/canvas`
- **Auto-assign role** Member pas join + **stats channel** auto-update (jumlah member dll)
- **Admin tools** — `/admin ids`, `/admin webhook`, `/admin lockdown`

### Sertifikat di kartu apresiasi

1. Di `bot-commands`, ketik `@Hengs Bot mau upload achievement` atau gunakan `/hengs ask` untuk respons privat. Jika server hanya memiliki `tanya-hengs`, gunakan channel itu.
2. Klik **Ajukan prestasi**. Kolom pertama **Sertifikat (opsional)** menerima satu PNG atau JPG hingga 8 MiB, 8 juta piksel, dan 8192 piksel per sisi. Hapus data pribadi dahulu. Lampirkan lewat formulir agar gambar tidak muncul di chat umum.
3. Di kolom nama, tulis nama tim atau pemain di baris pertama. Tambahkan roster opsional di bawahnya, maksimal delapan pemain, satu per baris. Nickname boleh ditulis seperti `Raka (Sky)`. Isi hasil, lalu turnamen dan tanggal jika ada. Hindari mention dan tautan.
4. Di pratinjau privat, pilih **Tag pemain** jika ada roster. Hanya pengaju yang bisa memilih akun pada pengajuan baru. Pasangkan akun per baris, misalnya `Raka (Sky) | @raka`. Lewati nama yang tidak ingin ditag. Pemain 6 sampai 8 punya tombol tersendiri. Mengganti tag tidak memperpanjang waktu. Pemain baru mendapat notifikasi saat kartu terbit.
5. Undangan dan pratinjau masing-masing berlaku **10 menit**. Setelah waktu habis, Hengs mengganti tombol dengan petunjuk mulai ulang. **Batal** menghentikan pengajuan. **Ubah** membuka kembali teks dan kamu perlu memilih ulang gambar serta tag. Discord menerima berkas saat formulir dikirim. Hengs baru mengambil dan meneruskannya ke ruang privat setelah **Kirim ke owner**.
6. Klik **Cek status** pada tanda terima atau minta formulir lagi dan klik tombol yang sama. Hasil hanya terlihat oleh pengaju. Satu pengajuan aktif per orang. Jika owner menolak, Hengs mencoba mengirim alasannya satu kali lewat DM. Jika DM tertutup, alasannya tetap bisa dibaca lewat **Cek status** selama draf tersimpan. Setelah ditolak atau **24 jam** tanpa keputusan, kamu bisa mengajukan ulang.
7. Hanya owner yang meninjau di `achievement-review`. Pilih **Tolak dan beri alasan** jika perlu perbaikan. Owner bisa mengganti atau melepas sertifikat. Untuk menerbitkan, pilih **Hengs Hall of Fame** bagi tim Hengs atau **Member Achievements** bagi anggota lain. Tombol pengumuman dan jadwal tetap menuju channel pengumuman. Kartu yang sudah dijadwalkan atau sedang terbit tidak ikut kedaluwarsa.

Gambar tidak diedit atau dibaca oleh AI. Hengs tidak menganggap unggahan sebagai bukti yang sudah diverifikasi.
Ruang review harus privat. Mengedit detail kartu menghapus kaitan sertifikat, jadi pasang lagi setelah cocok.
Mengganti atau melepas lampiran tidak menghapus pesan gambar lama di ruang review. Retensinya mengikuti
pengelolaan channel. Simpan file asli sendiri. Backup VM menyimpan referensi draft, bukan gambar di Discord.
Jika pesan gambar di Discord terhapus atau isinya berbeda, publikasi berhenti sampai lampiran diperbaiki.

## 🛠️ Stack

  once per 6 hours per failure.
|---|---|
| Runtime | Node.js |
| Library | discord.js v14 |
| Grafis | @napi-rs/canvas (welcome card) |
| Voice | @discordjs/voice + tweetnacl |
| AI | Groq / OpenRouter (via openai SDK) |
| Dokumen | DeepL Document Translation API |

## 🚀 Setup

```bash
# 1. Install dependencies
npm install

# 2. Siapkan konfigurasi
cp .env.example .env
#    -> isi DISCORD_TOKEN, CLIENT_ID, GUILD_ID, channel IDs, API key

# 3. Daftarkan slash commands (sekali, atau tiap nambah command baru)
npm run deploy

# 4. Jalankan
npm start
```

Panduan lengkap dapetin token & channel ID ada di **`docs/SETUP.md`**.

### Auto-start tersembunyi (Windows, opsional)

```bash
install-autostart.bat   # pasang sekali -> bot nyala sendiri tiap login
start-hidden.vbs        # nyalain manual sekarang (tanpa window)
stop-bot.bat            # hentikan bot
```

### Cloud deployment (live)

Dukungan deployment Always Free untuk Ubuntu tersedia bagi A1 Flex dan E2 Micro. A1 memakai
sizing fleksibel, sedangkan E2 adalah fixed shape dan memiliki config/state terpisah agar histori
acquisition tidak bercampur. OCI CLI tidak melakukan retry internal `LaunchInstance`; error
provider dipetakan ke kode tetap tanpa menyimpan output mentah. Public Self-Service v1.28.0 menyediakan
dua command global `/setup` dan `/hengs` yang sudah didaftarkan ke Discord production. Satu E2 Micro Always Free berhasil
dibuat pada 14 Agustus 2026 dan berstatus `RUNNING`. Bootstrap Ubuntu sudah lulus dengan Node 22,
UFW, Tailscale, user layanan, dan unit systemd. Release immutable v1.60.0 kini menjadi
production `current`, lulus tes Node22 dan dua heartbeat sehat setelah restart terkontrol.
v1.58.0 tetap tersedia untuk rollback. News home guild aktif setiap 08:00 WIB setelah persetujuan,
maksimal dua berita teknologi/AI + satu komik. Revisi tanpa kiriman tambahan dan state sudah
diverifikasi, tetapi kiriman harian pertama belum teramati. Preview campuran terakhir memakai
fallback cuplikan sumber; kualitas ringkasan Indonesia masih perlu ditinjau.
Secret serta state persisten awalnya
dipindahkan lewat jalur privat Tailscale dengan verifikasi checksum, manifest, ownership, dan mode.
Service systemd sekarang active/enabled sebagai satu-satunya token consumer; bot Discord lokal
berhenti sebagai jalur rollback. Initial start, restart service, dan reboot VM masing-masing lulus
dua heartbeat `CONNECTED` yang segar. Deployment v1.28.0 mempertahankan konfigurasi Anti-Raid
yang sudah tersimpan tanpa melakukan perubahan mode. Community Pack tetap opt-in dan belum
diaktifkan pada server publik mana pun oleh deployment. Ikuti
[panduan cloud](docs/CLOUD-DEPLOY.md) dan jangan menyalakan consumer lokal sebelum cloud dibuktikan
berhenti.

Checkpoint v1.26.0 sampai v1.28.0 sudah digabung ke cloud. Registrasi command berjalan satu kali
setelah health service lulus, dan audit memastikan `/setup dashboard` tersedia bersama dua command
global serta 12 command home. Discord cloud tetap menjadi satu-satunya consumer; kedua bot lokal
berhenti dan Hengs WA cloud tetap aktif tanpa restart atau perubahan auth.

## 💬 Commands

| Command | Fungsi |
|---|---|
| `@Hengs <pesan>` | Ngobrol sama AI atau tulis prompt natural untuk rancangan komunitas |
| `/hengs ask` · `/hengs reset` · `/hengs help` · `/hengs privacy` · `/hengs invite` | Tanya Hengs, kelola ingatanmu, pahami privasi, buka panduan, atau undang Hengs ke server lain |
| `/setup start` · `/setup dashboard` · `/setup status` · `/setup style` · `/setup language` · `/setup channel` · `/setup welcome` · `/setup insights` · `/setup disable` | Jalankan setup terpandu, buka pusat kontrol privat, kelola Community Pack, dan lihat tren serta kesehatan konfigurasi |
| `/study on/off/status` · `/scrim on/off` | Mode fokus |
| `/announce` · `/fun ...` | Pengumuman & hiburan |
| `/ops draft` · `/ops status` · `/ops history` · `/ops overview` | Draft pengumuman, approval owner, audit, dan ringkasan operasi privat |
| `/event draft` · `/event status` | Event komunitas dengan approval owner, RSVP, kapasitas, reminder, dan auto-close |
| `/translate file to non_sensitive:true` | Terjemahkan dokumen non-sensitif; bahasa sumber dideteksi otomatis |
| `/report category details [member] [message_link] [evidence] [anonymous]` | Kirim laporan insiden privat kepada owner/moderator |
| `/reports` | Buka antrean laporan aktif privat untuk owner/moderator |
| `/mod status` · `/mod incidents` · `/mod preview` · `/mod allow ...` | Lihat status/insiden, buka pratinjau owner-only, atau kelola pengecualian Anti-Raid |
| `/admin setup` | Setup komunitas: paket, tema, preview gambar, lalu bikin |
| `/admin rolereact` | Pasang reaction roles |
| `/admin ids` | Scan channel ID buat .env |

## 📁 Struktur

```
discord-bot/
├── src/
│   ├── index.js            # entry point, event handler
│   ├── agent.js            # logika AI chat
│   ├── state.js            # state mode
│   ├── deploy-commands.js  # daftarin slash commands ke Discord
│   ├── commands/           # slash commands, termasuk ops & translate
│   ├── ops/                # draft store, owner approval, inbox Canox
│   ├── events/             # event approval, RSVP, reminder, recovery
│   ├── translation/        # DeepL client, validasi, antrean, cleanup
│   ├── runtime/            # health lokal dan konsumer recovery alert WhatsApp
│   ├── reports/            # intake privat, state machine, bukti, panel, recovery
│   ├── moderation/         # policy deterministic Anti-Raid, tracker, enforcement, state privat
│   └── utils/
│       ├── welcome-card.js # render welcome/leave card (canvas)
│       └── role-store.js   # persistensi reaction roles
├── docs/                   # SETUP.md, dll
├── test/                   # test race/idempotensi Ops Hub
├── .env.example            # template konfigurasi
└── package.json
```

## ⚠️ Catatan

### Ops Hub: Canox → Discord dengan approval owner

Canox tidak boleh mem-posting ke channel publik secara langsung. Untuk menyusun pengumuman, ia dapat menulis draft ke `data/canox-ops-inbox.json`:

```json
{
  "drafts": [
    {
      "id": "event-unik-001",
      "title": "Turnamen komunitas Sabtu ini",
      "body": "Daftar sebelum Jumat, 20.00 WIB.",
      "context": "Sumber dan detail pencarian Canox"
    }
  ]
}
```

Hengs hanya menaruhnya sebagai draft di `🎛️・bot-settings`. Owner dan role dalam `OPS_EDITOR_ROLE_IDS` dapat mengubah manual lewat **Edit** atau meminta AI **Perpendek** dan **Regenerate**. Hanya owner yang dapat memilih **Publish Now**, **Jadwalkan**, **Batalkan Jadwal**, atau **Discard**. Jadwal menerima `HH:mm` atau `YYYY-MM-DD HH:mm` dalam WIB dan tetap tersimpan setelah bot restart. Isi `OWNER_ID`, `BOT_SETTINGS_CHANNEL_ID`, dan `ANNOUNCE_CHANNEL_ID` di `.env`; biarkan `OPS_EDITOR_ROLE_IDS` kosong sampai role moderator siap. Jika ID ruang review belum diisi, fallback hanya menerima nama channel persis `🎛️・bot-settings` atau `bot-settings`—tidak pernah channel bot umum.

Setiap draft Canox wajib punya `id` unik. Canox harus menulis JSON ke file sementara terlebih dahulu, lalu melakukan rename atomik menjadi `canox-ops-inbox.json`; ini mencegah Hengs membaca file yang baru ditulis setengah. Ops Hub menyimpan status lokal di `data/ops-state.json`, menolak external ID yang sama, serta memakai lock terpisah untuk revisi dan publish. Selama AI merevisi, semua tombol dinonaktifkan; kegagalan atau restart mengembalikan draft asli ke status pending. Worker jadwal mengklaim satu draft sebelum mengirim, lalu mencoba ulang setelah 1 menit dan 5 menit bila pengiriman gagal. Setelah tiga kegagalan, draft kembali ke pending untuk direview owner. Maksimal 20 versi draft dan 500 tindakan audit disimpan lokal. `/ops history` hanya menampilkan tindakan, ID draft, pelaku, dan waktu—tidak menyalin isi draft.

Untuk verifikasi lokal tanpa mendaftarkan command ke Discord:

```bash
npm test
npm run verify:server
```

`verify:server` hanya membaca Discord API. Pemeriksaan ini tidak mengirim pesan,
mengubah role, atau mendaftarkan slash command; hasilnya mencakup channel operasional,
permission bot, role hierarchy, owner, dan keberadaan pesan reaction-role.

### Runtime health

Saat proses berjalan, Hengs menulis `data/runtime-health.json` setiap 30 detik dengan
atomic rename. Snapshot berisi versi, uptime, heartbeat, status koneksi Discord, dan
kode masalah terbatas. Token, ID Discord, nama server, pesan, draft, dokumen, path,
serta error mentah tidak disimpan.

Single-instance lock juga memiliki heartbeat 30 detik. Lock yang tidak diperbarui lebih
dari lima menit dapat dipulihkan, sehingga PID Windows yang sudah hilang tetapi salah
terbaca `EPERM` tidak membuat launcher terjebak restart selamanya.

Consumer lokal wajib memeriksa freshness: Hengs hanya boleh dianggap online ketika
status `CONNECTED` dan heartbeat belum melewati 90 detik. Schema lengkap dan aturan
stale ada di [`docs/RUNTIME-HEALTH.md`](docs/RUNTIME-HEALTH.md). Lokasi dapat diubah
melalui `HENGS_RUNTIME_HEALTH_FILE`, tetapi jangan diarahkan ke folder publik.

### Community Operations Dashboard

Gunakan `/ops overview` untuk melihat satu ringkasan privat tentang runtime Hengs,
pekerjaan Ops Hub, Event Hub, antrean penerjemah, dan mode fokus. Command ini hanya
dapat dipakai owner atau role dalam `OPS_EDITOR_ROLE_IDS`, memakai respons ephemeral,
dan tidak menjalankan tindakan otomatis.

Dashboard hanya membaca angka agregat dan status allowlist. Isi draft, judul event,
daftar RSVP, nama/ID anggota, nama file, topik fokus, dokumen, token, serta error mentah
tidak dimasukkan ke embed. Jika satu state store rusak atau tidak dapat dibaca, bagian
tersebut ditandai tidak tersedia sementara bagian lain tetap tampil. Kontrak lengkap
ada di [`docs/COMMUNITY-OPERATIONS.md`](docs/COMMUNITY-OPERATIONS.md).

Token Discord = **rahasia**. Kalau pernah ke-share di mana pun (chat, screenshot, commit), langsung **Reset Token** di Developer Portal. File `.env` & folder `data/` otomatis di-ignore Git.

### Community Event Hub

Gunakan `/event draft` untuk menyiapkan event di ruang privat `bot-settings`. Waktu
menerima `HH:mm` atau `YYYY-MM-DD HH:mm` dalam WIB. Owner harus menekan **Publish
Event** sebelum event muncul di announcements. Owner dan role `OPS_EDITOR_ROLE_IDS`
dapat merevisi draft langsung dari panel lewat **Edit Detail** serta **Kapasitas &
Sumber**, tetapi hanya owner yang dapat Publish, Discard, atau Cancel. Setiap modal
membawa nomor revisi sehingga form lama tidak dapat menimpa perubahan yang lebih baru.
Draft yang jadwalnya sudah lewat ditolak saat Publish dan harus diperbarui ke waktu
yang masih akan datang.

Setelah tayang, anggota dapat memilih **Hadir**, **Mungkin**, atau **Batal RSVP**.
Satu anggota hanya memiliki satu pilihan aktif dan kapasitas hanya menghitung pilihan
Hadir. Event mengirim reminder tanpa mention pada jendela 24 jam dan 1 jam, lalu
menutup RSVP otomatis saat waktu mulai. Owner dapat membatalkan event dari panel
privat. State disimpan di `data/events-state.json`; detail teknis dan recovery ada di
`docs/EVENT-HUB.md`.

Canox juga dapat memasukkan event hasil percakapan/riset melalui inbox terpisah
`data/canox-event-inbox.json`. Inbox ini hanya membuat panel privat dan tidak memiliki
aksi Publish. Payload wajib ditulis memakai temporary file lalu atomic rename:

```json
{
  "events": [{
    "id": "event-request-unik-001",
    "title": "AI Community Meetup",
    "description": "Diskusi AI terapan untuk komunitas.",
    "start_at": "2026-08-02T19:00:00+07:00",
    "location": "General Voice",
    "capacity": 30,
    "source_url": "https://example.com/events/ai-meetup"
  }]
}
```

ID harus unik; waktu wajib masih di masa depan dan memiliki zona waktu. Kapasitas
opsional dibatasi 2-500, sedangkan referensi opsional hanya menerima HTTP(S) tanpa
credential. Seluruh payload gagal bila satu entry tidak valid. File processing yang
tertinggal akibat crash dipulihkan saat startup dan external ID mencegah panel ganda.

### Restricted document translation

Gunakan:

```text
/translate file:<attachment> to:<bahasa> non_sensitive:true
```

DeepL mendeteksi bahasa sumber otomatis. Bahasa tujuan dipilih lewat autocomplete; `Indonesian (ID)` menerjemahkan semua bahasa sumber yang didukung akun DeepL ke bahasa Indonesia. Bahasa di luar daftar dukungan DeepL tetap tidak dapat diproses.

Fitur ini memakai runtime allowlist `TRANSLATE_ALLOWED_USER_IDS`; `OWNER_ID` selalu otomatis diizinkan. Semua respons dan hasil bersifat ephemeral. File hanya berada di folder temp selama proses, tidak dicatat ke log, dan dihapus setelah hasil selesai di-upload.

Karena key saat ini DeepL API Free, command hanya untuk dokumen **non-sensitif**. Jangan unggah data pribadi, kontrak, keuangan, credential, medis, atau rahasia kerja. DOCX/PPTX/PDF juga memakai minimum kuota 50.000 karakter per file. Detail validasi ada di `docs/DEEPL-DOCUMENT-VALIDATION.md`.

### Incident Report Hub

Semua member server dapat memakai `/report`. Hasil command selalu ephemeral dan panel
review hanya dikirim ke `MOD_LOG_CHANNEL_ID`; tidak ada fallback berdasarkan nama
channel. Sebelum fitur dipakai, pastikan `@everyone` tidak memiliki **View Channel**,
bot memiliki View Channel, Send Messages, Embed Links, Attach Files, dan Read Message
History, lalu isi `REPORT_MODERATOR_ROLE_IDS` bila reviewer selain owner diperlukan.
Role ini sengaja terpisah dari `OPS_EDITOR_ROLE_IDS`.

Pilihan `anonymous:true` menyembunyikan identitas pelapor dari panel bersama dan
moderator. `OWNER_ID` tetap dapat memakai **Reveal Reporter** secara ephemeral; tindakan
reveal dicatat tanpa menyalin identitas ke audit. Administrator Discord tetap merupakan
pihak tepercaya karena permission Administrator dapat melewati overwrite channel.

Bukti dibatasi ke PNG/JPEG/WEBP/GIF, MP4/WEBM, PDF, atau TXT, maksimum 8 MiB atau batas
lebih kecil dari konfigurasi/Discord. File divalidasi sebelum diunggah ulang ke panel
privat dan file sementara lokal selalu dibersihkan. Laporan selesai disimpan selama
`REPORT_RETENTION_DAYS` (default 30 hari), lalu panel dan state dihapus dengan recovery
jika Discord sementara gagal. Hengs tidak mengirim DM, pengumuman publik, atau hukuman
otomatis; keputusan tetap pada manusia. Kontrak operator lengkap ada di
[`docs/REPORT-HUB.md`](docs/REPORT-HUB.md).

### Private WhatsApp recovery alerts

Hengs Discord membaca antrean lokal atomik dari Hengs WhatsApp. Alert dikirim ke DM
`OWNER_ID` terlebih dahulu; bila DM gagal, fallback hanya boleh ke channel persis
`BOT_SETTINGS_CHANNEL_ID` di `DISCORD_GUILD_ID`. Bot tidak mencari channel berdasarkan
nama dan tidak pernah jatuh ke channel publik.

Event yang didukung hanya `QR_REQUIRED`, `AUTH_FAILED`, `RECOVERY_RESTART`, dan
`CONNECTED`. Konsumer menggabungkan event yang terselesaikan saat Discord offline,
menahan duplikat, memakai retry terbatas, dan hanya mengirim notifikasi pulih setelah
masalah sebelumnya benar-benar terkirim. Gambar QR, isi chat, nomor kontak, token, path,
dan raw error tidak pernah masuk antrean atau pesan Discord. Lokasi default bersama adalah
`HenryLabs/Hengs/.runtime/wa-recovery-alerts`; `HENGS_ALERT_BRIDGE_DIR` hanya untuk
override lokal lanjutan.

### Deterministic Anti-Raid

Anti-Raid bukan pengganti `/report`. Report Hub tetap jalur review manusia untuk
harassment, percakapan ambigu, dan laporan komunitas; tidak ada hukuman otomatis dari
laporan. Anti-Raid hanya bereaksi pada aturan deterministik berkeyakinan tinggi untuk
domain yang diblokir, pengulangan lintas channel, atau banjir attachment. Ia tidak
mengirim isi pesan, attachment, atau URL ke AI, layanan reputasi URL, Canox, maupun
Hengs WhatsApp.

Sebelum mode `active` dipakai, isi `OWNER_ID`, `MOD_LOG_CHANNEL_ID`, dan bila perlu
`MODERATION_ROLE_IDS` / `ANTI_RAID_BLOCKED_DOMAINS`. `mod-logs` harus privat dari
`@everyone`; bot memerlukan View Channel, Send Messages, Embed Links, Read Message
History, Ban Members, dan Manage Messages. Bila salah satu prasyarat keamanan gagal,
Hengs berubah menjadi monitor-only dan tidak melakukan penghapusan atau ban.

`/mod status` menampilkan Mode tersimpan dan Mode efektif, label prasyarat aman,
snapshot tracker (guild/member/observasi), serta hitungan final insiden. `/mod incidents`
menampilkan hingga 10 insiden per halaman dengan usia, member ID non-mention,
trigger/status, jumlah pesan/kanal yang dibatasi, dan link panel hanya bila ID valid.
Tombol Sebelumnya, Segarkan, dan Berikutnya memeriksa ulang izin serta menjepit halaman
yang sudah kedaluwarsa. Owner mengatur pengecualian melalui `/mod allow`; aksi `list`
menampilkan maksimal 10 nilai aman. Moderator yang didaftarkan hanya dapat melihat
status dan insiden. Panduan ambang, privasi, recovery, dan acceptance live tersedia di
[`docs/ANTI-RAID.md`](docs/ANTI-RAID.md).

### Private moderation queue

Gunakan `/reports` untuk melihat laporan berstatus open atau claimed. Command ini hanya
dapat dipakai `OWNER_ID` dan role dalam `REPORT_MODERATOR_ROLE_IDS`; izin diperiksa
lagi pada setiap Cek Lagi, Sebelumnya, dan Berikutnya. Saat antrean kosong, copy menjelaskan
bahwa belum ada laporan dan apa yang perlu dilakukan berikutnya. Hanya owner yang melihat
**Lihat Contoh**. Preview tersebut memakai data sintetis tetap, tetap ephemeral, tidak
membaca atau menulis state laporan, tidak mengirim panel ke mod-log, dan tidak menyediakan
tombol tindakan moderator.

Antrean menampilkan maksimum 10 laporan per halaman, diurutkan dari yang paling lama.
Priority hanya menjadi tie-break untuk waktu yang sama: Mendesak, Penting, lalu Normal.
Default category adalah Penting untuk harassment, spam/scam, dan inappropriate; category
lain dimulai dari Normal. Reviewer dapat mengganti priority lewat panel dengan revision
compare-and-set sehingga klik lama atau dua moderator bersamaan tidak menimpa state baru.

Queue hanya memuat Report ID, status, priority, category, usia relatif, claimant, dan
tautan panel yang tervalidasi. Detail laporan, pelapor, target, link pesan, bukti, final
note, dan audit tidak masuk queue. Semua respons bersifat ephemeral, pagination dibatasi,
dan mention parsing dimatikan.

Anti-Raid adalah boundary terpisah v1.13.0 yang sudah tersedia secara lokal. Ia tidak mengubah alur Report Hub: laporan tetap human review, sedangkan enforcement Anti-Raid hanya mengikuti trigger deterministik dan prasyarat fail-closed.

---

Dibuat oleh **Henry** · untuk server komunitas Henzzz.
