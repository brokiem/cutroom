import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ExternalLink,
  LoaderCircle,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { formatDuration } from '../lib/format';
import { ENTER_FAST, ENTER_PANEL, EXIT_BASE, EXIT_FAST } from '../lib/motion';
import {
  loadYouTubeApi,
  type YTPlayerEvent,
  type YTPlayerLike,
  type YouTubeApi,
} from '../lib/youtubePlayer';
import type { Track } from '../types';

export interface PlayerCommand {
  seq: number;
  action: 'play' | 'pause';
}

interface PlayerDockProps {
  track: Track;
  isPlaying: boolean;
  isLoading: boolean;
  command: PlayerCommand | null;
  hasMultiple: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onPlayingChange: (playing: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
  onEnded: () => void;
  onDuration: (track: Track, durationSec: number) => void;
}

function playerErrorMessage(code: number): string {
  if (code === 101 || code === 150) {
    return "This video doesn't allow embedded playback.";
  }
  if (code === 100) return 'This video is private or no longer available.';
  if (code === 2) return 'That YouTube link looks invalid.';
  if (code === 5) return "YouTube couldn't play this track in the browser.";
  return "YouTube couldn't play this track right now.";
}

export function PlayerDock({
  track,
  isPlaying,
  isLoading,
  command,
  hasMultiple,
  onToggle,
  onPrev,
  onNext,
  onPlayingChange,
  onLoadingChange,
  onEnded,
  onDuration,
}: PlayerDockProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerLike | null>(null);
  const readyRef = useRef(false);
  const stateRef = useRef<number>(-1);
  const autoplayRef = useRef(true);
  const currentTrackRef = useRef(track);
  const previousTrackIdRef = useRef<string | null>(null);
  const reportedDurationRef = useRef(0);
  const callbacksRef = useRef({ onPlayingChange, onLoadingChange, onEnded, onDuration });

  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    callbacksRef.current = { onPlayingChange, onLoadingChange, onEnded, onDuration };
  }, [onPlayingChange, onLoadingChange, onEnded, onDuration]);

  useEffect(() => {
    let cancelled = false;
    let fallbackTimer = 0;

    loadYouTubeApi()
      .then((YT: YouTubeApi) => {
        if (cancelled || !mountRef.current || playerRef.current) return;
        const initialTrack = currentTrackRef.current;
        previousTrackIdRef.current = initialTrack.id;

        playerRef.current = new YT.Player(mountRef.current, {
          videoId: initialTrack.youtubeId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            enablejsapi: 1,
          },
          events: {
            onReady: (event: YTPlayerEvent) => {
              if (cancelled) return;
              readyRef.current = true;
              setReady(true);
              const latestId = currentTrackRef.current.youtubeId;
              const loadedId = event.target.getVideoData().video_id;
              if (loadedId && loadedId !== latestId) {
                event.target.loadVideoById(latestId);
              }
              if (autoplayRef.current) {
                event.target.playVideo();
                window.clearTimeout(fallbackTimer);
                fallbackTimer = window.setTimeout(() => {
                  if (cancelled) return;
                  const state = stateRef.current;
                  if (state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.BUFFERING) {
                    callbacksRef.current.onLoadingChange(false);
                  }
                }, 2200);
              } else {
                callbacksRef.current.onLoadingChange(false);
              }
            },
            onStateChange: (event: YTPlayerEvent) => {
              if (cancelled) return;
              const state = event.data;
              stateRef.current = state;
              if (state === YT.PlayerState.PLAYING) {
                setError(null);
                callbacksRef.current.onLoadingChange(false);
                callbacksRef.current.onPlayingChange(true);
              } else if (state === YT.PlayerState.PAUSED) {
                callbacksRef.current.onLoadingChange(false);
                callbacksRef.current.onPlayingChange(false);
              } else if (state === YT.PlayerState.BUFFERING) {
                callbacksRef.current.onLoadingChange(true);
              } else if (state === YT.PlayerState.CUED) {
                callbacksRef.current.onLoadingChange(false);
              } else if (state === YT.PlayerState.ENDED) {
                callbacksRef.current.onLoadingChange(false);
                callbacksRef.current.onPlayingChange(false);
                callbacksRef.current.onEnded();
              }
            },
            onError: (event: YTPlayerEvent) => {
              if (cancelled) return;
              setError(playerErrorMessage(event.data));
              callbacksRef.current.onLoadingChange(false);
              callbacksRef.current.onPlayingChange(false);
            },
          },
        });
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "The YouTube player couldn't be loaded.",
        );
        callbacksRef.current.onLoadingChange(false);
        callbacksRef.current.onPlayingChange(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      readyRef.current = false;
      const player = playerRef.current;
      playerRef.current = null;
      if (player) {
        try {
          player.destroy();
        } catch {
          // The iframe may already have been removed by React.
        }
      }
    };
  }, []);

  useEffect(() => {
    currentTrackRef.current = track;
    const previousId = previousTrackIdRef.current;

    if (previousId === null) {
      previousTrackIdRef.current = track.id;
      return;
    }
    if (previousId === track.id) return;

    previousTrackIdRef.current = track.id;
    autoplayRef.current = true;
    reportedDurationRef.current = 0;
    setError(null);
    setTime(0);
    setDuration(0);

    const player = playerRef.current;
    if (player && readyRef.current) {
      callbacksRef.current.onLoadingChange(true);
      callbacksRef.current.onPlayingChange(false);
      try {
        if (player.getVideoData().video_id === track.youtubeId) {
          player.seekTo(0, true);
          player.playVideo();
        } else {
          player.loadVideoById(track.youtubeId);
        }
      } catch {
        setError("The YouTube player isn't ready yet. Try pressing play again.");
        callbacksRef.current.onLoadingChange(false);
      }
    }
  }, [track.id, track.youtubeId]);

  useEffect(() => {
    if (!command) return;
    const shouldPlay = command.action === 'play';
    autoplayRef.current = shouldPlay;

    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    try {
      if (shouldPlay) {
        setError(null);
        callbacksRef.current.onLoadingChange(true);
        player.playVideo();
      } else {
        player.pauseVideo();
        callbacksRef.current.onLoadingChange(false);
        callbacksRef.current.onPlayingChange(false);
      }
    } catch {
      callbacksRef.current.onLoadingChange(false);
    }
  }, [command]);

  useEffect(() => {
    if (!ready) return;

    const tick = () => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const nextTime = player.getCurrentTime();
        if (Number.isFinite(nextTime)) setTime(nextTime);
        const nextDuration = player.getDuration();
        if (Number.isFinite(nextDuration) && nextDuration > 0) {
          setDuration(nextDuration);
          if (Math.abs(nextDuration - reportedDurationRef.current) > 1) {
            reportedDurationRef.current = nextDuration;
            callbacksRef.current.onDuration(currentTrackRef.current, nextDuration);
          }
        }
      } catch {
        // The iframe can briefly reject calls while a video is changing.
      }
    };

    tick();
    const timer = window.setInterval(tick, 300);
    return () => window.clearInterval(timer);
  }, [ready, track.id]);

  const handleToggleFromDock = () => {
    const player = playerRef.current;
    if (!player || !readyRef.current) {
      if (error) setError(null);
    }
    onToggle();
  };

  const handleSeek = (value: number) => {
    setTime(value);
    try {
      playerRef.current?.seekTo(value, true);
    } catch {
      // Ignore transient seek failures.
    }
  };

  const progress = duration > 0 ? Math.min(100, Math.max(0, (time / duration) * 100)) : 0;
  const showPauseIcon = isPlaying || isLoading;

  return (
    <motion.aside
      className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-ink-soft pb-[env(safe-area-inset-bottom)]"
      aria-label="Now playing"
      initial={{ y: '100%' }}
      animate={{ y: 0, transition: ENTER_PANEL }}
      exit={{ y: '100%', transition: EXIT_BASE }}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <div className="player-video relative aspect-video w-[72px] shrink-0 overflow-hidden rounded-md bg-black sm:w-[88px]">
          <div className="absolute inset-0" ref={mountRef} />

          <AnimatePresence>
            {!ready && !error && (
              <motion.div
                key="init-veil"
                className="absolute inset-0 flex items-center justify-center bg-ink/85 text-paper"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, transition: EXIT_FAST }}
              >
                <LoaderCircle size={15} strokeWidth={2.2} className="animate-spin" />
              </motion.div>
            )}
            {ready && isLoading && !error && (
              <motion.div
                key="loading-veil"
                className="absolute inset-0 flex items-center justify-center bg-ink/60 text-paper"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, transition: EXIT_FAST }}
              >
                <LoaderCircle size={15} strokeWidth={2.2} className="animate-spin" />
              </motion.div>
            )}
            {error && (
              <motion.div
                key="error-veil"
                className="absolute inset-0 flex items-center justify-center bg-ink/95 text-danger"
                role="alert"
                title={error}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, transition: EXIT_FAST }}
              >
                <AlertCircle size={16} strokeWidth={2} aria-hidden="true" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="min-w-0 flex-1 overflow-hidden sm:flex-none sm:w-[220px] lg:w-[260px]">
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={track.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
              exit={{ opacity: 0, y: -4, transition: EXIT_FAST }}
            >
              <h3
                className="m-0 truncate font-display text-[13.5px] font-bold leading-tight tracking-[-0.015em] text-paper sm:text-sm"
                title={track.title}
              >
                {track.title}
              </h3>
              <p className="m-0 truncate text-[11.5px] text-muted">
                {error ? error : `${track.artist} · ${track.type}`}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <motion.button
            type="button"
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-md text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
            onClick={onPrev}
            disabled={!hasMultiple}
            aria-label="Previous track"
            title="Previous track"
            whileTap={{ scale: 0.88 }}
          >
            <SkipBack size={15} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
          </motion.button>
          <motion.button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-[#061124] transition-colors hover:bg-accent-hover"
            onClick={handleToggleFromDock}
            aria-label={showPauseIcon ? `Pause ${track.title}` : `Play ${track.title}`}
            whileTap={{ scale: 0.9 }}
          >
            <AnimatePresence initial={false} mode="wait">
              {showPauseIcon ? (
                <motion.span
                  key="dock-pause"
                  className="grid place-items-center"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                  exit={{ opacity: 0, scale: 0.7, transition: EXIT_FAST }}
                >
                  <Pause size={16} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="dock-play"
                  className="grid place-items-center"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                  exit={{ opacity: 0, scale: 0.7, transition: EXIT_FAST }}
                >
                  <Play size={16} strokeWidth={2.6} fill="currentColor" className="ml-0.5" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          <motion.button
            type="button"
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-md text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
            onClick={onNext}
            disabled={!hasMultiple}
            aria-label="Next track"
            title="Next track"
            whileTap={{ scale: 0.88 }}
          >
            <SkipForward size={15} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
          </motion.button>
        </div>

        <div className="hidden min-w-0 flex-1 items-center gap-2.5 md:flex">
          <span className="min-w-[32px] text-right font-mono text-[10.5px] tabular-nums text-muted" aria-hidden="true">
            {formatDuration(time)}
          </span>
          <input
            className="player-range h-4 min-w-0 flex-1 cursor-pointer bg-transparent focus:outline-none disabled:cursor-default disabled:opacity-50"
            type="range"
            min={0}
            max={duration > 0 ? duration : 1}
            step={0.1}
            value={duration > 0 ? Math.min(time, duration) : 0}
            onChange={(event) => handleSeek(Number(event.target.value))}
            disabled={duration <= 0}
            aria-label="Seek through track"
            aria-valuetext={`${formatDuration(time)} of ${formatDuration(duration)}`}
            style={{ '--progress': `${progress}%` } as CSSProperties}
          />
          <span className="min-w-[32px] font-mono text-[10.5px] tabular-nums text-muted" aria-hidden="true">
            {formatDuration(duration)}
          </span>
        </div>

        <a
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-raised hover:text-paper sm:inline-flex"
          href={track.youtubeUrl}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={`Open ${track.title} on YouTube`}
          title="Open on YouTube"
        >
          <ExternalLink size={15} strokeWidth={2.1} aria-hidden="true" />
        </a>
      </div>
    </motion.aside>
  );
}
