import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { pluralize } from '../lib/format';
import { ENTER_FAST, EXIT_FAST, SPRING_PILL } from '../lib/motion';

interface LibraryToolbarProps {
  types: Array<{ name: string; count: number }>;
  activeType: string;
  onTypeChange: (type: string) => void;
  visibleCount: number;
  totalCount: number;
  query: string;
  loading: boolean;
}

interface PillRect {
  x: number;
  width: number;
  ready: boolean;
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

  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const [pill, setPill] = useState<PillRect>({ x: 0, width: 0, ready: false });

  const measure = useCallback(() => {
    const activeButton = buttonRefs.current.get(activeType);
    if (!activeButton) return;
    setPill({
      x: activeButton.offsetLeft,
      width: activeButton.offsetWidth,
      ready: true,
    });
  }, [activeType]);

  useLayoutEffect(() => {
    measure();
  }, [measure, types.length, totalCount, loading]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div className="mb-3 flex h-[38px] shrink-0 items-center justify-between gap-4">
      <div
        ref={trackRef}
        className="relative isolate flex h-[38px] max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-lg border border-hairline bg-ink-soft p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter tracks by type"
      >
        {/* Single persistent magnetic pill with snappy overshoot spring */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-0 top-1 z-0 rounded-md bg-paper will-change-transform"
          initial={false}
          animate={{
            x: pill.x,
            width: pill.width,
            opacity: pill.ready ? 1 : 0,
          }}
          transition={pill.ready ? SPRING_PILL : { duration: 0 }}
        />

        {items.map((item) => {
          const active = activeType === item.name;
          return (
            <motion.button
              key={item.name}
              ref={(el) => {
                if (el) {
                  buttonRefs.current.set(item.name, el);
                } else {
                  buttonRefs.current.delete(item.name);
                }
              }}
              type="button"
              className={`relative z-10 inline-flex h-7 shrink-0 cursor-pointer items-center rounded-md border-0 bg-transparent px-2.5 text-[13px] font-semibold transition-colors duration-150 ${
                active ? 'text-ink' : 'text-paper-dim hover:text-paper'
              }`}
              onClick={() => onTypeChange(item.name)}
              aria-pressed={active}
              whileTap={{ scale: 0.93 }}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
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

        {loading && types.length === 0 && (
          <div className="flex shrink-0 items-center gap-1 px-0.5" aria-hidden="true">
            <span className="skeleton-pulse h-7 w-16 rounded-md bg-panel-raised animate-skeleton" />
            <span className="skeleton-pulse h-7 w-20 rounded-md bg-panel-raised animate-skeleton" />
            <span className="skeleton-pulse hidden h-7 w-14 rounded-md bg-panel-raised animate-skeleton sm:block" />
          </div>
        )}
      </div>

      <div
        className="hidden shrink-0 overflow-hidden pl-0.5 text-[12.5px] font-medium tabular-nums text-muted sm:block"
        aria-live="polite"
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={summary}
            className="inline-block"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
            exit={{ opacity: 0, y: -6, transition: EXIT_FAST }}
          >
            {summary}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
