import { useCallback, useEffect, useState } from 'react';
import { ActiveTab, MenuItem, RestaurantConfig, Transaction } from './types';
import {
  createSeedTransactions,
  DEFAULT_CONFIG,
  DEFAULT_MENU,
} from './data/defaults';
import { generateCodeGs } from './utils/gasTemplates';
import { Header } from './components/Header';
import { PosView } from './components/PosView';
import { MenuManagerView } from './components/MenuManagerView';
import { ReportView } from './components/ReportView';
import { ScriptGeneratorView } from './components/ScriptGeneratorView';
import { ReceiptModal } from './components/ReceiptModal';

const STORAGE_KEYS = {
  config: 'padangpos_config_v1',
  menu: 'padangpos_menu_v1',
  transactions: 'padangpos_tx_v1',
  steps: 'padangpos_steps_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('kasir');
  const [config, setConfig] = useState<RestaurantConfig>(() =>
    readStorage(STORAGE_KEYS.config, DEFAULT_CONFIG)
  );
  const [menu, setMenu] = useState<MenuItem[]>(() =>
    readStorage(STORAGE_KEYS.menu, DEFAULT_MENU)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    readStorage(STORAGE_KEYS.transactions, createSeedTransactions())
  );
  const [completedSteps, setCompletedSteps] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.steps, [])
  );
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCodeHeader, setCopiedCodeHeader] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menu));
    } catch {
      // Ignore storage quota errors
    }
  }, [menu]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota errors
    }
  }, [transactions]);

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
    }, 2600);
  }, []);

  const handleCopyCodeGs = async () => {
    const code = generateCodeGs(config, menu);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeHeader(true);
      showToast('Code.gs berhasil disalin beserta menu terbaru.');
      window.setTimeout(() => setCopiedCodeHeader(false), 1800);
    } catch {
      setActiveTab('script');
      showToast('Silakan salin kode dari tab Kode Script.');
    }
  };

  const handleCompleteTransaction = (tx: Transaction) => {
    setTransactions((prev) => [tx, ...prev]);
    // Decrement stock in simulator menu to mirror Code.gs behavior
    const qtyByKode: Record<string, number> = {};
    tx.items.forEach((it) => {
      qtyByKode[it.kode] = (qtyByKode[it.kode] || 0) + it.qty;
    });
    setMenu((prev) =>
      prev.map((m) => {
        const sold = qtyByKode[m.kode] || 0;
        if (!sold) return m;
        const nextStock = Math.max(0, m.stok - sold);
        return {
          ...m,
          stok: nextStock,
          tersedia: nextStock > 0 ? m.tersedia : false,
        };
      })
    );
    setReceiptTx(tx);
    showToast(`Transaksi ${tx.nomorStruk} tersimpan.`);
  };

  const handleAddMenu = (item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `m-${Date.now()}`,
    };
    setMenu((prev) => [...prev, newItem]);
    showToast(`Menu "${newItem.nama}" ditambahkan & disinkronkan ke Code.gs.`);
  };

  const handleUpdateMenu = (updated: MenuItem) => {
    setMenu((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    showToast(`Menu "${updated.nama}" diperbarui.`);
  };

  const handleDeleteMenu = (id: string) => {
    const target = menu.find((m) => m.id === id);
    setMenu((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      showToast(`Menu "${target.nama}" dihapus.`);
    }
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_CONFIG);
    setMenu(DEFAULT_MENU);
    showToast('Pengaturan dan daftar menu dikembalikan ke bawaan.');
  };

  const handleToggleStep = (stepId: string) => {
    setCompletedSteps((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCopyCodeGs={handleCopyCodeGs}
        copiedCode={copiedCodeHeader}
      />

      <main className="pb-14">
        {activeTab === 'kasir' && (
          <PosView
            config={config}
            menu={menu}
            transactions={transactions}
            onCompleteTransaction={handleCompleteTransaction}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'menu' && (
          <MenuManagerView
            config={config}
            menu={menu}
            onUpdateConfig={setConfig}
            onAddMenu={handleAddMenu}
            onUpdateMenu={handleUpdateMenu}
            onDeleteMenu={handleDeleteMenu}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'laporan' && (
          <ReportView
            transactions={transactions}
            onViewReceipt={(tx) => setReceiptTx(tx)}
          />
        )}

        {activeTab === 'script' && (
          <ScriptGeneratorView
            config={config}
            menu={menu}
            completedSteps={completedSteps}
            onToggleStep={handleToggleStep}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E3DD] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            PadangPOS Script · {config.namaRestoran}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('kasir')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Simulasi Kasir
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
        config={config}
        onClose={() => setReceiptTx(null)}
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
