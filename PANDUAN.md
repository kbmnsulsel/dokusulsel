# Panduan Instalasi

Siapkan satu akun Google milik kantor. Semua berkas akan tersimpan di Drive akun ini.

Ingin melihat tampilannya dulu? Buka `app/index.html` langsung di browser. Mode pratinjau memakai data contoh, login dengan `admin` / `das12345`. Akun ini hanya berlaku di mode pratinjau.

## 1. Buat spreadsheet dan buka Apps Script

1. Masuk dengan akun Google kantor, buka https://sheets.new, lalu beri nama `Database Arsip SK`.
2. Klik menu **Ekstensi** > **Apps Script**.

Skrip harus dibuka dari spreadsheet ini, bukan dari script.google.com.

## 2. Salin tiga file

Semua file ada di folder `app/`.

| File di folder `app/` | Cara membuat di Apps Script | Nama file |
|---|---|---|
| `code.gs` | Hapus isi file bawaan (`Code.gs` atau `Kode.gs`), lalu tempel | biarkan nama bawaannya |
| `setup.gs` | Klik **+** > **Skrip** | `setup` |
| `index.html` | Klik **+** > **HTML** | `index` |

- Nama `index` harus huruf kecil semua. Jangan mengetik `.gs` atau `.html`, karena ditambahkan otomatis.
- Hapus dulu isi bawaan setiap file sebelum menempel.
- Klik ikon **Simpan** setelah selesai.

## 3. Jalankan setup (satu kali)

1. Buka file `setup`, pilih fungsi **setupDatabase** di bagian atas, lalu klik **Jalankan**.
2. Saat diminta izin, pilih akun Anda. Jika muncul "Google belum memverifikasi aplikasi ini", klik **Lanjutan** > **Buka (nama proyek)**, lalu **Izinkan**. Peringatan ini muncul karena aplikasinya buatan sendiri.
3. Lihat **Log eksekusi**. **Catat password Admin**, karena hanya tampil sekali.

Sheet DOKUMEN, KATEGORI, dan USERS serta folder Drive untuk berkas dibuat otomatis.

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
- Perubahan yang diketik langsung di spreadsheet baru terlihat di aplikasi paling lama 5 menit kemudian.

## Perawatan

| Kebutuhan | Caranya |
|---|---|
| Admin lupa password | Jalankan `resetSandiAdmin` di editor, password baru tampil di log |
| Mengeluarkan semua pengguna | Jalankan `keluarkanSemua` di editor |
| Memulihkan dokumen terhapus | Pulihkan file dari Sampah Drive (maksimal 30 hari), lalu ubah kolom `Status` di Sheet DOKUMEN menjadi `TRUE`. Dokumen tampil lagi paling lama 5 menit kemudian |
| Memperbarui kode | Tempel kode baru, simpan, lalu **Deploy** > **Kelola deployment** > ikon pensil > Versi: **Versi baru** > **Deploy**. URL tetap sama |

## Jika ada masalah

| Gejala | Solusi |
|---|---|
| "Aplikasi belum disiapkan" | Jalankan `setupDatabase` |
| "Maaf, saat ini file tidak dapat dibuka" | Biasanya karena browser masuk ke beberapa akun Google. Coba jendela samaran |
| "Tidak ada file HTML bernama index" | Ganti nama file HTML menjadi `index`, huruf kecil semua |
| "Terlalu banyak percobaan" | Tunggu 15 menit |
