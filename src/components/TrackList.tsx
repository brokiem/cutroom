import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, RotateCw, WifiOff } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { LibraryToolbar } from './LibraryToolbar';
import { TrackRow } from './TrackRow';
import { EASE_ENTER, EASE_EXIT, ENTER_BASE, EXIT_FAST } from '../lib/motion';
import type { Track } from '../types';

interface TrackListProps {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  tracks: Track[];
  visibleTracks: Track[];
  types: Array<{ name: string; count: number }>;
  query: string;
  activeType: string;
  isAdmin: boolean;
  currentTrackId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlay: (track: Track) => void;
  onEdit: (track: Track) => void;
  onDelete: (track: Track) => void;
  onTypeChange: (type: string) => void;
  onAdd: () => void;
  onClearFilters: () => void;
  onRetry: () => void;
  onSignIn: () => void;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function TrackList({
  status,
  error,
  tracks,
  visibleTracks,
  types,
  query,
  activeType,
  isAdmin,
  currentTrackId,
  isPlaying,
  isLoading,
  onPlay,
  onEdit,
  onDelete,
  onTypeChange,
  onAdd,
  onClearFilters,
  onRetry,
  onSignIn,
}: TrackListProps) {
  const loading = status === 'loading' && tracks.length === 0;
  const failedWithoutData = status === 'error' && tracks.length === 0;
  const hasTracks = tracks.length > 0;
  const hasVisible = visibleTracks.length > 0;

  const contentKey = loading
    ? 'loading'
    : failedWithoutData
      ? 'error'
      : !hasTracks
        ? 'empty-library'
        : !hasVisible
          ? 'empty-results'
          : 'list';

  const headCols = isAdmin
    ? 'lg:grid-cols-[124px_minmax(0,1fr)_136px_58px_72px_80px]'
    : 'lg:grid-cols-[124px_minmax(0,1fr)_136px_58px_72px]';

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden" id="library" aria-labelledby="library-heading">
      <h2 id="library-heading" className="sr-only">
        Music library
      </h2>

      <LibraryToolbar
        types={types}
        activeType={activeType}
        onTypeChange={onTypeChange}
        visibleCount={visibleTracks.length}
        totalCount={tracks.length}
        query={query}
        loading={loading}
      />

      <AnimatePresence initial={false}>
        {error && status === 'ready' && hasTracks && (
          <motion.div
            className="mb-3 flex items-center gap-2.5 rounded-lg border border-accent/25 bg-accent/10 px-3.5 py-2.5 text-[12.5px] text-[#bfdbfe]"
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
            exit={{ opacity: 0, y: -6, transition: EXIT_FAST }}
          >
            <WifiOff size={15} strokeWidth={2} aria-hidden="true" />
            <span>Live updates paused. {error}</span>
            <button
              type="button"
              className="ml-auto cursor-pointer border-0 bg-transparent p-0 font-semibold text-accent-soft hover:underline"
              onClick={onRetry}
            >
              Retry
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false} mode="wait">
        {contentKey === 'loading' && (
          <motion.div
            key="loading"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-hairline bg-ink-soft p-2"
            role="status"
            aria-label="Loading tracks"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: ENTER_BASE }}
            exit={{ opacity: 0, transition: EXIT_FAST }}
          >
            <div
              className={`hidden shrink-0 items-center gap-x-4 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-soft lg:grid ${headCols}`}
              aria-hidden="true"
            >
              <span />
              <span>Track</span>
              <span>Type</span>
              <span>BPM</span>
              <span>Key</span>
              {isAdmin && <span />}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              {SKELETON_ROWS.map((row) => (
                <div
                  className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-x-3 px-2.5 py-2.5 sm:grid-cols-[108px_minmax(0,1fr)] sm:gap-x-4 lg:grid-cols-[124px_minmax(0,1fr)_136px_58px_72px] lg:px-3.5"
                  key={row}
                  aria-hidden="true"
                >
                  <span className="skeleton-pulse block aspect-video w-full rounded-md bg-panel-raised animate-skeleton" />
                  <span className="flex flex-col gap-2">
                    <span
                      className="skeleton-pulse block h-3.5 rounded bg-panel-raised animate-skeleton"
                      style={{ width: `${52 + ((row * 13) % 30)}%` }}
                    />
                    <span
                      className="skeleton-pulse block h-2.5 rounded bg-panel-raised animate-skeleton"
                      style={{ width: `${24 + ((row * 9) % 18)}%` }}
                    />
                  </span>
                  <span className="skeleton-pulse hidden h-6 w-20 rounded-md bg-panel-raised animate-skeleton lg:block" />
                  <span className="skeleton-pulse hidden h-3 w-8 rounded bg-panel-raised animate-skeleton lg:block" />
                  <span className="skeleton-pulse hidden h-3 w-8 rounded bg-panel-raised animate-skeleton lg:block" />
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {contentKey === 'error' && (
          <motion.div
            key="error"
            className="flex flex-col items-center rounded-xl border border-hairline bg-ink-soft px-6 py-14 text-center"
            role="alert"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
            exit={{ opacity: 0, y: -6, transition: EXIT_FAST }}
          >
            <div
              className="mb-4 grid h-14 w-14 place-items-center rounded-xl border border-hairline-strong bg-panel text-danger"
              aria-hidden="true"
            >
              <AlertTriangle size={24} strokeWidth={1.6} />
            </div>
            <h3 className="m-0 font-display text-2xl font-bold tracking-[-0.025em] text-paper">
              Couldn&apos;t load the library
            </h3>
            <p className="mb-6 mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">
              {error || 'Firestore did not respond.'} If this is a fresh setup, make sure the web app
              config and Firestore rules are deployed.
            </p>
            <motion.button
              type="button"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline-strong bg-panel px-4 text-sm font-semibold text-paper transition-colors hover:border-paper hover:bg-paper hover:text-ink"
              onClick={onRetry}
              whileTap={{ scale: 0.97 }}
            >
              <RotateCw size={15} strokeWidth={2.2} aria-hidden="true" />
              Try again
            </motion.button>
          </motion.div>
        )}

        {contentKey === 'empty-library' && (
          <EmptyState
            key="empty-library"
            mode="library"
            isCurator={isAdmin}
            query={query}
            activeType={activeType}
            onAdd={onAdd}
            onClear={onClearFilters}
            onSignIn={onSignIn}
          />
        )}

        {contentKey === 'empty-results' && (
          <EmptyState
            key="empty-results"
            mode="results"
            isCurator={isAdmin}
            query={query}
            activeType={activeType}
            onAdd={onAdd}
            onClear={onClearFilters}
            onSignIn={onSignIn}
          />
        )}

        {contentKey === 'list' && (
          <motion.div
            key="list"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-hairline bg-ink-soft p-2"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_BASE }}
            exit={{ opacity: 0, y: -6, transition: EXIT_FAST }}
          >
            <div
              className={`hidden shrink-0 items-center gap-x-4 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-soft lg:grid ${headCols}`}
              aria-hidden="true"
            >
              <span />
              <span>Track</span>
              <span>Type</span>
              <span>BPM</span>
              <span>Key</span>
              {isAdmin && <span />}
            </div>

            <div className="track-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">
              <AnimatePresence initial={false} mode="wait">
                <motion.ul
                  key={activeType}
                  className="m-0 flex list-none flex-col gap-0.5 p-0"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.34, ease: EASE_ENTER },
                  }}
                  exit={{
                    opacity: 0,
                    y: -6,
                    transition: { duration: 0.16, ease: EASE_EXIT },
                  }}
                  aria-label="Tracks"
                >
                  {visibleTracks.map((track, index) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={index}
                      query={query}
                      isAdmin={isAdmin}
                      isCurrent={currentTrackId === track.id}
                      isPlaying={isPlaying && currentTrackId === track.id}
                      isLoading={isLoading && currentTrackId === track.id}
                      onPlay={onPlay}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
