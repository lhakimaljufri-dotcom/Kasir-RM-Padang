import { useState } from 'react';
import {
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { DriveSpreadsheetFile, extractSpreadsheetId } from '../lib/sheetsApi';
import { formatDateTimeId } from '../utils/format';

interface SpreadsheetPickerProps {
  userEmail: string | null;
  userName: string | null;
  files: DriveSpreadsheetFile[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSelectSpreadsheet: (spreadsheetId: string) => void;
  onRequestCreateSpreadsheet: (title: string, includeStarterMenu: boolean) => void;
  onLogout: () => void;
}

export function SpreadsheetPicker({
  userEmail,
  userName,
  files,
  isLoading,
  error,
  onRefresh,
  onSelectSpreadsheet,
  onRequestCreateSpreadsheet,
  onLogout,
}: SpreadsheetPickerProps) {
  const [newTitle, setNewTitle] = useState('Kasir RM Padang');
  const [includeStarterMenu, setIncludeStarterMenu] = useState(true);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState('');

  const handleOpenManual = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(manualInput);
    if (!id || id.length < 10) {
      setManualError('Masukkan URL Google Sheets atau Spreadsheet ID yang valid.');
      return;
    }
    setManualError('');
    onSelectSpreadsheet(id);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <header className="border-b border-[#E5E3DD] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="font-display text-lg font-bold tracking-tight text-[#18181B]">
            PadangPOS
          </span>
          <div className="flex items-center gap-4 text-xs">
            <span className="hidden sm:inline text-[#57534E] truncate max-w-[260px]">
              {userEmail || userName}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-[#E5E3DD] pb-5">
          <p className="text-xs font-medium text-[#57534E]">
            Langkah 1 · Pilih sumber data Google Sheets
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Hubungkan Spreadsheet Rumah Makan
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          {/* Existing Spreadsheets List from Google Drive */}
          <section className="rounded-xl border border-[#E5E3DD] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E3DD] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#18181B]">
                  Spreadsheet di Google Drive Anda
                </h2>
                <p className="text-xs text-[#57534E]">
                  Menampilkan file Google Sheets terbaru yang dapat diakses.
                </p>
              </div>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Muat Ulang</span>
              </button>
            </div>

            {error && (
              <div className="border-b border-[#E5E3DD] bg-[#DC2626]/5 px-5 py-3 text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <div className="divide-y divide-[#E5E3DD]">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-5 py-4">
                    <div className="space-y-2 w-2/3">
                      <div className="h-4 w-48 animate-pulse rounded bg-[#EFEDE7]" />
                      <div className="h-3 w-32 animate-pulse rounded bg-[#F4F2EE]" />
                    </div>
                    <div className="h-8 w-20 animate-pulse rounded bg-[#EFEDE7]" />
                  </div>
                ))
              ) : files.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <FolderOpen className="mx-auto h-8 w-8 text-[#A8A29E]" />
                  <p className="mt-3 text-sm font-medium text-[#18181B]">
                    Belum ada Google Spreadsheet ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Buat spreadsheet baru di panel samping untuk mulai mencatat transaksi.
                  </p>
                </div>
              ) : (
                files.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="min-w-0 flex items-start gap-3">
                      <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#18181B]">
                          {file.name}
                        </p>
                        <p className="text-xs text-[#78716C] tabular-nums">
                          Diubah {formatDateTimeId(file.modifiedTime)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg p-2 text-[#57534E] hover:bg-[#EFEDE7] hover:text-[#18181B]"
                          aria-label={`Buka ${file.name} di tab baru`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectSpreadsheet(file.id)}
                        className="rounded-lg border border-[#E5E3DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] hover:border-[#8F1D21] hover:text-[#8F1D21] cursor-pointer whitespace-nowrap"
                      >
                        Gunakan
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Right Column: Create New + Open by URL */}
          <div className="space-y-6">
            <section className="rounded-xl border border-[#E5E3DD] bg-white p-5">
              <h2 className="text-base font-bold text-[#18181B]">
                Buat Spreadsheet Baru
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                Otomatis membuat 4 sheet: <span className="font-mono">Menu</span>,{' '}
                <span className="font-mono">Transaksi</span>,{' '}
                <span className="font-mono">Detail_Transaksi</span>, dan{' '}
                <span className="font-mono">Pengaturan</span>.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="new-sheet-title"
                    className="mb-1 block text-xs font-medium text-[#57534E]"
                  >
                    Nama File Spreadsheet
                  </label>
                  <input
                    id="new-sheet-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Kasir RM Padang"
                    className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 text-sm focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#18181B]">
                  <input
                    type="checkbox"
                    checked={includeStarterMenu}
                    onChange={(e) => setIncludeStarterMenu(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#8F1D21]"
                  />
                  <span className="leading-relaxed">
                    Isi contoh 15 menu khas Padang (Rendang, Ayam Pop, Dendeng Balado, Teh Talua, dll.)
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => onRequestCreateSpreadsheet(newTitle, includeStarterMenu)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#8F1D21] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#741619] cursor-pointer min-h-[42px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Buat & Hubungkan Sheet</span>
                </button>
              </div>
            </section>

            <section className="rounded-xl border border-[#E5E3DD] bg-white p-5">
              <h2 className="text-sm font-bold text-[#18181B]">
                Buka dengan URL atau ID
              </h2>
              <form onSubmit={handleOpenManual} className="mt-3 space-y-2.5">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full rounded-lg border border-[#E5E3DD] px-3 py-2 font-mono text-xs focus:border-[#8F1D21] focus:outline-none min-h-[40px]"
                />
                {manualError && <p className="text-xs text-[#DC2626]">{manualError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-lg border border-[#E5E3DD] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F3F1EC] cursor-pointer min-h-[40px]"
                >
                  Buka Spreadsheet
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
