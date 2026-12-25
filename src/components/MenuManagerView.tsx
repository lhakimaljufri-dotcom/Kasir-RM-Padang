import { FormEvent, useEffect, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2, X, Save } from 'lucide-react';
import { MenuCategory, MenuItem, RestaurantConfig } from '../types';
import { formatRupiah } from '../utils/format';

interface MenuManagerViewProps {
  config: RestaurantConfig;
  menu: MenuItem[];
  onSaveConfig: (next: RestaurantConfig) => void;
  onAddMenu: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenu: (item: MenuItem) => void;
  onDeleteMenu: (id: string) => void;
  onRefreshFromSheet: () => void;
  isSyncing: boolean;
}

const CATEGORY_OPTIONS: MenuCategory[] = [
  'Lauk Utama',
  'Paket Nasi',
  'Sayur & Sambal',
  'Minuman',
];

const EMPTY_FORM = {
  kode: '',
  nama: '',
  kategori: 'Lauk Utama' as MenuCategory,
  harga: '',
  stok: '20',
  tersedia: true,
  deskripsi: '',
};

export function MenuManagerView({
  config,
  menu,
  onSaveConfig,
  onAddMenu,
  onUpdateMenu,
  onDeleteMenu,
  onRefreshFromSheet,
  isSyncing,
}: MenuManagerViewProps) {
  const [section, setSection] = useState<'menu' | 'pengaturan'>('menu');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [draftConfig, setDraftConfig] = useState<RestaurantConfig>(config);

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      kode: `MN-${String(menu.length + 1).padStart(2, '0')}`,
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (item: MenuItem) => {
    setEditingId(item.id);
    setForm({
      kode: item.kode,
      nama: item.nama,
      kategori: item.kategori,
      harga: String(item.harga),
      stok: String(item.stok),
      tersedia: item.tersedia,
      deskripsi: item.deskripsi,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmitMenu = (e: FormEvent) => {
    e.preventDefault();
    const kode = form.kode.trim().toUpperCase();
    const nama = form.nama.trim();
    const harga = Math.max(0, Number(form.harga) || 0);
    const stok = Math.max(0, Number(form.stok) || 0);

    if (!kode || !nama) {
      setFormError('Kode dan nama menu wajib diisi.');
      return;
    }

    if (editingId) {
      const existing = menu.find((m) => m.id === editingId);
      if (existing) {
        onUpdateMenu({
          ...existing,
          kode,
          nama,
          kategori: form.kategori,
          harga,
          stok,
          tersedia: form.tersedia,
          deskripsi: form.deskripsi.trim(),
        });
      }
    } else {
      onAddMenu({
        kode,
        nama,
        kategori: form.kategori,
        harga,
        stok,
        tersedia: form.tersedia,
        deskripsi: form.deskripsi.trim(),
      });
    }

    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
  };

  const handleConfigSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveConfig(draftConfig);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E5E3DD] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#57534E]">
            Tersinkron langsung ke sheet Menu & Pengaturan (dengan konfirmasi)
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Kelola Menu & Pengaturan RM
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F0EEE8] p-1">
            <button
              type="button"
              onClick={() => setSection('menu')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                section === 'menu'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Daftar Menu ({menu.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('pengaturan')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                section === 'pengaturan'
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Identitas & Pajak
            </button>
          </div>

          <button
            type="button"
            onClick={onRefreshFromSheet}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DD] bg-white px-3.5 py-2 text-xs font-medium text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] whitespace-nowrap cursor-pointer disabled:opacity-50 min-h-[38px]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {section === 'menu' ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#57534E]">
              Setiap perubahan ditulis ke tab <code className="rounded bg-[#EFEDE7] px-1.5 py-0.5 font-mono text-xs text-[#18181B]">Menu</code> di Google Sheets Anda.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#741619] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Menu</span>
            </button>
          </div>

          {formOpen && (
            <form
              onSubmit={handleSubmitMenu}
              className="rounded-xl border border-[#E5E3DD] bg-white p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#18181B]">
                  {editingId ? 'Edit Menu' : 'Tambah Menu Baru'}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  aria-label="Tutup form"
                  className="rounded-md p-1.5 text-[#57534E] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {formError && (
                <p className="mb-4 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#DC2626]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label htmlFor="m-kode" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Kode
                  </label>
                  <input
                    id="m-kode"
                    type="text"
                    value={form.kode}
                    onChange={(e) => setForm({ ...form, kode: e.target.value })}
                    placeholder="LK-08"
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm uppercase focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="m-nama" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Nama Menu
                  </label>
                  <input
                    id="m-nama"
                    type="text"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Gulai Otak Sapi"
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="m-kat" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Kategori
                  </label>
                  <select
                    id="m-kat"
                    value={form.kategori}
                    onChange={(e) => setForm({ ...form, kategori: e.target.value as MenuCategory })}
                    className="w-full rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="m-harga" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Harga (Rp)
                  </label>
                  <input
                    id="m-harga"
                    type="number"
                    min={0}
                    value={form.harga}
                    onChange={(e) => setForm({ ...form, harga: e.target.value })}
                    placeholder="25000"
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="m-stok" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Stok Harian
                  </label>
                  <input
                    id="m-stok"
                    type="number"
                    min={0}
                    value={form.stok}
                    onChange={(e) => setForm({ ...form, stok: e.target.value })}
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label htmlFor="m-desk" className="mb-1 block text-xs font-medium text-[#57534E]">
                    Deskripsi Singkat
                  </label>
                  <input
                    id="m-desk"
                    type="text"
                    value={form.deskripsi}
                    onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                    placeholder="Keterangan bahan atau tingkat kepedasan..."
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-sm text-[#18181B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.tersedia}
                      onChange={(e) => setForm({ ...form, tersedia: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#8F1D21]"
                    />
                    <span>Tersedia dijual</span>
                  </label>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[#E5E3DD] px-4 py-2 text-xs font-medium text-[#57534E] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white hover:bg-[#741619] cursor-pointer"
                >
                  {editingId ? 'Simpan ke Sheet' : 'Tambahkan ke Sheet'}
                </button>
              </div>
            </form>
          )}

          {/* Spreadsheet-grade menu table */}
          <div className="overflow-hidden rounded-xl border border-[#E5E3DD] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E3DD] bg-[#F3F1EC] text-xs font-semibold text-[#57534E]">
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Nama Menu</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Harga</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DD]">
                  {menu.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#57534E]">
                        Belum ada menu di sheet Menu. Klik &ldquo;Tambah Menu&rdquo; untuk menambahkan baris pertama.
                      </td>
                    </tr>
                  ) : (
                    menu.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-[#FAF9F6]">
                        <td className="px-4 py-3 font-mono text-xs text-[#57534E]">{item.kode}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#18181B]">{item.nama}</div>
                          {item.deskripsi && (
                            <div className="max-w-md truncate text-xs text-[#78716C]">
                              {item.deskripsi}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#57534E]">{item.kategori}</td>
                        <td className="px-4 py-3 text-right font-mono text-sm font-medium text-[#18181B] tabular-nums">
                          {formatRupiah(item.harga)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-sm tabular-nums text-[#18181B]">
                          {item.stok}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMenu({ ...item, tersedia: !item.tersedia })
                            }
                            className={`text-xs font-medium underline-offset-2 hover:underline cursor-pointer ${
                              item.tersedia && item.stok > 0
                                ? 'text-[#15803D]'
                                : 'text-[#B45309]'
                            }`}
                          >
                            {item.tersedia && item.stok > 0 ? 'Tersedia' : 'Habis / Nonaktif'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              aria-label={`Edit ${item.nama}`}
                              className="rounded-md p-1.5 text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMenu(item.id)}
                              aria-label={`Hapus ${item.nama}`}
                              className="rounded-md p-1.5 text-[#57534E] hover:bg-[#DC2626]/10 hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <form
            onSubmit={handleConfigSubmit}
            className="rounded-xl border border-[#E5E3DD] bg-white p-6"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#18181B]">
                Identitas Rumah Makan & Aturan Struk
              </h2>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white hover:bg-[#741619] cursor-pointer min-h-[38px]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Simpan ke Sheet Pengaturan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cfg-nama" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Nama Rumah Makan
                </label>
                <input
                  id="cfg-nama"
                  type="text"
                  value={draftConfig.namaRestoran}
                  onChange={(e) => setDraftConfig({ ...draftConfig, namaRestoran: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-slogan" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Slogan Singkat
                </label>
                <input
                  id="cfg-slogan"
                  type="text"
                  value={draftConfig.slogan}
                  onChange={(e) => setDraftConfig({ ...draftConfig, slogan: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cfg-alamat" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Alamat Lengkap
                </label>
                <input
                  id="cfg-alamat"
                  type="text"
                  value={draftConfig.alamat}
                  onChange={(e) => setDraftConfig({ ...draftConfig, alamat: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-telp" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Telepon / WhatsApp
                </label>
                <input
                  id="cfg-telp"
                  type="text"
                  value={draftConfig.telepon}
                  onChange={(e) => setDraftConfig({ ...draftConfig, telepon: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-kasir" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Nama Kasir Bawaan
                </label>
                <input
                  id="cfg-kasir"
                  type="text"
                  value={draftConfig.namaKasirDefault}
                  onChange={(e) =>
                    setDraftConfig({ ...draftConfig, namaKasirDefault: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-bungkus" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Biaya Bungkus / Takeaway (Rp)
                </label>
                <input
                  id="cfg-bungkus"
                  type="number"
                  min={0}
                  value={draftConfig.biayaBungkus}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      biayaBungkus: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-meja" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Jumlah Meja
                </label>
                <input
                  id="cfg-meja"
                  type="number"
                  min={1}
                  max={99}
                  value={draftConfig.jumlahMeja}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      jumlahMeja: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <label htmlFor="cfg-pajak" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Pajak Restoran / PB1 (%)
                </label>
                <input
                  id="cfg-pajak"
                  type="number"
                  min={0}
                  max={25}
                  value={draftConfig.pajakPersen}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      pajakPersen: Math.max(0, Math.min(25, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>

              <div>
                <span className="mb-1 block text-xs font-medium text-[#57534E]">
                  Lebar Kertas Printer Thermal
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F3F1EC] p-1">
                  {(['58mm', '80mm'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setDraftConfig({ ...draftConfig, lebarStruk: w })}
                      className={`rounded-md py-2 text-xs font-medium cursor-pointer ${
                        draftConfig.lebarStruk === w
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-[#57534E]'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2.5 text-sm text-[#18181B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.aktifPajak}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, aktifPajak: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-[#8F1D21]"
                  />
                  <span>
                    Aktifkan perhitungan Pajak PB1 ({draftConfig.pajakPersen}%) di setiap nota
                  </span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cfg-footer" className="mb-1 block text-xs font-medium text-[#57534E]">
                  Kalimat Penutup Struk
                </label>
                <input
                  id="cfg-footer"
                  type="text"
                  value={draftConfig.footerStruk}
                  onChange={(e) => setDraftConfig({ ...draftConfig, footerStruk: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
              </div>
            </div>
          </form>

          <div className="rounded-xl border border-[#E5E3DD] bg-white p-6">
            <h2 className="text-sm font-bold text-[#18181B]">Pratinjau Kepala Struk</h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Tampilan ini dipakai pada cetakan nota & file <code className="font-mono">Index.html</code>.
            </p>
            <div className="mt-4 rounded-lg border border-dashed border-[#D0CDC5] bg-[#FAF9F6] p-5 font-mono text-xs text-[#18181B]">
              <div className="text-center">
                <div className="text-sm font-bold uppercase">{draftConfig.namaRestoran}</div>
                <div className="text-[11px] text-[#57534E]">{draftConfig.slogan}</div>
                <div className="mt-1 text-[11px] text-[#57534E]">{draftConfig.alamat}</div>
                <div className="text-[11px] text-[#57534E]">Telp: {draftConfig.telepon}</div>
              </div>
              <hr className="my-3 border-t border-dashed border-[#A8A29E]" />
              <div className="space-y-1 text-[11px] text-[#57534E]">
                <div className="flex justify-between">
                  <span>Kertas Thermal</span>
                  <span className="text-[#18181B]">{draftConfig.lebarStruk}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pajak PB1</span>
                  <span className="text-[#18181B]">
                    {draftConfig.aktifPajak ? `${draftConfig.pajakPersen}% Aktif` : 'Nonaktif'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Biaya Bungkus</span>
                  <span className="text-[#18181B] tabular-nums">
                    {formatRupiah(draftConfig.biayaBungkus)}
                  </span>
                </div>
              </div>
              <hr className="my-3 border-t border-dashed border-[#A8A29E]" />
              <p className="text-center text-[11px] text-[#57534E]">{draftConfig.footerStruk}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
