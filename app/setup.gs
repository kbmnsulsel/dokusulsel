/**
 * ARSIP SK DAN DOKUMEN INTERNAL - setup.gs
 * Skema database dan fungsi yang dijalankan manual dari editor oleh pemilik skrip:
 *
 *   setupDatabase()    pemasangan pertama, aman dijalankan ulang
 *   resetSandiAdmin()  bila password Admin lupa
 *   keluarkanSemua()   mengakhiri semua sesi login
 */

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

/* ───────────── Dijalankan manual dari editor ───────────── */

/** Menolak panggilan dari browser: pengunjung web app tidak pernah sama dengan pemilik skrip. */
function pastikanPemilik_() {
  const aktif = Session.getActiveUser().getEmail();
  if (!aktif || aktif !== Session.getEffectiveUser().getEmail()) throw new Error('Hanya dapat dijalankan pemilik dari editor Apps Script.');
}

function setupDatabase() {
  pastikanPemilik_();
  const terikat = SpreadsheetApp.getActiveSpreadsheet();
  if (!prop_('SPREADSHEET_ID')) {
    if (!terikat) throw new Error('Buka skrip ini dari spreadsheet: menu Ekstensi > Apps Script.');
    setProp_('SPREADSHEET_ID', terikat.getId());
  }
  const ss = SpreadsheetApp.openById(prop_('SPREADSHEET_ID'));
  ss.setSpreadsheetTimeZone(ZONA);

  if (!prop_('SESSION_SECRET')) setProp_('SESSION_SECRET', acak_(64));
  if (!prop_('PASSWORD_KEY')) setProp_('PASSWORD_KEY', acak_(64));
  if (!prop_('FOLDER_ID')) setProp_('FOLDER_ID', DriveApp.createFolder('Berkas ' + NAMA_APP).getId());

  Object.keys(SKEMA).forEach(function (sheetName) {
    if (!ss.getSheetByName(sheetName)) {
      const kolom = Object.keys(SKEMA[sheetName]);
      const sh = ss.insertSheet(sheetName);
      sh.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    Logger.log('Sheet ' + sheetName + ' berhasil dibuat / diverifikasi');
  });
  ss.getSheets().forEach(function (sh) {     // buang Sheet bawaan yang masih kosong
    if (!SKEMA[sh.getName()] && sh.getLastRow() === 0) ss.deleteSheet(sh);
  });

  _SS = ss;
  _MENULIS = true;     // baca langsung dari Sheet, bukan cache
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
  Object.keys(SKEMA).forEach(invalidateCache_);
  _BERUBAH = {};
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
