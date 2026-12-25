import { MenuItem, RestaurantConfig } from '../types';

function toGasJson(value: unknown, indent = 2): string {
  return JSON.stringify(value, null, indent);
}

export function generateCodeGs(config: RestaurantConfig, menu: MenuItem[]): string {
  const menuRows = menu.map((item) => [
    item.kode,
    item.nama,
    item.kategori,
    item.harga,
    item.stok,
    item.tersedia ? 'YA' : 'TIDAK',
    item.deskripsi || '',
  ]);

  const settingsRows = [
    ['namaRestoran', config.namaRestoran, 'Nama rumah makan di header & struk'],
    ['slogan', config.slogan, 'Slogan singkat di bawah nama RM'],
    ['alamat', config.alamat, 'Alamat lengkap rumah makan'],
    ['telepon', config.telepon, 'Nomor telepon atau WhatsApp'],
    ['namaKasirDefault', config.namaKasirDefault, 'Nama kasir bawaan'],
    ['aktifPajak', config.aktifPajak ? 'YA' : 'TIDAK', 'Aktifkan pajak PB1 (YA/TIDAK)'],
    ['pajakPersen', config.pajakPersen, 'Persentase pajak PB1 (%)'],
    ['biayaBungkus', config.biayaBungkus, 'Biaya tambahan pesanan bungkus (Rp)'],
    ['jumlahMeja', config.jumlahMeja, 'Jumlah meja makan di tempat'],
    ['lebarStruk', config.lebarStruk, 'Ukuran kertas thermal (58mm / 80mm)'],
    ['footerStruk', config.footerStruk, 'Kalimat penutup di struk'],
  ];

  return `/**
 * ============================================================================
 * SISTEM KASIR & MANAJEMEN RUMAH MAKAN PADANG (GOOGLE APPS SCRIPT)
 * Restoran : ${config.namaRestoran}
 * Alamat   : ${config.alamat}
 *
 * CARA PAKAI SINGKAT:
 * 1. Tempel file ini sebagai "Code.gs" di Extensions > Apps Script.
 * 2. Buat file HTML bernama "Index" lalu tempel isi file "Index.html".
 * 3. Jalankan fungsi "setupSheets" satu kali & izinkan akses.
 * 4. Klik Deploy > New deployment > Web app (Akses: Anyone / Only myself).
 * ============================================================================
 */

const SHEET_MENU = 'Menu';
const SHEET_TRANSAKSI = 'Transaksi';
const SHEET_DETAIL = 'Detail_Transaksi';
const SHEET_PENGATURAN = 'Pengaturan';
const TIMEZONE = 'Asia/Jakarta';

const INITIAL_MENU = ${toGasJson(menuRows, 2)};

const INITIAL_SETTINGS = ${toGasJson(settingsRows, 2)};

/**
 * Menambahkan menu khusus di Google Sheets saat spreadsheet dibuka.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Kasir Padang')
    .addItem('1. Siapkan Sheet Awal', 'setupSheets')
    .addItem('2. Ringkasan Omzet Hari Ini', 'tampilkanRingkasanHariIni')
    .addToUi();
}

/**
 * Membuka antarmuka Web App (Index.html).
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('${config.namaRestoran.replace(/'/g, "\\'")} - Kasir')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Inisialisasi otomatis 4 sheet utama beserta header & data awal.
 * Aman dijalankan ulang (tidak menimpa data yang sudah ada).
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Sheet Menu
  let shMenu = ss.getSheetByName(SHEET_MENU);
  if (!shMenu) {
    shMenu = ss.insertSheet(SHEET_MENU);
    shMenu.appendRow(['Kode', 'Nama Menu', 'Kategori', 'Harga', 'Stok', 'Tersedia', 'Deskripsi']);
    if (INITIAL_MENU.length > 0) {
      shMenu.getRange(2, 1, INITIAL_MENU.length, 7).setValues(INITIAL_MENU);
    }
    formatHeader_(shMenu, 7, '#8F1D21');
    shMenu.getRange(2, 4, Math.max(INITIAL_MENU.length, 100), 1).setNumberFormat('#,##0');
    shMenu.setFrozenRows(1);
    shMenu.autoResizeColumns(1, 7);
  }

  // 2. Sheet Transaksi
  let shTx = ss.getSheetByName(SHEET_TRANSAKSI);
  if (!shTx) {
    shTx = ss.insertSheet(SHEET_TRANSAKSI);
    shTx.appendRow([
      'Nomor Struk',
      'Tanggal',
      'Waktu',
      'Kasir',
      'Tipe Layanan',
      'No Meja',
      'Metode Bayar',
      'Subtotal',
      'Biaya Bungkus',
      'Pajak',
      'Diskon',
      'Total',
      'Uang Diterima',
      'Kembalian',
      'Catatan',
    ]);
    formatHeader_(shTx, 15, '#18181B');
    shTx.getRange(2, 8, 500, 7).setNumberFormat('#,##0');
    shTx.setFrozenRows(1);
    shTx.autoResizeColumns(1, 15);
  }

  // 3. Sheet Detail_Transaksi
  let shDet = ss.getSheetByName(SHEET_DETAIL);
  if (!shDet) {
    shDet = ss.insertSheet(SHEET_DETAIL);
    shDet.appendRow([
      'Nomor Struk',
      'Tanggal',
      'Kode Menu',
      'Nama Menu',
      'Kategori',
      'Harga Satuan',
      'Qty',
      'Subtotal',
      'Catatan Item',
    ]);
    formatHeader_(shDet, 9, '#18181B');
    shDet.getRange(2, 6, 1000, 1).setNumberFormat('#,##0');
    shDet.getRange(2, 8, 1000, 1).setNumberFormat('#,##0');
    shDet.setFrozenRows(1);
    shDet.autoResizeColumns(1, 9);
  }

  // 4. Sheet Pengaturan
  let shSet = ss.getSheetByName(SHEET_PENGATURAN);
  if (!shSet) {
    shSet = ss.insertSheet(SHEET_PENGATURAN);
    shSet.appendRow(['Kunci', 'Nilai', 'Keterangan']);
    shSet.getRange(2, 1, INITIAL_SETTINGS.length, 3).setValues(INITIAL_SETTINGS);
    formatHeader_(shSet, 3, '#8F1D21');
    shSet.setFrozenRows(1);
    shSet.autoResizeColumns(1, 3);
  }

  return { ok: true, pesan: 'Semua sheet berhasil disiapkan.' };
}

/**
 * Styling header tabel di Google Sheets.
 */
function formatHeader_(sheet, numCols, hexBg) {
  const headerRange = sheet.getRange(1, 1, 1, numCols);
  headerRange
    .setBackground(hexBg)
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('left');
}

/**
 * Mengambil pengaturan, daftar menu, dan ringkasan transaksi hari ini.
 */
function getInitialData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(SHEET_MENU)) {
    setupSheets();
  }
  return {
    config: getPengaturan(),
    menu: getMenu(),
    riwayat: getRiwayatTransaksi(100),
    ringkasan: getLaporanHarian(),
  };
}

/**
 * Membaca pengaturan dari sheet Pengaturan menjadi objek.
 */
function getPengaturan() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PENGATURAN);
  const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues() : [];
  const cfg = {};
  rows.forEach(function (r) {
    const key = String(r[0] || '').trim();
    const val = r[1];
    if (!key) return;
    if (key === 'aktifPajak') {
      cfg[key] = String(val).toUpperCase() === 'YA';
    } else if (['pajakPersen', 'biayaBungkus', 'jumlahMeja'].indexOf(key) !== -1) {
      cfg[key] = Number(val) || 0;
    } else {
      cfg[key] = String(val == null ? '' : val);
    }
  });
  return cfg;
}

/**
 * Mengambil daftar menu dari sheet Menu.
 */
function getMenu() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MENU);
  if (!sh || sh.getLastRow() <= 1) return [];
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues();
  return values
    .filter(function (row) {
      return row[0] && row[1];
    })
    .map(function (row) {
      return {
        kode: String(row[0]).trim(),
        nama: String(row[1]).trim(),
        kategori: String(row[2] || 'Lauk Utama').trim(),
        harga: Number(row[3]) || 0,
        stok: Number(row[4]) || 0,
        tersedia: String(row[5] || 'YA').toUpperCase() === 'YA',
        deskripsi: String(row[6] || ''),
      };
    });
}

/**
 * Menyimpan transaksi baru dengan LockService agar nomor struk tidak bentrok
 * saat dipakai di dua HP/tablet kasir sekaligus.
 */
function simpanTransaksi(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
      throw new Error('Keranjang pesanan tidak boleh kosong.');
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const shTx = ss.getSheetByName(SHEET_TRANSAKSI);
    const shDet = ss.getSheetByName(SHEET_DETAIL);
    const shMenu = ss.getSheetByName(SHEET_MENU);
    const cfg = getPengaturan();

    const now = new Date();
    const tanggalStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
    const waktuStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
    const dateStamp = Utilities.formatDate(now, TIMEZONE, 'yyyyMMdd');
    const nomorStruk = buatNomorStruk_(shTx, dateStamp);

    // Hitung ulang di server agar nominal selalu valid
    let subtotal = 0;
    const detailRows = [];
    const qtyByKode = {};

    payload.items.forEach(function (it) {
      const qty = Math.max(1, Number(it.qty) || 1);
      const harga = Math.max(0, Number(it.harga) || 0);
      const itemSubtotal = harga * qty;
      subtotal += itemSubtotal;

      const kode = String(it.kode || '');
      qtyByKode[kode] = (qtyByKode[kode] || 0) + qty;

      detailRows.push([
        nomorStruk,
        tanggalStr,
        kode,
        String(it.nama || ''),
        String(it.kategori || ''),
        harga,
        qty,
        itemSubtotal,
        String(it.catatan || ''),
      ]);
    });

    const tipeLayanan = String(payload.tipeLayanan || 'Makan di Tempat');
    const biayaBungkus = tipeLayanan === 'Bungkus' ? Number(cfg.biayaBungkus) || 0 : 0;
    const diskon = Math.max(0, Number(payload.diskon) || 0);
    const dasarPajak = Math.max(0, subtotal - diskon);
    const pajak = cfg.aktifPajak ? Math.round((dasarPajak * (Number(cfg.pajakPersen) || 0)) / 100) : 0;
    const total = Math.max(0, dasarPajak + biayaBungkus + pajak);

    const metodeBayar = String(payload.metodeBayar || 'Tunai');
    const uangDiterima =
      metodeBayar === 'Tunai' ? Math.max(total, Number(payload.uangDiterima) || total) : total;
    const kembalian = metodeBayar === 'Tunai' ? Math.max(0, uangDiterima - total) : 0;

    shTx.appendRow([
      nomorStruk,
      tanggalStr,
      waktuStr,
      String(payload.kasir || cfg.namaKasirDefault || 'Kasir'),
      tipeLayanan,
      String(payload.nomorMeja || '-'),
      metodeBayar,
      subtotal,
      biayaBungkus,
      pajak,
      diskon,
      total,
      uangDiterima,
      kembalian,
      String(payload.catatanUmum || ''),
    ]);

    if (detailRows.length > 0) {
      shDet.getRange(shDet.getLastRow() + 1, 1, detailRows.length, 9).setValues(detailRows);
    }

    // Kurangi stok otomatis pada sheet Menu
    kurangiStokMenu_(shMenu, qtyByKode);

    return {
      ok: true,
      nomorStruk: nomorStruk,
      tanggal: tanggalStr,
      waktu: waktuStr,
      subtotal: subtotal,
      biayaBungkus: biayaBungkus,
      pajak: pajak,
      diskon: diskon,
      total: total,
      uangDiterima: uangDiterima,
      kembalian: kembalian,
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Membuat nomor struk berurutan harian: RM-YYYYMMDD-001
 */
function buatNomorStruk_(shTx, dateStamp) {
  const prefix = 'RM-' + dateStamp + '-';
  if (shTx.getLastRow() <= 1) return prefix + '001';

  const codes = shTx.getRange(2, 1, shTx.getLastRow() - 1, 1).getValues();
  let maxSeq = 0;
  codes.forEach(function (r) {
    const str = String(r[0] || '');
    if (str.indexOf(prefix) === 0) {
      const seq = parseInt(str.slice(prefix.length), 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  });

  return prefix + String(maxSeq + 1).padStart(3, '0');
}

/**
 * Mengurangi stok menu setelah transaksi berhasil.
 */
function kurangiStokMenu_(shMenu, qtyByKode) {
  if (!shMenu || shMenu.getLastRow() <= 1) return;
  const range = shMenu.getRange(2, 1, shMenu.getLastRow() - 1, 6);
  const rows = range.getValues();
  let changed = false;

  for (let i = 0; i < rows.length; i++) {
    const kode = String(rows[i][0] || '').trim();
    if (qtyByKode[kode]) {
      const stokBaru = Math.max(0, (Number(rows[i][4]) || 0) - qtyByKode[kode]);
      rows[i][4] = stokBaru;
      if (stokBaru === 0) {
        rows[i][5] = 'TIDAK';
      }
      changed = true;
    }
  }

  if (changed) {
    range.setValues(rows);
  }
}

/**
 * Mengambil riwayat transaksi terbaru.
 */
function getRiwayatTransaksi(limit) {
  const shTx = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TRANSAKSI);
  if (!shTx || shTx.getLastRow() <= 1) return [];

  const maxRows = Math.min(shTx.getLastRow() - 1, Number(limit) || 100);
  const startRow = shTx.getLastRow() - maxRows + 1;
  const values = shTx.getRange(startRow, 1, maxRows, 15).getValues();

  return values
    .reverse()
    .map(function (r) {
      return {
        nomorStruk: String(r[0]),
        tanggal: formatTanggalCell_(r[1]),
        waktu: String(r[2]),
        kasir: String(r[3]),
        tipeLayanan: String(r[4]),
        nomorMeja: String(r[5]),
        metodeBayar: String(r[6]),
        subtotal: Number(r[7]) || 0,
        biayaBungkus: Number(r[8]) || 0,
        pajak: Number(r[9]) || 0,
        diskon: Number(r[10]) || 0,
        total: Number(r[11]) || 0,
        uangDiterima: Number(r[12]) || 0,
        kembalian: Number(r[13]) || 0,
        catatan: String(r[14] || ''),
      };
    });
}

/**
 * Menghitung ringkasan penjualan hari ini + menu terlaris.
 */
function getLaporanHarian(tanggalTarget) {
  const today = tanggalTarget || Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const shTx = ss.getSheetByName(SHEET_TRANSAKSI);
  const shDet = ss.getSheetByName(SHEET_DETAIL);

  let omzet = 0;
  let jumlahTransaksi = 0;
  const perMetode = {};

  if (shTx && shTx.getLastRow() > 1) {
    const txRows = shTx.getRange(2, 1, shTx.getLastRow() - 1, 12).getValues();
    txRows.forEach(function (r) {
      if (formatTanggalCell_(r[1]) === today) {
        const total = Number(r[11]) || 0;
        const metode = String(r[6] || 'Lainnya');
        omzet += total;
        jumlahTransaksi += 1;
        perMetode[metode] = (perMetode[metode] || 0) + total;
      }
    });
  }

  const perMenu = {};
  if (shDet && shDet.getLastRow() > 1) {
    const detRows = shDet.getRange(2, 1, shDet.getLastRow() - 1, 8).getValues();
    detRows.forEach(function (r) {
      if (formatTanggalCell_(r[1]) === today) {
        const nama = String(r[3] || '');
        const qty = Number(r[6]) || 0;
        perMenu[nama] = (perMenu[nama] || 0) + qty;
      }
    });
  }

  const menuTerlaris = Object.keys(perMenu)
    .map(function (nama) {
      return { nama: nama, qty: perMenu[nama] };
    })
    .sort(function (a, b) {
      return b.qty - a.qty;
    })
    .slice(0, 5);

  return {
    tanggal: today,
    omzet: omzet,
    jumlahTransaksi: jumlahTransaksi,
    rataRataOrder: jumlahTransaksi > 0 ? Math.round(omzet / jumlahTransaksi) : 0,
    perMetode: perMetode,
    menuTerlaris: menuTerlaris,
  };
}

/**
 * Tambah atau perbarui satu baris menu berdasarkan kode.
 */
function simpanMenu(item) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MENU);
  const kode = String(item.kode || '').trim().toUpperCase();
  if (!kode || !item.nama) {
    throw new Error('Kode dan nama menu wajib diisi.');
  }

  const rowValues = [
    kode,
    String(item.nama).trim(),
    String(item.kategori || 'Lauk Utama'),
    Number(item.harga) || 0,
    Number(item.stok) || 0,
    item.tersedia ? 'YA' : 'TIDAK',
    String(item.deskripsi || ''),
  ];

  if (sh.getLastRow() > 1) {
    const codes = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < codes.length; i++) {
      if (String(codes[i][0]).trim().toUpperCase() === kode) {
        sh.getRange(i + 2, 1, 1, 7).setValues([rowValues]);
        return { ok: true, mode: 'update' };
      }
    }
  }

  sh.appendRow(rowValues);
  return { ok: true, mode: 'tambah' };
}

/**
 * Menghapus menu berdasarkan kode.
 */
function hapusMenu(kodeTarget) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MENU);
  if (!sh || sh.getLastRow() <= 1) return { ok: false };
  const target = String(kodeTarget || '').trim().toUpperCase();
  const codes = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();

  for (let i = codes.length - 1; i >= 0; i--) {
    if (String(codes[i][0]).trim().toUpperCase() === target) {
      sh.deleteRow(i + 2);
      return { ok: true };
    }
  }
  return { ok: false };
}

/**
 * Dialog ringkasan harian langsung dari toolbar Google Sheets.
 */
function tampilkanRingkasanHariIni() {
  const lap = getLaporanHarian();
  const ui = SpreadsheetApp.getUi();
  const lines = [
    'Tanggal          : ' + lap.tanggal,
    'Jumlah Transaksi : ' + lap.jumlahTransaksi,
    'Total Omzet      : Rp ' + lap.omzet.toLocaleString('id-ID'),
    'Rata-rata Order  : Rp ' + lap.rataRataOrder.toLocaleString('id-ID'),
  ];
  ui.alert('Ringkasan Penjualan Hari Ini', lines.join('\\n'), ui.ButtonSet.OK);
}

function formatTanggalCell_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, TIMEZONE, 'yyyy-MM-dd');
  }
  return String(value || '').slice(0, 10);
}
`;
}

export function generateIndexHtml(config: RestaurantConfig): string {
  const escName = config.namaRestoran
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const receiptWidth = config.lebarStruk === '58mm' ? '58mm' : '80mm';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escName} — Kasir</title>
  <style>
    :root {
      --bg: #f8f7f4;
      --surface: #ffffff;
      --line: #e5e3dd;
      --text: #18181b;
      --muted: #57534e;
      --accent: #8f1d21;
      --accent-hover: #741619;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      font-size: 14px;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--line);
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .brand { font-weight: 700; font-size: 16px; }
    nav { display: flex; gap: 6px; }
    .tab-btn {
      border: 1px solid transparent;
      background: transparent;
      padding: 7px 14px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
      color: var(--muted);
    }
    .tab-btn.active {
      background: #f1efea;
      color: var(--text);
      border-color: var(--line);
    }
    main { max-width: 1280px; margin: 0 auto; padding: 20px; }
    .pos-grid {
      display: grid;
      grid-template-columns: 1fr 370px;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 900px) {
      .pos-grid { grid-template-columns: 1fr; }
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 16px;
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
      align-items: center;
    }
    .search {
      flex: 1;
      min-width: 180px;
      padding: 9px 12px;
      border: 1px solid var(--line);
      border-radius: 6px;
      font-size: 14px;
    }
    .cat-btn {
      border: 1px solid var(--line);
      background: var(--surface);
      padding: 7px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
    }
    .cat-btn.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    .menu-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
      gap: 12px;
    }
    .menu-card {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 12px;
      background: #fff;
      cursor: pointer;
      text-align: left;
      transition: border-color .15s;
    }
    .menu-card:hover:not(:disabled) { border-color: var(--accent); }
    .menu-card:disabled { opacity: 0.45; cursor: not-allowed; }
    .menu-meta { font-size: 11px; color: var(--muted); margin-bottom: 4px; }
    .menu-name { font-weight: 600; margin-bottom: 6px; }
    .menu-price { font-family: ui-monospace, monospace; font-weight: 600; color: var(--accent); }
    .cart-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid var(--line);
      gap: 8px;
    }
    .qty-ctrl { display: flex; align-items: center; gap: 6px; }
    .qty-btn {
      width: 28px;
      height: 28px;
      border: 1px solid var(--line);
      background: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    }
    .field { margin-top: 10px; }
    .field label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    .field select, .field input {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid var(--line);
      border-radius: 6px;
      font-size: 14px;
    }
    .row { display: flex; justify-content: space-between; margin: 6px 0; font-size: 13px; }
    .row.total { font-weight: 700; font-size: 16px; padding-top: 8px; border-top: 1px solid var(--line); }
    .btn-primary {
      width: 100%;
      margin-top: 12px;
      padding: 11px 16px;
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
    }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td {
      padding: 10px 12px;
      border-bottom: 1px solid var(--line);
      text-align: left;
    }
    th { background: #f3f2ee; font-weight: 600; }
    .num { text-align: right; font-family: ui-monospace, monospace; }
    .hidden { display: none !important; }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .stat-label { font-size: 12px; color: var(--muted); }
    .stat-val { font-size: 22px; font-weight: 700; font-family: ui-monospace, monospace; margin-top: 4px; }
    .modal-bg {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 50;
    }
    .receipt {
      width: ${receiptWidth};
      max-width: 100%;
      background: #fff;
      padding: 16px;
      font-family: ui-monospace, monospace;
      font-size: 12px;
      color: #000;
      border-radius: 6px;
    }
    .receipt hr { border: none; border-top: 1px dashed #999; margin: 8px 0; }
    @media print {
      body * { visibility: hidden; }
      #receipt-box, #receipt-box * { visibility: visible; }
      #receipt-box { position: fixed; inset: 0 auto auto 0; width: ${receiptWidth}; }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand" id="restoran-nama">${escName}</div>
    <nav>
      <button class="tab-btn active" onclick="bukaTab('kasir', this)">Kasir</button>
      <button class="tab-btn" onclick="bukaTab('laporan', this)">Laporan</button>
    </nav>
  </header>

  <main>
    <section id="view-kasir" class="pos-grid">
      <div class="panel">
        <div class="filters">
          <input id="search-input" class="search" type="text" placeholder="Cari menu lauk atau minuman..." oninput="renderMenu()" />
          <div id="cat-filters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div id="menu-grid" class="menu-grid">Memuat menu dari Google Sheets...</div>
      </div>

      <aside class="panel">
        <h3 style="margin:0 0 8px;">Pesanan Saat Ini</h3>
        <div id="cart-list" style="min-height:80px;color:var(--muted);">Belum ada item dipilih.</div>

        <div class="field">
          <label>Tipe Layanan</label>
          <select id="tipe-layanan" onchange="updateTotal()">
            <option value="Makan di Tempat">Makan di Tempat</option>
            <option value="Bungkus">Bungkus / Takeaway</option>
            <option value="Pesan Antar">Pesan Antar</option>
          </select>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="field">
            <label>No. Meja</label>
            <input id="no-meja" type="text" placeholder="01" value="01" />
          </div>
          <div class="field">
            <label>Metode Bayar</label>
            <select id="metode-bayar" onchange="updateTotal()">
              <option value="Tunai">Tunai</option>
              <option value="QRIS">QRIS</option>
              <option value="Transfer">Transfer</option>
              <option value="Debit/Kartu">Debit/Kartu</option>
            </select>
          </div>
        </div>

        <div class="field" id="tunai-box">
          <label>Uang Diterima (Rp)</label>
          <input id="uang-diterima" type="number" min="0" placeholder="0" oninput="updateTotal()" />
        </div>

        <div class="field">
          <label>Catatan (Kuah / Sambal)</label>
          <input id="catatan-umum" type="text" placeholder="Misal: Kuah dipisah, sambal ijo extra" />
        </div>

        <div style="margin-top:14px;">
          <div class="row"><span>Subtotal</span><span id="txt-subtotal">Rp 0</span></div>
          <div class="row"><span>Biaya Bungkus</span><span id="txt-bungkus">Rp 0</span></div>
          <div class="row"><span>Pajak</span><span id="txt-pajak">Rp 0</span></div>
          <div class="row total"><span>Total</span><span id="txt-total">Rp 0</span></div>
          <div class="row"><span>Kembalian</span><span id="txt-kembali">Rp 0</span></div>
        </div>

        <button id="btn-simpan" class="btn-primary" onclick="prosesBayar()" disabled>
          Simpan & Cetak Struk
        </button>
      </aside>
    </section>

    <section id="view-laporan" class="hidden">
      <div class="stats">
        <div class="panel"><div class="stat-label">Omzet Hari Ini</div><div class="stat-val" id="stat-omzet">Rp 0</div></div>
        <div class="panel"><div class="stat-label">Jumlah Transaksi</div><div class="stat-val" id="stat-tx">0</div></div>
        <div class="panel"><div class="stat-label">Rata-rata Order</div><div class="stat-val" id="stat-avg">Rp 0</div></div>
      </div>
      <div class="panel" style="overflow-x:auto;">
        <h3 style="margin:0 0 12px;">Riwayat Transaksi Terbaru</h3>
        <table>
          <thead>
            <tr>
              <th>No. Struk</th>
              <th>Tanggal</th>
              <th>Layanan</th>
              <th>Metode</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody id="tx-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div id="receipt-modal" class="modal-bg hidden">
    <div style="background:#fff;padding:16px;border-radius:10px;max-width:340px;width:100%;">
      <div id="receipt-box" class="receipt"></div>
      <div style="display:flex;gap:8px;margin-top:12px;">
        <button class="btn-primary" style="margin-top:0;" onclick="window.print()">Cetak Struk</button>
        <button class="cat-btn" onclick="tutupModal()">Tutup</button>
      </div>
    </div>
  </div>

  <script>
    let CONFIG = {};
    let MENU = [];
    let CART = [];
    let ACTIVE_CAT = 'Semua';

    function rp(n) {
      return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
    }

    function esc(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function muatData() {
      google.script.run
        .withSuccessHandler(function (res) {
          CONFIG = res.config || {};
          MENU = res.menu || [];
          if (CONFIG.namaRestoran) {
            document.getElementById('restoran-nama').textContent = CONFIG.namaRestoran;
          }
          renderKategori();
          renderMenu();
          renderLaporan(res.ringkasan, res.riwayat || []);
        })
        .withFailureHandler(function (err) {
          document.getElementById('menu-grid').textContent = 'Gagal memuat data: ' + err.message;
        })
        .getInitialData();
    }

    function bukaTab(tab, el) {
      document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
      el.classList.add('active');
      document.getElementById('view-kasir').classList.toggle('hidden', tab !== 'kasir');
      document.getElementById('view-laporan').classList.toggle('hidden', tab !== 'laporan');
      if (tab === 'laporan') {
        muatData();
      }
    }

    function renderKategori() {
      const cats = ['Semua'];
      MENU.forEach(function (m) {
        if (cats.indexOf(m.kategori) === -1) cats.push(m.kategori);
      });
      const wrap = document.getElementById('cat-filters');
      wrap.innerHTML = '';
      cats.forEach(function (c) {
        const b = document.createElement('button');
        b.className = 'cat-btn' + (c === ACTIVE_CAT ? ' active' : '');
        b.textContent = c;
        b.onclick = function () { ACTIVE_CAT = c; renderKategori(); renderMenu(); };
        wrap.appendChild(b);
      });
    }

    function renderMenu() {
      const q = (document.getElementById('search-input').value || '').toLowerCase();
      const grid = document.getElementById('menu-grid');
      const filtered = MENU.filter(function (m) {
        const okCat = ACTIVE_CAT === 'Semua' || m.kategori === ACTIVE_CAT;
        const okQ = !q || m.nama.toLowerCase().includes(q) || m.kode.toLowerCase().includes(q);
        return okCat && okQ;
      });
      if (!filtered.length) {
        grid.innerHTML = '<div style="color:#57534e;">Menu tidak ditemukan.</div>';
        return;
      }
      grid.innerHTML = '';
      filtered.forEach(function (m) {
        const btn = document.createElement('button');
        btn.className = 'menu-card';
        btn.disabled = !m.tersedia || m.stok <= 0;
        btn.innerHTML =
          '<div class="menu-meta">' + esc(m.kode) + ' · Stok ' + Number(m.stok || 0) + '</div>' +
          '<div class="menu-name">' + esc(m.nama) + '</div>' +
          '<div class="menu-price">' + rp(m.harga) + '</div>';
        btn.onclick = function () { tambahCart(m); };
        grid.appendChild(btn);
      });
    }

    function tambahCart(item) {
      const found = CART.find(function (c) { return c.kode === item.kode; });
      if (found) found.qty += 1;
      else CART.push({ kode: item.kode, nama: item.nama, kategori: item.kategori, harga: item.harga, qty: 1, catatan: '' });
      renderCart();
    }

    function ubahQty(kode, delta) {
      CART = CART.map(function (c) {
        return c.kode === kode ? Object.assign({}, c, { qty: c.qty + delta }) : c;
      }).filter(function (c) { return c.qty > 0; });
      renderCart();
    }

    function renderCart() {
      const wrap = document.getElementById('cart-list');
      wrap.innerHTML = '';
      if (!CART.length) {
        const empty = document.createElement('div');
        empty.style.color = 'var(--muted)';
        empty.textContent = 'Belum ada item dipilih.';
        wrap.appendChild(empty);
      } else {
        CART.forEach(function (c) {
          const row = document.createElement('div');
          row.className = 'cart-item';

          const info = document.createElement('div');
          const title = document.createElement('div');
          title.style.fontWeight = '600';
          title.textContent = c.nama;
          const price = document.createElement('div');
          price.style.fontSize = '12px';
          price.style.color = 'var(--muted)';
          price.textContent = rp(c.harga);
          info.appendChild(title);
          info.appendChild(price);

          const ctrl = document.createElement('div');
          ctrl.className = 'qty-ctrl';

          const btnMinus = document.createElement('button');
          btnMinus.className = 'qty-btn';
          btnMinus.textContent = '-';
          btnMinus.onclick = function () { ubahQty(c.kode, -1); };

          const qtyTxt = document.createElement('span');
          qtyTxt.style.minWidth = '20px';
          qtyTxt.style.textAlign = 'center';
          qtyTxt.textContent = String(c.qty);

          const btnPlus = document.createElement('button');
          btnPlus.className = 'qty-btn';
          btnPlus.textContent = '+';
          btnPlus.onclick = function () { ubahQty(c.kode, 1); };

          ctrl.appendChild(btnMinus);
          ctrl.appendChild(qtyTxt);
          ctrl.appendChild(btnPlus);

          row.appendChild(info);
          row.appendChild(ctrl);
          wrap.appendChild(row);
        });
      }
      updateTotal();
    }

    function hitung() {
      const subtotal = CART.reduce(function (s, c) { return s + c.harga * c.qty; }, 0);
      const tipe = document.getElementById('tipe-layanan').value;
      const biayaBungkus = tipe === 'Bungkus' && CART.length ? (Number(CONFIG.biayaBungkus) || 0) : 0;
      const pajak = CONFIG.aktifPajak ? Math.round(subtotal * (Number(CONFIG.pajakPersen) || 0) / 100) : 0;
      const total = subtotal + biayaBungkus + pajak;
      const metode = document.getElementById('metode-bayar').value;
      const uang = metode === 'Tunai' ? (Number(document.getElementById('uang-diterima').value) || 0) : total;
      const kembali = metode === 'Tunai' ? Math.max(0, uang - total) : 0;
      return { subtotal, biayaBungkus, pajak, total, metode, uang, kembali, tipe };
    }

    function updateTotal() {
      const h = hitung();
      document.getElementById('tunai-box').classList.toggle('hidden', h.metode !== 'Tunai');
      document.getElementById('txt-subtotal').textContent = rp(h.subtotal);
      document.getElementById('txt-bungkus').textContent = rp(h.biayaBungkus);
      document.getElementById('txt-pajak').textContent = rp(h.pajak);
      document.getElementById('txt-total').textContent = rp(h.total);
      document.getElementById('txt-kembali').textContent = rp(h.kembali);
      document.getElementById('btn-simpan').disabled = CART.length === 0;
    }

    function prosesBayar() {
      const btn = document.getElementById('btn-simpan');
      const h = hitung();
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      const payload = {
        items: CART,
        tipeLayanan: h.tipe,
        nomorMeja: h.tipe === 'Makan di Tempat' ? document.getElementById('no-meja').value : '-',
        metodeBayar: h.metode,
        uangDiterima: h.uang || h.total,
        catatanUmum: document.getElementById('catatan-umum').value,
      };

      google.script.run
        .withSuccessHandler(function (res) {
          tampilkanStruk(res, CART, payload);
          CART = [];
          document.getElementById('uang-diterima').value = '';
          document.getElementById('catatan-umum').value = '';
          renderCart();
          btn.textContent = 'Simpan & Cetak Struk';
          muatData();
        })
        .withFailureHandler(function (err) {
          alert('Gagal menyimpan: ' + err.message);
          btn.disabled = false;
          btn.textContent = 'Simpan & Cetak Struk';
        })
        .simpanTransaksi(payload);
    }

    function tampilkanStruk(res, items, payload) {
      const itemLines = items.map(function (c) {
        return '<div class="row"><span>' + esc(c.nama) + ' x' + Number(c.qty || 0) + '</span><span>' + rp(c.harga * c.qty) + '</span></div>';
      }).join('');
      document.getElementById('receipt-box').innerHTML =
        '<div style="text-align:center;font-weight:700;">' + esc(CONFIG.namaRestoran || '') + '</div>' +
        '<div style="text-align:center;font-size:11px;">' + esc(CONFIG.alamat || '') + '</div>' +
        '<div style="text-align:center;font-size:11px;">' + esc(CONFIG.telepon || '') + '</div><hr/>' +
        '<div class="row"><span>' + esc(res.nomorStruk) + '</span><span>' + esc(res.waktu) + '</span></div>' +
        '<div class="row"><span>' + esc(payload.tipeLayanan) + '</span><span>Meja ' + esc(payload.nomorMeja) + '</span></div><hr/>' +
        itemLines + '<hr/>' +
        '<div class="row"><span>Subtotal</span><span>' + rp(res.subtotal) + '</span></div>' +
        (res.biayaBungkus ? '<div class="row"><span>Bungkus</span><span>' + rp(res.biayaBungkus) + '</span></div>' : '') +
        (res.pajak ? '<div class="row"><span>Pajak</span><span>' + rp(res.pajak) + '</span></div>' : '') +
        '<div class="row" style="font-weight:700;"><span>TOTAL</span><span>' + rp(res.total) + '</span></div>' +
        '<div class="row"><span>' + esc(payload.metodeBayar) + '</span><span>' + rp(res.uangDiterima) + '</span></div>' +
        '<div class="row"><span>Kembali</span><span>' + rp(res.kembalian) + '</span></div><hr/>' +
        '<div style="text-align:center;font-size:11px;">' + esc(CONFIG.footerStruk || 'Terima kasih') + '</div>';
      document.getElementById('receipt-modal').classList.remove('hidden');
    }

    function tutupModal() {
      document.getElementById('receipt-modal').classList.add('hidden');
    }

    function renderLaporan(lap, riwayat) {
      if (lap) {
        document.getElementById('stat-omzet').textContent = rp(lap.omzet);
        document.getElementById('stat-tx').textContent = lap.jumlahTransaksi;
        document.getElementById('stat-avg').textContent = rp(lap.rataRataOrder);
      }
      const tbody = document.getElementById('tx-tbody');
      tbody.innerHTML = riwayat.length
        ? riwayat.map(function (r) {
            return '<tr><td>' + esc(r.nomorStruk) + '</td><td>' + esc(r.tanggal + ' ' + r.waktu) + '</td><td>' +
              esc(r.tipeLayanan) + '</td><td>' + esc(r.metodeBayar) + '</td><td class="num">' + rp(r.total) + '</td></tr>';
          }).join('')
        : '<tr><td colspan="5" style="color:var(--muted);">Belum ada transaksi hari ini.</td></tr>';
    }

    muatData();
  </script>
</body>
</html>
`;
}

export function generateAppsScriptJson(): string {
  return JSON.stringify(
    {
      timeZone: 'Asia/Jakarta',
      dependencies: {},
      exceptionLogging: 'STACKDRIVER',
      runtimeVersion: 'V8',
      webapp: {
        executeAs: 'USER_DEPLOYING',
        access: 'ANYONE_ANONYMOUS',
      },
    },
    null,
    2
  );
}

export const SHEETS_SCHEMA = [
  {
    name: 'Menu',
    description: 'Master daftar lauk, sayur, paket nasi, minuman, harga, dan stok harian.',
    columns: ['Kode', 'Nama Menu', 'Kategori', 'Harga', 'Stok', 'Tersedia', 'Deskripsi'],
  },
  {
    name: 'Transaksi',
    description: 'Satu baris per struk pembayaran lengkap dengan metode bayar & kembalian.',
    columns: [
      'Nomor Struk',
      'Tanggal',
      'Waktu',
      'Kasir',
      'Tipe Layanan',
      'No Meja',
      'Metode Bayar',
      'Subtotal',
      'Biaya Bungkus',
      'Pajak',
      'Diskon',
      'Total',
      'Uang Diterima',
      'Kembalian',
      'Catatan',
    ],
  },
  {
    name: 'Detail_Transaksi',
    description: 'Rincian setiap porsi lauk yang terjual untuk analitik menu terlaris.',
    columns: [
      'Nomor Struk',
      'Tanggal',
      'Kode Menu',
      'Nama Menu',
      'Kategori',
      'Harga Satuan',
      'Qty',
      'Subtotal',
      'Catatan Item',
    ],
  },
  {
    name: 'Pengaturan',
    description: 'Identitas rumah makan, pajak PB1, biaya bungkus, dan teks footer struk.',
    columns: ['Kunci', 'Nilai', 'Keterangan'],
  },
];
