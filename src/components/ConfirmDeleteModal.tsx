import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, LoaderCircle, Trash2 } from 'lucide-react';
import { ModalFrame } from './ModalFrame';
import { CoverArt } from './CoverArt';
import { friendlyFirestoreError } from '../lib/tracks';
import { ENTER_FAST, EXIT_FAST } from '../lib/motion';
import type { Track } from '../types';

interface ConfirmDeleteModalProps {
  open: boolean;
  track: Track | null;
  onClose: () => void;
  onConfirm: (track: Track) => Promise<void>;
}

export function ConfirmDeleteModal({
  open,
  track,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmitting(false);
    setError(null);
  }, [open, track?.id]);

  const handleConfirm = async () => {
    if (!track || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(track);
    } catch (caught) {
      setError(friendlyFirestoreError(caught));
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      open={open && track !== null}
      onClose={() => {
        if (!submitting) onClose();
      }}
      labelledBy="delete-title"
      describedBy="delete-description"
      className="sm:max-w-[460px]"
      closeDisabled={submitting}
    >
      {track && (
        <>
          <div className="mb-2 flex items-center gap-3 pr-8">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-danger/35 bg-danger/10 text-danger"
              aria-hidden="true"
            >
              <Trash2 size={19} strokeWidth={2.2} />
            </span>
            <h2 className="m-0 font-display text-xl font-bold tracking-[-0.025em] text-paper" id="delete-title">
              Remove this track?
            </h2>
          </div>

          <p className="mb-4 mt-0 text-[13.5px] leading-relaxed text-muted" id="delete-description">
            It disappears from the library for everyone right away. The original YouTube video stays
            where it is.
          </p>

          <div className="mb-4 flex items-center gap-3 rounded-lg border border-hairline bg-ink-soft p-2.5">
            <div className="aspect-video w-[88px] shrink-0 overflow-hidden rounded-md bg-panel-raised">
              <CoverArt
                youtubeId={track.youtubeId}
                customSrc={track.customThumbnail || null}
              />
            </div>
            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold text-paper">{track.title}</p>
              <p className="m-0 truncate text-xs text-muted">
                {track.artist} · {track.type}
              </p>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                className="mb-4 flex items-start gap-2 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12.5px] text-[#ffc1b8]"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                exit={{ opacity: 0, y: -4, transition: EXIT_FAST }}
              >
                <AlertCircle size={15} strokeWidth={2.2} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-transparent px-4 text-sm font-semibold text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper disabled:cursor-not-allowed disabled:opacity-55"
              onClick={onClose}
              disabled={submitting}
              data-autofocus
            >
              Keep it
            </button>
            <motion.button
              type="button"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-semibold text-[#1d0703] transition-colors hover:bg-[#ff7d6f] disabled:cursor-not-allowed disabled:opacity-55"
              onClick={handleConfirm}
              disabled={submitting}
              whileTap={{ scale: 0.97 }}
            >
              {submitting ? (
                <>
                  <LoaderCircle size={16} strokeWidth={2.4} className="animate-spin" aria-hidden="true" />
                  Removing…
                </>
              ) : (
                <>
                  <Trash2 size={15} strokeWidth={2.2} aria-hidden="true" />
                  Remove track
                </>
              )}
            </motion.button>
          </div>
        </>
      )}
    </ModalFrame>
  );
}
