# dokusulsel

WebApp arsip SK dan dokumen internal kantor: upload, cari, dan download, dengan login.
Dibangun dengan Google Apps Script, Google Sheets, dan Google Drive.

- `app/` kode aplikasi: `setup.gs`, `code.gs`, `index.html`. Buka `index.html` di browser untuk mode pratinjau
- `PANDUAN.md` cara memasang dan merawat aplikasi
- `PRD.md` spesifikasi
- `STITCH_PROMPT.md` prompt desain Google Stitch
- `point.md` catatan diskusi
- `tests/` uji otomatis dengan tiruan layanan Google: `node tests/uji-server.js` dan `node tests/uji-tampilan.js` (perlu Playwright)
