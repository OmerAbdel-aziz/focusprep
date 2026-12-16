import {
  AlertCircle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { useStore } from "../store/store";

export function Toasts() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-16 z-[60] flex w-[min(92vw,360px)] flex-col gap-2 sm:right-6"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === "success"
            ? CheckCircle2
            : toast.tone === "error"
              ? AlertCircle
              : Info;
        const iconClass =
          toast.tone === "success"
            ? "text-emerald"
            : toast.tone === "error"
              ? "text-rose"
              : "text-tech";
        return (
          <div
            key={toast.id}
            role="status"
            className="animate-toast pointer-events-auto flex items-start gap-2.5 rounded-lg border border-line-strong bg-panel px-3 py-2.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65)]"
          >
            <Icon size={14} className={`mt-0.5 shrink-0 ${iconClass}`} />
            <p className="min-w-0 flex-1 text-[12px] leading-5 text-ink">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-0.5 flex size-5 shrink-0 items-center justify-center rounded text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
