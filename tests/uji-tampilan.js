// Jalankan: node tests/uji-tampilan.js [folder-tangkapan-layar]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), buat = require('./tiruan-gas');
const out = process.argv[2];
(async () => {
  const g = buat(); g.panggil('setupDatabase');
  const sandi = g.log.find(x => /^Password: /.test(x)).slice(10);
  const br = await chromium.launch(), galat = [];
  const p = await br.newPage({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true });
  p.on('pageerror', e => galat.push(e.message));
  let putus = false, jeda = 0;
  await p.exposeFunction('__gas', async (f, a) => {
    if (jeda) await new Promise(r => setTimeout(r, jeda));
    if (putus) throw new Error('putus');
    if (f === 'unggahDokumen') a = [{ ...a[0], file: g.blob(Buffer.from(a[0].file.isi, 'base64'), a[0].file.nama) }];
    return g.panggil(f, ...a);
  });
  await p.addInitScript(() => {
    if (location.protocol === 'file:') return;
    const jalan = (ok, gagal) => new Proxy({}, { get: (_, f) =>
      f === 'withSuccessHandler' ? h => jalan(h, gagal) : f === 'withFailureHandler' ? h => jalan(ok, h) : async (...a) => {
        if (a[0] instanceof HTMLFormElement) {
          const o = {}; for (const [k, v] of new FormData(a[0])) o[k] = v;
          let s = ''; new Uint8Array(await o.file.arrayBuffer()).forEach(b => { s += String.fromCharCode(b); });
          o.file = { nama: o.file.name, isi: btoa(s) }; a = [o];
        }
        window.__gas(f, a).then(ok, gagal);
      } });
    window.google = { script: { run: jalan() } };
  });
  await p.route('https://arsip.uji/', r => r.fulfill({ contentType: 'text/html', body: g.halaman() }));
  const foto = async (n, penuh) => { if (out) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, n + '.png'), fullPage: !!penuh }); } };
  const toast = t => p.waitForFunction(x => { const e = document.querySelector('#toast'); return !e.hidden && e.textContent.includes(x); }, t);
  const baris = n => p.waitForFunction(x => document.querySelectorAll('#daftar article:not(.rangka)').length === x, n);
  const file = (n, i = 'ISI ' + n) => ({ name: n, mimeType: '', buffer: Buffer.from(i) });
  const isiForm = async o => { for (const k in o) k === 'kategori' ? await p.selectOption('#dKat', { label: o[k] }) : await p.fill(`#formDokumen [name=${k}]`, o[k]); };
  const unggah = async (f, o) => { await p.click('#btnUnggah'); await p.setInputFiles('#formDokumen [name=file]', f); await isiForm(o); await p.click('#formDokumen .utama'); await toast('berhasil diunggah'); await p.click('#toast button'); };
  const masuk = async (u, s) => { await p.fill('#lUser', u); await p.fill('#lPass', s); await p.click('#formLogin .utama'); };
  const muatDiHP = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'meluber di HP');

  // Pages-01
  await p.goto('https://arsip.uji/');
  assert(await p.isHidden('#pratinjau'));
  await masuk('admin', 'das12345'); await p.waitForSelector('#formLogin .galat:has-text("salah")');   // akun demo tidak berlaku di aplikasi asli
  await foto('01-login');
  await p.click('#formLogin .mata'); assert.strictEqual(await p.getAttribute('#lPass', 'type'), 'text');
  await masuk('admin', sandi); await p.waitForSelector('text=Belum ada dokumen'); await foto('03-kosong');

  // Pages-04
  await p.click('#btnUnggah'); await p.click('#formDokumen .utama'); await p.waitForSelector('.galat-f:has-text("Pilih file")');
  await p.setInputFiles('#formDokumen [name=file]', file('SK_Panitia_2026.pdf')); await isiForm({ kategori: 'Surat Keputusan (SK)' }); await p.click('#formDokumen .utama');
  await p.waitForSelector('.fk.salah[data-bidang=nomor]'); assert.strictEqual(await p.inputValue('#dJudul'), 'SK Panitia 2026');
  await foto('04-upload');
  await isiForm({ nomor: '001/SK/I/2026', judul: 'Penetapan Panitia Kegiatan Tahunan', tanggal: '2026-01-12', keterangan: 'Susunan panitia pelaksana.' });
  jeda = 500; await p.click('#formDokumen .utama'); await p.waitForSelector('#formDokumen .proses:has-text("Mengunggah")'); assert(await p.isDisabled('#formDokumen .kaki-d [data-tutup]'));
  await toast('berhasil diunggah'); jeda = 0;
  await unggah(file('Notulen.docx'), { kategori: 'Dokumen Internal', judul: 'Notulen Rapat Koordinasi', tanggal: '2025-11-10', keterangan: 'Ringkasan keputusan rapat.' });
  await unggah({ name: 'Rekap.xlsx', mimeType: '', buffer: Buffer.alloc(1500000, 7) }, { kategori: 'Dokumen Internal', judul: '<img src=x onerror=alert(1)> Rekap', nomor: '089/INT/XII/2025' });
  await unggah(file('Paparan.pptx'), { kategori: 'Surat Keputusan (SK)', nomor: '042/SK/XI/2025', judul: 'Sosialisasi Kearsipan', tanggal: '2025-11-15' });
  assert.strictEqual(await p.locator('#daftar img').count(), 0); await foto('02-dokumen', true);

  // Pages-02: cari, tab, tahun, download
  await p.fill('#cari', 'panitia 001'); await baris(1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-aksi=unduh]')]);
  assert.strictEqual(dl.suggestedFilename(), 'SK_Panitia_2026.pdf'); assert.strictEqual(require('fs').readFileSync(await dl.path(), 'utf8'), 'ISI SK_Panitia_2026.pdf');
  await p.fill('#cari', 'zzz'); await p.click('[data-aksi=bersihkan]'); await baris(4);
  await p.click('#tab button:has-text("Dokumen Internal")'); await baris(2); assert.notStrictEqual(await p.inputValue('#filterKategori'), '');
  await p.click('#tab button:has-text("Semua")'); await p.selectOption('#filterTahun', '2025'); await baris(2); await p.selectOption('#filterTahun', '');

  // Pages-05: layar berubah seketika, lalu tersimpan di server
  const ubah = async (cari, o) => { await p.click(`article:has-text("${cari}") [data-aksi=ubah]`); await isiForm(o); };
  await ubah('Notulen', { judul: 'Notulen Diperbarui' }); await foto('05-ubah'); jeda = 700;
  await p.click('#formDokumen .utama'); await p.waitForSelector('h2:has-text("Notulen Diperbarui")', { timeout: 300 });
  assert(!JSON.stringify(g.tabel('DOKUMEN')).includes('Notulen Diperbarui'), 'server memang belum selesai');
  await ubah('Sosialisasi', { judul: 'Sosialisasi Baru' }); await p.click('#formDokumen .utama');       // perubahan kedua ikut antre
  await p.waitForTimeout(1800); jeda = 0;
  assert(/Notulen Diperbarui.*Sosialisasi Baru/s.test(JSON.stringify(g.tabel('DOKUMEN'))));
  assert(await p.isVisible('h2:has-text("Notulen Diperbarui")') && await p.isVisible('h2:has-text("Sosialisasi Baru")'));
  await ubah('Sosialisasi', { nomor: '001/sk/i/2026' }); await p.click('#formDokumen .utama'); await p.waitForSelector('.galat-f:has-text("sudah dipakai")'); await p.click('#formDokumen .tutup');

  // Pages-06: hapus, batal otomatis saat koneksi putus
  putus = true; await p.click('article:has-text("Rekap") [data-aksi=hapus]'); await foto('06-hapus'); await p.click('#formHapus .bahaya');
  await toast('gagal disimpan'); await baris(4); putus = false;
  await p.click('article:has-text("Rekap") [data-aksi=hapus]'); await p.click('#formHapus .bahaya'); await baris(3); await p.waitForTimeout(300);
  assert.strictEqual(g.tabel('DOKUMEN').filter(r => r[12] === false).length, 1);

  // Pages-07, 08, 09
  await p.click('[data-halaman=pengaturan]'); await p.waitForSelector('#daftarPengguna tbody tr');
  await p.click('#btnKategori'); await p.fill('#kNama', 'dokumen  INTERNAL'); await p.click('#formKategori .utama'); await p.waitForSelector('.galat-f:has-text("sudah ada")');
  await p.fill('#kNama', 'Memo Dinas'); await foto('08-kategori'); await p.click('#formKategori .utama'); await p.waitForSelector('tr:has-text("Memo Dinas"):not(.redam)');
  await p.click('#btnPengguna'); await p.fill('#pNama', 'Staf Contoh'); await p.fill('#pUser', 'staf'); await p.fill('#pPass', 'rahasia123'); await p.click('#formPengguna .utama'); await toast('Pengguna disimpan');
  await p.click('#daftarPengguna tr:has-text("Administrator") [data-aksi=ubah]'); await p.uncheck('#formPengguna [name=aktif]'); await p.click('#formPengguna .utama');
  await p.waitForSelector('#formPengguna .galat:has-text("satu-satunya")'); await foto('09-pengguna');
  await p.check('#formPengguna [name=aktif]'); await p.fill('#pPass', 'adminbaru9'); await p.click('#formPengguna .utama'); await p.waitForSelector('#dlgPengguna', { state: 'hidden' });
  await p.click('#toast button'); await foto('07-pengaturan', true);
  await p.waitForTimeout(300); await p.reload(); await baris(3);      // sesi tetap hidup setelah ganti password

  // Pages-03: Staf
  putus = true; await p.click('[data-aksi=unduh] >> nth=0'); await toast('Tidak dapat terhubung'); putus = false;
  await p.click('#btnKeluar'); await masuk('staf', 'rahasia123'); await baris(3);
  assert(await p.isHidden('[data-halaman=pengaturan]')); assert.strictEqual(await p.locator('[data-aksi=hapus]:visible').count(), 0);
  await unggah(file('milik.jpg'), { kategori: 'Dokumen Internal', judul: 'Foto Kegiatan' });
  assert.strictEqual(await p.locator('[data-aksi=hapus]:visible').count(), 1); await foto('03-staf');

  // HP
  await p.setViewportSize({ width: 375, height: 812 }); await muatDiHP(); await foto('02-hp', true); assert(await p.isHidden('#btnMenu'));
  await p.click('#btnUnggah'); await foto('04-hp'); await p.click('#formDokumen .tutup');
  await p.click('#btnKeluar'); await foto('01-hp'); await masuk('admin', 'adminbaru9'); await baris(4);
  await p.click('#btnMenu'); await foto('07-hp-menu'); await p.click('[data-halaman=pengaturan]'); await p.waitForSelector('#daftarPengguna tbody tr'); await muatDiHP(); await foto('07-hp', true);

  // Mode pratinjau: file dibuka langsung
  await p.goto('file://' + path.join(__dirname, '..', 'app', 'index.html')); await p.waitForSelector('#pratinjau:visible');
  await masuk('admin', 'das12345'); await baris(4);
  await p.click('article:has-text("Notulen") [data-aksi=hapus]'); await p.click('#formHapus .bahaya'); await baris(3); await p.waitForTimeout(600); await baris(3);
  await unggah(file('baru.pdf'), { kategori: 'Dokumen Internal', judul: 'Uji Pratinjau' }); await baris(4);

  assert.deepStrictEqual(galat, []);
  console.log('uji tampilan lulus'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
