# Catatan Diskusi: WebApp Dokumen (dokusulsel)

Terakhir diperbarui: 23 Desember 2026

## Status
PRD disetujui dan aplikasi versi 1 SELESAI DIBUAT di folder app/. Belum dipasang di akun Google kantor.

## Permintaan pengguna
- WebApp simpel dan elegan.
- Fungsi: upload dokumen, pencarian, download.
- Yang penting fungsional dan mudah digunakan.
- Dokumen yang diupload hanya Surat Keputusan (SK) dan dokumen internal kantor.
- KEPUTUSAN: bukan akses publik, semua pengguna wajib login.

## Rancangan v2 (disetujui)
- Teknologi: Google Apps Script, Google Sheets (data), Google Drive (berkas), HTML/CSS/JS.
- Akses: portal privat, wajib login, tanpa halaman publik.
- Role:
  - Admin: semua fitur, kelola semua dokumen, kategori, dan pengguna.
  - Staf: upload, cari, download semua dokumen; edit/hapus hanya unggahan sendiri.
- Menu: Dokumen (cari, filter, download, tombol Upload), Pengaturan (khusus Admin: Kategori, Pengguna).
- Sheet DOKUMEN: Dokumen_ID, Nomor_Dokumen, Judul, Kategori_ID, Tanggal_Dokumen, Keterangan, Nama_File, File_ID, Tipe_File, Ukuran_KB, Diunggah_Oleh, Tanggal_Upload, Status.
- Sheet KATEGORI: Kategori_ID, Nama_Kategori, Wajib_Nomor, Status.
- Sheet USERS: User_ID, Username, Password (hash), Nama_Lengkap, Role, Status.
- Aturan utama:
  - Format PDF, Word, Excel, PowerPoint, JPG, PNG; maksimal 20 MB per file.
  - Judul, kategori, dan file wajib diisi. Nomor wajib untuk kategori SK, opsional untuk lainnya.
  - Nomor SK tidak boleh duplikat.
  - Kategori awal: Surat Keputusan (SK), Dokumen Internal. Admin bisa menambah.
  - Folder Drive privat; download lewat aplikasi setelah login dicek.
  - Hapus = Status nonaktif dan file ke Sampah Drive.
  - Kategori yang masih dipakai tidak bisa dihapus, hanya dinonaktifkan.
  - Pencarian pada nomor, judul, keterangan, dan nama file; bukan isi dokumen.

## Keputusan
- Semua Staf boleh melihat dan mengunduh semua dokumen; tidak ada penanda dokumen rahasia.
- Pratinjau dokumen dan upload beberapa file sekaligus tidak masuk versi ini.

## Rincian yang ditambahkan saat menulis PRD (bisa dikoreksi)
- Ganti file = hapus lalu unggah ulang; tombol Ubah hanya untuk data dokumen.
- Admin aktif terakhir tidak bisa dinonaktifkan; pengguna tidak dihapus, hanya dinonaktifkan.
- Reset password dilakukan oleh Admin.
- Filter tahun memakai Tanggal_Dokumen, atau Tanggal_Upload jika kosong.

## Aplikasi versi 1
- File: app/Kode.gs, app/Index.html, app/Stylesheet.html, app/JavaScript.html. Panduan pasang: PANDUAN.md.
- Tanpa dashboard, grafik, dan mode gelap, sesuai permintaan aplikasi simpel.
- Kunci rahasia dibuat otomatis dan disimpan di Script Properties, password disimpan sebagai hash.
- Sesi login 12 jam; 5 kali salah password = terkunci 15 menit. Ganti password atau nonaktif = sesi langsung putus.
- Larangan nomor sama berlaku per kategori yang bertanda "nomor wajib".
- Pengujian: uji server dan uji tampilan lulus memakai tiruan layanan Google. Belum diuji di Apps Script sungguhan.

## Langkah berikutnya
1. Pengguna memasang aplikasi mengikuti PANDUAN.md.
2. Uji di Apps Script asli: upload, cari, download, termasuk satu file besar mendekati 20 MB.
3. Laporkan error atau permintaan perubahan.

## Desain Stitch
- Pengguna memberi gambar referensi: latar lavender lembut, gradasi pink ke ungu, panel kaca, pencarian di tengah.
- Prompt Stitch 9 halaman disimpan di STITCH_PROMPT.md, memakai arah gambar itu.
- Aplikasi di app/ masih bertema hijau. Belum diubah; menunggu hasil Stitch atau permintaan pengguna.

