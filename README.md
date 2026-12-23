# dokusulsel

WebApp arsip SK dan dokumen internal kantor: upload, cari, dan download, dengan login.
Dibangun dengan Google Apps Script, Google Sheets, dan Google Drive.

- `app/` kode aplikasi (4 file untuk Apps Script)
- `PANDUAN.md` cara memasang dan merawat aplikasi
- `PRD.md` spesifikasi
- `point.md` catatan diskusi
- `tests/` uji otomatis dengan tiruan layanan Google: `node tests/uji-server.js` dan `node tests/uji-tampilan.js` (perlu Playwright)
