import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { formatRelativeDate, pluralize } from '../lib/format';
import { ENTER_BASE, EXIT_FAST } from '../lib/motion';

interface HeroProps {
  loading: boolean;
  trackCount: number;
  typeCount: number;
  latestUpdated: Date | null;
  isCurator: boolean;
  onAdd: () => void;
}

export function Hero({
  loading,
  trackCount,
  typeCount,
  latestUpdated,
  isCurator,
  onAdd,
}: HeroProps) {
  const meta = loading
    ? 'Loading library…'
    : trackCount === 0
      ? 'No tracks yet'
      : [
          pluralize(trackCount, 'track'),
          pluralize(typeCount, 'type'),
          latestUpdated ? `Updated ${formatRelativeDate(latestUpdated)}` : null,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <section
      className="flex min-h-[92px] shrink-0 flex-wrap items-center justify-between gap-4 py-4 sm:min-h-[104px] sm:py-5"
      aria-labelledby="hero-title"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1
          className="m-0 font-display text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-paper sm:text-[2.25rem]"
          id="hero-title"
        >
          Music library
        </h1>
        <p className="m-0 max-w-[65ch] text-sm leading-relaxed text-muted sm:text-[14.5px]">
          Hand-picked tracks for edits and AMVs.{' '}
          <span className="inline-block overflow-hidden align-bottom">
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                key={meta}
                className="inline-block tabular-nums text-paper-dim"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
                exit={{ opacity: 0, y: -8, transition: EXIT_FAST }}
              >
                {meta}
              </motion.span>
            </AnimatePresence>
          </span>
        </p>
      </div>

      <AnimatePresence initial={false}>
        {isCurator && (
          <motion.button
            key="curator-add"
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-sm font-semibold text-[#061124] transition-colors hover:bg-accent-hover"
            onClick={onAdd}
            initial={{ opacity: 0, scale: 0.96, x: 10 }}
            animate={{
              opacity: 1,
              scale: 1,
              x: 0,
              transition: ENTER_BASE,
            }}
            exit={{
              opacity: 0,
              scale: 0.96,
              x: 10,
              transition: EXIT_FAST,
            }}
            whileTap={{ scale: 0.97 }}
          >
            <Plus size={17} strokeWidth={2.5} aria-hidden="true" />
            Add track
          </motion.button>
        )}
      </AnimatePresence>
    </section>
  );
}
