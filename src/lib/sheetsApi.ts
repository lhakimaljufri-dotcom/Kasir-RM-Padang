import {
  MenuCategory,
  MenuItem,
  PaymentMethod,
  RestaurantConfig,
  ServiceType,
  Transaction,
  TransactionItem,
} from '../types';
import { DEFAULT_CONFIG, DEFAULT_MENU } from '../data/defaults';

export const SHEET_NAMES = {
  menu: 'Menu',
  transaksi: 'Transaksi',
  detail: 'Detail_Transaksi',
  pengaturan: 'Pengaturan',
} as const;

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink?: string;
}

export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface LoadedSheetData {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  tabs: SheetTabMeta[];
  hasAllRequiredTabs: boolean;
  missingTabs: string[];
  config: RestaurantConfig;
  menu: (MenuItem & { rowIndex: number })[];
  transactions: Transaction[];
  menuSheetId: number | null;
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

const IMAGE_BY_NAME: Record<string, string> = {
  'rendang sapi': '/src/assets/images/rendang_sapi_1798156754641.jpg',
  'ayam pop': '/src/assets/images/ayam_pop_1798156755632.jpg',
  'dendeng balado': '/src/assets/images/dendeng_balado_1798156756011.jpg',
  'gulai tunjang': '/src/assets/images/gulai_tunjang_1798156756449.jpg',
  'teh talua': '/src/assets/images/teh_talua_1798156755204.jpg',
};

function attachKnownImage(nama: string): string | undefined {
  return IMAGE_BY_NAME[nama.trim().toLowerCase()];
}

async function apiFetch<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Permintaan Google API gagal (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.error?.message) {
        message = body.error.message;
      }
    } catch {
      // keep default message
    }
    throw new SheetsApiError(message, res.status);
  }

  return (await res.json()) as T;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  return trimmed;
}

export async function listUserSpreadsheets(token: string): Promise<DriveSpreadsheetFile[]> {
  const q = encodeURIComponent(
    "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&pageSize=30&fields=${fields}`;
  const data = await apiFetch<{ files?: DriveSpreadsheetFile[] }>(url, token);
  return data.files || [];
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  return {
    red: parseInt(clean.slice(0, 2), 16) / 255,
    green: parseInt(clean.slice(2, 4), 16) / 255,
    blue: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function buildSettingsRows(config: RestaurantConfig): (string | number)[][] {
  return [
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
}

function buildMenuHeader(): string[] {
  return ['Kode', 'Nama Menu', 'Kategori', 'Harga', 'Stok', 'Tersedia', 'Deskripsi'];
}

function buildTransaksiHeader(): string[] {
  return [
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
  ];
}

function buildDetailHeader(): string[] {
  return [
    'Nomor Struk',
    'Tanggal',
    'Kode Menu',
    'Nama Menu',
    'Kategori',
    'Harga Satuan',
    'Qty',
    'Subtotal',
    'Catatan Item',
  ];
}

function buildSettingsHeader(): string[] {
  return ['Kunci', 'Nilai', 'Keterangan'];
}

function headerFormatRequest(sheetId: number, colCount: number, hexBg: string) {
  return {
    repeatCell: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: colCount,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: hexToRgb(hexBg),
          textFormat: {
            foregroundColor: hexToRgb('#FFFFFF'),
            bold: true,
          },
        },
      },
      fields: 'userEnteredFormat(backgroundColor,textFormat)',
    },
  };
}

function freezeHeaderRequest(sheetId: number) {
  return {
    updateSheetProperties: {
      properties: {
        sheetId,
        gridProperties: { frozenRowCount: 1 },
      },
      fields: 'gridProperties.frozenRowCount',
    },
  };
}

export async function createPadangSpreadsheet(
  token: string,
  title: string,
  config: RestaurantConfig,
  includeStarterMenu: boolean
): Promise<string> {
  const createBody = {
    properties: {
      title: title.trim() || 'Kasir RM Padang',
      locale: 'id_ID',
      timeZone: 'Asia/Jakarta',
    },
    sheets: [
      { properties: { sheetId: 101, title: SHEET_NAMES.menu } },
      { properties: { sheetId: 102, title: SHEET_NAMES.transaksi } },
      { properties: { sheetId: 103, title: SHEET_NAMES.detail } },
      { properties: { sheetId: 104, title: SHEET_NAMES.pengaturan } },
    ],
  };

  const created = await apiFetch<{ spreadsheetId: string }>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    token,
    {
      method: 'POST',
      body: JSON.stringify(createBody),
    }
  );

  const spreadsheetId = created.spreadsheetId;

  // Populate headers and initial settings (and optional starter menu)
  const menuRows = includeStarterMenu
    ? DEFAULT_MENU.map((m) => [
        m.kode,
        m.nama,
        m.kategori,
        m.harga,
        m.stok,
        m.tersedia ? 'YA' : 'TIDAK',
        m.deskripsi,
      ])
    : [];

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${SHEET_NAMES.menu}!A1`,
            values: [buildMenuHeader(), ...menuRows],
          },
          {
            range: `${SHEET_NAMES.transaksi}!A1`,
            values: [buildTransaksiHeader()],
          },
          {
            range: `${SHEET_NAMES.detail}!A1`,
            values: [buildDetailHeader()],
          },
          {
            range: `${SHEET_NAMES.pengaturan}!A1`,
            values: [buildSettingsHeader(), ...buildSettingsRows(config)],
          },
        ],
      }),
    }
  );

  // Format headers and freeze row 1
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          headerFormatRequest(101, 7, '#8F1D21'),
          freezeHeaderRequest(101),
          headerFormatRequest(102, 15, '#18181B'),
          freezeHeaderRequest(102),
          headerFormatRequest(103, 9, '#18181B'),
          freezeHeaderRequest(103),
          headerFormatRequest(104, 3, '#8F1D21'),
          freezeHeaderRequest(104),
        ],
      }),
    }
  );

  return spreadsheetId;
}

export async function initializeMissingSheets(
  token: string,
  spreadsheetId: string,
  existingTabs: string[],
  config: RestaurantConfig,
  includeStarterMenu: boolean
): Promise<void> {
  const required = [
    { name: SHEET_NAMES.menu, header: buildMenuHeader(), color: '#8F1D21' },
    { name: SHEET_NAMES.transaksi, header: buildTransaksiHeader(), color: '#18181B' },
    { name: SHEET_NAMES.detail, header: buildDetailHeader(), color: '#18181B' },
    { name: SHEET_NAMES.pengaturan, header: buildSettingsHeader(), color: '#8F1D21' },
  ];

  const missing = required.filter((r) => !existingTabs.includes(r.name));
  if (missing.length === 0) return;

  const addRes = await apiFetch<{
    replies: { addSheet?: { properties?: { sheetId: number; title: string } } }[];
  }>(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, token, {
    method: 'POST',
    body: JSON.stringify({
      requests: missing.map((m) => ({
        addSheet: { properties: { title: m.name } },
      })),
    }),
  });

  const dataUpdates: { range: string; values: (string | number)[][] }[] = [];
  const formatRequests: Record<string, unknown>[] = [];

  missing.forEach((m, idx) => {
    const sheetId = addRes.replies?.[idx]?.addSheet?.properties?.sheetId;
    if (m.name === SHEET_NAMES.menu) {
      const menuRows = includeStarterMenu
        ? DEFAULT_MENU.map((it) => [
            it.kode,
            it.nama,
            it.kategori,
            it.harga,
            it.stok,
            it.tersedia ? 'YA' : 'TIDAK',
            it.deskripsi,
          ])
        : [];
      dataUpdates.push({ range: `${m.name}!A1`, values: [m.header, ...menuRows] });
    } else if (m.name === SHEET_NAMES.pengaturan) {
      dataUpdates.push({
        range: `${m.name}!A1`,
        values: [m.header, ...buildSettingsRows(config)],
      });
    } else {
      dataUpdates.push({ range: `${m.name}!A1`, values: [m.header] });
    }

    if (typeof sheetId === 'number') {
      formatRequests.push(headerFormatRequest(sheetId, m.header.length, m.color));
      formatRequests.push(freezeHeaderRequest(sheetId));
    }
  });

  if (dataUpdates.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: dataUpdates,
        }),
      }
    );
  }

  if (formatRequests.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ requests: formatRequests }),
      }
    );
  }
}

function parseNumberCell(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '')
    .replace(/[^\d.-]/g, '')
    .trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseIsoDateTime(tanggal: string, waktu: string): string {
  const cleanDate = String(tanggal || '').trim();
  const cleanTime = String(waktu || '12:00:00').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    const t = /^\d{1,2}:\d{2}(:\d{2})?$/.test(cleanTime) ? cleanTime : '12:00:00';
    const d = new Date(`${cleanDate}T${t.length === 5 ? `${t}:00` : t}`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  const parsed = new Date(`${cleanDate} ${cleanTime}`);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return new Date().toISOString();
}

export async function loadAllPosData(
  token: string,
  spreadsheetId: string
): Promise<LoadedSheetData> {
  const meta = await apiFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: { properties: { sheetId: number; title: string } }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    token
  );

  const tabs: SheetTabMeta[] = (meta.sheets || []).map((s) => ({
    sheetId: s.properties.sheetId,
    title: s.properties.title,
  }));
  const tabTitles = tabs.map((t) => t.title);
  const required = Object.values(SHEET_NAMES);
  const missingTabs = required.filter((name) => !tabTitles.includes(name));
  const menuTab = tabs.find((t) => t.title === SHEET_NAMES.menu);

  const rangesToRead: string[] = [];
  if (tabTitles.includes(SHEET_NAMES.pengaturan)) {
    rangesToRead.push(`${SHEET_NAMES.pengaturan}!A2:C100`);
  }
  if (tabTitles.includes(SHEET_NAMES.menu)) {
    rangesToRead.push(`${SHEET_NAMES.menu}!A2:G1000`);
  }
  if (tabTitles.includes(SHEET_NAMES.transaksi)) {
    rangesToRead.push(`${SHEET_NAMES.transaksi}!A2:O5000`);
  }
  if (tabTitles.includes(SHEET_NAMES.detail)) {
    rangesToRead.push(`${SHEET_NAMES.detail}!A2:I10000`);
  }

  let valueRanges: { range: string; values?: string[][] }[] = [];
  if (rangesToRead.length > 0) {
    const query = rangesToRead.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
    const batch = await apiFetch<{ valueRanges?: { range: string; values?: string[][] }[] }>(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${query}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`,
      token
    );
    valueRanges = batch.valueRanges || [];
  }

  const getRowsFor = (sheetName: string): (string | number)[][] => {
    const found = valueRanges.find((vr) => {
      const tabPart = (vr.range || '').split('!')[0].replace(/^'|'$/g, '').replace(/''/g, "'");
      return tabPart === sheetName;
    });
    return found?.values || [];
  };

  // Parse config
  const config: RestaurantConfig = { ...DEFAULT_CONFIG };
  const settingRows = getRowsFor(SHEET_NAMES.pengaturan);
  settingRows.forEach((row) => {
    const key = String(row[0] ?? '').trim();
    const val = row[1];
    if (!key) return;
    if (key === 'namaRestoran') config.namaRestoran = String(val ?? config.namaRestoran);
    else if (key === 'slogan') config.slogan = String(val ?? '');
    else if (key === 'alamat') config.alamat = String(val ?? '');
    else if (key === 'telepon') config.telepon = String(val ?? '');
    else if (key === 'namaKasirDefault') config.namaKasirDefault = String(val ?? '');
    else if (key === 'aktifPajak') config.aktifPajak = String(val ?? '').toUpperCase() === 'YA';
    else if (key === 'pajakPersen') config.pajakPersen = parseNumberCell(val);
    else if (key === 'biayaBungkus') config.biayaBungkus = parseNumberCell(val);
    else if (key === 'jumlahMeja') config.jumlahMeja = Math.max(1, parseNumberCell(val));
    else if (key === 'lebarStruk') {
      config.lebarStruk = String(val) === '58mm' ? '58mm' : '80mm';
    } else if (key === 'footerStruk') config.footerStruk = String(val ?? '');
  });

  // Parse menu
  const menuRows = getRowsFor(SHEET_NAMES.menu);
  const menu: (MenuItem & { rowIndex: number })[] = [];
  menuRows.forEach((row, idx) => {
    const kode = String(row[0] ?? '').trim();
    const nama = String(row[1] ?? '').trim();
    if (!kode || !nama) return;
    const rawCat = String(row[2] ?? 'Lauk Utama').trim();
    const kategori: MenuCategory = (
      ['Lauk Utama', 'Paket Nasi', 'Sayur & Sambal', 'Minuman'].includes(rawCat)
        ? rawCat
        : 'Lauk Utama'
    ) as MenuCategory;

    menu.push({
      id: `${kode}-${idx + 2}`,
      rowIndex: idx + 2, // 1-indexed sheet row
      kode,
      nama,
      kategori,
      harga: parseNumberCell(row[3]),
      stok: parseNumberCell(row[4]),
      tersedia: String(row[5] ?? 'YA').toUpperCase() === 'YA',
      deskripsi: String(row[6] ?? ''),
      gambar: attachKnownImage(nama),
    });
  });

  // Parse details map by nomorStruk
  const detailRows = getRowsFor(SHEET_NAMES.detail);
  const detailsByInvoice: Record<string, TransactionItem[]> = {};
  detailRows.forEach((row) => {
    const noStruk = String(row[0] ?? '').trim();
    if (!noStruk) return;
    const rawCat = String(row[4] ?? 'Lauk Utama').trim();
    const kategori: MenuCategory = (
      ['Lauk Utama', 'Paket Nasi', 'Sayur & Sambal', 'Minuman'].includes(rawCat)
        ? rawCat
        : 'Lauk Utama'
    ) as MenuCategory;
    const item: TransactionItem = {
      kode: String(row[2] ?? ''),
      nama: String(row[3] ?? ''),
      kategori,
      harga: parseNumberCell(row[5]),
      qty: parseNumberCell(row[6]),
      subtotal: parseNumberCell(row[7]),
      catatan: String(row[8] ?? ''),
    };
    if (!detailsByInvoice[noStruk]) detailsByInvoice[noStruk] = [];
    detailsByInvoice[noStruk].push(item);
  });

  // Parse transactions (newest first)
  const txRows = getRowsFor(SHEET_NAMES.transaksi);
  const transactions: Transaction[] = txRows
    .map((row, idx) => {
      const nomorStruk = String(row[0] ?? '').trim();
      if (!nomorStruk) return null;
      const tanggal = String(row[1] ?? '');
      const waktu = String(row[2] ?? '');
      const tipe = String(row[4] ?? 'Makan di Tempat') as ServiceType;
      const metode = String(row[6] ?? 'Tunai') as PaymentMethod;
      return {
        id: `${nomorStruk}-${idx}`,
        nomorStruk,
        tanggalIso: parseIsoDateTime(tanggal, waktu),
        kasir: String(row[3] ?? 'Kasir'),
        tipeLayanan: ['Makan di Tempat', 'Bungkus', 'Pesan Antar'].includes(tipe)
          ? tipe
          : 'Makan di Tempat',
        nomorMeja: String(row[5] ?? '-'),
        metodeBayar: ['Tunai', 'QRIS', 'Transfer', 'Debit/Kartu'].includes(metode)
          ? metode
          : 'Tunai',
        items: detailsByInvoice[nomorStruk] || [],
        subtotal: parseNumberCell(row[7]),
        biayaBungkus: parseNumberCell(row[8]),
        pajak: parseNumberCell(row[9]),
        diskon: parseNumberCell(row[10]),
        total: parseNumberCell(row[11]),
        uangDiterima: parseNumberCell(row[12]),
        kembalian: parseNumberCell(row[13]),
        catatanUmum: String(row[14] ?? ''),
      } satisfies Transaction;
    })
    .filter((t): t is Transaction => t !== null)
    .reverse();

  return {
    spreadsheetId: meta.spreadsheetId,
    title: meta.properties.title,
    spreadsheetUrl:
      meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`,
    tabs,
    hasAllRequiredTabs: missingTabs.length === 0,
    missingTabs,
    config,
    menu,
    transactions,
    menuSheetId: menuTab ? menuTab.sheetId : null,
  };
}

export async function appendTransactionToSheets(
  token: string,
  spreadsheetId: string,
  tx: Transaction,
  currentMenu: (MenuItem & { rowIndex: number })[]
): Promise<void> {
  const dt = new Date(tx.tanggalIso);
  const tanggalStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(dt);
  const waktuStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(dt);

  const txRow = [
    tx.nomorStruk,
    tanggalStr,
    waktuStr,
    tx.kasir,
    tx.tipeLayanan,
    tx.nomorMeja,
    tx.metodeBayar,
    tx.subtotal,
    tx.biayaBungkus,
    tx.pajak,
    tx.diskon,
    tx.total,
    tx.uangDiterima,
    tx.kembalian,
    tx.catatanUmum,
  ];

  const detailRows = tx.items.map((it) => [
    tx.nomorStruk,
    tanggalStr,
    it.kode,
    it.nama,
    it.kategori,
    it.harga,
    it.qty,
    it.subtotal,
    it.catatan,
  ]);

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAMES.transaksi}!A:O:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [txRow] }),
    }
  );

  if (detailRows.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAMES.detail}!A:I:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ values: detailRows }),
      }
    );
  }

  // Decrement stock in Menu sheet for purchased items
  const qtyByKode: Record<string, number> = {};
  tx.items.forEach((it) => {
    qtyByKode[it.kode] = (qtyByKode[it.kode] || 0) + it.qty;
  });

  const stockUpdates = currentMenu
    .filter((m) => qtyByKode[m.kode])
    .map((m) => {
      const nextStock = Math.max(0, m.stok - qtyByKode[m.kode]);
      const nextStatus = nextStock > 0 && m.tersedia ? 'YA' : 'TIDAK';
      return {
        range: `${SHEET_NAMES.menu}!E${m.rowIndex}:F${m.rowIndex}`,
        values: [[nextStock, nextStatus]],
      };
    });

  if (stockUpdates.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: stockUpdates,
        }),
      }
    );
  }
}

export async function addMenuRow(
  token: string,
  spreadsheetId: string,
  item: Omit<MenuItem, 'id'>
): Promise<void> {
  const row = [
    item.kode,
    item.nama,
    item.kategori,
    item.harga,
    item.stok,
    item.tersedia ? 'YA' : 'TIDAK',
    item.deskripsi,
  ];
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAMES.menu}!A:G:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function updateMenuRow(
  token: string,
  spreadsheetId: string,
  rowIndex: number,
  item: MenuItem
): Promise<void> {
  const row = [
    item.kode,
    item.nama,
    item.kategori,
    item.harga,
    item.stok,
    item.tersedia ? 'YA' : 'TIDAK',
    item.deskripsi,
  ];
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAMES.menu}!A${rowIndex}:G${rowIndex}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function deleteMenuRow(
  token: string,
  spreadsheetId: string,
  menuSheetId: number,
  rowIndex: number
): Promise<void> {
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: menuSheetId,
                dimension: 'ROWS',
                startIndex: rowIndex - 1,
                endIndex: rowIndex,
              },
            },
          },
        ],
      }),
    }
  );
}

export async function saveConfigToSheet(
  token: string,
  spreadsheetId: string,
  config: RestaurantConfig
): Promise<void> {
  const values = [buildSettingsHeader(), ...buildSettingsRows(config)];
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAMES.pengaturan}!A1:C${values.length}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values }),
    }
  );
}
