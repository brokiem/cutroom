export interface YTPlayerLike {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getVideoData(): { video_id?: string; title?: string };
  loadVideoById(videoId: string): void;
  destroy(): void;
}

export interface YTPlayerEvent {
  target: YTPlayerLike;
  data: number;
}

export interface YTPlayerOptions {
  videoId?: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: YTPlayerEvent) => void;
    onStateChange?: (event: YTPlayerEvent) => void;
    onError?: (event: YTPlayerEvent) => void;
  };
}

export interface YouTubeApi {
  Player: new (element: HTMLElement, options: YTPlayerOptions) => YTPlayerLike;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

interface YouTubeWindow extends Window {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
}

let apiPromise: Promise<YouTubeApi> | null = null;

/** Loads the YouTube IFrame Player API once. Safe to call eagerly to warm it up. */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const ytWindow = window as YouTubeWindow;
    if (ytWindow.YT?.Player) {
      resolve(ytWindow.YT);
      return;
    }

    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (error) {
        reject(error);
      } else if (ytWindow.YT?.Player) {
        resolve(ytWindow.YT);
      } else {
        reject(new Error('The YouTube player is unavailable right now.'));
      }
    };

    const previousReady = ytWindow.onYouTubeIframeAPIReady;
    ytWindow.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      finish();
    };

    const existing = document.querySelector<HTMLScriptElement>('script[data-youtube-iframe-api]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.youtubeIframeApi = 'true';
      script.onerror = () => finish(new Error('Could not load the YouTube player.'));
      document.head.appendChild(script);
    }

    const timeout = window.setTimeout(
      () => finish(new Error('The YouTube player took too long to load.')),
      15_000,
    );
  });

  apiPromise.catch(() => {
    // Allow a later attempt (for example after reconnecting) to retry cleanly.
    apiPromise = null;
  });

  return apiPromise;
}

/** Warms up the API during idle time so the first press of play feels instant. */
export function preloadYouTubeApi(): void {
  const run = () => {
    loadYouTubeApi().catch(() => undefined);
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 3_000 });
  } else {
    globalThis.setTimeout(run, 800);
  }
}
