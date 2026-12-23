// Tiruan layanan Google secukupnya untuk menjalankan app/setup.gs dan app/code.gs di Node.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const APP = path.join(__dirname, '..', 'app');
const bertanda = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const buf = v => typeof v === 'string' ? Buffer.from(v, 'utf8') : Buffer.from(v.map(b => b & 255));

class Blob_ {
  constructor(b, nama, tipe) { this.b = b; this.n = nama; this.t = tipe; }
  getName() { return this.n; } setName(n) { this.n = n; return this; }
  getContentType() { return this.t; } setContentType(t) { this.t = t; return this; }
  getBytes() { return bertanda(this.b); } getDataAsString() { return this.b.toString('utf8'); }
}

module.exports = function buat() {
  const props = {}, cache = {}, log = [], file = {}, buku = {}, aktif = { email: 'pemilik@contoh.id' };
  let n = 0;
  const sheet = nama => {
    const g = [], fmt = [];
    return {
      baca: 0, g, getName: () => nama, getLastRow: () => g.length, getMaxRows: () => 1000, setFrozenRows() {},
      insertRowsAfter() {}, deleteRow(r) { g.splice(r - 1, 1); },
      getDataRange() { return { getValues: () => { this.baca++; return g.map(r => r.slice()); } }; },
      getRange: (r, c, h, w) => {
        const o = {
          setNumberFormats(f) { fmt[r] = f[0]; return o; }, setFontWeight() { return o; },
          setValues(v) {
            if (v[0].length !== w) throw new Error('lebar salah');
            g[r - 1] = v[0].map((x, i) => {   // perilaku Sheets: teks angka jadi Number kecuali berformat '@'
              if (typeof x === 'string' && x[0] === '=') return '#RUMUS!';
              if (typeof x === 'string' && x !== '' && !isNaN(x) && !(fmt[r] && fmt[r][i] === '@')) return Number(x);
              return x;
            });
            return o;
          }
        };
        return o;
      }
    };
  };
  const berkas = (id, blob) => ({ id, blob, trashed: false, getId: () => id, getSize: () => blob.b.length, getBlob: () => blob, moveTo() {}, setTrashed(t) { this.trashed = t; } });
  const folder = id => ({ getId: () => id, getUrl: () => 'url:' + id, createFolder: () => folder('F' + ++n), createFile(b) { const f = berkas('B' + ++n, b); file[f.id] = f; return f; } });
  const ctx = vm.createContext({
    console: { warn: m => log.push('ERR ' + m), error: m => log.push('ERR ' + m) }, Logger: { log: m => log.push(m) },
    PropertiesService: { getScriptProperties: () => ({ getProperties: () => ({ ...props }), setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; },
      getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])),
      putAll: o => { for (const k in o) { if (Buffer.byteLength(o[k]) > 102400) throw new Error('nilai cache terlalu besar'); cache[k] = o[k]; } } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => aktif.email }), getEffectiveUser: () => ({ getEmail: () => 'pemilik@contoh.id' }) },
    DriveApp: { createFolder: () => folder('F' + ++n), getFolderById: folder, getFileById: id => { if (!file[id]) throw new Error('tidak ada'); return file[id]; } },
    SpreadsheetApp: {
      flush() {}, openById: id => buku[id],
      getActiveSpreadsheet() {
        const id = 'S1'; if (buku[id]) return buku[id]; let s = [sheet('Sheet1')];
        return (buku[id] = { getId: () => id, getUrl: () => 'url:' + id, setSpreadsheetTimeZone() {}, getSheets: () => s.slice(),
          getSheetByName: x => s.find(y => y.getName() === x) || null, insertSheet: x => { const y = sheet(x); s.push(y); return y; }, deleteSheet: x => { s = s.filter(y => y !== x); } });
      }
    },
    Utilities: {
      Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 1 }, getUuid: () => crypto.randomUUID(),
      computeDigest: (a, s) => bertanda(crypto.createHash('sha256').update(s).digest()),
      computeHmacSha256Signature: (v, k) => bertanda(crypto.createHmac('sha256', k).update(v, 'utf8').digest()),
      base64Encode: v => buf(v).toString('base64'),
      base64EncodeWebSafe: v => buf(v).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64DecodeWebSafe: s => bertanda(Buffer.from(s, 'base64url')),
      newBlob: v => new Blob_(buf(v)),
      formatDate: d => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10),
      parseDate: s => new Date(s + 'T00:00:00+08:00')
    }
  });
  // vm punya Date sendiri; samakan agar instanceof Date benar
  ctx.Date = Date;
  vm.runInContext(['setup.gs', 'code.gs'].map(f => fs.readFileSync(path.join(APP, f), 'utf8')).join('\n'), ctx);
  // Setiap panggilan = eksekusi baru, seperti di Apps Script
  const panggil = (f, ...a) => { vm.runInContext('_SS=null;_MEMO={};_PROP=null;_MENULIS=false;_BERUBAH={}', ctx); const r = ctx[f](...a); return r === undefined ? r : JSON.parse(JSON.stringify(r)); };
  const halaman = () => fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  return { panggil, halaman, props, log, file, aktif, cache, sheet: x => buku[props.SPREADSHEET_ID].getSheetByName(x), tabel: x => buku[props.SPREADSHEET_ID].getSheetByName(x).g, blob: (b, nm) => new Blob_(Buffer.from(b), nm, '') };
};
