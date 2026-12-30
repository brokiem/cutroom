import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { TrackList } from './components/TrackList';
import { PlayerDock, type PlayerCommand } from './components/PlayerDock';
import { AuthModal } from './components/AuthModal';
import { TrackFormModal } from './components/TrackFormModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { useTracks } from './hooks/useTracks';
import { signOutCurator } from './lib/firebase';
import {
  cacheTrackDuration,
  createTrack,
  deleteTrack,
  updateTrack,
} from './lib/tracks';
import { normalizeSearch } from './lib/format';
import { preloadYouTubeApi } from './lib/youtubePlayer';
import type { Track, TrackFields } from './types';

interface TrackFormState {
  open: boolean;
  mode: 'add' | 'edit';
  track: Track | null;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function App() {
  const { curator, ready: authReady } = useAuth();
  const { notify } = useToast();
  const { tracks, status, error, reload } = useTracks();
  const isCurator = curator !== null;

  const [query, setQuery] = useState('');
  const [activeType, setActiveType] = useState('All');
  const deferredQuery = useDeferredValue(query);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [form, setForm] = useState<TrackFormState>({ open: false, mode: 'add', track: null });
  const [deleteTarget, setDeleteTarget] = useState<Track | null>(null);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [command, setCommand] = useState<PlayerCommand | null>(null);
  const commandSeqRef = useRef(0);
  const durationWritesRef = useRef(new Set<string>());

  // Preload the YouTube IFrame API while the page is idle so the first play
  // press feels immediate.
  useEffect(() => {
    preloadYouTubeApi();
  }, []);

  const types = useMemo(() => {
    const counts = new Map<string, number>();
    for (const track of tracks) {
      counts.set(track.type, (counts.get(track.type) ?? 0) + 1);
    }
    return Array.from(counts, ([name, count]) => ({ name, count })).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [tracks]);

  // If the track type currently filtered on disappears, glide back to "All".
  useEffect(() => {
    if (activeType !== 'All' && !types.some((type) => type.name === activeType)) {
      setActiveType('All');
    }
  }, [types, activeType]);

  const normalizedQuery = normalizeSearch(deferredQuery);
  const searchTokens = useMemo(
    () => normalizedQuery.split(/\s+/).filter(Boolean),
    [normalizedQuery],
  );

  const visibleTracks = useMemo(() => {
    return tracks.filter((track) => {
      if (activeType !== 'All' && track.type !== activeType) return false;
      if (searchTokens.length === 0) return true;
      const haystack = normalizeSearch(
        [track.title, track.artist, track.type, track.musicalKey, track.bpm ? `${track.bpm} bpm` : '']
          .filter(Boolean)
          .join(' '),
      );
      return searchTokens.every((token) => haystack.includes(token));
    });
  }, [tracks, activeType, searchTokens]);

  const latestUpdated = useMemo(() => {
    let latest: Date | null = null;
    for (const track of tracks) {
      const value = track.updatedAt ?? track.createdAt;
      if (value && (!latest || value.getTime() > latest.getTime())) latest = value;
    }
    return latest;
  }, [tracks]);

  const currentTrack = useMemo(
    () => tracks.find((track) => track.id === currentTrackId) ?? null,
    [tracks, currentTrackId],
  );

  // If the playing track is removed (by this curator or another one), let the
  // dock glide away instead of pointing at a track that no longer exists.
  useEffect(() => {
    if (status !== 'ready') return;
    if (currentTrackId && !tracks.some((track) => track.id === currentTrackId)) {
      setCurrentTrackId(null);
      setIsPlaying(false);
      setIsLoading(false);
      setCommand(null);
    }
    if (deleteTarget && !tracks.some((track) => track.id === deleteTarget.id)) {
      setDeleteTarget(null);
    }
  }, [status, tracks, currentTrackId, deleteTarget]);

  // Lift toasts above the player dock while a track is loaded.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--dock-offset', currentTrack ? '76px' : '24px');
    return () => {
      root.style.removeProperty('--dock-offset');
    };
  }, [currentTrack]);

  // "/" jumps to the search bar from anywhere on the page.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (authOpen || form.open || deleteTarget) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [authOpen, form.open, deleteTarget]);

  const sendCommand = useCallback((action: 'play' | 'pause') => {
    commandSeqRef.current += 1;
    setCommand({ seq: commandSeqRef.current, action });
  }, []);

  const toggleCurrentTrack = useCallback(() => {
    if (!currentTrackId) return;
    if (isPlaying || isLoading) {
      setIsPlaying(false);
      setIsLoading(false);
      sendCommand('pause');
    } else {
      setIsLoading(true);
      sendCommand('play');
    }
  }, [currentTrackId, isPlaying, isLoading, sendCommand]);

  const handlePlayTrack = useCallback(
    (track: Track) => {
      if (currentTrackId === track.id) {
        toggleCurrentTrack();
        return;
      }
      setCurrentTrackId(track.id);
      setIsPlaying(false);
      setIsLoading(true);
      setCommand(null);
    },
    [currentTrackId, toggleCurrentTrack],
  );

  const stepTrack = useCallback(
    (direction: 1 | -1) => {
      if (tracks.length === 0) return;
      const index = tracks.findIndex((track) => track.id === currentTrackId);
      const nextIndex =
        index === -1
          ? 0
          : (index + direction + tracks.length) % tracks.length;
      const nextTrack = tracks[nextIndex];
      if (!nextTrack) return;
      if (nextTrack.id === currentTrackId) {
        // Only one track in the crate: restart it.
        setIsLoading(true);
        sendCommand('play');
        return;
      }
      setCurrentTrackId(nextTrack.id);
      setIsPlaying(false);
      setIsLoading(true);
      setCommand(null);
    },
    [tracks, currentTrackId, sendCommand],
  );

  const handleEnded = useCallback(() => {
    if (tracks.length <= 1) {
      setIsLoading(true);
      sendCommand('play');
      return;
    }
    // Advance within the whole library, wrapping at the end.
    const index = tracks.findIndex((track) => track.id === currentTrackId);
    const nextTrack = tracks[(index + 1 + tracks.length) % tracks.length];
    if (nextTrack) {
      if (nextTrack.id === currentTrackId) {
        setIsLoading(true);
        sendCommand('play');
      } else {
        setCurrentTrackId(nextTrack.id);
        setIsPlaying(false);
        setIsLoading(true);
        setCommand(null);
      }
    }
  }, [tracks, currentTrackId, sendCommand]);

  const handleDuration = useCallback(
    (track: Track, durationSec: number) => {
      const rounded = Math.round(durationSec);
      if (!Number.isFinite(rounded) || rounded <= 0) return;
      if (track.durationSec !== null && Math.abs(track.durationSec - rounded) <= 2) return;
      // Only curators may write; for visitors the duration simply comes from
      // the live player every time.
      if (!isCurator) return;
      const key = `${track.id}:${rounded}`;
      if (durationWritesRef.current.has(key)) return;
      durationWritesRef.current.add(key);
      void cacheTrackDuration(track.id, rounded)
        .catch(() => undefined)
        .finally(() => {
          window.setTimeout(() => durationWritesRef.current.delete(key), 4_000);
        });
    },
    [isCurator],
  );

  const handleClearFilters = useCallback(() => {
    setQuery('');
    setActiveType('All');
  }, []);

  const openAdd = useCallback(() => {
    setForm({ open: true, mode: 'add', track: null });
  }, []);

  const openEdit = useCallback((track: Track) => {
    setForm({ open: true, mode: 'edit', track });
  }, []);

  const openSignIn = useCallback(() => setAuthOpen(true), []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutCurator();
      notify('Signed out. The library is read-only for you now.', 'info');
    } catch {
      notify("Couldn't sign out. Check your connection and try again.", 'error');
    }
  }, [notify]);

  const handleFormSubmit = useCallback(
    async (fields: TrackFields) => {
      if (!curator) throw new Error('Curator access is required.');
      if (form.mode === 'add') {
        await createTrack(fields, curator.uid);
        setForm({ open: false, mode: 'add', track: null });
        notify(`“${fields.title}” is in the crate.`);
        // Let the dialog close first, then bring the new track into view.
        window.setTimeout(() => {
          document.getElementById('library')?.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'start',
          });
        }, 220);
      } else if (form.track) {
        await updateTrack(form.track.id, fields);
        setForm({ open: false, mode: 'edit', track: null });
        notify(`Saved changes to “${fields.title}”.`);
      }
    },
    [curator, form.mode, form.track, notify],
  );

  const handleConfirmDelete = useCallback(
    async (track: Track) => {
      if (!curator) throw new Error('Curator access is required.');
      await deleteTrack(track.id);
      if (currentTrackId === track.id) {
        setCurrentTrackId(null);
        setIsPlaying(false);
        setIsLoading(false);
        setCommand(null);
      }
      setDeleteTarget(null);
      notify(`Removed “${track.title}” from the crate.`);
    },
    [curator, currentTrackId, notify],
  );

  const loading = status === 'loading' && tracks.length === 0;
  const lastActionSeq = command?.seq;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex h-dvh flex-col overflow-hidden bg-ink text-paper transition-[padding-bottom] duration-300 ease-out ${
          currentTrack ? 'pb-16' : 'pb-0'
        }`}
        id="top"
      >
        <Header
          query={query}
          onQueryChange={setQuery}
          searchInputRef={searchInputRef}
          curatorEmail={curator?.email ?? null}
          authReady={authReady}
          onSignIn={openSignIn}
          onSignOut={handleSignOut}
        />

        <main className="mx-auto flex min-h-0 w-full max-w-[1120px] flex-1 flex-col overflow-hidden px-4 sm:px-6">
          <Hero
            loading={loading}
            trackCount={tracks.length}
            typeCount={types.length}
            latestUpdated={latestUpdated}
            isCurator={isCurator}
            onAdd={openAdd}
          />

          <TrackList
            status={status}
            error={error}
            tracks={tracks}
            visibleTracks={visibleTracks}
            types={types}
            query={query}
            activeType={activeType}
            isAdmin={isCurator}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            isLoading={isLoading}
            onPlay={handlePlayTrack}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onTypeChange={setActiveType}
            onAdd={openAdd}
            onClearFilters={handleClearFilters}
            onRetry={reload}
            onSignIn={openSignIn}
          />

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-1 py-4 text-xs text-muted-soft sm:py-5">
            <span className="font-display text-sm font-bold tracking-[-0.03em] text-paper-dim">
              cutroom
            </span>
            <span>Playback and covers served by YouTube.</span>
          </footer>
        </main>

        <AnimatePresence>
          {currentTrack && (
            <PlayerDock
              key="player-dock"
              track={currentTrack}
              isPlaying={isPlaying}
              isLoading={isLoading}
              command={lastActionSeq !== undefined ? command : null}
              hasMultiple={tracks.length > 1}
              onToggle={toggleCurrentTrack}
              onPrev={() => stepTrack(-1)}
              onNext={() => stepTrack(1)}
              onPlayingChange={setIsPlaying}
              onLoadingChange={setIsLoading}
              onEnded={handleEnded}
              onDuration={handleDuration}
            />
          )}
        </AnimatePresence>

        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

        <TrackFormModal
          open={form.open}
          mode={form.mode}
          track={form.track}
          existingTypes={types.map((type) => type.name)}
          onClose={() => setForm((current) => ({ ...current, open: false }))}
          onSubmit={handleFormSubmit}
        />

        <ConfirmDeleteModal
          open={deleteTarget !== null}
          track={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      </div>
    </MotionConfig>
  );
}
