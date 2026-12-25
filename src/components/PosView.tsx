import { useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2, ArrowRight, UtensilsCrossed } from 'lucide-react';
import {
  ActiveTab,
  CartItem,
  MenuItem,
  PaymentMethod,
  RestaurantConfig,
  ServiceType,
  Transaction,
} from '../types';
import { MENU_CATEGORIES } from '../data/defaults';
import { formatRupiah, getTodayKey } from '../utils/format';

interface PosViewProps {
  config: RestaurantConfig;
  menu: MenuItem[];
  transactions: Transaction[];
  onCompleteTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

const SERVICE_TYPES: ServiceType[] = ['Makan di Tempat', 'Bungkus', 'Pesan Antar'];
const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer', 'Debit/Kartu'];

export function PosView({
  config,
  menu,
  transactions,
  onCompleteTransaction,
  onNavigateTab,
}: PosViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tipeLayanan, setTipeLayanan] = useState<ServiceType>('Makan di Tempat');
  const [nomorMeja, setNomorMeja] = useState('01');
  const [metodeBayar, setMetodeBayar] = useState<PaymentMethod>('Tunai');
  const [diskonInput, setDiskonInput] = useState('');
  const [uangInput, setUangInput] = useState('');
  const [catatanUmum, setCatatanUmum] = useState('');
  const [kasirNama, setKasirNama] = useState(config.namaKasirDefault);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const okCat = selectedCategory === 'Semua' || item.kategori === selectedCategory;
      const okSearch =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        item.kode.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q);
      return okCat && okSearch;
    });
  }, [menu, selectedCategory, searchQuery]);

  const photoMenu = useMemo(() => {
    return filteredMenu.filter((m) => m.gambar && !failedImages[m.id]);
  }, [filteredMenu, failedImages]);

  const regularMenu = useMemo(() => {
    return filteredMenu.filter((m) => !m.gambar || failedImages[m.id]);
  }, [filteredMenu, failedImages]);

  const tableOptions = useMemo(() => {
    const total = Math.max(1, config.jumlahMeja);
    return Array.from({ length: total }, (_, i) => String(i + 1).padStart(2, '0'));
  }, [config.jumlahMeja]);

  const subtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.menu.harga * entry.qty, 0),
    [cart]
  );

  const biayaBungkus = cart.length > 0 && tipeLayanan === 'Bungkus' ? config.biayaBungkus : 0;
  const diskon = Math.min(subtotal, Math.max(0, Number(diskonInput) || 0));
  const dasarPajak = Math.max(0, subtotal - diskon);
  const pajak =
    config.aktifPajak && cart.length > 0
      ? Math.round((dasarPajak * config.pajakPersen) / 100)
      : 0;
  const total = Math.max(0, dasarPajak + biayaBungkus + pajak);

  const uangDiterimaNum =
    metodeBayar === 'Tunai' ? Math.max(0, Number(uangInput) || 0) : total;
  const kembalian = metodeBayar === 'Tunai' ? Math.max(0, uangDiterimaNum - total) : 0;
  const isCashShort = metodeBayar === 'Tunai' && uangInput !== '' && uangDiterimaNum < total;

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach((c) => {
      map[c.menu.id] = c.qty;
    });
    return map;
  }, [cart]);

  const handleAddToCart = (item: MenuItem) => {
    if (!item.tersedia || item.stok <= 0) return;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.menu.id === item.id);
      if (existing) {
        if (existing.qty >= item.stok) return prev;
        return prev.map((entry) =>
          entry.menu.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry
        );
      }
      return [...prev, { menu: item, qty: 1, catatan: '' }];
    });
  };

  const handleUpdateQty = (menuId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.menu.id !== menuId) return entry;
          const nextQty = Math.min(entry.menu.stok, entry.qty + delta);
          return { ...entry, qty: nextQty };
        })
        .filter((entry) => entry.qty > 0)
    );
  };

  const handleUpdateItemNote = (menuId: string, note: string) => {
    setCart((prev) =>
      prev.map((entry) => (entry.menu.id === menuId ? { ...entry, catatan: note } : entry))
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0 || isCashShort) return;
    const dateStamp = getTodayKey();
    const prefix = `RM-${dateStamp}-`;
    let maxSeq = 0;
    transactions.forEach((tx) => {
      if (tx.nomorStruk.startsWith(prefix)) {
        const seq = parseInt(tx.nomorStruk.slice(prefix.length), 10);
        if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
    const nomorStruk = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
    const finalUang =
      metodeBayar === 'Tunai' ? (uangInput === '' ? total : uangDiterimaNum) : total;

    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      nomorStruk,
      tanggalIso: new Date().toISOString(),
      kasir: kasirNama.trim() || config.namaKasirDefault || 'Kasir',
      tipeLayanan,
      nomorMeja: tipeLayanan === 'Makan di Tempat' ? nomorMeja : '-',
      metodeBayar,
      items: cart.map((entry) => ({
        kode: entry.menu.kode,
        nama: entry.menu.nama,
        kategori: entry.menu.kategori,
        harga: entry.menu.harga,
        qty: entry.qty,
        subtotal: entry.menu.harga * entry.qty,
        catatan: entry.catatan.trim(),
      })),
      subtotal,
      biayaBungkus,
      pajak,
      diskon,
      total,
      uangDiterima: finalUang,
      kembalian: metodeBayar === 'Tunai' ? Math.max(0, finalUang - total) : 0,
      catatanUmum: catatanUmum.trim(),
    };

    onCompleteTransaction(tx);
    setCart([]);
    setDiskonInput('');
    setUangInput('');
    setCatatanUmum('');
    setEditingNoteId(null);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Compact editorial page intro */}
      <div className="mb-6 flex flex-col gap-3 border-b border-[#E5E3DD] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#57534E]">
            Terhubung ke Google Sheets · {config.namaRestoran}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Kasir Rumah Makan Padang
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('script')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8F1D21] transition-colors hover:text-[#741619] self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Lihat kode Code.gs & Index.html</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Main 2-column POS Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_390px] items-start">
        {/* Left: Menu catalog */}
        <section aria-label="Daftar menu">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {MENU_CATEGORIES.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                      isActive
                        ? 'bg-[#18181B] text-white'
                        : 'bg-white text-[#57534E] border border-[#E5E3DD] hover:text-[#18181B] hover:border-[#D0CDC5]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari rendang, ayam pop..."
                className="w-full rounded-lg border border-[#E5E3DD] bg-white py-2 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#8F1D21] focus:outline-none focus:ring-2 focus:ring-[#8F1D21]/15 min-h-[40px]"
              />
            </div>
          </div>

          {menu.length === 0 ? (
            <div className="rounded-xl border border-[#E5E3DD] bg-white px-6 py-16 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-[#A8A29E]" />
              <p className="mt-3 text-sm font-medium text-[#18181B]">
                Sheet Menu masih kosong
              </p>
              <p className="mt-1 text-xs text-[#57534E]">
                Tambahkan lauk atau minuman di tab Menu untuk mulai mencatat transaksi ke Google Sheets.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('menu')}
                className="mt-4 rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white hover:bg-[#741619] cursor-pointer"
              >
                Kelola Menu
              </button>
            </div>
          ) : filteredMenu.length === 0 ? (
            <div className="rounded-xl border border-[#E5E3DD] bg-white px-6 py-16 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-[#A8A29E]" />
              <p className="mt-3 text-sm font-medium text-[#18181B]">
                Menu tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-[#57534E]">
                Coba ubah kata kunci pencarian atau pilih kategori Semua.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                }}
                className="mt-4 rounded-lg border border-[#E5E3DD] px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer"
              >
                Tampilkan Semua Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Featured signature dishes with generated food photography */}
              {photoMenu.length > 0 && (
                <div>
                  <h2 className="mb-3 text-xs font-semibold text-[#57534E]">
                    Menu Andalan ({photoMenu.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {photoMenu.map((item) => {
                      const inCart = cartQtyMap[item.id] || 0;
                      const outOfStock = !item.tersedia || item.stok <= 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleAddToCart(item)}
                          disabled={outOfStock}
                          className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] ${
                            inCart > 0
                              ? 'border-[#8F1D21]'
                              : 'border-[#E5E3DD] hover:border-[#B9B4AA]'
                          } ${outOfStock ? 'opacity-55 cursor-not-allowed' : ''}`}
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEDE7]">
                            <img
                              src={item.gambar}
                              alt={item.nama}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                              <span>
                                {item.kode} · {item.kategori}
                              </span>
                              <span
                                className={`tabular-nums ${
                                  item.stok <= 5 ? 'text-[#B45309] font-medium' : ''
                                }`}
                              >
                                {outOfStock ? 'Habis' : `Stok ${item.stok}`}
                              </span>
                            </div>
                            <h3 className="mt-1.5 text-[15px] font-semibold text-[#18181B]">
                              {item.nama}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                              {item.deskripsi}
                            </p>
                            <div className="mt-auto flex items-center justify-between pt-3">
                              <span className="font-mono text-sm font-semibold text-[#8F1D21] tabular-nums">
                                {formatRupiah(item.harga)}
                              </span>
                              <span className="text-xs font-medium text-[#18181B] tabular-nums">
                                {inCart > 0 ? `${inCart} di pesanan` : '+ Tambah'}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compact typographic list for remaining menu items */}
              {regularMenu.length > 0 && (
                <div>
                  <h2 className="mb-3 text-xs font-semibold text-[#57534E]">
                    Menu Lainnya ({regularMenu.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {regularMenu.map((item) => {
                      const inCart = cartQtyMap[item.id] || 0;
                      const outOfStock = !item.tersedia || item.stok <= 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleAddToCart(item)}
                          disabled={outOfStock}
                          className={`flex flex-col rounded-xl border bg-white p-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] ${
                            inCart > 0
                              ? 'border-[#8F1D21]'
                              : 'border-[#E5E3DD] hover:border-[#B9B4AA]'
                          } ${outOfStock ? 'opacity-55 cursor-not-allowed' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                            <span>
                              {item.kode} · {item.kategori}
                            </span>
                            <span
                              className={`tabular-nums ${
                                item.stok <= 5 ? 'text-[#B45309] font-medium' : ''
                              }`}
                            >
                              {outOfStock ? 'Habis' : `Stok ${item.stok}`}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-[15px] font-semibold text-[#18181B]">
                            {item.nama}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs text-[#57534E]">
                            {item.deskripsi || 'Disiapkan segar setiap hari.'}
                          </p>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <span className="font-mono text-sm font-semibold text-[#8F1D21] tabular-nums">
                              {formatRupiah(item.harga)}
                            </span>
                            <span className="text-xs font-medium text-[#18181B] tabular-nums">
                              {inCart > 0 ? `${inCart} di pesanan` : '+ Tambah'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Order Cart & Checkout Panel */}
        <aside
          aria-label="Ringkasan pesanan"
          className="rounded-xl border border-[#E5E3DD] bg-white lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between border-b border-[#E5E3DD] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#18181B]">Pesanan Saat Ini</h2>
              <p className="text-xs text-[#57534E] tabular-nums">
                {cart.reduce((s, c) => s + c.qty, 0)} porsi dipilih
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#8F1D21] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          <div className="max-h-[260px] overflow-y-auto px-5">
            {cart.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-[#18181B]">Belum ada pesanan</p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Klik menu di samping untuk menambahkan ke nota.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E3DD]">
                {cart.map((entry) => (
                  <div key={entry.menu.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#18181B]">
                          {entry.menu.nama}
                        </p>
                        <p className="font-mono text-xs text-[#57534E] tabular-nums">
                          {formatRupiah(entry.menu.harga)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(entry.menu.id, -1)}
                          aria-label={`Kurangi ${entry.menu.nama}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E3DD] text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(entry.menu.id, 1)}
                          aria-label={`Tambah ${entry.menu.nama}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E3DD] text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      {editingNoteId === entry.menu.id ? (
                        <input
                          type="text"
                          value={entry.catatan}
                          onChange={(e) => handleUpdateItemNote(entry.menu.id, e.target.value)}
                          onBlur={() => setEditingNoteId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') setEditingNoteId(null);
                          }}
                          autoFocus
                          placeholder="Mis: kuah terpisah, pedas..."
                          className="w-full rounded border border-[#E5E3DD] px-2 py-1 text-xs focus:border-[#8F1D21] focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(entry.menu.id)}
                          className="text-xs text-[#57534E] underline decoration-dotted underline-offset-2 hover:text-[#18181B] cursor-pointer text-left truncate"
                        >
                          {entry.catatan ? `Catatan: ${entry.catatan}` : 'Tambah catatan item'}
                        </button>
                      )}
                      <span className="font-mono text-xs font-semibold text-[#18181B] tabular-nums shrink-0">
                        {formatRupiah(entry.menu.harga * entry.qty)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3.5 border-t border-[#E5E3DD] px-5 py-4">
            {/* Service Type segmented buttons */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#57534E]">
                Tipe Layanan
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F3F1EC] p-1">
                {SERVICE_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTipeLayanan(type)}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      tipeLayanan === type
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#57534E] hover:text-[#18181B]'
                    }`}
                  >
                    {type === 'Makan di Tempat' ? 'Dine In' : type}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="kasir-name" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Kasir
                </label>
                <input
                  id="kasir-name"
                  type="text"
                  value={kasirNama}
                  onChange={(e) => setKasirNama(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                />
              </div>

              {tipeLayanan === 'Makan di Tempat' ? (
                <div>
                  <label htmlFor="meja-select" className="mb-1 block text-xs font-medium text-[#57534E]">
                    No. Meja
                  </label>
                  <select
                    id="meja-select"
                    value={nomorMeja}
                    onChange={(e) => setNomorMeja(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                  >
                    {tableOptions.map((no) => (
                      <option key={no} value={no}>
                        Meja {no}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="diskon-input" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Diskon (Rp)
                  </label>
                  <input
                    id="diskon-input"
                    type="number"
                    min={0}
                    value={diskonInput}
                    onChange={(e) => setDiskonInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 font-mono text-xs text-[#18181B] tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                  />
                </div>
              )}
            </div>

            {tipeLayanan === 'Makan di Tempat' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="diskon-input-di" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Diskon (Rp)
                  </label>
                  <input
                    id="diskon-input-di"
                    type="number"
                    min={0}
                    value={diskonInput}
                    onChange={(e) => setDiskonInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 font-mono text-xs text-[#18181B] tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                  />
                </div>
                <div>
                  <label htmlFor="catatan-order" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Catatan Pesanan
                  </label>
                  <input
                    id="catatan-order"
                    type="text"
                    value={catatanUmum}
                    onChange={(e) => setCatatanUmum(e.target.value)}
                    placeholder="Kuah pisah, dll."
                    className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                  />
                </div>
              </div>
            )}

            {tipeLayanan !== 'Makan di Tempat' && (
              <div>
                <label htmlFor="catatan-order-ta" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Catatan Pesanan
                </label>
                <input
                  id="catatan-order-ta"
                  type="text"
                  value={catatanUmum}
                  onChange={(e) => setCatatanUmum(e.target.value)}
                  placeholder="Sambal dipisah, pakai daun pisang..."
                  className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#8F1D21] focus:outline-none min-h-[38px]"
                />
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#57534E]">
                Metode Pembayaran
              </span>
              <div className="grid grid-cols-4 gap-1">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setMetodeBayar(method)}
                    className={`rounded-md border px-2 py-2 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      metodeBayar === method
                        ? 'border-[#8F1D21] bg-[#8F1D21]/8 text-[#8F1D21]'
                        : 'border-[#E5E3DD] bg-white text-[#57534E] hover:text-[#18181B]'
                    }`}
                  >
                    {method === 'Debit/Kartu' ? 'Kartu' : method}
                  </button>
                ))}
              </div>
            </div>

            {metodeBayar === 'Tunai' && (
              <div>
                <label htmlFor="uang-diterima" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="uang-diterima"
                  type="number"
                  min={0}
                  value={uangInput}
                  onChange={(e) => setUangInput(e.target.value)}
                  placeholder={total > 0 ? String(total) : '0'}
                  className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-[#18181B] tabular-nums focus:outline-none min-h-[40px] ${
                    isCashShort
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#E5E3DD] focus:border-[#8F1D21]'
                  }`}
                />
                {total > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      { label: 'Uang Pas', val: total },
                      { label: '50rb', val: 50000 },
                      { label: '100rb', val: 100000 },
                      { label: '200rb', val: 200000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setUangInput(String(preset.val))}
                        className="rounded border border-[#E5E3DD] bg-[#F8F7F4] px-2 py-1 text-[11px] font-medium text-[#57534E] hover:border-[#B9B4AA] hover:text-[#18181B] cursor-pointer tabular-nums"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5 border-t border-[#E5E3DD] pt-3 text-xs tabular-nums">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="font-mono">{formatRupiah(subtotal)}</span>
              </div>
              {biayaBungkus > 0 && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Biaya Bungkus</span>
                  <span className="font-mono">{formatRupiah(biayaBungkus)}</span>
                </div>
              )}
              {diskon > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>Diskon</span>
                  <span className="font-mono">-{formatRupiah(diskon)}</span>
                </div>
              )}
              {pajak > 0 && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Pajak PB1 ({config.pajakPersen}%)</span>
                  <span className="font-mono">{formatRupiah(pajak)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-[#E5E3DD] pt-2 text-base font-bold text-[#18181B]">
                <span>Total</span>
                <span className="font-mono">{formatRupiah(total)}</span>
              </div>
              {metodeBayar === 'Tunai' && cart.length > 0 && uangInput !== '' && (
                <div
                  className={`flex justify-between text-xs font-medium ${
                    isCashShort ? 'text-[#DC2626]' : 'text-[#15803D]'
                  }`}
                >
                  <span>{isCashShort ? 'Uang Kurang' : 'Kembalian'}</span>
                  <span className="font-mono">
                    {formatRupiah(isCashShort ? total - uangDiterimaNum : kembalian)}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0 || isCashShort}
              className="w-full rounded-lg bg-[#8F1D21] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#741619] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer min-h-[44px]"
            >
              Simpan & Cetak Struk
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
