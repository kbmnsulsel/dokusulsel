// Jalankan: node tests/uji-tampilan.js [folder-tangkapan-layar]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), buat = require('./tiruan-gas');
const out = process.argv[2];
(async () => {
  const g = buat(); g.panggil('setupAppEnvironment');
  const sandi = g.log.find(x => /^Password: /.test(x)).slice(10);
  const br = await chromium.launch(), galat = [];
  const p = await br.newPage({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
  p.on('pageerror', e => galat.push(e.message));
  let putus = false;
  await p.exposeFunction('__gas', (f, a) => {
    if (putus) throw new Error('putus');
    if (f === 'unggahDokumen') a = [{ ...a[0], file: g.blob(Buffer.from(a[0].file.isi, 'base64'), a[0].file.nama) }];
    return g.panggil(f, ...a);
  });
  await p.addInitScript(() => {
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
  const foto = async n => { if (out) { await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, n + '.png') }); } };
  const pesan = t => p.waitForFunction(x => document.querySelector('#pesan.tampil')?.textContent.includes(x), t);
  const pdf = (n, i = 'PDF ' + n) => ({ name: n, mimeType: 'application/pdf', buffer: Buffer.from(i) });
  const unggah = async o => {
    await p.click('#btnUnggah'); await p.setInputFiles('#formDokumen [name=file]', o.file);
    await p.selectOption('#formDokumen [name=kategori]', { label: o.kat });
    for (const k of ['nomor', 'judul', 'tanggal', 'keterangan']) if (o[k]) await p.fill(`#formDokumen [name=${k}]`, o[k]);
    await p.click('#formDokumen .utama');
  };
  const masuk = async (u, s) => { await p.fill('#formLogin [name=username]', u); await p.fill('#formLogin [name=password]', s); await p.click('#formLogin .btn'); };

  await p.goto('https://arsip.uji/');
  await masuk('admin', 'salah'); await p.waitForSelector('#formLogin .galat:not([hidden])'); await foto('1-login');
  await masuk('admin', sandi); await p.waitForSelector('text=Belum ada dokumen');
  await unggah({ file: pdf('sk_panitia.pdf'), kat: 'Surat Keputusan (SK)' });
  await p.waitForSelector('#formDokumen .galat:has-text("Nomor")');
  assert.strictEqual(await p.inputValue('#formDokumen [name=judul]'), 'sk panitia');
  await p.fill('#formDokumen [name=nomor]', '001/SK/I/2026'); await p.fill('#formDokumen [name=judul]', 'Penetapan Panitia Kegiatan Tahunan'); await p.fill('#formDokumen [name=tanggal]', '2026-01-15');
  await foto('2-upload'); await p.click('#formDokumen .utama'); await pesan('berhasil diunggah');
  await unggah({ file: { name: 'anggaran.xlsx', mimeType: '', buffer: Buffer.alloc(1500000, 7) }, kat: 'Dokumen Internal', judul: '<img src=x onerror=alert(1)> Rekap Anggaran', tanggal: '2025-11-03', keterangan: 'Versi akhir setelah rapat' });
  await p.waitForSelector('text=Rekap Anggaran'); assert.strictEqual(await p.locator('#daftar img').count(), 0);
  await unggah({ file: pdf('notulen.docx'), kat: 'Dokumen Internal', judul: 'Notulen Rapat Koordinasi' }); await p.waitForSelector('b:has-text("Notulen")');
  await foto('3-dokumen');

  await p.fill('#cari', 'panitia 001'); assert.strictEqual(await p.locator('#daftar tbody tr').count(), 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-aksi=unduh]')]);
  assert.strictEqual(dl.suggestedFilename(), 'sk_panitia.pdf');
  assert.strictEqual(require('fs').readFileSync(await dl.path(), 'utf8'), 'PDF sk_panitia.pdf');
  await p.fill('#cari', 'zzz'); await p.click('[data-aksi=bersihkan]'); assert.strictEqual(await p.locator('#daftar tbody tr').count(), 3);
  await p.selectOption('#filterTahun', '2025'); assert.strictEqual(await p.locator('#daftar tbody tr').count(), 1); await p.selectOption('#filterTahun', '');

  await p.click('tr:has-text("Notulen") [data-aksi=ubah]'); await p.fill('#formDokumen [name=judul]', 'Notulen Diperbarui'); await p.click('#formDokumen .utama'); await pesan('Perubahan disimpan');
  await p.click('tr:has-text("Notulen") [data-aksi=hapus]'); await foto('4-hapus'); await p.click('#formHapus .bahaya'); await pesan('Berhasil dihapus');
  assert.strictEqual(await p.locator('#daftar tbody tr').count(), 2);

  await p.click('[data-halaman=pengaturan]'); await p.waitForSelector('#daftarPengguna tbody tr');
  await p.click('#btnKategori'); await p.fill('#formKategori [name=nama]', 'Notulen'); await p.click('#formKategori .utama'); await pesan('Kategori disimpan');
  await p.click('#btnPengguna'); await p.fill('#formPengguna [name=nama]', 'Staf Contoh'); await p.fill('#formPengguna [name=username]', 'staf'); await p.fill('#formPengguna [name=password]', 'rahasia123');
  await p.click('#formPengguna .utama'); await pesan('Pengguna disimpan'); await foto('5-pengaturan');
  await p.click('#daftarPengguna tr:has-text("Administrator") [data-aksi=ubah]'); await p.fill('#formPengguna [name=password]', 'adminbaru9'); await p.click('#formPengguna .utama');
  await p.waitForSelector('#dlgPengguna', { state: 'hidden' });
  await p.reload(); await p.waitForSelector('#daftar tbody tr');   // sesi tetap hidup setelah ganti password & muat ulang

  await p.click('[data-halaman=dokumen]'); putus = true; await p.click('[data-aksi=unduh] >> nth=0'); await pesan('Tidak dapat terhubung'); putus = false;
  await p.click('#btnKeluar'); await masuk('staf', 'rahasia123'); await p.waitForSelector('#daftar tbody tr');
  assert(await p.isHidden('#menu')); assert.strictEqual(await p.locator('[data-aksi=hapus]:visible').count(), 0);

  await p.setViewportSize({ width: 375, height: 760 }); await foto('6-hp');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'meluber di HP');
  await p.click('#btnUnggah'); await foto('7-hp-upload'); await p.click('#formDokumen [data-tutup]');
  await p.click('#btnKeluar'); await masuk('admin', 'adminbaru9'); await p.click('[data-halaman=pengaturan]'); await p.waitForSelector('#daftarPengguna tbody tr'); await foto('8-hp-pengaturan');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'meluber di HP');
  assert.deepStrictEqual(galat, []);
  console.log('uji tampilan lulus'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
