import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { ActiveTab, MenuItem, RestaurantConfig, Transaction } from './types';
import { DEFAULT_CONFIG } from './data/defaults';
import { generateCodeGs } from './utils/gasTemplates';
import { formatRupiah } from './utils/format';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  addMenuRow,
  appendTransactionToSheets,
  createPadangSpreadsheet,
  deleteMenuRow,
  DriveSpreadsheetFile,
  initializeMissingSheets,
  listUserSpreadsheets,
  loadAllPosData,
  LoadedSheetData,
  saveConfigToSheet,
  SheetsApiError,
  updateMenuRow,
} from './lib/sheetsApi';
import { Header } from './components/Header';
import { PosView } from './components/PosView';
import { MenuManagerView } from './components/MenuManagerView';
import { ReportView } from './components/ReportView';
import { ScriptGeneratorView } from './components/ScriptGeneratorView';
import { ReceiptModal } from './components/ReceiptModal';
import { SignedOutLanding } from './components/SignedOutLanding';
import { SpreadsheetPicker } from './components/SpreadsheetPicker';
import { ConfirmModal } from './components/ConfirmModal';

const STORAGE_KEYS = {
  steps: 'padangpos_steps_v1',
  lastSheetId: 'padangpos_last_sheet_id',
};

interface PendingConfirm {
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  destructive?: boolean;
  action: () => Promise<void>;
}

function readSteps(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.steps);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Auth state (access token is kept strictly in memory)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Drive picker state
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Active spreadsheet live state
  const [sheetData, setSheetData] = useState<LoadedSheetData | null>(null);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Workspace UI state
  const [activeTab, setActiveTab] = useState<ActiveTab>('kasir');
  const [completedSteps, setCompletedSteps] = useState<string[]>(() => readSteps());
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCodeHeader, setCopiedCodeHeader] = useState(false);

  // Explicit confirmation modal for every Google Sheets mutation
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.steps, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedSteps]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const handleApiError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof SheetsApiError && err.status === 401) {
        clearCachedToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Sesi Google Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.');
        return;
      }
      const msg = err instanceof Error ? err.message : fallbackMessage;
      showToast(msg);
      return msg;
    },
    [showToast]
  );

  const fetchDriveList = useCallback(
    async (accessToken: string) => {
      setIsLoadingDrive(true);
      setDriveError(null);
      try {
        const files = await listUserSpreadsheets(accessToken);
        setDriveFiles(files);
      } catch (err) {
        const msg = handleApiError(err, 'Gagal memuat daftar Google Sheets.');
        if (msg) setDriveError(msg);
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [handleApiError]
  );

  const loadSpreadsheet = useCallback(
    async (accessToken: string, spreadsheetId: string) => {
      setIsLoadingSheet(true);
      setSheetError(null);
      try {
        const data = await loadAllPosData(accessToken, spreadsheetId);
        setSheetData(data);
        try {
          window.localStorage.setItem(STORAGE_KEYS.lastSheetId, spreadsheetId);
        } catch {
          // ignore
        }
      } catch (err) {
        const msg = handleApiError(err, 'Gagal membaca spreadsheet tersebut.');
        if (msg) setSheetError(msg);
      } finally {
        setIsLoadingSheet(false);
      }
    },
    [handleApiError]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setSheetData(null);
        setDriveFiles([]);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await fetchDriveList(result.accessToken);
      const lastId = window.localStorage.getItem(STORAGE_KEYS.lastSheetId);
      if (lastId) {
        await loadSpreadsheet(result.accessToken, lastId);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setAuthNotice('Proses masuk dibatalkan atau pop-up diblokir. Silakan izinkan pop-up dan coba lagi.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setSheetData(null);
    setDriveFiles([]);
    setNeedsAuth(true);
    setActiveTab('kasir');
  };

  const handleSwitchSpreadsheet = async () => {
    setSheetData(null);
    setSheetError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.lastSheetId);
    } catch {
      // ignore
    }
    if (token) {
      await fetchDriveList(token);
    }
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setIsConfirmBusy(true);
    try {
      await pendingConfirm.action();
      setPendingConfirm(null);
    } catch (err) {
      handleApiError(err, 'Gagal memperbarui Google Sheets.');
      setPendingConfirm(null);
    } finally {
      setIsConfirmBusy(false);
    }
  };

  // --- Mutating actions gated behind explicit ConfirmModal ---

  const handleRequestCreateSpreadsheet = (title: string, includeStarterMenu: boolean) => {
    if (!token) return;
    const cleanTitle = title.trim() || 'Kasir RM Padang';
    setPendingConfirm({
      title: 'Buat Spreadsheet Baru di Google Drive?',
      description: `Aplikasi akan membuat file Google Sheets baru bernama "${cleanTitle}".`,
      details: [
        '4 sheet dibuat otomatis: Menu, Transaksi, Detail_Transaksi, Pengaturan',
        includeStarterMenu
          ? 'Sheet Menu akan diisi 15 menu awal khas Rumah Makan Padang'
          : 'Sheet Menu akan dibuat kosong (hanya baris header)',
        'Sheet Pengaturan akan diisi konfigurasi awal restoran',
      ],
      confirmLabel: 'Buat Spreadsheet',
      action: async () => {
        const newId = await createPadangSpreadsheet(
          token,
          cleanTitle,
          DEFAULT_CONFIG,
          includeStarterMenu
        );
        await fetchDriveList(token);
        await loadSpreadsheet(token, newId);
        showToast(`Spreadsheet "${cleanTitle}" berhasil dibuat.`);
      },
    });
  };

  const handleRequestInitMissingTabs = () => {
    if (!token || !sheetData) return;
    setPendingConfirm({
      title: 'Siapkan Tab yang Belum Ada?',
      description: `Tambahkan ${sheetData.missingTabs.length} sheet yang belum tersedia ke "${sheetData.title}"?`,
      details: [
        `Sheet yang akan ditambahkan: ${sheetData.missingTabs.join(', ')}`,
        'Tab dan data yang sudah ada di spreadsheet Anda tidak akan diubah.',
      ],
      confirmLabel: 'Tambahkan Sheet',
      action: async () => {
        await initializeMissingSheets(
          token,
          sheetData.spreadsheetId,
          sheetData.tabs.map((t) => t.title),
          sheetData.config,
          false
        );
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        showToast('Struktur sheet berhasil dilengkapi.');
      },
    });
  };

  const handleCompleteTransaction = (tx: Transaction) => {
    if (!token || !sheetData) return;
    setPendingConfirm({
      title: 'Simpan Transaksi ke Google Sheets?',
      description: `Catat transaksi ${tx.nomorStruk} sebesar ${formatRupiah(tx.total)} ke "${sheetData.title}"?`,
      details: [
        `Sheet Transaksi: tambah 1 baris (${tx.tipeLayanan} · ${tx.metodeBayar})`,
        `Sheet Detail_Transaksi: tambah ${tx.items.length} baris item pesanan`,
        'Sheet Menu: kurangi stok otomatis sesuai jumlah porsi terjual',
      ],
      confirmLabel: 'Simpan & Cetak Struk',
      action: async () => {
        await appendTransactionToSheets(token, sheetData.spreadsheetId, tx, sheetData.menu);
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        setReceiptTx(tx);
        showToast(`Transaksi ${tx.nomorStruk} tersimpan ke Google Sheets.`);
      },
    });
  };

  const handleAddMenu = (item: Omit<MenuItem, 'id'>) => {
    if (!token || !sheetData) return;
    setPendingConfirm({
      title: 'Tambahkan Menu Baru ke Sheet?',
      description: `Tambah 1 baris menu "${item.nama}" (${item.kode}) ke sheet Menu?`,
      details: [
        `Kategori: ${item.kategori}`,
        `Harga: ${formatRupiah(item.harga)} · Stok: ${item.stok}`,
        `Status: ${item.tersedia ? 'Tersedia' : 'Nonaktif'}`,
      ],
      confirmLabel: 'Tambahkan Menu',
      action: async () => {
        await addMenuRow(token, sheetData.spreadsheetId, item);
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        showToast(`Menu "${item.nama}" ditambahkan ke Google Sheets.`);
      },
    });
  };

  const handleUpdateMenu = (updated: MenuItem) => {
    if (!token || !sheetData) return;
    const existing = sheetData.menu.find((m) => m.id === updated.id);
    if (!existing) return;
    setPendingConfirm({
      title: 'Perbarui Data Menu di Sheet?',
      description: `Perbarui baris ${existing.rowIndex} pada sheet Menu untuk "${updated.nama}"?`,
      details: [
        `Kode: ${updated.kode} · Kategori: ${updated.kategori}`,
        `Harga: ${formatRupiah(updated.harga)} · Stok: ${updated.stok}`,
        `Status: ${updated.tersedia ? 'Tersedia' : 'Habis / Nonaktif'}`,
      ],
      confirmLabel: 'Simpan Perubahan',
      action: async () => {
        await updateMenuRow(token, sheetData.spreadsheetId, existing.rowIndex, updated);
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        showToast(`Menu "${updated.nama}" diperbarui di Google Sheets.`);
      },
    });
  };

  const handleDeleteMenu = (id: string) => {
    if (!token || !sheetData || sheetData.menuSheetId == null) return;
    const existing = sheetData.menu.find((m) => m.id === id);
    if (!existing) return;
    const menuSheetId = sheetData.menuSheetId;
    setPendingConfirm({
      title: 'Hapus Menu dari Google Sheets?',
      description: `Hapus permanen baris "${existing.nama}" (${existing.kode}) dari sheet Menu?`,
      details: [
        `Baris ke-${existing.rowIndex} pada sheet Menu akan dihapus.`,
        'Tindakan ini mengubah langsung isi Google Sheets Anda dan tidak dapat dibatalkan.',
      ],
      confirmLabel: 'Hapus Menu',
      destructive: true,
      action: async () => {
        await deleteMenuRow(token, sheetData.spreadsheetId, menuSheetId, existing.rowIndex);
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        showToast(`Menu "${existing.nama}" dihapus dari Google Sheets.`);
      },
    });
  };

  const handleSaveConfig = (nextConfig: RestaurantConfig) => {
    if (!token || !sheetData) return;
    setPendingConfirm({
      title: 'Perbarui Pengaturan di Google Sheets?',
      description: `Tulis ulang pengaturan restoran pada sheet Pengaturan di "${sheetData.title}"?`,
      details: [
        `Nama RM: ${nextConfig.namaRestoran}`,
        `Pajak PB1: ${nextConfig.aktifPajak ? `${nextConfig.pajakPersen}% Aktif` : 'Nonaktif'}`,
        `Biaya Bungkus: ${formatRupiah(nextConfig.biayaBungkus)} · Kertas ${nextConfig.lebarStruk}`,
      ],
      confirmLabel: 'Simpan Pengaturan',
      action: async () => {
        await saveConfigToSheet(token, sheetData.spreadsheetId, nextConfig);
        await loadSpreadsheet(token, sheetData.spreadsheetId);
        showToast('Pengaturan disimpan ke Google Sheets.');
      },
    });
  };

  const handleCopyCodeGs = async () => {
    if (!sheetData) return;
    const code = generateCodeGs(sheetData.config, sheetData.menu);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeHeader(true);
      showToast('Code.gs berhasil disalin sesuai data Google Sheets terbaru.');
      window.setTimeout(() => setCopiedCodeHeader(false), 1800);
    } catch {
      setActiveTab('script');
      showToast('Silakan salin kode dari tab Kode Script.');
    }
  };

  const handleToggleStep = (stepId: string) => {
    setCompletedSteps((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  // --- Render States ---

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4]">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#E5E3DD] border-t-[#8F1D21]" />
          <p className="mt-3 text-xs font-medium text-[#57534E]">Memeriksa sesi Google...</p>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SignedOutLanding
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  if (!sheetData) {
    if (isLoadingSheet) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4]">
          <div className="text-center">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#E5E3DD] border-t-[#8F1D21]" />
            <p className="mt-3 text-xs font-medium text-[#57534E]">
              Membaca data dari Google Sheets...
            </p>
          </div>
        </div>
      );
    }

    return (
      <>
        <SpreadsheetPicker
          userEmail={user?.email || null}
          userName={user?.displayName || null}
          files={driveFiles}
          isLoading={isLoadingDrive}
          error={sheetError || driveError}
          onRefresh={() => token && fetchDriveList(token)}
          onSelectSpreadsheet={(id) => token && loadSpreadsheet(token, id)}
          onRequestCreateSpreadsheet={handleRequestCreateSpreadsheet}
          onLogout={handleSignOut}
        />
        <ConfirmModal
          open={pendingConfirm !== null}
          title={pendingConfirm?.title || ''}
          description={pendingConfirm?.description || ''}
          details={pendingConfirm?.details}
          confirmLabel={pendingConfirm?.confirmLabel}
          destructive={pendingConfirm?.destructive}
          busy={isConfirmBusy}
          onConfirm={executeConfirmedAction}
          onCancel={() => !isConfirmBusy && setPendingConfirm(null)}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCopyCodeGs={handleCopyCodeGs}
        copiedCode={copiedCodeHeader}
      />

      {/* Connected Google Sheet Workspace Toolbar */}
      <div className="border-b border-[#E5E3DD] bg-[#FAF9F6]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
            <span className="font-semibold text-[#18181B] truncate max-w-[260px]">
              {sheetData.title}
            </span>
            <span className="text-[#A8A29E]" aria-hidden="true">·</span>
            <a
              href={sheetData.spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#18181B] whitespace-nowrap"
            >
              <span>Buka Sheet</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            {user?.email && (
              <>
                <span className="hidden sm:inline text-[#A8A29E]" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-[#78716C] truncate max-w-[220px]">
                  {user.email}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => token && loadSpreadsheet(token, sheetData.spreadsheetId)}
              disabled={isLoadingSheet}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E3DD] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] hover:bg-[#F3F1EC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3 w-3 ${isLoadingSheet ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={handleSwitchSpreadsheet}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E3DD] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap"
            >
              <FolderSync className="h-3 w-3" />
              <span>Ganti Sheet</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E3DD] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3 w-3" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Warning banner when chosen spreadsheet is missing required tabs */}
      {!sheetData.hasAllRequiredTabs && (
        <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 rounded-xl border border-[#B45309]/30 bg-[#FEF3C7]/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <div className="text-xs leading-relaxed text-[#78350F]">
                <span className="font-semibold">Struktur sheet belum lengkap.</span> Sheet yang
                belum ada:{' '}
                <span className="font-mono font-medium">{sheetData.missingTabs.join(', ')}</span>.
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestInitMissingTabs}
              className="rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white hover:bg-[#741619] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Siapkan Sheet Otomatis
            </button>
          </div>
        </div>
      )}

      <main className="pb-14">
        {activeTab === 'kasir' && (
          <PosView
            config={sheetData.config}
            menu={sheetData.menu}
            transactions={sheetData.transactions}
            onCompleteTransaction={handleCompleteTransaction}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'menu' && (
          <MenuManagerView
            config={sheetData.config}
            menu={sheetData.menu}
            onSaveConfig={handleSaveConfig}
            onAddMenu={handleAddMenu}
            onUpdateMenu={handleUpdateMenu}
            onDeleteMenu={handleDeleteMenu}
            onRefreshFromSheet={() => token && loadSpreadsheet(token, sheetData.spreadsheetId)}
            isSyncing={isLoadingSheet}
          />
        )}

        {activeTab === 'laporan' && (
          <ReportView
            transactions={sheetData.transactions}
            onViewReceipt={(tx) => setReceiptTx(tx)}
          />
        )}

        {activeTab === 'script' && (
          <ScriptGeneratorView
            config={sheetData.config}
            menu={sheetData.menu}
            completedSteps={completedSteps}
            onToggleStep={handleToggleStep}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E3DD] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            PadangPOS Script · {sheetData.config.namaRestoran}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('kasir')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Kasir
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Kode Apps Script
            </button>
          </div>
        </div>
      </footer>

      <ReceiptModal
        transaction={receiptTx}
        config={sheetData.config}
        onClose={() => setReceiptTx(null)}
      />

      <ConfirmModal
        open={pendingConfirm !== null}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        details={pendingConfirm?.details}
        confirmLabel={pendingConfirm?.confirmLabel}
        destructive={pendingConfirm?.destructive}
        busy={isConfirmBusy}
        onConfirm={executeConfirmedAction}
        onCancel={() => !isConfirmBusy && setPendingConfirm(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
