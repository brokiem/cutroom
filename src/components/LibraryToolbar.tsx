import { AnimatePresence, motion } from 'motion/react';
import { pluralize } from '../lib/format';
import { ENTER_FAST, EXIT_FAST, MOVE_PILL } from '../lib/motion';

interface LibraryToolbarProps {
  types: Array<{ name: string; count: number }>;
  activeType: string;
  onTypeChange: (type: string) => void;
  visibleCount: number;
  totalCount: number;
  query: string;
  loading: boolean;
}

export function LibraryToolbar({
  types,
  activeType,
  onTypeChange,
  visibleCount,
  totalCount,
  query,
  loading,
}: LibraryToolbarProps) {
  const hasFilters = query.trim().length > 0 || activeType !== 'All';
  const summary = loading
    ? 'Loading…'
    : hasFilters
      ? `${visibleCount} of ${pluralize(totalCount, 'track')}`
      : pluralize(totalCount, 'track');

  const items = [
    { name: 'All', count: loading ? null : totalCount },
    ...types.map((t) => ({ name: t.name, count: t.count })),
  ];

  return (
    <div className="mb-3.5 flex flex-col items-stretch justify-between gap-2.5 sm:flex-row sm:items-center sm:gap-4">
      <div
        className="isolate flex flex-nowrap items-center gap-1 self-start overflow-x-auto rounded-lg border border-hairline bg-ink-soft p-1 max-w-full sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter tracks by type"
      >
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const active = activeType === item.name;
            return (
              <motion.button
                key={item.name}
                type="button"
                className={`relative inline-flex h-7 shrink-0 cursor-pointer items-center rounded-md border-0 bg-transparent px-2.5 text-[13px] font-semibold transition-colors duration-150 ${
                  active ? 'text-ink' : 'text-paper-dim hover:text-paper'
                }`}
                onClick={() => onTypeChange(item.name)}
                aria-pressed={active}
                whileTap={{ scale: 0.96 }}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, scale: 0.92, transition: EXIT_FAST }}
              >
                {active && (
                  <motion.span
                    layoutId="active-type-pill"
                    className="pointer-events-none absolute inset-0 z-10 rounded-md bg-paper will-change-transform"
                    transition={MOVE_PILL}
                  />
                )}
                <span className="relative z-20 inline-flex items-center gap-1.5 whitespace-nowrap">
                  {item.name}
                  <span
                    className={`font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                      active ? 'text-ink/60' : 'text-muted'
                    }`}
                  >
                    {item.count === null ? '·' : item.count}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      <div
        className="shrink-0 overflow-hidden pl-0.5 text-[12.5px] font-medium tabular-nums text-muted"
        aria-live="polite"
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={summary}
            className="inline-block"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
            exit={{ opacity: 0, y: -5, transition: EXIT_FAST }}
          >
            {summary}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
