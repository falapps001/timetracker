// Isi menu Help di Settings. Nama tombol ditulis sama persis dengan yang ada di layar.
export const HOW=[
  ['Persiapan, sekali saja',[
    'Tahan ubin aktivitas, lalu pilih label: <b>Productive</b>, <b>Neutral</b>, atau <b>Wasted</b>.',
    'Pasang target untuk 3–5 aktivitas penting saja. Minimum untuk yang mau ditambah, maksimum untuk yang mau dikurangi.',
    'Mulai dari angka yang realistis. Kalau biasanya 10 jam seminggu, coba 8 dulu.']],
  ['Setiap hari',[
    'Pagi: lihat <b>To do today</b> dan <b>Left today</b>, lalu tentukan jamnya.',
    'Setiap ganti kegiatan: ketuk ubin kegiatan baru. Yang lama berhenti sendiri.',
    'Sebelum hiburan: pilih batas <b>Session</b>, misalnya 15 menit.',
    'Batas mingguan habis: pilih saran di <b>Do this instead</b>. Kalau tetap mulai, isi alasannya dengan jujur.',
    'Malam: buka <b>History</b> dan isi waktu yang kosong.']],
  ['Setiap Senin, sekitar 5 menit',[
    'Buka <b>Report</b>, <b>Week</b>, mundur satu minggu, lalu ketuk <b>Week in review</b>.',
    'Ketuk <b>Wasted</b> untuk melihat hari dan jam yang perlu dijaga.',
    'Ketuk <b>Productive</b> untuk melihat jam terbaik. Taruh pekerjaan tersulit di jam itu.',
    'Pilih satu perubahan saja untuk minggu ini.']],
  ['Setiap bulan',[
    'Target sering tercapai: naikkan sedikit.',
    'Target gagal 3 minggu berturut-turut: turunkan.',
    'Simpan <b>Backup (JSON)</b> di Google Drive.']],
  ['Yang perlu dihindari',[
    'Mengejar catatan sempurna. Selisih 5–10 menit tidak masalah.',
    'Memasang target untuk semua aktivitas.',
    'Memberi label Wasted untuk istirahat. Tidur dan makan cukup Neutral.']]];
export const FEAT=[
  ['Timer',[
    ['Ubin aktivitas','Ketuk untuk mulai, ketuk lagi untuk berhenti. Hanya satu yang berjalan. Catatan di bawah 1 menit dibuang.'],
    ['Tahan ubin','Mengubah nama, ikon, warna, target, batas sesi, dan label. Di sini juga tempat memindah atau mengarsipkan.'],
    ['Garis di ubin','Kemajuan target minggu ini. Hijau: tercapai. Oranye: batas akan habis sebelum minggu selesai. Merah: sudah lewat.'],
    ['6d di pojok ubin','Terakhir dicatat 6 hari lalu, lebih lama dari biasanya. Hilang setelah dicatat lagi. Aktivitas Wasted tidak diberi tanda ini.'],
    ['Left today','Sisa jatah hari ini untuk aktivitas yang punya maksimum. Sisa minggu ini dibagi rata ke sisa hari.'],
    ['To do today','Yang masih perlu dikerjakan hari ini supaya minimum mingguan tercapai. Hilang kalau jatah hari ini selesai.'],
    ['Session','Batas waktu untuk sesi yang sedang berjalan. Ketuk + untuk angka sendiri. Timer tetap jalan setelah batasnya habis.'],
    ['Jeda 10 detik','Muncul sebelum aktivitas Wasted dimulai, supaya sempat berpikir ulang.'],
    ['Start anyway, because','Muncul kalau batas mingguan sudah habis. Alasannya dirangkum di Report.']]],
  ['History',[
    ['Daily dan Weekly','Catatan dalam bentuk jadwal. Ketuk blok untuk mengubah atau menghapus.'],
    ['Empty','Waktu yang belum dicatat. Ketuk untuk mengisinya.'],
    ['Cari','Mencari nama aktivitas atau catatan, bisa dibatasi tanggal. Total waktunya ikut tampil.'],
    ['Zoom','Memperbesar jadwal supaya catatan pendek terbaca. Cubit dengan dua jari, atau Ctrl + scroll di laptop, atau ketuk tombolnya.']]],
  ['Report',[
    ['Grafik','<b>Activity</b> memakai warna aktivitas. <b>Label</b> memakai Productive, Neutral, dan Wasted.'],
    ['Productive, Neutral, Wasted','Ketuk untuk melihat jam tersering, aktivitas teratas, serta hari tertinggi dan terendah.'],
    ['In review','Ringkasan satu periode dalam satu gambar yang bisa disimpan. <b>Hide names</b> menyembunyikan aktivitas pribadi.'],
    ['Weekly goals','Target yang tercapai, terlewati, dan kurang.'],
    ['All activities','Waktu tiap aktivitas dibanding periode sebelumnya. Hijau: membaik. Merah: memburuk.'],
    ['Day, Week, Month timeline','Jam berapa tiap aktivitas terjadi, dari 00 sampai 24. Week dan Month: satu baris per hari, ketuk nama aktivitas untuk menyorotnya, ketuk baris untuk membuka harinya. Day: satu baris per aktivitas.'],
    ['Untracked','Waktu yang tidak tercatat.'],
    ['Counted twice','Ada catatan yang berjalan bersamaan. Ketuk harinya untuk membetulkan.'],
    ['Started over the limit','Berapa kali Anda tetap mulai setelah batas habis, dan alasannya.'],
    ['Compare periods','Membandingkan rata-rata per hari dari dua rentang tanggal.']]],
  ['Detail aktivitas',[
    ['Cara membuka','Ketuk nama aktivitas di Report.'],
    ['Average first start, last end','Rata-rata jam sesi pertama dimulai dan sesi terakhir selesai. Untuk tidur: jam tidur dan jam bangun.'],
    ['Peak hours','Jam yang paling sering dipakai untuk aktivitas ini.'],
    ['Best dan Worst','Hari, minggu, bulan, atau tahun terbaik dan terburuk. Hanya periode yang ada catatannya.'],
    ['Last 8 weeks','Target tercapai atau tidak tiap minggu. 🔥 berarti berapa minggu berturut-turut tercapai.'],
    ['Sleep regularity','Seberapa teratur jam tidur. ±0:27 berarti rata-rata bergeser 27 menit.']]],
  ['Notifikasi dan widget (aplikasi Android)',[
    ["Today's plan",'Tiap pagi: apa yang perlu dikerjakan dan apa yang perlu dibatasi.'],
    ['Limit warnings','Saat batas mingguan hampir habis atau habis.'],
    ['Early pace warning','Kalau dengan kebiasaan 7 hari terakhir batasnya akan habis sebelum Minggu.'],
    ['Session alerts','Saat batas sesi habis. Di laptop: tekan Allow sekali di Settings, lalu biarkan tab ini terbuka di belakang. Kalau halamannya sedang dilihat: pesan di layar dan bunyi pendek.'],
    ['Weekly summary','Tiap Senin, hasil minggu lalu.'],
    ['Widget aktivitas','Memulai dan menghentikan timer dari layar utama HP, tanpa membuka aplikasi. Geser ke atas untuk aktivitas lain.'],
    ['Widget target','Perkembangan target mingguan dan jatah hari ini, selalu terlihat di layar utama HP. Geser ke atas untuk target lain.']]],
  ['Data',[
    ['Sync','Menyamakan data di semua perangkat dengan akun yang sama.'],
    ['Export CSV','Untuk dibuka di Excel atau Google Sheets.'],
    ['Backup dan Restore','Menyimpan semua data ke satu berkas, lalu memulihkannya bila perlu.'],
    ['Archived activities','Aktivitas yang disembunyikan. Catatannya tetap ada dan bisa dikembalikan.']]]];
