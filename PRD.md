# PRD Arsip SK dan Dokumen Internal

## Deskripsi Aplikasi

WebApp sederhana untuk menyimpan, mencari, dan mengunduh Surat Keputusan (SK) serta dokumen internal kantor. Aplikasi bersifat tertutup: semua pengguna wajib login.

Teknologi: Google Apps Script (backend), Google Sheets (database), Google Drive (penyimpanan berkas), serta HTML, CSS, dan JavaScript (tampilan). Tampilan bersih, elegan, dan nyaman dipakai di komputer maupun HP.

## Role Akses

| Hak akses | Admin | Staf |
|---|---|---|
| Mencari dan mengunduh semua dokumen | Ya | Ya |
| Mengunggah dokumen | Ya | Ya |
| Mengubah dan menghapus dokumen | Semua dokumen | Hanya unggahan sendiri |
| Mengelola kategori | Ya | Tidak |
| Mengelola pengguna | Ya | Tidak |

## Menu & Fitur Utama

### Login
- Masuk dengan username dan password
- Setelah berhasil, langsung menuju menu Dokumen
- Tombol Keluar di setiap halaman

### Dokumen (Admin dan Staf)
- Kotak pencarian besar di bagian atas
- Filter kategori dan tahun
- Daftar dokumen, terbaru di atas: nomor, judul, kategori, tanggal, dan tombol **Download**
- Tombol **Upload** yang membuka form: file, kategori, nomor dokumen, judul, tanggal dokumen, dan keterangan
- Tombol Ubah dan Hapus, hanya muncul bagi pengguna yang berhak
- Pesan yang jelas saat proses berjalan, berhasil, gagal, atau hasil pencarian kosong

### Pengaturan (khusus Admin)
- **Kategori:** tambah, ubah, hapus, aktifkan/nonaktifkan, dan tentukan apakah nomor wajib diisi
- **Pengguna:** tambah, ubah, atur ulang password, pilih role, dan aktifkan/nonaktifkan

## Struktur Data (Google Sheets)

**Sheet: DOKUMEN**

| Kolom | Tipe | Keterangan |
|---|---|---|
| Dokumen_ID | String | ID dokumen, dibuat otomatis |
| Nomor_Dokumen | String | Nomor SK atau nomor dokumen |
| Judul | String | Judul atau perihal dokumen |
| Kategori_ID | String | Relasi ke KATEGORI |
| Tanggal_Dokumen | Date | Tanggal yang tertera pada dokumen |
| Keterangan | String | Catatan tambahan, opsional |
| Nama_File | String | Nama asli file |
| File_ID | String | ID file di Google Drive |
| Tipe_File | String | Jenis file, misalnya PDF |
| Ukuran_KB | Number | Ukuran file |
| Diunggah_Oleh | String | Relasi ke User_ID di USERS |
| Tanggal_Upload | Date | Waktu unggah, diisi otomatis |
| Status | Boolean | TRUE = aktif, FALSE = dihapus |

**Sheet: KATEGORI**

| Kolom | Tipe | Keterangan |
|---|---|---|
| Kategori_ID | String | ID kategori, dibuat otomatis |
| Nama_Kategori | String | Nama kategori |
| Wajib_Nomor | Boolean | TRUE = nomor dokumen wajib diisi |
| Status | Boolean | Status aktif |

Data awal: **Surat Keputusan (SK)** dengan Wajib_Nomor TRUE, dan **Dokumen Internal** dengan Wajib_Nomor FALSE.

**Sheet: USERS**

| Kolom | Tipe | Keterangan |
|---|---|---|
| User_ID | String | ID pengguna, dibuat otomatis |
| Username | String | Username login |
| Password | String | Password dalam bentuk hash, bukan teks asli |
| Nama_Lengkap | String | Nama pengguna |
| Role | String | Admin atau Staf |
| Status | Boolean | Status aktif |

## Catatan Khusus & Business Logic

### Login dan akses
- Pengguna nonaktif tidak dapat login.
- Login dan hak akses diperiksa di server pada setiap permintaan, bukan hanya dengan menyembunyikan tombol.
- Akun Admin pertama dibuat saat pemasangan aplikasi.
- Username tidak boleh duplikat.
- Admin aktif terakhir tidak dapat dinonaktifkan atau diubah menjadi Staf.

### Upload
- File, judul, dan kategori wajib diisi.
- Nomor dokumen wajib diisi jika kategorinya memiliki Wajib_Nomor TRUE.
- Nomor SK tidak boleh sama dengan nomor SK lain yang masih aktif. Perbedaan huruf besar/kecil dan spasi diabaikan saat pemeriksaan.
- Format yang diterima: PDF, Word, Excel, PowerPoint, JPG, dan PNG.
- Ukuran maksimal 20 MB per file, satu file untuk satu dokumen.
- Jika data gagal dicatat ke Sheet, file yang sudah masuk ke Drive ikut dibatalkan.

### Pencarian
- Mencakup nomor dokumen, judul, keterangan, dan nama file.
- Isi di dalam dokumen tidak ikut dicari.
- Filter tahun memakai Tanggal_Dokumen. Jika kosong, memakai Tanggal_Upload.
- Hanya dokumen aktif yang ditampilkan.

### Download
- Berkas disimpan di folder Google Drive privat.
- Download hanya melalui aplikasi setelah login diperiksa. Tautan Drive tidak ditampilkan.

### Ubah dan hapus
- Yang dapat diubah adalah data dokumen. Untuk mengganti file, hapus dokumen lalu unggah kembali.
- Saat dihapus, Status menjadi FALSE dan file dipindahkan ke Sampah Drive.
- Dalam 30 hari, pemilik Drive masih dapat memulihkan file dari Sampah dan mengembalikan Status menjadi TRUE langsung di Sheet.

### Kategori dan pengguna
- Kategori yang sudah dipakai dokumen tidak dapat dihapus, hanya dinonaktifkan.
- Kategori nonaktif tidak muncul di form upload, tetapi dokumen lamanya tetap dapat dicari.
- Pengguna tidak dihapus, hanya dinonaktifkan, agar riwayat pengunggah tetap ada.
