# Catatan Diskusi: WebApp Dokumen (dokusulsel)

Terakhir diperbarui: 23 Desember 2026

## Status
MODE PERENCANAAN. Rancangan v2 sudah diajukan, menunggu persetujuan (SETUJU). PRD belum dibuat.

## Permintaan pengguna
- WebApp simpel dan elegan.
- Fungsi: upload dokumen, pencarian, download.
- Yang penting fungsional dan mudah digunakan.
- Dokumen yang diupload hanya Surat Keputusan (SK) dan dokumen internal kantor.
- KEPUTUSAN: bukan akses publik, semua pengguna wajib login.

## Rancangan v2 (usulan, belum disetujui)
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

## Pertanyaan terbuka
1. Apakah semua Staf boleh melihat semua dokumen (usulan saat ini), atau ada dokumen yang hanya untuk Admin?
2. Opsi tambahan: pratinjau dokumen, upload beberapa file sekaligus.

## Langkah berikutnya
Setelah SETUJU: buat dokumen PRD (tanpa diagram), lalu Flow Diagram Mermaid di chat.
