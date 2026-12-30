import { useCallback, useEffect, useRef, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { autoThumbnailUrl } from '../lib/youtube';

interface CoverArtProps {
  youtubeId: string;
  customSrc?: string | null;
  alt?: string;
  className?: string;
  priority?: boolean;
}

type Stage = 'custom' | 'max' | 'hq' | 'mq' | 'failed';

/**
 * Track cover with a graceful fallback chain:
 * custom cover → YouTube maxres → hqdefault → mqdefault → icon placeholder.
 *
 * Also handles two common YouTube/cache quirks:
 * - Browser-cached images where `onLoad` fires before effects run (checked via ref)
 * - YouTube's HTTP 200 120×90 grey placeholder when `maxresdefault` is missing
 */
export function CoverArt({
  youtubeId,
  customSrc,
  alt = '',
  className = '',
  priority = false,
}: CoverArtProps) {
  const initialStage: Stage = customSrc ? 'custom' : youtubeId ? 'max' : 'failed';
  const [stage, setStage] = useState<Stage>(initialStage);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setStage(customSrc ? 'custom' : youtubeId ? 'max' : 'failed');
  }, [customSrc, youtubeId]);

  const src =
    stage === 'custom' && customSrc
      ? customSrc
      : stage === 'max' && youtubeId
        ? autoThumbnailUrl(youtubeId, 'max')
        : stage === 'hq' && youtubeId
          ? autoThumbnailUrl(youtubeId, 'hq')
          : stage === 'mq' && youtubeId
            ? autoThumbnailUrl(youtubeId, 'mq')
            : null;

  const advanceFallback = useCallback(() => {
    setStage((current) => {
      if (current === 'max') return 'hq';
      if (current === 'hq') return 'mq';
      return 'failed';
    });
  }, []);

  const handleLoad = useCallback(
    (img: HTMLImageElement) => {
      // YouTube serves a 120×90 grey placeholder with HTTP 200 when maxres is absent.
      if (stage === 'max' && img.naturalWidth <= 120 && img.naturalHeight <= 90) {
        advanceFallback();
        return;
      }
      if (src) setLoadedSrc(src);
    },
    [stage, src, advanceFallback],
  );

  // Catch images that finished loading from cache before React ran effects.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !src || !img.complete) return;
    if (img.naturalWidth === 0) {
      advanceFallback();
    } else {
      handleLoad(img);
    }
  }, [src, handleLoad, advanceFallback]);

  const isLoaded = Boolean(src && loadedSrc === src);

  return (
    <span className={`relative block h-full w-full overflow-hidden bg-panel-raised ${className}`.trim()}>
      {src ? (
        <img
          ref={imgRef}
          key={src}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-200 ease-out group-hover/cover:scale-105 ${
            isLoaded ? 'scale-100 opacity-100' : 'scale-[1.02] opacity-0'
          }`}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={(event) => handleLoad(event.currentTarget)}
          onError={advanceFallback}
        />
      ) : null}
      {(!src || stage === 'failed') && (
        <span className="absolute inset-0 grid place-items-center bg-panel-raised text-muted-soft" aria-hidden="true">
          <Disc3 size={24} strokeWidth={1.6} />
        </span>
      )}
    </span>
  );
}
