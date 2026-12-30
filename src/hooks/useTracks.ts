import { useCallback, useEffect, useState } from 'react';
import { friendlyFirestoreError, subscribeTracks } from '../lib/tracks';
import type { Track } from '../types';

type LibraryStatus = 'loading' | 'ready' | 'error';

interface LibraryState {
  tracks: Track[];
  status: LibraryStatus;
  error: string | null;
  reload: () => void;
}

/**
 * Realtime Firestore subscription. Browsers without read access (for example
 * before rules are deployed) get a friendly error state instead of a spinner.
 */
export function useTracks(): LibraryState {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [status, setStatus] = useState<LibraryStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus((current) => (current === 'ready' ? current : 'loading'));
    setError(null);

    const unsubscribe = subscribeTracks(
      (nextTracks) => {
        if (!active) return;
        setTracks(nextTracks);
        setStatus('ready');
        setError(null);
      },
      (snapshotError) => {
        if (!active) return;
        setError(friendlyFirestoreError(snapshotError));
        setStatus((current) => (current === 'ready' ? current : 'error'));
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setStatus('loading');
    setError(null);
    setAttempt((value) => value + 1);
  }, []);

  return { tracks, status, error, reload };
}
