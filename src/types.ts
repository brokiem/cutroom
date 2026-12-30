export const DEFAULT_TYPE = 'Unclassified';

export const TYPE_SUGGESTIONS = [
  'Phonk',
  'Hardstyle',
  'Cinematic',
  'Hyperpop',
  'Trap',
  'Drum & Bass',
  'Electronic',
  'Rock',
  'Pop',
  'Lo-fi',
  'Orchestral',
  'Indie',
] as const;

export interface Track {
  id: string;
  title: string;
  artist: string;
  type: string;
  bpm: number | null;
  musicalKey: string;
  youtubeId: string;
  youtubeUrl: string;
  /** Empty string when the automatic YouTube cover should be used. */
  customThumbnail: string;
  durationSec: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  createdBy: string;
}

export type TrackFields = Pick<
  Track,
  | 'title'
  | 'artist'
  | 'type'
  | 'bpm'
  | 'musicalKey'
  | 'youtubeId'
  | 'youtubeUrl'
  | 'customThumbnail'
>;

export interface TrackMeta {
  title: string;
  artist: string;
  rawTitle: string;
}
