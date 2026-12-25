import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  details,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E5E3DD] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DD] px-5 py-4">
          <h2 id="confirm-modal-title" className="text-base font-bold text-[#18181B]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Tutup dialog konfirmasi"
            className="rounded-md p-1 text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 text-sm text-[#57534E]">
          <p className="leading-relaxed text-[#18181B]">{description}</p>
          {details && details.length > 0 && (
            <ul className="mt-3 space-y-1.5 rounded-lg border border-[#E5E3DD] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#57534E]">
              {details.map((line, i) => (
                <li key={i} className="leading-relaxed">
                  {line}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E5E3DD] px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-[#E5E3DD] bg-white px-4 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#18181B] cursor-pointer disabled:opacity-50 min-h-[38px]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 min-h-[38px] ${
              destructive
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#8F1D21] hover:bg-[#741619]'
            }`}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
