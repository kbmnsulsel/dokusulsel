# Panduan Instalasi

Siapkan satu akun Google milik kantor. Semua berkas akan tersimpan di Drive akun ini.

## 1. Buat proyek Apps Script

1. Masuk dengan akun Google kantor, buka https://script.google.com, lalu klik **Proyek baru**.
2. Klik judul proyek di kiri atas, ganti menjadi `Arsip SK dan Dokumen Internal`.

## 2. Salin empat file

Semua file ada di folder `app/`.

| File di folder `app/` | Cara membuat di Apps Script | Nama file |
|---|---|---|
| `Kode.gs` | Hapus isi file bawaan `Code.gs` atau `Kode.gs`, lalu tempel | `Kode` |
| `Index.html` | Klik **+** > **HTML** | `Index` |
| `Stylesheet.html` | Klik **+** > **HTML** | `Stylesheet` |
| `JavaScript.html` | Klik **+** > **HTML** | `JavaScript` |

- Nama harus persis sama, termasuk huruf besar-kecil. Jangan mengetik `.html`, karena ditambahkan otomatis.
- Hapus dulu isi bawaan setiap file sebelum menempel.
- Klik ikon **Simpan** setelah selesai.

## 3. Jalankan setup (satu kali)

1. Buka file `Kode`, pilih fungsi **setupAppEnvironment** di bagian atas, lalu klik **Jalankan**.
2. Saat diminta izin, pilih akun Anda. Jika muncul "Google belum memverifikasi aplikasi ini", klik **Lanjutan** > **Buka Arsip SK dan Dokumen Internal**, lalu **Izinkan**. Peringatan ini muncul karena aplikasinya buatan sendiri.
3. Lihat **Log eksekusi**. **Catat password Admin**, karena hanya tampil sekali.

Folder Drive dan database Google Sheets dibuat otomatis.

## 4. Terbitkan

1. Klik **Deploy** > **Deployment baru**.
2. Klik ikon roda gigi, pilih **Aplikasi web**.
3. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**.
4. Klik **Deploy**, lalu salin **URL aplikasi web** (berakhiran `/exec`).

"Siapa saja" berarti halaman login bisa dibuka tanpa akun Google. Dokumen tetap hanya terlihat setelah login.

## 5. Pemakaian pertama

1. Buka URL tersebut, lalu masuk dengan username `admin` dan password dari log.
2. Buka **Pengaturan** > **Pengguna** > **Ubah** pada Administrator, lalu ganti password.
3. Tambahkan akun untuk setiap Staf.
4. Coba upload satu dokumen, cari, lalu download.

## Menjaga keamanan

- Jangan membagikan folder Drive, spreadsheet database, atau proyek Apps Script kepada Staf. Mereka cukup memakai aplikasi.
- Jangan mengubah nama atau urutan kolom di spreadsheet.

## Perawatan

| Kebutuhan | Caranya |
|---|---|
| Admin lupa password | Jalankan `resetSandiAdmin` di editor, password baru tampil di log |
| Mengeluarkan semua pengguna | Jalankan `keluarkanSemua` di editor |
| Memulihkan dokumen terhapus | Pulihkan file dari Sampah Drive (maksimal 30 hari), lalu ubah kolom `Status` di Sheet DOKUMEN menjadi `TRUE` |
| Memperbarui kode | Tempel kode baru, simpan, lalu **Deploy** > **Kelola deployment** > ikon pensil > Versi: **Versi baru** > **Deploy**. URL tetap sama |

## Jika ada masalah

| Gejala | Solusi |
|---|---|
| "Aplikasi belum disiapkan" | Jalankan `setupAppEnvironment` |
| "Maaf, saat ini file tidak dapat dibuka" | Biasanya karena browser masuk ke beberapa akun Google. Coba jendela samaran |
| Halaman kosong atau error nama file | Periksa nama `Index`, `Stylesheet`, dan `JavaScript` |
| "Terlalu banyak percobaan" | Tunggu 15 menit |
