import { useState } from 'react';
import { Printer, Copy, Check, X } from 'lucide-react';
import { RestaurantConfig, Transaction } from '../types';
import { formatDateTimeId, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  config: RestaurantConfig;
  onClose: () => void;
}

function buildPlainTextReceipt(tx: Transaction, config: RestaurantConfig): string {
  const divider = '--------------------------------';
  const lines: string[] = [
    config.namaRestoran.toUpperCase(),
    config.alamat,
    `Telp: ${config.telepon}`,
    divider,
    `No. Struk : ${tx.nomorStruk}`,
    `Waktu     : ${formatDateTimeId(tx.tanggalIso)}`,
    `Kasir     : ${tx.kasir}`,
    `Layanan   : ${tx.tipeLayanan}${tx.tipeLayanan === 'Makan di Tempat' ? ` (Meja ${tx.nomorMeja})` : ''}`,
    divider,
  ];

  tx.items.forEach((it) => {
    lines.push(`${it.nama} x${it.qty}`);
    lines.push(`  ${formatRupiah(it.harga)}  =  ${formatRupiah(it.subtotal)}`);
    if (it.catatan) {
      lines.push(`  Catatan: ${it.catatan}`);
    }
  });

  lines.push(divider);
  lines.push(`Subtotal      : ${formatRupiah(tx.subtotal)}`);
  if (tx.biayaBungkus > 0) lines.push(`Biaya Bungkus : ${formatRupiah(tx.biayaBungkus)}`);
  if (tx.diskon > 0) lines.push(`Diskon        : -${formatRupiah(tx.diskon)}`);
  if (tx.pajak > 0) lines.push(`Pajak PB1     : ${formatRupiah(tx.pajak)}`);
  lines.push(`TOTAL         : ${formatRupiah(tx.total)}`);
  lines.push(`Bayar (${tx.metodeBayar}) : ${formatRupiah(tx.uangDiterima)}`);
  if (tx.metodeBayar === 'Tunai') {
    lines.push(`Kembalian     : ${formatRupiah(tx.kembalian)}`);
  }
  if (tx.catatanUmum) {
    lines.push(divider);
    lines.push(`Catatan: ${tx.catatanUmum}`);
  }
  lines.push(divider);
  lines.push(config.footerStruk);
  return lines.join('\n');
}

export function ReceiptModal({ transaction, config, onClose }: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const handleCopyText = async () => {
    const text = buildPlainTextReceipt(transaction, config);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="struk-modal-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-[#E5E3DD] bg-[#FFFFFF] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E3DD] px-5 py-3.5">
          <h2 id="struk-modal-title" className="text-sm font-semibold text-[#18181B]">
            Pratinjau Struk ({config.lebarStruk})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau struk"
            className="rounded-md p-1.5 text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto bg-[#F8F7F4] p-5">
          <div
            id="thermal-receipt-print"
            className={`mx-auto bg-white px-5 py-6 font-mono text-[12px] leading-relaxed text-[#18181B] border border-[#E5E3DD] ${
              config.lebarStruk === '58mm' ? 'max-w-[240px]' : 'max-w-[300px]'
            }`}
          >
            <div className="text-center">
              <div className="text-sm font-bold tracking-tight uppercase">
                {config.namaRestoran}
              </div>
              <div className="text-[11px] text-[#57534E]">{config.slogan}</div>
              <div className="mt-1 text-[11px] text-[#57534E]">{config.alamat}</div>
              <div className="text-[11px] text-[#57534E]">Telp: {config.telepon}</div>
            </div>

            <hr className="my-3 border-t border-dashed border-[#A8A29E]" />

            <div className="space-y-0.5 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">No.</span>
                <span className="font-medium tabular-nums">{transaction.nomorStruk}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Waktu</span>
                <span className="tabular-nums">{formatDateTimeId(transaction.tanggalIso)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Kasir</span>
                <span>{transaction.kasir}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Layanan</span>
                <span>
                  {transaction.tipeLayanan}
                  {transaction.tipeLayanan === 'Makan di Tempat'
                    ? ` · Meja ${transaction.nomorMeja}`
                    : ''}
                </span>
              </div>
            </div>

            <hr className="my-3 border-t border-dashed border-[#A8A29E]" />

            <div className="space-y-2">
              {transaction.items.map((item, idx) => (
                <div key={`${item.kode}-${idx}`}>
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="truncate">{item.nama}</span>
                    <span className="tabular-nums shrink-0">{formatRupiah(item.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#57534E] tabular-nums">
                    <span>
                      {item.qty} x {formatRupiah(item.harga)}
                    </span>
                  </div>
                  {item.catatan && (
                    <div className="text-[11px] italic text-[#57534E]">Catatan: {item.catatan}</div>
                  )}
                </div>
              ))}
            </div>

            <hr className="my-3 border-t border-dashed border-[#A8A29E]" />

            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#57534E]">Subtotal</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.biayaBungkus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Biaya Bungkus</span>
                  <span>{formatRupiah(transaction.biayaBungkus)}</span>
                </div>
              )}
              {transaction.diskon > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Diskon</span>
                  <span>-{formatRupiah(transaction.diskon)}</span>
                </div>
              )}
              {transaction.pajak > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Pajak PB1 ({config.pajakPersen}%)</span>
                  <span>{formatRupiah(transaction.pajak)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E3DD] pt-1.5 text-sm font-bold text-[#18181B]">
                <span>TOTAL</span>
                <span>{formatRupiah(transaction.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-[#57534E]">Bayar ({transaction.metodeBayar})</span>
                <span>{formatRupiah(transaction.uangDiterima)}</span>
              </div>
              {transaction.metodeBayar === 'Tunai' && (
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Kembalian</span>
                  <span>{formatRupiah(transaction.kembalian)}</span>
                </div>
              )}
            </div>

            {transaction.catatanUmum && (
              <>
                <hr className="my-3 border-t border-dashed border-[#A8A29E]" />
                <div className="text-[11px] text-[#57534E]">
                  Catatan: {transaction.catatanUmum}
                </div>
              </>
            )}

            <hr className="my-3 border-t border-dashed border-[#A8A29E]" />

            <p className="text-center text-[11px] text-[#57534E]">{config.footerStruk}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[#E5E3DD] bg-[#FFFFFF] px-5 py-3.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#8F1D21] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#741619] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E3DD] bg-white px-4 py-2.5 text-xs font-semibold text-[#18181B] transition-colors hover:bg-[#F3F1EC] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
