/**
 * ARSIP SK DAN DOKUMEN INTERNAL — backend Google Apps Script
 *
 * Fungsi yang dijalankan manual dari editor (hanya pemilik skrip):
 *   setupAppEnvironment()  pemasangan pertama, aman dijalankan ulang
 *   resetSandiAdmin()      bila password Admin lupa
 *   keluarkanSemua()       mengakhiri semua sesi login
 *
 * Catatan: setiap fungsi tanpa akhiran "_" dapat dipanggil dari browser.
 * Karena itu fungsi manual di atas dijaga oleh pastikanPemilik_().
 */

const NAMA_APP = 'Arsip SK dan Dokumen Internal';
const ZONA = 'Asia/Makassar';
const MAKS_MB = 20;
const SESI_JAM = 12;
const MAKS_GAGAL_LOGIN = 5;
const KUNCI_LOGIN_DETIK = 15 * 60;
const BYTE_PER_BAGIAN = 6 * 1024 * 1024;   // habis dibagi 3, agar base64 tiap bagian utuh

const TIPE_FILE = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
};

// Urutan kolom di setiap Sheet. Format: '@' teks, lainnya mengikuti tipe data.
const SKEMA = {
  DOKUMEN: {
    Dokumen_ID: '@', Nomor_Dokumen: '@', Judul: '@', Kategori_ID: '@', Tanggal_Dokumen: 'dd/mm/yyyy',
    Keterangan: '@', Nama_File: '@', File_ID: '@', Tipe_File: '@', Ukuran_KB: '0',
    Diunggah_Oleh: '@', Tanggal_Upload: 'dd/mm/yyyy hh:mm', Status: 'General'
  },
  KATEGORI: { Kategori_ID: '@', Nama_Kategori: '@', Wajib_Nomor: 'General', Status: 'General' },
  USERS: { User_ID: '@', Username: '@', Password: '@', Nama_Lengkap: '@', Role: '@', Status: 'General' }
};

/* ───────────── Halaman & pintu masuk ───────────── */

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle(NAMA_APP)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include_(nama) { return HtmlService.createHtmlOutputFromFile(nama).getContent(); }

const AKSI = {
  'muat':              { fn: function (saya) { return keadaan_(saya); } },
  'dokumen.ubah':      { fn: dokumenUbah_ },
  'dokumen.hapus':     { fn: dokumenHapus_ },
  'dokumen.unduh':     { fn: dokumenUnduh_ },
  'kategori.simpan':   { admin: true, fn: kategoriSimpan_ },
  'kategori.hapus':    { admin: true, fn: kategoriHapus_ },
  'pengguna.daftar':   { admin: true, fn: penggunaDaftar_ },
  'pengguna.simpan':   { admin: true, fn: penggunaSimpan_ }
};

/** Satu pintu untuk semua permintaan dari browser, kecuali upload. */
function api(aksi, token, data) {
  return jalankan_(function () {
    if (aksi === 'login') return login_(data || {});
    const rute = Object.prototype.hasOwnProperty.call(AKSI, aksi) ? AKSI[aksi] : null;
    if (!rute) gagal_('Permintaan tidak dikenal.');
    const saya = sesi_(token);
    if (rute.admin && saya.Role !== 'Admin') gagal_('Hanya Admin yang dapat melakukan ini.');
    return rute.fn(saya, data || {});
  });
}

/** Upload memakai elemen <form> langsung, sehingga form.file tiba sebagai Blob. */
function unggahDokumen(form) {
  return jalankan_(function () {
    form = form || {};
    return dokumenUnggah_(sesi_(form.token), form);
  });
}

function jalankan_(fn) {
  try {
    return { ok: true, data: fn() };
  } catch (e) {
    if (e && e.untukPengguna) return { ok: false, pesan: e.message, kode: e.kode || '' };
    console.error(e && e.stack ? e.stack : String(e));
    return { ok: false, pesan: 'Terjadi kendala di server. Coba lagi sebentar lagi.', kode: 'SERVER' };
  }
}

function gagal_(pesan, kode) {
  const e = new Error(pesan);
  e.untukPengguna = true;
  e.kode = kode;
  throw e;
}

/* ───────────── Login & sesi ───────────── */

function login_(d) {
  const username = String(d.username || '').trim().toLowerCase().slice(0, 60);
  const password = String(d.password || '').slice(0, 200);
  if (!username || !password) gagal_('Isi username dan password.');

  const cache = CacheService.getScriptCache();
  const kunci = 'gagal_' + sidik_(username);
  const jumlah = Number(cache.get(kunci) || 0);
  if (jumlah >= MAKS_GAGAL_LOGIN) gagal_('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');

  const user = baca_('USERS').filter(function (u) { return u.Username.toLowerCase() === username; })[0];
  // Hash tetap dihitung walau username tidak ada, agar waktu respons tidak membocorkan daftar username.
  const cocok = cekSandi_(password, user ? user.Password : 'kosong$kosong');
  if (!user || !cocok) {
    cache.put(kunci, String(jumlah + 1), KUNCI_LOGIN_DETIK);
    gagal_('Username atau password salah.');
  }
  if (!user.Status) gagal_('Akun ini nonaktif. Hubungi Admin.');

  cache.remove(kunci);
  const hasil = keadaan_(user);
  hasil.token = buatToken_(user);
  return hasil;
}

function buatToken_(user) {
  const isi = Utilities.base64EncodeWebSafe(JSON.stringify({
    u: user.User_ID, v: sidik_(user.Password), x: Date.now() + SESI_JAM * 3600000
  })).replace(/=+$/, '');
  return isi + '.' + sidik_(isi);
}

/** Memeriksa token lalu membaca ulang pengguna, jadi perubahan role/status langsung berlaku. */
function sesi_(token) {
  const habis = 'Sesi berakhir. Silakan login kembali.';
  const bagian = String(token || '').split('.');
  if (bagian.length !== 2 || !samaAman_(sidik_(bagian[0]), bagian[1])) gagal_(habis, 'SESI');
  let b = bagian[0];
  while (b.length % 4) b += '=';
  const p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString());
  if (!(p.x > Date.now())) gagal_(habis, 'SESI');
  const user = cari_('USERS', p.u);
  // sidik password ikut di token: ganti password = semua sesi lama gugur
  if (!user || !user.Status || !samaAman_(sidik_(user.Password), p.v)) gagal_(habis, 'SESI');
  return user;
}

/* ───────────── Dokumen ───────────── */

/** Data yang dibutuhkan layar utama. ID file Drive sengaja tidak pernah dikirim. */
function keadaan_(saya) {
  const nama = {};
  baca_('USERS').forEach(function (u) { nama[u.User_ID] = u.Nama_Lengkap; });
  const pakai = {};
  const dokumen = [];
  baca_('DOKUMEN').forEach(function (d) {
    pakai[d.Kategori_ID] = true;
    if (!d.Status) return;
    dokumen.push({
      id: d.Dokumen_ID, nomor: d.Nomor_Dokumen, judul: d.Judul, kategori: d.Kategori_ID,
      tanggal: tanggalTeks_(d.Tanggal_Dokumen), keterangan: d.Keterangan, file: d.Nama_File,
      tipe: d.Tipe_File, kb: Number(d.Ukuran_KB) || 0, oleh: nama[d.Diunggah_Oleh] || '-',
      diunggah: tanggalTeks_(d.Tanggal_Upload),
      urut: d.Tanggal_Upload instanceof Date ? d.Tanggal_Upload.getTime() : 0,
      boleh: bolehUbah_(saya, d)
    });
  });
  dokumen.sort(function (a, b) { return b.urut - a.urut; });
  return {
    saya: { id: saya.User_ID, nama: saya.Nama_Lengkap, role: saya.Role },
    dokumen: dokumen,
    kategori: baca_('KATEGORI').map(function (k) {
      return { id: k.Kategori_ID, nama: k.Nama_Kategori, wajibNomor: k.Wajib_Nomor, aktif: k.Status, dipakai: !!pakai[k.Kategori_ID] };
    })
  };
}

function bolehUbah_(saya, dok) { return saya.Role === 'Admin' || dok.Diunggah_Oleh === saya.User_ID; }

function dokumenUnggah_(saya, form) {
  const file = form.file;
  const namaFile = file && typeof file.getName === 'function' ? namaFile_(file.getName()) : '';
  if (!namaFile) gagal_('Pilih file yang akan diunggah.');
  const ext = (namaFile.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(TIPE_FILE, ext)) {
    gagal_('Format file tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, JPG, atau PNG.');
  }
  validasiDokumen_(form, null);            // tolak lebih awal sebelum menulis ke Drive

  const berkas = DriveApp.getFolderById(prop_('FOLDER_ID'))
    .createFile(file.setName(namaFile).setContentType(TIPE_FILE[ext]));
  try {
    const ukuran = berkas.getSize();
    if (!ukuran) gagal_('File kosong. Periksa kembali file Anda.');
    if (ukuran > MAKS_MB * 1024 * 1024) gagal_('Ukuran file melebihi ' + MAKS_MB + ' MB.');
    return kunci_(function () {
      const isi = validasiDokumen_(form, null);   // periksa ulang di dalam kunci (cegah nomor ganda)
      isi.Dokumen_ID = id_('DOK');
      isi.Nama_File = namaFile;
      isi.File_ID = berkas.getId();
      isi.Tipe_File = ext.toUpperCase();
      isi.Ukuran_KB = Math.max(1, Math.round(ukuran / 1024));
      isi.Diunggah_Oleh = saya.User_ID;
      isi.Tanggal_Upload = new Date();
      isi.Status = true;
      tulis_('DOKUMEN', isi);
      return keadaan_(saya);
    });
  } catch (e) {
    berkas.setTrashed(true);
    throw e;
  }
}

function dokumenUbah_(saya, d) {
  return kunci_(function () {
    const dok = dokumenMilik_(saya, d.id);
    const isi = validasiDokumen_(d, dok);
    Object.keys(isi).forEach(function (k) { dok[k] = isi[k]; });
    tulis_('DOKUMEN', dok);
    return keadaan_(saya);
  });
}

function dokumenHapus_(saya, d) {
  return kunci_(function () {
    const dok = dokumenMilik_(saya, d.id);
    dok.Status = false;
    tulis_('DOKUMEN', dok);
    try {
      DriveApp.getFileById(dok.File_ID).setTrashed(true);
    } catch (e) {
      console.error('File ' + dok.Dokumen_ID + ' tidak dapat dipindah ke Sampah: ' + e.message);
    }
    return keadaan_(saya);
  });
}

/** File dikirim per bagian agar dokumen besar tidak melampaui batas respons. */
function dokumenUnduh_(saya, d) {
  const dok = cari_('DOKUMEN', d.id);
  if (!dok || !dok.Status) gagal_('Dokumen tidak ditemukan atau sudah dihapus.');
  let bytes;
  try {
    bytes = DriveApp.getFileById(dok.File_ID).getBlob().getBytes();
  } catch (e) {
    console.error('Gagal membaca file ' + dok.Dokumen_ID + ': ' + e.message);
    gagal_('File tidak dapat dibaca dari Drive. Hubungi Admin.');
  }
  const jumlah = Math.max(1, Math.ceil(bytes.length / BYTE_PER_BAGIAN));
  const ke = Math.min(Math.max(0, Math.floor(Number(d.bagian) || 0)), jumlah - 1);
  return {
    nama: dok.Nama_File,
    tipe: TIPE_FILE[dok.Tipe_File.toLowerCase()] || 'application/octet-stream',
    jumlah: jumlah,
    isi: Utilities.base64Encode(jumlah === 1 ? bytes : bytes.slice(ke * BYTE_PER_BAGIAN, (ke + 1) * BYTE_PER_BAGIAN))
  };
}

function dokumenMilik_(saya, id) {
  const dok = cari_('DOKUMEN', id);
  if (!dok || !dok.Status) gagal_('Dokumen tidak ditemukan atau sudah dihapus.');
  if (!bolehUbah_(saya, dok)) gagal_('Anda hanya dapat mengubah atau menghapus unggahan sendiri.');
  return dok;
}

function validasiDokumen_(d, lama) {
  const judul = teks_(d.judul, 250), nomor = teks_(d.nomor, 100);
  if (!judul) gagal_('Judul wajib diisi.');
  const kat = cari_('KATEGORI', d.kategori);
  if (!kat) gagal_('Pilih kategori dokumen.');
  if (!kat.Status && !(lama && lama.Kategori_ID === kat.Kategori_ID)) gagal_('Kategori ini sudah nonaktif. Pilih kategori lain.');
  if (kat.Wajib_Nomor) {
    if (!nomor) gagal_('Nomor dokumen wajib diisi untuk kategori ' + kat.Nama_Kategori + '.');
    const kembar = baca_('DOKUMEN').filter(function (x) {
      return x.Status && x.Kategori_ID === kat.Kategori_ID && ringkas_(x.Nomor_Dokumen) === ringkas_(nomor) &&
        !(lama && x.Dokumen_ID === lama.Dokumen_ID);
    })[0];
    if (kembar) gagal_('Nomor ini sudah dipakai oleh dokumen "' + kembar.Judul + '".');
  }
  return {
    Nomor_Dokumen: nomor, Judul: judul, Kategori_ID: kat.Kategori_ID,
    Tanggal_Dokumen: tanggalDari_(d.tanggal), Keterangan: teks_(d.keterangan, 1000)
  };
}

/* ───────────── Kategori ───────────── */

function kategoriSimpan_(saya, d) {
  return kunci_(function () {
    const nama = teks_(d.nama, 80);
    if (!nama) gagal_('Nama kategori wajib diisi.');
    const lama = d.id ? cari_('KATEGORI', d.id) : null;
    if (d.id && !lama) gagal_('Kategori tidak ditemukan.');
    const kembar = baca_('KATEGORI').some(function (k) {
      return ringkas_(k.Nama_Kategori) === ringkas_(nama) && !(lama && k.Kategori_ID === lama.Kategori_ID);
    });
    if (kembar) gagal_('Nama kategori sudah ada.');
    const kat = lama || { Kategori_ID: id_('KAT') };
    kat.Nama_Kategori = nama;
    kat.Wajib_Nomor = d.wajibNomor === true;
    kat.Status = d.aktif === true;
    tulis_('KATEGORI', kat);
    return keadaan_(saya);
  });
}

function kategoriHapus_(saya, d) {
  return kunci_(function () {
    const kat = cari_('KATEGORI', d.id);
    if (!kat) gagal_('Kategori tidak ditemukan.');
    // Dokumen yang sudah dihapus ikut dihitung karena masih bisa dipulihkan dari Sampah.
    if (baca_('DOKUMEN').some(function (x) { return x.Kategori_ID === kat.Kategori_ID; })) {
      gagal_('Kategori sudah dipakai dokumen, jadi hanya dapat dinonaktifkan.');
    }
    sheet_('KATEGORI').deleteRow(kat._baris);
    _MEMO = {};
    return keadaan_(saya);
  });
}

/* ───────────── Pengguna ───────────── */

function penggunaDaftar_() {
  return baca_('USERS').map(function (u) {
    return { id: u.User_ID, username: u.Username, nama: u.Nama_Lengkap, role: u.Role, aktif: u.Status };
  });
}

function penggunaSimpan_(saya, d) {
  return kunci_(function () {
    const username = String(d.username || '').trim().toLowerCase();
    const nama = teks_(d.nama, 120), password = String(d.password || '');
    if (!nama) gagal_('Nama lengkap wajib diisi.');
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      gagal_('Username harus 3–30 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.');
    }
    if (d.role !== 'Admin' && d.role !== 'Staf') gagal_('Pilih role pengguna.');
    const lama = d.id ? cari_('USERS', d.id) : null;
    if (d.id && !lama) gagal_('Pengguna tidak ditemukan.');
    if (!lama && !password) gagal_('Password wajib diisi untuk pengguna baru.');
    if (password && (password.length < 8 || password.length > 200)) gagal_('Password minimal 8 karakter.');
    const semua = baca_('USERS');
    if (semua.some(function (u) { return u.Username.toLowerCase() === username && !(lama && u.User_ID === lama.User_ID); })) {
      gagal_('Username sudah dipakai.');
    }
    const tetapAdmin = d.role === 'Admin' && d.aktif === true;
    if (lama && lama.Role === 'Admin' && lama.Status && !tetapAdmin &&
        semua.filter(function (u) { return u.Role === 'Admin' && u.Status; }).length < 2) {
      gagal_('Ini satu-satunya Admin aktif, jadi tidak dapat dinonaktifkan atau diubah menjadi Staf.');
    }
    const user = lama || { User_ID: id_('USR') };
    user.Username = username;
    user.Nama_Lengkap = nama;
    user.Role = d.role;
    user.Status = d.aktif === true;
    if (password) user.Password = hashSandi_(password);
    tulis_('USERS', user);
    const hasil = { pengguna: penggunaDaftar_() };
    // Mengganti password sendiri menggugurkan token lama, jadi beri token baru.
    if (user.User_ID === saya.User_ID && user.Status) hasil.token = buatToken_(user);
    return hasil;
  });
}

/* ───────────── Google Sheets ───────────── */

let _SS = null;
let _MEMO = {};    // isi Sheet, dibaca sekali per eksekusi

function sheet_(nama) {
  if (!_SS) {
    const id = prop_('SPREADSHEET_ID');
    if (!id) gagal_('Aplikasi belum disiapkan. Jalankan setupAppEnvironment() di editor Apps Script.');
    _SS = SpreadsheetApp.openById(id);
  }
  const sh = _SS.getSheetByName(nama);
  if (!sh) throw new Error('Sheet ' + nama + ' tidak ditemukan.');
  return sh;
}

function baca_(nama) {
  if (_MEMO[nama]) return _MEMO[nama];
  const kolom = Object.keys(SKEMA[nama]);
  const hasil = [];
  sheet_(nama).getDataRange().getValues().forEach(function (r, i) {
    if (i === 0 || String(r[0]).trim() === '') return;
    const o = { _baris: i + 1 };
    kolom.forEach(function (k, j) {
      const f = SKEMA[nama][k], v = r[j];
      o[k] = f === '@' ? String(v === undefined ? '' : v).trim() : f === 'General' ? /^true$/i.test(String(v)) : v;
    });
    hasil.push(o);
  });
  return (_MEMO[nama] = hasil);
}

function cari_(nama, id) {
  const kunci = Object.keys(SKEMA[nama])[0];
  return baca_(nama).filter(function (o) { return o[kunci] === String(id || ''); })[0] || null;
}

/** Menambah baris baru, atau menimpa baris lama bila objek punya _baris. */
function tulis_(nama, o) {
  const sh = sheet_(nama), kolom = Object.keys(SKEMA[nama]);
  const baris = o._baris || sh.getLastRow() + 1;
  if (baris > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
  const nilai = kolom.map(function (k) {
    const v = o[k];
    if (v === undefined || v === null) return '';
    // Spasi di depan mencegah teks "=..." dijalankan sebagai rumus; dipangkas lagi saat dibaca.
    return typeof v === 'string' && v.charAt(0) === '=' ? ' ' + v : v;
  });
  sh.getRange(baris, 1, 1, kolom.length)
    .setNumberFormats([kolom.map(function (k) { return SKEMA[nama][k]; })])
    .setValues([nilai]);
  _MEMO = {};
}

function kunci_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) gagal_('Server sedang sibuk. Coba lagi sebentar lagi.');
  try {
    _MEMO = {};      // baca ulang data terbaru setelah kunci didapat
    const hasil = fn();
    SpreadsheetApp.flush();
    return hasil;
  } finally {
    lock.releaseLock();
  }
}

/* ───────────── Pembantu ───────────── */

function id_(awalan) { return awalan + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase(); }
function teks_(v, maks) { return String(v === undefined || v === null ? '' : v).trim().slice(0, maks); }
function ringkas_(v) { return String(v).toLowerCase().replace(/\s+/g, ''); }
function namaFile_(v) { return String(v || '').replace(/^.*[\\\/]/, '').replace(/[\u0000-\u001f<>:"|?*]/g, '').trim().slice(-180); }
function tanggalTeks_(v) { return v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : ''; }

function tanggalDari_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const cek = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!cek || cek.toISOString().slice(0, 10) !== s || +m[1] < 1900) gagal_('Tanggal dokumen tidak valid.');
  return Utilities.parseDate(s, ZONA, 'yyyy-MM-dd');
}

/* ───────────── Rahasia: hanya di Script Properties ───────────── */

let _PROP = null;
function prop_(k) {
  if (!_PROP) _PROP = PropertiesService.getScriptProperties().getProperties();
  return _PROP[k] || '';
}
function setProp_(k, v) {
  PropertiesService.getScriptProperties().setProperty(k, String(v));
  _PROP = null;
}

function acak_(n) {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  while (s.length < n) {
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid())
      .forEach(function (b) { if (s.length < n) s += huruf[(b & 0xff) % huruf.length]; });
  }
  return s;
}

function hmac_(teks, kunci) {
  return Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(teks, kunci, Utilities.Charset.UTF_8)).replace(/=+$/, '');
}

function sidik_(teks) {
  const rahasia = prop_('SESSION_SECRET');
  if (!rahasia) gagal_('Aplikasi belum disiapkan. Jalankan setupAppEnvironment() di editor Apps Script.');
  return hmac_(teks, rahasia);
}

/** Format tersimpan: salt$hash. PASSWORD_KEY membuat hash di Sheet tidak berguna tanpa akses ke skrip. */
function hashSandi_(sandi, salt) {
  const rahasia = prop_('PASSWORD_KEY');
  if (!rahasia) throw new Error('PASSWORD_KEY belum ada.');
  salt = salt || acak_(16);
  let h = sandi;
  for (let i = 0; i < 300; i++) h = hmac_(h + salt, rahasia + salt);
  return salt + '$' + h;
}
function cekSandi_(sandi, tersimpan) { return samaAman_(hashSandi_(sandi, String(tersimpan).split('$')[0]), tersimpan); }

function samaAman_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ───────────── Dijalankan manual dari editor ───────────── */

/** Menolak panggilan dari browser: pengunjung web app tidak pernah sama dengan pemilik skrip. */
function pastikanPemilik_() {
  const aktif = Session.getActiveUser().getEmail();
  if (!aktif || aktif !== Session.getEffectiveUser().getEmail()) throw new Error('Hanya dapat dijalankan pemilik dari editor Apps Script.');
}

function setupAppEnvironment() {
  pastikanPemilik_();
  if (!prop_('SESSION_SECRET')) setProp_('SESSION_SECRET', acak_(64));
  if (!prop_('PASSWORD_KEY')) setProp_('PASSWORD_KEY', acak_(64));

  if (!prop_('ROOT_ID')) setProp_('ROOT_ID', DriveApp.createFolder(NAMA_APP).getId());
  const root = DriveApp.getFolderById(prop_('ROOT_ID'));
  if (!prop_('FOLDER_ID')) setProp_('FOLDER_ID', root.createFolder('Berkas Dokumen').getId());

  let ss;
  if (prop_('SPREADSHEET_ID')) {
    ss = SpreadsheetApp.openById(prop_('SPREADSHEET_ID'));
  } else {
    ss = SpreadsheetApp.create('Database ' + NAMA_APP);
    setProp_('SPREADSHEET_ID', ss.getId());
    DriveApp.getFileById(ss.getId()).moveTo(root);
  }
  ss.setSpreadsheetTimeZone(ZONA);

  Object.keys(SKEMA).forEach(function (nama) {
    if (ss.getSheetByName(nama)) return;
    const kolom = Object.keys(SKEMA[nama]);
    const sh = ss.insertSheet(nama);
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  ss.getSheets().forEach(function (sh) {     // buang Sheet1 bawaan yang kosong
    if (!SKEMA[sh.getName()] && sh.getLastRow() === 0) ss.deleteSheet(sh);
  });

  _SS = ss;
  _MEMO = {};
  if (!baca_('KATEGORI').length) {
    tulis_('KATEGORI', { Kategori_ID: id_('KAT'), Nama_Kategori: 'Surat Keputusan (SK)', Wajib_Nomor: true, Status: true });
    tulis_('KATEGORI', { Kategori_ID: id_('KAT'), Nama_Kategori: 'Dokumen Internal', Wajib_Nomor: false, Status: true });
  }
  if (!baca_('USERS').length) {
    const sandi = acak_(12);
    tulis_('USERS', { User_ID: id_('USR'), Username: 'admin', Password: hashSandi_(sandi), Nama_Lengkap: 'Administrator', Role: 'Admin', Status: true });
    Logger.log('AKUN ADMIN PERTAMA (hanya tampil sekali, segera ganti setelah login)');
    Logger.log('Username: admin');
    Logger.log('Password: ' + sandi);
  } else {
    Logger.log('Akun sudah ada, password tidak diubah. Lupa password? Jalankan resetSandiAdmin().');
  }
  SpreadsheetApp.flush();
  Logger.log('Folder Drive: ' + root.getUrl());
  Logger.log('Database: ' + ss.getUrl());
  Logger.log('Setup selesai.');
}

function resetSandiAdmin() {
  pastikanPemilik_();
  kunci_(function () {
    const admin = baca_('USERS').filter(function (u) { return u.Role === 'Admin'; })
      .sort(function (a, b) { return Number(b.Status) - Number(a.Status); })[0];
    if (!admin) throw new Error('Tidak ada pengguna dengan role Admin di Sheet USERS.');
    const sandi = acak_(12);
    admin.Password = hashSandi_(sandi);
    admin.Status = true;
    tulis_('USERS', admin);
    CacheService.getScriptCache().remove('gagal_' + sidik_(admin.Username.toLowerCase()));
    Logger.log('Username: ' + admin.Username);
    Logger.log('Password baru: ' + sandi);
  });
}

function keluarkanSemua() {
  pastikanPemilik_();
  setProp_('SESSION_SECRET', acak_(64));
  Logger.log('Semua sesi login diakhiri.');
}
