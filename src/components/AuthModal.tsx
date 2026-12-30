import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, LoaderCircle, LockKeyhole } from 'lucide-react';
import { ModalFrame } from './ModalFrame';
import { NotCuratorError, signInCuratorWithGoogle } from '../lib/firebase';
import { friendlyAuthError } from '../lib/tracks';
import { ENTER_FAST, EXIT_FAST } from '../lib/motion';
import { useToast } from '../context/ToastContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { notify } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmitting(false);
    setError(null);
  }, [open]);

  const handleGoogleSignIn = async () => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const user = await signInCuratorWithGoogle();
      notify(`Welcome back, ${user.email?.split('@')[0] ?? 'curator'}. Curator mode is on.`);
      onClose();
    } catch (caught) {
      if (caught instanceof NotCuratorError) {
        setError(
          "This Google account isn't on the curator list. Ask the library owner to add it, or use a different account.",
        );
      } else {
        setError(friendlyAuthError(caught));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      labelledBy="auth-title"
      describedBy="auth-description"
      className="sm:max-w-[420px]"
      closeDisabled={submitting}
    >
      <div className="mb-2 flex items-center gap-3 pr-8">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-hairline-strong bg-panel-raised text-accent"
          aria-hidden="true"
        >
          <LockKeyhole size={19} strokeWidth={2.2} />
        </span>
        <h2
          className="m-0 font-display text-xl font-bold tracking-[-0.025em] text-paper"
          id="auth-title"
        >
          Sign in to curate
        </h2>
      </div>

      <p className="mb-5 mt-0 text-[13.5px] leading-relaxed text-muted" id="auth-description">
        Adding, editing and removing tracks is limited to invited curators. Everyone else can keep
        browsing and previewing the library.
      </p>

      <div className="flex flex-col gap-3">
        <motion.button
          type="button"
          className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-paper px-4 text-sm font-semibold text-ink transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-55"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          whileTap={{ scale: 0.985 }}
          data-autofocus
        >
          {submitting ? (
            <>
              <LoaderCircle size={17} strokeWidth={2.4} className="animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.1 3.57-5.17 3.57-8.81Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.1-6.71-4.94H1.28v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.47 3.77 1.28 5.39l4.01-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.34.6 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.1C6.23 6.87 8.88 4.77 12 4.77Z"
                />
              </svg>
              Continue with Google
            </>
          )}
        </motion.button>

        <div aria-live="polite">
          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                key="error"
                className="flex items-start gap-2 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12.5px] leading-snug text-[#ffc1b8]"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                exit={{ opacity: 0, y: -4, transition: EXIT_FAST }}
              >
                <AlertCircle
                  size={15}
                  strokeWidth={2.2}
                  className="mt-0.5 shrink-0 text-danger"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <p className="mb-0 mt-4 text-center text-[12px] text-muted-soft">
        Public visitors never need an account. Curator access is granted per account by the library
        owner.
      </p>
    </ModalFrame>
  );
}
