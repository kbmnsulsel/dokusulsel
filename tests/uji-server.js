// Jalankan: node tests/uji-server.js
const assert = require('assert'), buat = require('./tiruan-gas');
const g = buat();
let jml = 0;
const uji = (nama, fn) => { fn(); jml++; console.log('  ok  ' + nama); };
const api = (a, t, d) => g.panggil('api', a, t, d);
const ya = r => { assert(r.ok, r.pesan); return r.data; };
const tolak = (r, pola) => { assert(!r.ok, 'seharusnya ditolak'); assert.match(r.pesan, pola); };
const unggah = (t, o, isi = 'isi', nama = 'sk.pdf') => g.panggil('unggahDokumen', { token: t, file: g.blob(isi, nama), ...o });
const berkasAktif = () => Object.values(g.file).filter(f => f.blob && !f.trashed).length;

let sandi, A, S1, S2, SK, INT;
uji('setup membuat 3 Sheet, akun Admin, dan aman diulang', () => {
  g.panggil('setupDatabase');
  sandi = g.log.find(x => /^Password: /.test(x)).slice(10);
  const sblm = { ...g.props };
  g.panggil('setupDatabase');
  assert.deepStrictEqual(g.props, sblm);
  assert.strictEqual(g.tabel('USERS').length, 2);
  assert.strictEqual(g.tabel('KATEGORI').length, 3);
});
uji('fungsi pemilik ditolak bila dipanggil dari browser', () => {
  for (const e of ['', 'lain@contoh.id']) { g.aktif.email = e; for (const f of ['setupDatabase', 'resetSandiAdmin', 'keluarkanSemua']) assert.throws(() => g.panggil(f), /pemilik/); }
  g.aktif.email = 'pemilik@contoh.id';
});
uji('login benar/salah, password tersimpan sebagai hash', () => {
  tolak(api('login', '', { username: 'admin', password: 'salah' }), /salah/);
  tolak(api('login', '', { username: 'tidakada', password: 'salah' }), /salah/);
  A = ya(api('login', '', { username: ' ADMIN ', password: sandi })).token;
  assert(!JSON.stringify(g.tabel('USERS')).includes(sandi));
});
uji('tanpa token / token diubah ditolak di semua aksi', () => {
  for (const a of ['muat', 'dokumen.ubah', 'dokumen.hapus', 'dokumen.unduh', 'kategori.simpan', 'kategori.hapus', 'pengguna.daftar', 'pengguna.simpan'])
    for (const t of ['', 'a.b', A.slice(0, -2) + 'xx', 'x' + A]) assert.strictEqual(api(a, t, {}).kode, 'SESI');
  assert.strictEqual(unggah('', {}).kode, 'SESI');
  tolak(api('constructor', A), /tidak dikenal/);
});
uji('pengguna: tambah, duplikat, validasi', () => {
  const u = (o) => api('pengguna.simpan', A, { nama: 'Staf', role: 'Staf', aktif: true, password: 'rahasia123', ...o });
  ya(u({ username: 'staf1', nama: 'Staf Satu' })); ya(u({ username: 'staf2', nama: 'Staf Dua' }));
  tolak(u({ username: 'STAF1' }), /sudah dipakai/); tolak(u({ username: 'a b' }), /Username/);
  tolak(u({ username: 'staf3', password: '123' }), /minimal 8/); tolak(u({ username: 'staf3', role: 'Bos' }), /role/);
  S1 = ya(api('login', '', { username: 'staf1', password: 'rahasia123' })).token;
  S2 = ya(api('login', '', { username: 'staf2', password: 'rahasia123' })).token;
  assert(!JSON.stringify(ya(api('pengguna.daftar', A))).includes('$'));
});
uji('Staf tidak bisa membuka fungsi Admin', () => {
  for (const a of ['kategori.simpan', 'kategori.hapus', 'pengguna.daftar', 'pengguna.simpan']) tolak(api(a, S1, {}), /Hanya Admin/);
});
uji('upload: isian wajib, format, ukuran, nomor ganda', () => {
  [SK, INT] = ya(api('muat', A)).kategori.map(k => k.id);
  const awal = berkasAktif();
  tolak(unggah(S1, { judul: '', kategori: SK, nomor: '1' }), /Judul/);
  tolak(unggah(S1, { judul: 'x', kategori: '' }), /kategori/);
  tolak(unggah(S1, { judul: 'x', kategori: SK, nomor: ' ' }), /Nomor/);
  tolak(unggah(S1, { judul: 'x', kategori: INT }, 'a', 'virus.exe'), /Format/);
  tolak(unggah(S1, { judul: 'x', kategori: INT }, ''), /kosong/);
  tolak(unggah(S1, { judul: 'x', kategori: INT }, Buffer.alloc(20 * 1048576 + 1)), /20 MB/);
  tolak(unggah(S1, { judul: 'x', kategori: INT, tanggal: '2026-02-31' }), /Tanggal/);
  tolak(g.panggil('unggahDokumen', { token: S1, judul: 'x', kategori: INT }), /Pilih file/);
  assert.strictEqual(berkasAktif(), awal, 'file gagal harus dibatalkan');
  ya(unggah(S1, { judul: 'Panitia', kategori: SK, nomor: 'SK 01/2026', tanggal: '2026-01-15' }));
  tolak(unggah(S2, { judul: 'Lain', kategori: SK, nomor: 'sk01/2026' }), /sudah dipakai/);
  ya(unggah(S2, { judul: '=1+1', kategori: INT, nomor: '007' }));
});
uji('angka nol di depan, teks berawalan "=", tanggal, dan File_ID', () => {
  const r = ya(api('muat', S1)), d = r.dokumen.find(x => x.nomor === '007');
  assert.strictEqual(d.judul, '=1+1');
  assert.strictEqual(r.dokumen.find(x => x.judul === 'Panitia').tanggal, '2026-01-15');
  assert(!/File_ID|"B\d+"/.test(JSON.stringify(r)));
  assert(!d.boleh && r.dokumen.find(x => x.judul === 'Panitia').boleh);
});
uji('Staf hanya mengubah/menghapus miliknya; Admin semua', () => {
  const d = ya(api('muat', S1)).dokumen, m = d.find(x => x.judul === 'Panitia');
  tolak(api('dokumen.ubah', S2, { id: m.id, judul: 'z', kategori: INT }), /sendiri/);
  tolak(api('dokumen.hapus', S2, { id: m.id }), /sendiri/);
  ya(api('dokumen.ubah', S1, { id: m.id, judul: 'Panitia Baru', kategori: SK, nomor: 'SK 01/2026' }));
  assert.strictEqual(ya(api('dokumen.ubah', A, { id: m.id, judul: 'Oleh Admin', kategori: SK, nomor: 'SK 01/2026' })).dokumen.find(x => x.id === m.id).oleh, 'Staf Satu');
});
uji('download file besar utuh per bagian', () => {
  const isi = require('crypto').randomBytes(13 * 1048576 + 5);
  const id = ya(unggah(S1, { judul: 'Besar', kategori: INT }, isi, 'besar.docx')).dokumen[0].id;
  const b = []; let r, i = 0;
  do { r = ya(api('dokumen.unduh', S2, { id, bagian: i++ })); b.push(Buffer.from(r.isi, 'base64')); } while (i < r.jumlah);
  assert.strictEqual(i, 3); assert(Buffer.concat(b).equals(isi));
});
uji('hapus: Status FALSE, file ke Sampah, nomor bisa dipakai lagi', () => {
  const m = ya(api('muat', S1)).dokumen.find(x => x.nomor === 'SK 01/2026');
  ya(api('dokumen.hapus', S1, { id: m.id }));
  const baris = g.tabel('DOKUMEN').find(r => r[0] === m.id);
  assert.strictEqual(baris[12], false); assert(g.file[baris[7]].trashed);
  tolak(api('dokumen.unduh', S1, { id: m.id }), /sudah dihapus/);
  ya(unggah(S1, { judul: 'Pengganti', kategori: SK, nomor: 'SK 01/2026' }));
});
uji('kategori: terpakai tidak bisa dihapus, nonaktif ditolak saat upload', () => {
  tolak(api('kategori.hapus', A, { id: SK }), /dinonaktifkan/);
  tolak(api('kategori.simpan', A, { nama: 'dokumen internal', aktif: true }), /sudah ada/);
  const k = ya(api('kategori.simpan', A, { nama: 'Notulen', aktif: true })).kategori.find(x => x.nama === 'Notulen');
  ya(api('kategori.simpan', A, { id: k.id, nama: 'Notulen', aktif: false }));
  tolak(unggah(S1, { judul: 'x', kategori: k.id }), /nonaktif/);
  assert(!ya(api('kategori.hapus', A, { id: k.id })).kategori.some(x => x.id === k.id));
});
uji('Admin terakhir terlindungi; nonaktif & ganti password memutus sesi', () => {
  const us = ya(api('pengguna.daftar', A)), adm = us.find(u => u.username === 'admin'), s1 = us.find(u => u.username === 'staf1'), s2 = us.find(u => u.username === 'staf2');
  tolak(api('pengguna.simpan', A, { ...adm, aktif: false }), /satu-satunya/);
  tolak(api('pengguna.simpan', A, { ...adm, role: 'Staf' }), /satu-satunya/);
  ya(api('pengguna.simpan', A, { ...s1, aktif: false }));
  assert.strictEqual(api('muat', S1).kode, 'SESI');
  tolak(api('login', '', { username: 'staf1', password: 'rahasia123' }), /nonaktif/);
  ya(api('pengguna.simpan', A, { ...s2, password: 'gantibaru9' }));
  assert.strictEqual(api('muat', S2).kode, 'SESI');
  const r = ya(api('pengguna.simpan', A, { ...adm, password: 'adminbaru9' }));
  assert.strictEqual(api('muat', A).kode, 'SESI'); ya(api('muat', r.token));
});
uji('login terkunci setelah 5 kali gagal; reset dari editor membukanya', () => {
  for (let i = 0; i < 5; i++) tolak(api('login', '', { username: 'admin', password: 'x' }), /salah/);
  tolak(api('login', '', { username: 'admin', password: 'adminbaru9' }), /15 menit/);
  g.panggil('resetSandiAdmin');
  ya(api('login', '', { username: 'admin', password: g.log.filter(x => /^Password baru: /.test(x)).pop().slice(15) }));
});
uji('cache: Sheet tidak dibaca ulang, tulis langsung terlihat, data panjang utuh', () => {
  const t = ya(api('login', '', { username: 'admin', password: g.log.filter(x => /^Password baru: /.test(x)).pop().slice(15) })).token;
  const sh = g.sheet('DOKUMEN');
  const awal = ya(api('muat', t)); const n = sh.baca;
  for (let i = 0; i < 3; i++) assert.deepStrictEqual(ya(api('muat', t)), awal);
  assert.strictEqual(sh.baca, n, 'harus dari cache');
  for (let i = 0; i < 60; i++) ya(unggah(t, { judul: 'Arsip ' + i, kategori: INT, keterangan: '\u00e9"\n'.repeat(330), tanggal: '2024-05-06' }));
  const a = ya(api('muat', t)), b = ya(api('muat', t));
  assert.strictEqual(a.dokumen.length, awal.dokumen.length + 60);
  assert.deepStrictEqual(a, b); assert.strictEqual(b.dokumen[0].tanggal, '2024-05-06');
  ya(api('dokumen.hapus', t, { id: b.dokumen[0].id }));
  assert.strictEqual(ya(api('muat', t)).dokumen.length, b.dokumen.length - 1);
});
assert(!g.log.some(x => /^ERR/.test(x)), g.log.filter(x => /^ERR/.test(x)).join());
console.log(jml + ' uji server lulus');
