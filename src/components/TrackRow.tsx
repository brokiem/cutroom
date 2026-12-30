import type { CSSProperties, MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LoaderCircle, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { CoverArt } from './CoverArt';
import { Highlight } from './Highlight';
import { typeColor } from '../lib/format';
import { ENTER_FAST, EXIT_FAST, SPRING_PILL, SPRING_ROW, staggerDelay } from '../lib/motion';
import type { Track } from '../types';

interface TrackRowProps {
  track: Track;
  index: number;
  query: string;
  isAdmin: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  onPlay: (track: Track) => void;
  onEdit: (track: Track) => void;
  onDelete: (track: Track) => void;
}

export function TrackRow({
  track,
  index,
  query,
  isAdmin,
  isCurrent,
  isPlaying,
  isLoading,
  onPlay,
  onEdit,
  onDelete,
}: TrackRowProps) {
  const showPause = isCurrent && (isPlaying || isLoading);
  const badgeColor = typeColor(track.type);
  const dotStyle = { backgroundColor: badgeColor } as CSSProperties;

  const handleActionClick = (event: MouseEvent<HTMLButtonElement>, action: () => void) => {
    event.stopPropagation();
    action();
  };

  const playLabel = showPause
    ? `Pause ${track.title} by ${track.artist}`
    : `Play ${track.title} by ${track.artist}`;

  const gridCols = isAdmin
    ? 'grid-cols-[92px_minmax(0,1fr)_68px] sm:grid-cols-[108px_minmax(0,1fr)_76px] lg:grid-cols-[124px_minmax(0,1fr)_136px_58px_72px_80px]'
    : 'grid-cols-[92px_minmax(0,1fr)] sm:grid-cols-[108px_minmax(0,1fr)] lg:grid-cols-[124px_minmax(0,1fr)_136px_58px_72px]';

  return (
    <motion.li
      className={`relative isolate grid items-center gap-x-3 rounded-lg px-2.5 py-2.5 transition-colors duration-150 sm:gap-x-4 lg:px-3.5 ${gridCols} ${
        isCurrent ? 'hover:bg-transparent' : 'hover:bg-panel'
      }`}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
          ...SPRING_ROW,
          delay: staggerDelay(index),
        },
      }}
      whileHover={{ x: 2 }}
    >
      {isCurrent && (
        <motion.span
          layoutId="current-track-bg"
          className="pointer-events-none absolute inset-0 -z-10 rounded-lg border border-accent/35 bg-accent/10 will-change-transform"
          transition={SPRING_PILL}
          aria-hidden="true"
        />
      )}

      <motion.button
        type="button"
        className="track-cover-button group/cover relative block aspect-video w-[92px] shrink-0 cursor-pointer overflow-hidden rounded-md border-0 bg-panel-raised p-0 sm:w-[108px] lg:w-[124px]"
        onClick={() => onPlay(track)}
        aria-label={playLabel}
        aria-pressed={isCurrent && isPlaying}
        whileTap={{ scale: 0.92 }}
      >
        <CoverArt
          youtubeId={track.youtubeId}
          customSrc={track.customThumbnail || null}
          priority={index < 3}
        />
        <span
          className={`cover-shade pointer-events-none absolute inset-0 bg-ink/45 transition-opacity duration-200 ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover/cover:opacity-100 group-focus-visible/cover:opacity-100'
          }`}
          aria-hidden="true"
        />
        <span
          className={`cover-play pointer-events-none absolute left-1/2 top-1/2 -ml-[18px] -mt-[18px] grid h-9 w-9 place-items-center rounded-full bg-paper text-ink transition-[opacity,transform,background-color,color] duration-200 ease-out group-hover/cover:bg-accent group-hover/cover:text-[#061124] ${
            isCurrent
              ? 'scale-100 opacity-100'
              : 'scale-90 opacity-0 group-hover/cover:scale-100 group-hover/cover:opacity-100 group-focus-visible/cover:scale-100 group-focus-visible/cover:opacity-100'
          }`}
          aria-hidden="true"
        >
          <AnimatePresence initial={false} mode="wait">
            {showPause ? (
              isLoading && !isPlaying ? (
                <motion.span
                  key="loading"
                  className="grid place-items-center"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                  exit={{ opacity: 0, scale: 0.7, transition: EXIT_FAST }}
                >
                  <LoaderCircle size={17} strokeWidth={2.4} className="animate-spin" />
                </motion.span>
              ) : (
                <motion.span
                  key="pause"
                  className="grid place-items-center"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                  exit={{ opacity: 0, scale: 0.7, transition: EXIT_FAST }}
                >
                  <Pause size={17} strokeWidth={2.6} fill="currentColor" />
                </motion.span>
              )
            ) : (
              <motion.span
                key="play"
                className="grid place-items-center"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, scale: 0.7, transition: EXIT_FAST }}
              >
                <Play size={17} strokeWidth={2.6} fill="currentColor" className="ml-0.5" />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        {isPlaying && isCurrent && (
          <span
            className="absolute bottom-1.5 left-1.5 inline-flex h-3.5 items-end gap-[2px] rounded bg-ink px-1 py-[2px]"
            aria-hidden="true"
          >
            <span className="eq-bar eq-bar-1 block h-full w-[2px] origin-bottom rounded-full bg-accent animate-eq" />
            <span className="eq-bar eq-bar-2 block h-full w-[2px] origin-bottom rounded-full bg-accent animate-eq" />
            <span className="eq-bar eq-bar-3 block h-full w-[2px] origin-bottom rounded-full bg-accent animate-eq" />
          </span>
        )}
      </motion.button>

      <div className="min-w-0 cursor-pointer" onClick={() => onPlay(track)}>
        <h3 className="m-0 truncate text-[15px] font-semibold leading-snug tracking-[-0.01em] text-paper">
          <Highlight text={track.title} query={query} />
        </h3>
        <p className="m-0 mt-0.5 truncate text-[13px] text-muted">
          <Highlight text={track.artist} query={query} />
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 lg:hidden">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-hairline bg-panel px-2 py-0.5 text-[11.5px] font-medium text-paper-dim">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={dotStyle} aria-hidden="true" />
            <span className="truncate">{track.type}</span>
          </span>
          {track.bpm !== null && (
            <span className="font-mono text-[11.5px] tabular-nums text-muted">
              {track.bpm} BPM
            </span>
          )}
          {track.musicalKey && (
            <span className="font-mono text-[11.5px] text-muted">{track.musicalKey}</span>
          )}
        </div>
      </div>

      <div className="hidden min-w-0 lg:block">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-hairline bg-panel px-2.5 py-1 text-[12px] font-medium text-paper-dim">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={dotStyle} aria-hidden="true" />
          <span className="truncate">{track.type}</span>
        </span>
      </div>

      <div className="hidden min-w-0 font-mono text-[12.5px] tabular-nums lg:block">
        {track.bpm !== null ? (
          <span className="text-paper-dim">{track.bpm}</span>
        ) : (
          <span className="text-muted-faint" aria-label="No BPM set">
            —
          </span>
        )}
      </div>

      <div className="hidden min-w-0 font-mono text-[12.5px] lg:block">
        {track.musicalKey ? (
          <span className="text-paper-dim">{track.musicalKey}</span>
        ) : (
          <span className="text-muted-faint" aria-label="No key set">
            —
          </span>
        )}
      </div>

      {isAdmin && (
        <div className="flex justify-end gap-0.5">
          <motion.button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-raised hover:text-paper sm:h-9 sm:w-9"
            onClick={(event) => handleActionClick(event, () => onEdit(track))}
            aria-label={`Edit ${track.title}`}
            title="Edit track"
            whileTap={{ scale: 0.9 }}
          >
            <Pencil size={15} strokeWidth={2} aria-hidden="true" />
          </motion.button>
          <motion.button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-danger/15 hover:text-danger sm:h-9 sm:w-9"
            onClick={(event) => handleActionClick(event, () => onDelete(track))}
            aria-label={`Remove ${track.title}`}
            title="Remove track"
            whileTap={{ scale: 0.9 }}
          >
            <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
          </motion.button>
        </div>
      )}
    </motion.li>
  );
}
