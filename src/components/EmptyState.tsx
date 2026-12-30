import { motion, useReducedMotion } from 'motion/react';
import { Disc3, FilterX, LockKeyhole, Plus, RotateCcw, SearchX } from 'lucide-react';
import { ENTER_BASE, EXIT_FAST } from '../lib/motion';

interface EmptyStateProps {
  mode: 'library' | 'results';
  isCurator: boolean;
  query: string;
  activeType: string;
  onAdd: () => void;
  onClear: () => void;
  onSignIn: () => void;
}

export function EmptyState({
  mode,
  isCurator,
  query,
  activeType,
  onAdd,
  onClear,
  onSignIn,
}: EmptyStateProps) {
  const reduceMotion = useReducedMotion();

  if (mode === 'library') {
    return (
      <motion.div
        className="flex flex-col items-center rounded-xl border border-hairline bg-ink-soft px-6 py-14 text-center sm:py-16"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -6, transition: EXIT_FAST }}
      >
        <div
          className="mb-4 grid h-14 w-14 place-items-center rounded-xl border border-hairline-strong bg-panel text-paper-dim"
          aria-hidden="true"
        >
          <Disc3 size={26} strokeWidth={1.6} />
        </div>
        <h3 className="m-0 font-display text-2xl font-bold tracking-[-0.025em] text-paper">
          {isCurator ? 'The library is empty' : 'Nothing here yet'}
        </h3>
        <p className="mb-6 mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">
          {isCurator
            ? 'Paste a YouTube link and the track lands here, ready to preview. Add a custom cover, type, and BPM if you want.'
            : "The curator hasn't added any tracks yet. Check back soon."}
        </p>
        {isCurator ? (
          <motion.button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-[#061124] transition-colors hover:bg-accent-hover"
            onClick={onAdd}
            whileTap={{ scale: 0.97 }}
          >
            <Plus size={17} strokeWidth={2.5} aria-hidden="true" />
            Add your first track
          </motion.button>
        ) : (
          <motion.button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline-strong bg-panel px-4 text-sm font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-ink"
            onClick={onSignIn}
            whileTap={{ scale: 0.97 }}
          >
            <LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />
            Curator sign in
          </motion.button>
        )}
      </motion.div>
    );
  }

  const trimmedQuery = query.trim();
  const title = trimmedQuery
    ? `No tracks match “${trimmedQuery}”`
    : activeType !== 'All'
      ? `Nothing in ${activeType} yet`
      : 'No tracks found';
  const copy = trimmedQuery
    ? activeType !== 'All'
      ? `Nothing in ${activeType} matches those words. Try a different search, or clear the filters.`
      : 'Try a different word, an artist name, or a type like “phonk”.'
    : 'Try another type, or head back to the full list.';
  const clearLabel = trimmedQuery && activeType === 'All' ? 'Clear search' : 'Clear filters';

  return (
    <motion.div
      className="flex flex-col items-center rounded-xl border border-hairline bg-ink-soft px-6 py-14 text-center sm:py-16"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -6, transition: EXIT_FAST }}
    >
      <div
        className="mb-4 grid h-14 w-14 place-items-center rounded-xl border border-hairline-strong bg-panel text-paper-dim"
        aria-hidden="true"
      >
        {trimmedQuery ? <SearchX size={24} strokeWidth={1.6} /> : <FilterX size={24} strokeWidth={1.6} />}
      </div>
      <h3 className="m-0 font-display text-2xl font-bold tracking-[-0.025em] text-paper">
        {title}
      </h3>
      <p className="mb-6 mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">{copy}</p>
      <motion.button
        type="button"
        className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline-strong bg-panel px-4 text-sm font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-ink"
        onClick={onClear}
        whileTap={{ scale: 0.97 }}
      >
        <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
        {clearLabel}
      </motion.button>
    </motion.div>
  );
}
