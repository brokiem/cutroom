import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ENTER_BASE, EXIT_FAST } from '../lib/motion';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const;

const TONE_STYLES: Record<ToastTone, { border: string; icon: string }> = {
  success: { border: 'border-hairline-strong', icon: 'text-mint' },
  error: { border: 'border-danger/40', icon: 'text-danger' },
  info: { border: 'border-hairline-strong', icon: 'text-accent-soft' },
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-[var(--dock-offset)] z-[120] flex flex-col items-center gap-2 transition-[bottom] duration-300 ease-out"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.tone];
          const tone = TONE_STYLES[toast.tone];
          return (
            <motion.div
              key={toast.id}
              layout="position"
              className={`pointer-events-auto flex max-w-[min(92vw,440px)] items-center gap-2.5 rounded-lg border bg-panel-raised py-2.5 pl-3.5 pr-2.5 text-[13px] font-medium leading-snug text-paper ${tone.border}`}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
              exit={{ opacity: 0, y: 8, transition: EXIT_FAST }}
            >
              <Icon size={17} strokeWidth={2} className={`shrink-0 ${tone.icon}`} aria-hidden="true" />
              <span className="min-w-0">{toast.message}</span>
              <button
                type="button"
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-panel hover:text-paper"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
