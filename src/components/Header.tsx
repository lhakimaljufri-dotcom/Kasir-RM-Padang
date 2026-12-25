import { Copy, Check } from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onCopyCodeGs: () => void;
  copiedCode: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'kasir', label: 'Kasir' },
  { id: 'menu', label: 'Menu' },
  { id: 'laporan', label: 'Laporan' },
  { id: 'script', label: 'Kode Script' },
];

export function Header({ activeTab, onSelectTab, onCopyCodeGs, copiedCode }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E3DD] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('kasir')}
          className="font-display text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] rounded-sm"
        >
          PadangPOS
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] rounded-sm ${
                  isActive ? 'text-[#18181B]' : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#8F1D21]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onCopyCodeGs}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8F1D21] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#741619] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D21] focus-visible:ring-offset-2 min-h-[40px]"
        >
          {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedCode ? 'Tersalin' : 'Salin Code.gs'}</span>
        </button>
      </div>

      {/* Mobile navigation strip (compact, single-line) */}
      <nav
        aria-label="Navigasi seluler"
        className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-[#E5E3DD] bg-[#FFFFFF] px-3 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors min-h-[38px] ${
                isActive
                  ? 'bg-[#F3F1EC] text-[#18181B] font-semibold'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
