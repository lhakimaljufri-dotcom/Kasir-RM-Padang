import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, FileText } from 'lucide-react';
import { MenuItem, RestaurantConfig } from '../types';
import { downloadTextFile } from '../utils/format';
import {
  generateAppsScriptJson,
  generateCodeGs,
  generateIndexHtml,
  SHEETS_SCHEMA,
} from '../utils/gasTemplates';

interface ScriptGeneratorViewProps {
  config: RestaurantConfig;
  menu: MenuItem[];
  completedSteps: string[];
  onToggleStep: (stepId: string) => void;
  onNotify: (message: string) => void;
}

type ScriptFileId = 'code' | 'index' | 'manifest';

const INSTALL_STEPS = [
  {
    id: 'step-1',
    title: '01. Buat Google Spreadsheet baru',
    desc: 'Buka sheets.new di browser lalu beri nama file, misalnya "Kasir RM Padang".',
  },
  {
    id: 'step-2',
    title: '02. Buka editor Google Apps Script',
    desc: 'Klik menu Ekstensi (Extensions) > Apps Script di bagian atas spreadsheet.',
  },
  {
    id: 'step-3',
    title: '03. Tempel isi file Code.gs',
    desc: 'Hapus kode contoh di Code.gs, lalu salin dan tempel seluruh kode dari tab Code.gs di samping.',
  },
  {
    id: 'step-4',
    title: '04. Tambahkan file HTML bernama Index',
    desc: 'Klik tanda (+) di sebelah Files > HTML, ketik persis "Index" (tanpa .html), lalu tempel isi tab Index.html.',
  },
  {
    id: 'step-5',
    title: '05. Jalankan fungsi setupSheets',
    desc: 'Pilih fungsi setupSheets pada dropdown toolbar lalu klik Run. Setujui izin akses Google saat diminta. 4 sheet (Menu, Transaksi, Detail_Transaksi, Pengaturan) akan terbuat otomatis.',
  },
  {
    id: 'step-6',
    title: '06. Deploy sebagai Web App',
    desc: 'Klik Deploy > New deployment > pilih Web app. Atur Execute as: Me dan Who has access: Anyone (atau Only myself), lalu buka URL Web App untuk mulai memakai kasir.',
  },
];

export function ScriptGeneratorView({
  config,
  menu,
  completedSteps,
  onToggleStep,
  onNotify,
}: ScriptGeneratorViewProps) {
  const [activeFile, setActiveFile] = useState<ScriptFileId>('code');
  const [copiedId, setCopiedId] = useState<ScriptFileId | null>(null);

  const files = useMemo(() => {
    const code = generateCodeGs(config, menu);
    const index = generateIndexHtml(config);
    const manifest = generateAppsScriptJson();
    return {
      code: {
        id: 'code' as ScriptFileId,
        filename: 'Code.gs',
        label: 'Code.gs',
        subtitle: 'Backend Google Sheets, LockService, auto-stok & laporan',
        mime: 'application/javascript;charset=utf-8',
        content: code,
        lines: code.split('\n').length,
      },
      index: {
        id: 'index' as ScriptFileId,
        filename: 'Index.html',
        label: 'Index.html',
        subtitle: 'Tampilan Web App kasir, kembalian & cetak struk thermal',
        mime: 'text/html;charset=utf-8',
        content: index,
        lines: index.split('\n').length,
      },
      manifest: {
        id: 'manifest' as ScriptFileId,
        filename: 'appsscript.json',
        label: 'appsscript.json',
        subtitle: 'Opsional: konfigurasi zona waktu Asia/Jakarta & runtime V8',
        mime: 'application/json;charset=utf-8',
        content: manifest,
        lines: manifest.split('\n').length,
      },
    };
  }, [config, menu]);

  const currentFile = files[activeFile];

  const handleCopy = async (fileId: ScriptFileId) => {
    const target = files[fileId];
    try {
      await navigator.clipboard.writeText(target.content);
      setCopiedId(fileId);
      onNotify(`${target.filename} berhasil disalin ke clipboard.`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('Gagal menyalin otomatis. Gunakan tombol Unduh.');
    }
  };

  const handleDownload = (fileId: ScriptFileId) => {
    const target = files[fileId];
    downloadTextFile(target.filename, target.content, target.mime);
    onNotify(`${target.filename} sedang diunduh.`);
  };

  const handleDownloadAll = () => {
    downloadTextFile(files.code.filename, files.code.content, files.code.mime);
    setTimeout(() => {
      downloadTextFile(files.index.filename, files.index.content, files.index.mime);
    }, 200);
    setTimeout(() => {
      downloadTextFile(files.manifest.filename, files.manifest.content, files.manifest.mime);
    }, 400);
    onNotify('Mengunduh Code.gs, Index.html, dan appsscript.json.');
  };

  const doneCount = INSTALL_STEPS.filter((s) => completedSteps.includes(s.id)).length;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E5E3DD] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#57534E]">
            Siap tempel ke Google Sheets · {config.namaRestoran} · {menu.length} menu tertanam
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Generator Kode Google Apps Script
          </h1>
        </div>

        <button
          type="button"
          onClick={handleDownloadAll}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DD] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition-colors hover:bg-[#F3F1EC] self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh Semua (3 File)</span>
        </button>
      </div>

      {/* Main Layout: Code Studio + Setup Checklist */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
        {/* Code Viewer Panel */}
        <section
          aria-label="Kode Google Apps Script"
          className="overflow-hidden rounded-xl border border-[#E5E3DD] bg-white"
        >
          {/* File Tab Strip */}
          <div className="flex flex-col gap-3 border-b border-[#E5E3DD] bg-[#FAF9F6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 overflow-x-auto">
              {[
                { id: 'code' as ScriptFileId, label: 'Code.gs', icon: FileCode2 },
                { id: 'index' as ScriptFileId, label: 'Index.html', icon: FileText },
                { id: 'manifest' as ScriptFileId, label: 'appsscript.json', icon: FileJson },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeFile === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFile(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#18181B] text-white'
                        : 'text-[#57534E] hover:bg-[#EFEDE7] hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DD] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] whitespace-nowrap cursor-pointer min-h-[36px]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8F1D21] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#741619] whitespace-nowrap cursor-pointer min-h-[36px]"
              >
                {copiedId === activeFile ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedId === activeFile ? 'Tersalin' : `Salin ${currentFile.filename}`}</span>
              </button>
            </div>
          </div>

          {/* File Context Subbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E3DD] bg-white px-4 py-2.5 text-xs text-[#57534E]">
            <span>{currentFile.subtitle}</span>
            <span className="font-mono tabular-nums">{currentFile.lines} baris</span>
          </div>

          {/* High-contrast Monospace Code Surface */}
          <div className="max-h-[620px] overflow-auto bg-[#161618] p-4">
            <pre className="font-mono text-[12.5px] leading-6 text-[#ECEAE4] select-all">
              <code>{currentFile.content}</code>
            </pre>
          </div>
        </section>

        {/* Right Column: Setup Guide Checklist & Sheets Schema */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#18181B]">Panduan Pemasangan</h2>
              <span className="font-mono text-xs text-[#57534E] tabular-nums">
                {doneCount}/{INSTALL_STEPS.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#57534E]">
              Centang setiap langkah saat memasang di Google Sheets Anda.
            </p>

            <div className="mt-4 divide-y divide-[#E5E3DD]">
              {INSTALL_STEPS.map((step) => {
                const checked = completedSteps.includes(step.id);
                return (
                  <label
                    key={step.id}
                    className="flex cursor-pointer items-start gap-3 py-3 text-left"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleStep(step.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#8F1D21]"
                    />
                    <span>
                      <span
                        className={`block text-xs font-semibold ${
                          checked ? 'text-[#78716C] line-through' : 'text-[#18181B]'
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#57534E]">
                        {step.desc}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E3DD] bg-white p-5">
            <h2 className="text-sm font-bold text-[#18181B]">Struktur Sheet Otomatis</h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Dibuat otomatis saat fungsi <code className="font-mono">setupSheets()</code> dijalankan.
            </p>

            <div className="mt-4 space-y-4 divide-y divide-[#E5E3DD]">
              {SHEETS_SCHEMA.map((sheet, idx) => (
                <div key={sheet.name} className={idx === 0 ? '' : 'pt-4'}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-mono text-xs font-semibold text-[#8F1D21]">
                      {sheet.name}
                    </h3>
                    <span className="text-[11px] text-[#78716C] tabular-nums">
                      {sheet.columns.length} kolom
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">{sheet.description}</p>
                  <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-[#78716C]">
                    {sheet.columns.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
