import type { TrackMeta } from '../types';

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Accepts a full YouTube link, a share link or a bare 11-character video id
 * and returns the canonical id. Returns null when the input isn't a YouTube video.
 */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (YOUTUBE_ID_PATTERN.test(value)) return value;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase()) && !YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate = '';
  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] ?? '';
  } else if (url.pathname === '/watch' || url.pathname === '/watch/') {
    candidate = url.searchParams.get('v') ?? '';
  } else {
    const segments = url.pathname.split('/').filter(Boolean);
    const [first, second] = segments;
    if (['shorts', 'embed', 'live', 'v', 'e'].includes(first ?? '')) {
      candidate = second ?? '';
    }
  }

  return YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
}

export function youtubeWatchUrl(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}

export function autoThumbnailUrl(youtubeId: string, quality: 'max' | 'hq' | 'mq' = 'max'): string {
  const file =
    quality === 'max' ? 'maxresdefault' : quality === 'hq' ? 'hqdefault' : 'mqdefault';
  return `https://i.ytimg.com/vi/${youtubeId}/${file}.jpg`;
}

function simplify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanChannelName(channel: string): string {
  return channel
    .replace(/\s*-\s*Topic\s*$/i, '')
    .replace(/\s*(?:VEVO|Official)\s*$/i, '')
    .trim();
}

/** Removes common promotional noise from a YouTube video title. */
export function stripTitleNoise(rawTitle: string): string {
  return rawTitle
    .replace(
      /\s*[([{][^)\]}]*?(?:official|lyric|lyrics|visuali[sz]er|music video|audio|remaster(?:ed)?|m\/v|\bmv\b|video oficial|4k|hd|explicit|clean|color coded|sub(?:title)?s?)[^)\]}]*?[)\]}]/gi,
      ' ',
    )
    .replace(
      /\s*[-–—|]?\s*\b(?:official\s+)?(?:music\s+)?(?:video|audio|lyric\s+video|lyrics|visuali[sz]er)\b\.?\s*$/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function stripWrappingQuotes(value: string): string {
  return value
    .replace(/^[\s'"“”‘’`]+/, '')
    .replace(/[\s'"“”‘’`]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Best-effort split of "Artist - Song (Official Video)" into an artist and a
 * clean title. Everything stays editable in the form before saving.
 */
export function extractSongMeta(rawTitle: string, channel: string): TrackMeta {
  const raw = rawTitle.replace(/\s+/g, ' ').trim();
  const cleaned = stripTitleNoise(raw) || raw;
  const cleanedChannel = cleanChannelName(channel);
  const dashMatch = cleaned.match(/^(.{1,80}?)\s+[-–—]\s+(.{1,160})$/);

  if (dashMatch) {
    const artist = stripWrappingQuotes(dashMatch[1]);
    const title = stripWrappingQuotes(dashMatch[2]);
    if (artist && title) return { title, artist, rawTitle: raw };
  }

  let title = cleaned;
  if (cleanedChannel) {
    const lowerTitle = title.toLowerCase();
    const lowerChannel = cleanedChannel.toLowerCase();
    if (lowerTitle.startsWith(lowerChannel)) {
      title = stripWrappingQuotes(title.slice(cleanedChannel.length).replace(/^[\s\-–—:|'"]+/, ''));
    } else if (lowerChannel.length >= 4 && simplify(title).startsWith(simplify(cleanedChannel))) {
      // Handles spacing differences such as "ImagineDragons" -> "Imagine Dragons".
      const words = cleanedChannel.split(/\s+/).length;
      const tokens = title.split(/\s+/);
      title = stripWrappingQuotes(tokens.slice(words).join(' ').replace(/^[\s\-–—:|'"]+/, ''));
    }
  }

  return {
    title: (title || cleaned || raw || 'Untitled').slice(0, 160),
    artist: (cleanedChannel || 'Unknown artist').slice(0, 120),
    rawTitle: raw,
  };
}

export class YouTubeLookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YouTubeLookupError';
  }
}

/** Reads title, channel and availability through YouTube's public oEmbed endpoint (CORS-enabled, no API key). */
export async function fetchYouTubeMeta(youtubeId: string): Promise<TrackMeta> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12_000);
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      youtubeWatchUrl(youtubeId),
    )}&format=json`;
    const response = await fetch(endpoint, { signal: controller.signal });
    if (response.status === 401 || response.status === 403 || response.status === 404) {
      throw new YouTubeLookupError("YouTube couldn't find that video. It may be private or removed.");
    }
    if (!response.ok) {
      throw new YouTubeLookupError("YouTube didn't return details for that link.");
    }
    const data = (await response.json()) as { title?: unknown; author_name?: unknown };
    const rawTitle = typeof data.title === 'string' ? data.title : '';
    const channel = typeof data.author_name === 'string' ? data.author_name : '';
    if (!rawTitle) throw new YouTubeLookupError("YouTube didn't return a title for that video.");
    return extractSongMeta(rawTitle, channel);
  } catch (error) {
    if (error instanceof YouTubeLookupError) throw error;
    throw new YouTubeLookupError(
      "Couldn't reach YouTube to fetch details. Check your connection, or fill the fields in manually.",
    );
  } finally {
    window.clearTimeout(timer);
  }
}
