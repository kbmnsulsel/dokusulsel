# Prompt Stitch: Arsip SK dan Dokumen Internal

Lampirkan juga gambar referensi ke Google Stitch bersama prompt ini.

```
Create detailed colored wireframes (structured, layout-focused UI screens) for "Arsip SK dan Dokumen Internal", a private office document archive. Use full color from the start. Follow the visual style of the attached reference image (soft lavender canvas, blurred pink-peach glow, frosted glass panel, gradient headline, centered search-first layout), but do not copy its brand, travel content, or browser mockup.

## Application Context
A closed web app where office staff upload, search, and download Decision Letters (SK) and internal documents. Every user must log in. Two roles: Admin and Staf. Two menus only: Dokumen and Pengaturan (Admin only). All UI labels must be in Indonesian.
Do NOT add: dashboard, charts, statistics, public pages, self-registration, "forgot password" flow, document preview, bulk upload, or notification bell.

## Design Identity
- Style: airy, elegant, soft gradient, light glassmorphism, very simple to use
- Colors:
  Canvas #F4F3FD
  Outer lavender #D5D8FF
  Surface #FFFFFF; glass panel = white at 60% opacity with background blur
  Headline gradient #FF2BC2 -> #7B5FD6 (large headings only)
  Primary action #C0178F with white text; hover #9E1275
  Decorative glow: pink #FF9BD8 and peach #FFD6BE, large soft blur behind content
  Text primary #1E1B39; secondary #625E7A; border #E6E4F5
  Success #166534 on #DCFCE7; danger #B91C1C on #FEE2E2
- Typography: Urbanist (geometric, friendly, close to the reference)
- Icons: thin line icons (Lucide)
- Radius: 16px panels, 12px fields and cards, 10px buttons
- Shadow: very soft lavender-tinted elevation
- Spacing: generous, 8px grid
- Keep the glow behind headings and search only; document rows sit on solid white for readability

## Wireframe Pages Required

--- Pages-01: LOGIN ---
Layout: centered glass card on lavender canvas with pink-peach glow
- Gradient heading "Arsip SK dan Dokumen Internal"
- Subtitle "Masuk untuk mencari dan mengunggah dokumen kantor."
- Fields as soft white cards with small label inside: "Username", "Password"
- Full-width primary button "Masuk"
- Small note "Lupa password? Hubungi Admin."
- Inline error state: "Username atau password salah."

--- Pages-02: DOKUMEN (home after login) ---
Layout: floating white top bar, centered hero with search panel, result list below
- Top bar: white rounded blocks: left app name; middle menu "Dokumen" / "Pengaturan"; right user name and "Keluar"
- Hero: large gradient headline "Dokumen apa yang Anda cari?" with subtitle "Cari SK dan dokumen internal kantor."
- Glass search panel: underline tabs "Semua", "Surat Keputusan (SK)", "Dokumen Internal"; primary button "Upload dokumen" at top right
- Inside the panel, three soft field cards in a row: "Kata kunci" (placeholder "Cari nomor atau judul"), "Kategori", "Tahun"
- Result count "12 dokumen"
- List of white document rows, newest first: file type badge (PDF rose, DOCX blue, XLSX green, PPTX orange), document number, title, short note, file name, size, uploader, category chip, document date, "Download" button, edit and delete icon buttons
- Button "Tampilkan lebih banyak"
- Sample data: "001/SK/I/2026 - Penetapan Panitia Kegiatan Tahunan", "Notulen Rapat Koordinasi"

--- Pages-03: DOKUMEN, STAF VIEW AND STATES ---
- Same as Pages-02 without the "Pengaturan" menu
- Edit and delete icons only on rows uploaded by this user
- Extra frames: loading skeleton rows; empty archive ("Belum ada dokumen" + button "Upload dokumen pertama"); no search result ("Dokumen tidak ditemukan" + button "Hapus pencarian")
- Toasts: "Dokumen diunduh." (success), "Tidak dapat terhubung ke server." (error)

--- Pages-04: UPLOAD DOKUMEN (modal) ---
- Dashed drop zone "Pilih file atau tarik ke sini" with "PDF, Word, Excel, PowerPoint, JPG, PNG. Maksimal 20 MB."
- Fields: Kategori, Nomor dokumen (marked "wajib" or "opsional" depending on category), Judul, Tanggal dokumen (opsional), Keterangan (opsional)
- Buttons "Batal" (outline) and "Upload" (primary)
- Extra frames: validation error for missing or duplicate number; uploading state "Mengunggah..."

--- Pages-05: UBAH DATA DOKUMEN (modal) ---
- Same fields as Pages-04 without the file drop zone; buttons "Batal", "Simpan"

--- Pages-06: HAPUS DOKUMEN (confirmation) ---
- Title "Hapus dokumen ini?"; text "File dipindahkan ke Sampah Drive dan masih dapat dipulihkan selama 30 hari."
- Buttons "Batal" and red "Hapus"

--- Pages-07: PENGATURAN ---
Layout: same top bar, gradient page title "Pengaturan", two stacked white cards
- Kategori: table Nama, Nomor dokumen (wajib/opsional), Status pill, "Ubah"; delete icon only for unused categories; button "Tambah kategori"
- Pengguna: table Nama, Username, Role, Status pill, "Ubah"; button "Tambah pengguna"; no delete action

--- Pages-08: FORM KATEGORI (modal) ---
- Field "Nama kategori"; toggle "Nomor dokumen wajib diisi"; toggle "Aktif"; buttons "Batal", "Simpan"

--- Pages-09: FORM PENGGUNA (modal) ---
- Fields "Nama lengkap", "Username", "Password" (hint "kosongkan jika tidak diganti" when editing), "Role" (Admin/Staf), toggle "Aktif"; buttons "Batal", "Simpan"
- Extra frame: error "Ini satu-satunya Admin aktif, jadi tidak dapat dinonaktifkan."

## Wireframe Style Notes
- Full color, never grayscale
- Real Indonesian labels, no lorem ipsum
- Primary buttons filled #C0178F, secondary outlined, danger filled #B91C1C
- Status pills: "Aktif" green, "Nonaktif" gray
- Add mobile frames (375px) for Pages-01, Pages-02, and Pages-04: field cards stack, document rows become cards, Download button full width
- Flow arrows: Login -> Dokumen -> Upload/Ubah/Hapus; Dokumen -> Pengaturan -> form modals

## Global Design Requirements
- Desktop first, fully responsive
- Visible keyboard focus ring, readable text contrast
- Inline form errors below fields
- Overall feel: light, calm and elegant; a user finds a document within seconds
```
