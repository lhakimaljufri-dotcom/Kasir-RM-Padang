import { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { PaymentMethod, Transaction } from '../types';
import {
  downloadTextFile,
  escapeCsvCell,
  formatDateShortId,
  formatNumber,
  formatRupiah,
  formatTimeId,
  getTodayIsoDate,
} from '../utils/format';

interface ReportViewProps {
  transactions: Transaction[];
  onViewReceipt: (tx: Transaction) => void;
}

const PAYMENT_FILTERS: ('Semua' | PaymentMethod)[] = [
  'Semua',
  'Tunai',
  'QRIS',
  'Transfer',
  'Debit/Kartu',
];

export function ReportView({ transactions, onViewReceipt }: ReportViewProps) {
  const [sheetView, setSheetView] = useState<'transaksi' | 'detail'>('transaksi');
  const [paymentFilter, setPaymentFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      const okMethod = paymentFilter === 'Semua' || tx.metodeBayar === paymentFilter;
      const okSearch =
        !q ||
        tx.nomorStruk.toLowerCase().includes(q) ||
        tx.kasir.toLowerCase().includes(q) ||
        tx.items.some((i) => i.nama.toLowerCase().includes(q));
      return okMethod && okSearch;
    });
  }, [transactions, paymentFilter, searchQuery]);

  const detailRows = useMemo(() => {
    return filteredTx.flatMap((tx) =>
      tx.items.map((it, idx) => ({
        key: `${tx.id}-${idx}`,
        nomorStruk: tx.nomorStruk,
        tanggalIso: tx.tanggalIso,
        ...it,
      }))
    );
  }, [filteredTx]);

  const summary = useMemo(() => {
    const omzet = filteredTx.reduce((s, t) => s + t.total, 0);
    const totalPorsi = filteredTx.reduce(
      (s, t) => s + t.items.reduce((p, i) => p + i.qty, 0),
      0
    );
    const avg = filteredTx.length > 0 ? Math.round(omzet / filteredTx.length) : 0;

    const dishMap: Record<string, { nama: string; qty: number; omzet: number }> = {};
    const methodMap: Record<string, number> = {};

    filteredTx.forEach((tx) => {
      methodMap[tx.metodeBayar] = (methodMap[tx.metodeBayar] || 0) + tx.total;
      tx.items.forEach((it) => {
        if (!dishMap[it.nama]) dishMap[it.nama] = { nama: it.nama, qty: 0, omzet: 0 };
        dishMap[it.nama].qty += it.qty;
        dishMap[it.nama].omzet += it.subtotal;
      });
    });

    const topDishes = Object.values(dishMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      omzet,
      jumlahTx: filteredTx.length,
      totalPorsi,
      avg,
      topDishes,
      methodMap,
    };
  }, [filteredTx]);

  const handleExportCsv = () => {
    const today = getTodayIsoDate();
    if (sheetView === 'transaksi') {
      const headers = [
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
      ];
      const rows = filteredTx.map((tx) =>
        [
          tx.nomorStruk,
          formatDateShortId(tx.tanggalIso),
          formatTimeId(tx.tanggalIso),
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
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      downloadTextFile(
        `Transaksi_Padang_${today}.csv`,
        [headers.join(','), ...rows].join('\n'),
        'text/csv;charset=utf-8'
      );
    } else {
      const headers = [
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
      const rows = detailRows.map((r) =>
        [
          r.nomorStruk,
          formatDateShortId(r.tanggalIso),
          r.kode,
          r.nama,
          r.kategori,
          r.harga,
          r.qty,
          r.subtotal,
          r.catatan,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      downloadTextFile(
        `Detail_Transaksi_Padang_${today}.csv`,
        [headers.join(','), ...rows].join('\n'),
        'text/csv;charset=utf-8'
      );
    }
  };

  const maxDishQty = summary.topDishes.length > 0 ? summary.topDishes[0].qty : 1;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E5E3DD] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#57534E]">
            Simulasi sheet Transaksi & Detail_Transaksi dari Google Sheets
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Laporan Penjualan Harian
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DD] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition-colors hover:bg-[#F3F1EC] self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Ekspor CSV ({sheetView === 'transaksi' ? 'Transaksi' : 'Detail'})</span>
        </button>
      </div>

      {/* 4-column summary metrics (flat hairline borders, tabular numerals) */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <p className="text-xs font-medium text-[#57534E]">Total Omzet</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
            {formatRupiah(summary.omzet)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <p className="text-xs font-medium text-[#57534E]">Jumlah Transaksi</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
            {formatNumber(summary.jumlahTx)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <p className="text-xs font-medium text-[#57534E]">Rata-rata Order</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
            {formatRupiah(summary.avg)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <p className="text-xs font-medium text-[#57534E]">Total Porsi Terjual</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
            {formatNumber(summary.totalPorsi)}
          </p>
        </div>
      </div>

      {/* Compact insights row: Top Dishes & Payment breakdown */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <h2 className="text-sm font-bold text-[#18181B]">Lauk & Menu Terlaris</h2>
          {summary.topDishes.length === 0 ? (
            <p className="mt-4 text-xs text-[#57534E]">Belum ada data penjualan.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.topDishes.map((dish) => (
                <div key={dish.nama}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-[#18181B] truncate">{dish.nama}</span>
                    <span className="font-mono text-[#57534E] tabular-nums shrink-0">
                      {dish.qty} porsi · {formatRupiah(dish.omzet)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE8]">
                    <div
                      className="h-full rounded-full bg-[#8F1D21]"
                      style={{ width: `${Math.max(8, (dish.qty / maxDishQty) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
          <h2 className="text-sm font-bold text-[#18181B]">Ringkasan per Metode Bayar</h2>
          {Object.keys(summary.methodMap).length === 0 ? (
            <p className="mt-4 text-xs text-[#57534E]">Belum ada pembayaran tercatat.</p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E3DD]">
              {Object.entries(summary.methodMap)
                .sort((a, b) => b[1] - a[1])
                .map(([method, amount]) => {
                  const pct = summary.omzet > 0 ? Math.round((amount / summary.omzet) * 100) : 0;
                  return (
                    <div
                      key={method}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#18181B]">{method}</span>
                        <span className="text-xs text-[#78716C] tabular-nums">{pct}%</span>
                      </div>
                      <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Sheet Switcher */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F0EEE8] p-1">
            <button
              type="button"
              onClick={() => setSheetView('transaksi')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                sheetView === 'transaksi'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Sheet: Transaksi
            </button>
            <button
              type="button"
              onClick={() => setSheetView('detail')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                sheetView === 'detail'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Sheet: Detail_Transaksi
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {PAYMENT_FILTERS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentFilter(m)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  paymentFilter === m
                    ? 'border-[#18181B] bg-[#18181B] text-white'
                    : 'border-[#E5E3DD] bg-white text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {m === 'Debit/Kartu' ? 'Kartu' : m}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor struk, menu..."
            className="w-full rounded-lg border border-[#E5E3DD] bg-white py-2 pl-9 pr-3 text-xs text-[#18181B] focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-[#E5E3DD] bg-white">
        <div className="overflow-x-auto">
          {sheetView === 'transaksi' ? (
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DD] bg-[#F3F1EC] text-xs font-semibold text-[#57534E]">
                  <th className="px-4 py-3">No. Struk</th>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Kasir</th>
                  <th className="px-4 py-3">Layanan</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3 text-right">Item</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD]">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-xs text-[#57534E]">
                      Belum ada transaksi sesuai filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredTx.map((tx) => (
                    <tr key={tx.id} className="transition-colors hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[#18181B] tabular-nums">
                        {tx.nomorStruk}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#57534E] tabular-nums">
                        {formatDateShortId(tx.tanggalIso)} · {formatTimeId(tx.tanggalIso)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#18181B]">{tx.kasir}</td>
                      <td className="px-4 py-3 text-xs text-[#57534E]">
                        {tx.tipeLayanan}
                        {tx.tipeLayanan === 'Makan di Tempat' ? ` · Meja ${tx.nomorMeja}` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#18181B]">{tx.metodeBayar}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#57534E] tabular-nums">
                        {tx.items.reduce((s, i) => s + i.qty, 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                        {formatRupiah(tx.total)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E3DD] px-2.5 py-1 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer"
                        >
                          <Printer className="h-3 w-3" />
                          <span>Lihat</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DD] bg-[#F3F1EC] text-xs font-semibold text-[#57534E]">
                  <th className="px-4 py-3">No. Struk</th>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Menu</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3 text-right">Harga</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD]">
                {detailRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#57534E]">
                      Belum ada rincian item sesuai filter ini.
                    </td>
                  </tr>
                ) : (
                  detailRows.map((row) => (
                    <tr key={row.key} className="transition-colors hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3 font-mono text-xs text-[#57534E] tabular-nums">
                        {row.nomorStruk}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#57534E]">{row.kode}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold text-[#18181B]">{row.nama}</div>
                        {row.catatan && (
                          <div className="text-[11px] text-[#78716C]">{row.catatan}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#57534E]">{row.kategori}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#57534E] tabular-nums">
                        {formatRupiah(row.harga)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#18181B] tabular-nums">
                        {row.qty}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#18181B] tabular-nums">
                        {formatRupiah(row.subtotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
