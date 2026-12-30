import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import { ENTER_BASE, ENTER_PANEL, EXIT_BASE, EXIT_FAST } from '../lib/motion';
import type { ReactNode } from 'react';

interface ModalFrameProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  className?: string;
  closeDisabled?: boolean;
  children: ReactNode;
}

/**
 * Shared animated dialog: flat backdrop, crisp surface panel, focus trap,
 * Escape/backdrop close and body scroll lock.
 */
export function ModalFrame({
  open,
  onClose,
  labelledBy,
  describedBy,
  className = '',
  closeDisabled = false,
  children,
}: ModalFrameProps) {
  const { panelRef } = useDialog(open, onClose);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end overflow-y-auto overscroll-contain p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: ENTER_BASE }}
          exit={{ opacity: 0, transition: EXIT_FAST }}
        >
          <motion.div
            className="fixed inset-0 bg-black/75"
            aria-hidden="true"
            onClick={() => {
              if (!closeDisabled) onClose();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            ref={panelRef}
            className={`relative z-10 m-auto max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-hairline-strong bg-panel p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none sm:max-h-none sm:rounded-xl sm:p-6 ${className}`.trim()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            tabIndex={-1}
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: ENTER_PANEL }}
            exit={{ opacity: 0, y: 10, scale: 0.985, transition: EXIT_BASE }}
          >
            <button
              type="button"
              className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-raised hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
              onClick={onClose}
              disabled={closeDisabled}
              aria-label="Close dialog"
            >
              <X size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
