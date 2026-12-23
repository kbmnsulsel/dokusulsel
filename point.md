# Catatan Diskusi: WebApp Dokumen (dokusulsel)

Terakhir diperbarui: 23 Desember 2026

## Status
MODE PERENCANAAN. Rancangan v1 sudah diajukan, menunggu persetujuan (SETUJU). PRD belum dibuat.

## Permintaan pengguna
- WebApp simpel dan elegan.
- Fungsi: upload dokumen, pencarian, download.
- Yang penting fungsional dan mudah digunakan.

## Rancangan v1 (usulan, belum disetujui)
- Teknologi: Google Apps Script, Google Sheets (data), Google Drive (berkas), HTML/CSS/JS.
- Akses: portal privat, wajib login, tanpa halaman publik.
- Role:
  - Admin: semua fitur, kelola semua dokumen, kategori, dan pengguna.
  - Staf: upload, cari, download semua dokumen; edit/hapus hanya unggahan sendiri.
- Menu: Dokumen (cari, filter, download, tombol Upload), Pengaturan (khusus Admin: Kategori, Pengguna).
- Sheet DOKUMEN: Dokumen_ID, Judul, Kategori_ID, Tanggal_Dokumen, Keterangan, Nama_File, File_ID, Tipe_File, Ukuran_KB, Diunggah_Oleh, Tanggal_Upload, Status.
- Sheet KATEGORI: Kategori_ID, Nama_Kategori, Status.
- Sheet USERS: User_ID, Username, Password (hash), Nama_Lengkap, Role, Status.
- Aturan utama:
  - Format PDF, Word, Excel, PowerPoint, JPG, PNG; maksimal 20 MB per file.
  - Judul, kategori, dan file wajib diisi.
  - Folder Drive privat; download lewat aplikasi setelah login dicek.
  - Hapus = Status nonaktif dan file ke Sampah Drive.
  - Kategori yang masih dipakai tidak bisa dihapus, hanya dinonaktifkan.
  - Pencarian pada judul, keterangan, dan nama file; bukan isi dokumen.

## Pertanyaan terbuka
1. Apakah semua orang wajib login, atau pencarian dan download dibuka untuk publik?
2. Opsi tambahan: pratinjau dokumen, upload beberapa file sekaligus.

## Langkah berikutnya
Setelah SETUJU: buat dokumen PRD (tanpa diagram), lalu Flow Diagram Mermaid di chat.
