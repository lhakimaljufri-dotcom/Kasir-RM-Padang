import { FileSpreadsheet, Code2, ReceiptText } from 'lucide-react';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <header className="border-b border-[#E5E3DD] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <span className="font-display text-lg font-bold tracking-tight text-[#18181B]">
            PadangPOS
          </span>
          <span className="text-xs font-medium text-[#57534E]">
            Google Sheets & Apps Script
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-[minmax(0,1fr)_480px]">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-medium text-[#8F1D21]">
              Terhubung langsung ke Google Drive & Google Sheets Anda
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-5xl sm:leading-[1.1]">
              Kasir Rumah Makan Padang berbasis Google Sheets
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#57534E]">
              Hubungkan akun Google Anda untuk membaca dan mencatat menu, transaksi harian,
              potong stok otomatis, hingga menghasilkan file <span className="font-mono text-[#18181B]">Code.gs</span>{' '}
              dan <span className="font-mono text-[#18181B]">Index.html</span> langsung dari data spreadsheet asli.
            </p>

            <div className="mt-8 flex flex-col items-start gap-3">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center gap-3 rounded-lg border border-[#DADCE0] bg-white px-5 py-3 text-sm font-medium text-[#1F1F1F] shadow-xs transition-colors hover:bg-[#F8F9FA] active:bg-[#EFEFF0] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] focus-visible:ring-offset-2"
              >
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
                <span>{isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
              </button>

              <p className="text-xs text-[#78716C]">
                Aplikasi mengakses Google Drive dan Google Sheets hanya dengan izin Anda.
              </p>

              {notice && (
                <p
                  role="alert"
                  className="mt-1 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 px-3.5 py-2 text-xs text-[#DC2626]"
                >
                  {notice}
                </p>
              )}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 border-t border-[#E5E3DD] pt-6 sm:grid-cols-3">
              <div>
                <FileSpreadsheet className="h-4 w-4 text-[#8F1D21]" />
                <h2 className="mt-2 text-xs font-semibold text-[#18181B]">
                  Data Asli di Sheets
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  Buat spreadsheet baru atau pilih file yang sudah ada di Google Drive.
                </p>
              </div>
              <div>
                <ReceiptText className="h-4 w-4 text-[#8F1D21]" />
                <h2 className="mt-2 text-xs font-semibold text-[#18181B]">
                  Catat & Cetak Struk
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  Simpan transaksi ke sheet Transaksi & Detail_Transaksi dengan konfirmasi.
                </p>
              </div>
              <div>
                <Code2 className="h-4 w-4 text-[#8F1D21]" />
                <h2 className="mt-2 text-xs font-semibold text-[#18181B]">
                  Kode Apps Script
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  Ekspor Code.gs & Index.html sesuai isi menu terkini di spreadsheet Anda.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E3DD] bg-[#EFEDE7]">
            <img
              src="/src/assets/images/rendang_sapi_1798156754641.jpg"
              alt="Rendang sapi khas Rumah Makan Padang"
              referrerPolicy="no-referrer"
              className="h-full min-h-[280px] w-full object-cover"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
