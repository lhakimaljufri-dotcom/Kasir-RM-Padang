export type MenuCategory = 'Lauk Utama' | 'Sayur & Sambal' | 'Paket Nasi' | 'Minuman';

export type ServiceType = 'Makan di Tempat' | 'Bungkus' | 'Pesan Antar';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer' | 'Debit/Kartu';

export type ActiveTab = 'kasir' | 'menu' | 'laporan' | 'script';

export interface MenuItem {
  id: string;
  kode: string;
  nama: string;
  kategori: MenuCategory;
  harga: number;
  stok: number;
  tersedia: boolean;
  deskripsi: string;
  gambar?: string;
}

export interface CartItem {
  menu: MenuItem;
  qty: number;
  catatan: string;
}

export interface TransactionItem {
  kode: string;
  nama: string;
  kategori: MenuCategory;
  harga: number;
  qty: number;
  subtotal: number;
  catatan: string;
}

export interface Transaction {
  id: string;
  nomorStruk: string;
  tanggalIso: string;
  kasir: string;
  tipeLayanan: ServiceType;
  nomorMeja: string;
  metodeBayar: PaymentMethod;
  items: TransactionItem[];
  subtotal: number;
  biayaBungkus: number;
  pajak: number;
  diskon: number;
  total: number;
  uangDiterima: number;
  kembalian: number;
  catatanUmum: string;
}

export interface RestaurantConfig {
  namaRestoran: string;
  slogan: string;
  alamat: string;
  telepon: string;
  namaKasirDefault: string;
  pajakPersen: number;
  aktifPajak: boolean;
  biayaBungkus: number;
  jumlahMeja: number;
  footerStruk: string;
  lebarStruk: '58mm' | '80mm';
}
