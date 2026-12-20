import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  kind: 'success' | 'error';
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isSuccess = toast.kind === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-xl transition-opacity duration-150 ${
        isSuccess
          ? 'border-emerald-500/40 bg-[#141923] text-[#edf1f7]'
          : 'border-red-500/40 bg-[#141923] text-[#edf1f7]'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
      )}
      <span className="min-w-0 flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded p-0.5 text-[#8490a6] hover:text-[#edf1f7]"
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
