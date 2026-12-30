import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Link2,
  LoaderCircle,
  Plus,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { ModalFrame } from './ModalFrame';
import { CoverArt } from './CoverArt';
import { fileToCoverDataUrl } from '../lib/image';
import {
  YouTubeLookupError,
  fetchYouTubeMeta,
  parseYouTubeId,
  youtubeWatchUrl,
} from '../lib/youtube';
import { friendlyFirestoreError } from '../lib/tracks';
import { ENTER_FAST, EXIT_FAST } from '../lib/motion';
import { DEFAULT_TYPE, TYPE_SUGGESTIONS, type Track, type TrackFields } from '../types';

const LAST_TYPE_KEY = 'cutroom:last-type';

interface TrackFormModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  track: Track | null;
  existingTypes: string[];
  onClose: () => void;
  onSubmit: (fields: TrackFields) => Promise<void>;
}

type FieldName = 'url' | 'title' | 'artist' | 'type' | 'bpm' | 'musicalKey';
type FieldErrors = Partial<Record<FieldName, string>>;

type LookupState =
  | { status: 'idle' | 'loading' | 'success' | 'invalid' }
  | { status: 'error'; message: string };

function readLastType(): string {
  try {
    return window.localStorage.getItem(LAST_TYPE_KEY) ?? '';
  } catch {
    return '';
  }
}

function rememberType(type: string): void {
  try {
    window.localStorage.setItem(LAST_TYPE_KEY, type);
  } catch {
    // Private browsing can block localStorage.
  }
}

function FieldError({ message }: { message?: string }) {
  return (
    <div className="min-h-[18px] pt-0.5">
      <AnimatePresence initial={false}>
        {message && (
          <motion.p
            className="m-0 text-[11.5px] leading-snug text-[#ff9e90]"
            role="alert"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
            exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputBase =
  'h-10 w-full rounded-lg border bg-ink-soft px-3 text-sm text-paper placeholder:text-muted-soft transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export function TrackFormModal({
  open,
  mode,
  track,
  existingTypes,
  onClose,
  onSubmit,
}: TrackFormModalProps) {
  const editingId = mode === 'edit' && track ? track.id : null;

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [type, setType] = useState('');
  const [bpm, setBpm] = useState('');
  const [musicalKey, setMusicalKey] = useState('');
  const [customThumbnail, setCustomThumbnail] = useState('');

  const [lookup, setLookup] = useState<LookupState>({ status: 'idle' });
  const [lookupNonce, setLookupNonce] = useState(0);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lookupTokenRef = useRef(0);
  const lastResolvedIdRef = useRef<string | null>(null);
  const lastAutoRef = useRef({ title: '', artist: '' });

  const isEdit = mode === 'edit' && track !== null;
  const derivedYoutubeId = isEdit ? track.youtubeId : parseYouTubeId(url);
  const previewYoutubeId = derivedYoutubeId ?? '';
  const isUrlValid = Boolean(derivedYoutubeId);

  const typeSuggestions = useMemo(() => {
    const merged = [...existingTypes, ...TYPE_SUGGESTIONS, DEFAULT_TYPE];
    return Array.from(new Set(merged.filter(Boolean))).slice(0, 10);
  }, [existingTypes]);

  useEffect(() => {
    if (!open) return;
    lookupTokenRef.current += 1;
    lastResolvedIdRef.current = null;
    setLookup({ status: 'idle' });
    setLookupNonce(0);
    setCoverBusy(false);
    setCoverError(null);
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);

    if (mode === 'edit' && track) {
      setUrl(track.youtubeUrl);
      setTitle(track.title);
      setArtist(track.artist);
      setType(track.type);
      setBpm(track.bpm !== null ? String(track.bpm) : '');
      setMusicalKey(track.musicalKey);
      setCustomThumbnail(track.customThumbnail);
      lastAutoRef.current = { title: track.title, artist: track.artist };
    } else {
      setUrl('');
      setTitle('');
      setArtist('');
      setType(readLastType());
      setBpm('');
      setMusicalKey('');
      setCustomThumbnail('');
      lastAutoRef.current = { title: '', artist: '' };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, editingId]);

  useEffect(() => {
    if (!open || mode !== 'add') return;
    const requestToken = ++lookupTokenRef.current;

    if (!url.trim()) {
      setLookup({ status: 'idle' });
      return;
    }

    const id = parseYouTubeId(url);
    if (!id) {
      setLookup({ status: 'invalid' });
      return;
    }

    if (id === lastResolvedIdRef.current) {
      setLookup({ status: 'success' });
      return;
    }

    setLookup({ status: 'loading' });
    const timer = window.setTimeout(async () => {
      try {
        const meta = await fetchYouTubeMeta(id);
        if (requestToken !== lookupTokenRef.current) return;
        lastResolvedIdRef.current = id;

        const previousAuto = lastAutoRef.current;
        setTitle((current) =>
          current.trim() === '' || current === previousAuto.title ? meta.title : current,
        );
        setArtist((current) =>
          current.trim() === '' || current === previousAuto.artist ? meta.artist : current,
        );
        lastAutoRef.current = { title: meta.title, artist: meta.artist };
        setLookup({ status: 'success' });
        setErrors((current) => ({ ...current, url: undefined, title: undefined, artist: undefined }));
      } catch (caught) {
        if (requestToken !== lookupTokenRef.current) return;
        setLookup({
          status: 'error',
          message:
            caught instanceof YouTubeLookupError
              ? caught.message
              : "Couldn't fetch details from YouTube. Fill them in below.",
        });
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [open, mode, url, lookupNonce]);

  const clearError = (field: FieldName) => {
    setErrors((current) => {
      if (!current[field]) return current;
      return { ...current, [field]: undefined };
    });
    if (submitError) setSubmitError(null);
  };

  const handleCoverFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setCoverBusy(true);
    setCoverError(null);
    try {
      const dataUrl = await fileToCoverDataUrl(file);
      setCustomThumbnail(dataUrl);
    } catch (caught) {
      setCoverError(caught instanceof Error ? caught.message : "That image couldn't be used.");
    } finally {
      setCoverBusy(false);
    }
  };

  const validate = (): { fields: TrackFields | null; nextErrors: FieldErrors } => {
    const nextErrors: FieldErrors = {};
    const youtubeId = isEdit ? track.youtubeId : parseYouTubeId(url);

    if (!youtubeId) {
      nextErrors.url = url.trim()
        ? "That doesn't look like a YouTube video link. Try a full watch, youtu.be or shorts link."
        : 'Paste a YouTube link to add this track.';
    }
    if (!title.trim()) nextErrors.title = 'Give the track a title.';
    if (title.trim().length > 160) nextErrors.title = 'Keep the title under 160 characters.';
    if (artist.trim().length > 120) nextErrors.artist = 'Keep the artist under 120 characters.';
    if (!type.trim()) nextErrors.type = 'Pick a type, or type your own.';
    if (type.trim().length > 40) nextErrors.type = 'Keep the type under 40 characters.';

    let parsedBpm: number | null = null;
    if (bpm.trim()) {
      const value = Number(bpm);
      if (!Number.isInteger(value) || value < 20 || value > 400) {
        nextErrors.bpm = 'Use a whole number from 20 to 400.';
      } else {
        parsedBpm = value;
      }
    }
    if (musicalKey.trim().length > 12) nextErrors.musicalKey = 'Keep the key short, e.g. F#m.';

    if (Object.keys(nextErrors).length > 0 || !youtubeId) {
      return { fields: null, nextErrors };
    }

    return {
      nextErrors,
      fields: {
        title: title.trim(),
        artist: artist.trim() || 'Unknown artist',
        type: type.trim(),
        bpm: parsedBpm,
        musicalKey: musicalKey.trim(),
        youtubeId,
        youtubeUrl: isEdit ? track.youtubeUrl : youtubeWatchUrl(youtubeId),
        customThumbnail,
      },
    };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || coverBusy) return;

    const { fields, nextErrors } = validate();
    setErrors(nextErrors);
    if (!fields) {
      setSubmitError(null);
      const firstInvalid = (Object.keys(nextErrors) as FieldName[])[0];
      if (firstInvalid) {
        document.getElementById(`track-${firstInvalid}`)?.focus();
      }
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(fields);
      rememberType(fields.type);
    } catch (caught) {
      setSubmitError(friendlyFirestoreError(caught));
    } finally {
      setSubmitting(false);
    }
  };

  const requestClose = () => {
    if (!submitting) onClose();
  };

  const helperColor =
    isEdit || lookup.status === 'idle' || lookup.status === 'loading'
      ? 'text-muted'
      : lookup.status === 'success'
        ? 'text-mint'
        : 'text-[#ff9e90]';

  return (
    <ModalFrame
      open={open}
      onClose={requestClose}
      labelledBy="track-form-title"
      describedBy="track-form-description"
      className="sm:max-w-[780px]"
      closeDisabled={submitting}
    >
      <div className="mb-1.5 pr-8">
        <h2 className="m-0 font-display text-xl font-bold tracking-[-0.025em] text-paper sm:text-2xl" id="track-form-title">
          {isEdit ? 'Edit track' : 'Add track'}
        </h2>
      </div>
      <p className="mb-5 mt-0 text-[13.5px] leading-relaxed text-muted" id="track-form-description">
        {isEdit
          ? 'Update the details or cover. Changes show up in the library straight away.'
          : 'Paste a YouTube link and we’ll fill in the rest. Tweak anything before saving.'}
      </p>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-1.5">
          <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-url">
            YouTube link
          </label>
          <div
            className={`flex h-11 items-center gap-2.5 rounded-lg border bg-ink-soft px-3 transition-colors ${
              isEdit ? 'border-hairline opacity-70' : errors.url ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus-within:border-accent'
            }`}
          >
            <Link2 size={16} strokeWidth={2} className="shrink-0 text-muted" aria-hidden="true" />
            <input
              id="track-url"
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm text-paper placeholder:text-muted-soft focus:outline-none disabled:cursor-not-allowed"
              type="url"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                clearError('url');
              }}
              placeholder="https://www.youtube.com/watch?v=…"
              autoComplete="off"
              spellCheck={false}
              inputMode="url"
              readOnly={isEdit}
              disabled={submitting}
              aria-invalid={Boolean(errors.url)}
              aria-describedby="track-url-helper"
              data-autofocus={isEdit ? undefined : true}
            />
            {!isEdit && lookup.status === 'loading' && (
              <LoaderCircle size={16} strokeWidth={2.2} className="shrink-0 animate-spin text-accent" aria-hidden="true" />
            )}
          </div>
          <FieldError message={errors.url} />
          <div className={`min-h-[18px] text-[12px] ${helperColor}`} id="track-url-helper" aria-live="polite">
            <AnimatePresence initial={false} mode="wait">
              {isEdit ? (
                <motion.span
                  key="locked"
                  className="inline-flex items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <Link2 size={13} strokeWidth={2} aria-hidden="true" />
                  Source video is locked. Remove and re-add the track to swap it.
                </motion.span>
              ) : lookup.status === 'loading' ? (
                <motion.span
                  key="loading"
                  className="inline-flex items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <LoaderCircle size={13} strokeWidth={2.2} className="animate-spin" aria-hidden="true" />
                  Reading title and artist from YouTube…
                </motion.span>
              ) : lookup.status === 'success' ? (
                <motion.span
                  key="success"
                  className="inline-flex items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <CheckCircle2 size={13} strokeWidth={2.2} aria-hidden="true" />
                  Details pulled from YouTube. Edit anything that looks off.
                </motion.span>
              ) : lookup.status === 'error' ? (
                <motion.span
                  key="error"
                  className="inline-flex flex-wrap items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <AlertCircle size={13} strokeWidth={2.2} aria-hidden="true" />
                  {lookup.message}
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold text-accent-soft hover:underline"
                    onClick={() => setLookupNonce((value) => value + 1)}
                  >
                    <RotateCw size={12} strokeWidth={2.2} aria-hidden="true" />
                    Retry
                  </button>
                </motion.span>
              ) : lookup.status === 'invalid' ? (
                <motion.span
                  key="invalid"
                  className="inline-flex items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <AlertCircle size={13} strokeWidth={2.2} aria-hidden="true" />
                  That doesn&apos;t look like a YouTube video link yet.
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  className="inline-flex items-center gap-1.5"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
                  Works with youtube.com, youtu.be and Shorts links. Audio plays via YouTube embed.
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
          <div className="flex flex-col gap-2.5">
            <span className="text-[12.5px] font-semibold text-paper-dim">Cover</span>
            <div className="relative aspect-video overflow-hidden rounded-lg border border-hairline bg-ink-soft">
              <CoverArt
                youtubeId={previewYoutubeId}
                customSrc={customThumbnail || null}
                priority
              />
              <AnimatePresence>
                {coverBusy && (
                  <motion.div
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-ink/85 text-xs text-paper"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: ENTER_FAST }}
                    exit={{ opacity: 0, transition: EXIT_FAST }}
                  >
                    <LoaderCircle size={20} strokeWidth={2.2} className="animate-spin" aria-hidden="true" />
                    <span>Preparing cover…</span>
                  </motion.div>
                )}
              </AnimatePresence>
              {!customThumbnail && !previewYoutubeId && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-xs text-muted-soft" aria-hidden="true">
                  <ImagePlus size={20} strokeWidth={1.7} />
                  <span>Cover preview</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Cover source">
              <button
                type="button"
                className={`h-8 cursor-pointer rounded-md border text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  !customThumbnail
                    ? 'border-paper bg-paper text-ink'
                    : 'border-hairline bg-ink-soft text-paper-dim hover:border-hairline-strong hover:text-paper'
                }`}
                onClick={() => {
                  setCustomThumbnail('');
                  setCoverError(null);
                }}
                disabled={!isUrlValid || submitting || coverBusy}
              >
                YouTube cover
              </button>
              <button
                type="button"
                className={`h-8 cursor-pointer rounded-md border text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  customThumbnail
                    ? 'border-paper bg-paper text-ink'
                    : 'border-hairline bg-ink-soft text-paper-dim hover:border-hairline-strong hover:text-paper'
                }`}
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting || coverBusy}
              >
                {customThumbnail ? 'Replace' : 'Upload'}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              onChange={handleCoverFile}
              tabIndex={-1}
              aria-hidden="true"
            />
            <AnimatePresence initial={false} mode="wait">
              {coverError ? (
                <motion.p
                  key="cover-error"
                  className="m-0 text-[11.5px] leading-snug text-[#ff9e90]"
                  role="alert"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  {coverError}
                </motion.p>
              ) : (
                <motion.p
                  key="cover-note"
                  className="m-0 text-[11.5px] leading-snug text-muted-soft"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
                  exit={{ opacity: 0, y: -3, transition: EXIT_FAST }}
                >
                  {customThumbnail
                    ? 'Custom cover, cropped to 16:9.'
                    : previewYoutubeId
                      ? 'Using YouTube’s cover. Upload your own anytime.'
                      : 'Grabs the cover from YouTube automatically.'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-title">
                Title
              </label>
              <input
                id="track-title"
                className={`${inputBase} ${errors.title ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus:border-accent'}`}
                type="text"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clearError('title');
                }}
                placeholder="Track title"
                maxLength={180}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={Boolean(errors.title)}
                data-autofocus={isEdit ? true : undefined}
              />
              <FieldError message={errors.title} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-artist">
                Artist
              </label>
              <input
                id="track-artist"
                className={`${inputBase} ${errors.artist ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus:border-accent'}`}
                type="text"
                value={artist}
                onChange={(event) => {
                  setArtist(event.target.value);
                  clearError('artist');
                }}
                placeholder="Artist or channel"
                maxLength={140}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={Boolean(errors.artist)}
              />
              <FieldError message={errors.artist} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-type">
                Music type
              </label>
              <input
                id="track-type"
                className={`${inputBase} ${errors.type ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus:border-accent'}`}
                type="text"
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  clearError('type');
                }}
                placeholder="Phonk, hardstyle, cinematic…"
                maxLength={50}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={Boolean(errors.type)}
              />
              <FieldError message={errors.type} />
              <div className="flex flex-wrap gap-1.5" aria-label="Type suggestions">
                {typeSuggestions.map((suggestion) => {
                  const active = type.trim().toLowerCase() === suggestion.toLowerCase();
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      className={`h-7 cursor-pointer rounded-md border px-2.5 text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                        active
                          ? 'border-paper bg-paper text-ink'
                          : 'border-hairline bg-ink-soft text-paper-dim hover:border-hairline-strong hover:text-paper'
                      }`}
                      onClick={() => {
                        setType(suggestion);
                        clearError('type');
                      }}
                      disabled={submitting}
                      aria-pressed={active}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-1 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-bpm">
                  BPM <span className="font-normal text-muted-soft">optional</span>
                </label>
                <input
                  id="track-bpm"
                  className={`${inputBase} font-mono ${errors.bpm ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus:border-accent'}`}
                  type="text"
                  value={bpm}
                  onChange={(event) => {
                    setBpm(event.target.value.replace(/[^\d]/g, '').slice(0, 3));
                    clearError('bpm');
                  }}
                  placeholder="128"
                  inputMode="numeric"
                  autoComplete="off"
                  disabled={submitting}
                  aria-invalid={Boolean(errors.bpm)}
                />
                <FieldError message={errors.bpm} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12.5px] font-semibold text-paper-dim" htmlFor="track-key">
                  Key <span className="font-normal text-muted-soft">optional</span>
                </label>
                <input
                  id="track-key"
                  className={`${inputBase} font-mono ${errors.musicalKey ? 'border-danger' : 'border-hairline hover:border-hairline-strong focus:border-accent'}`}
                  type="text"
                  value={musicalKey}
                  onChange={(event) => {
                    setMusicalKey(event.target.value);
                    clearError('musicalKey');
                  }}
                  placeholder="F#m"
                  maxLength={20}
                  autoComplete="off"
                  disabled={submitting}
                  aria-invalid={Boolean(errors.musicalKey)}
                />
                <FieldError message={errors.musicalKey} />
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {submitError && (
            <motion.div
              className="flex items-start gap-2 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2.5 text-[12.5px] text-[#ffc1b8]"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: ENTER_FAST }}
              exit={{ opacity: 0, y: -4, transition: EXIT_FAST }}
            >
              <AlertCircle size={15} strokeWidth={2.2} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <span>{submitError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-transparent px-4 text-sm font-semibold text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper disabled:cursor-not-allowed disabled:opacity-55"
            onClick={requestClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <motion.button
            type="submit"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-[#061124] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-55"
            disabled={submitting || coverBusy}
            whileTap={{ scale: 0.97 }}
          >
            {submitting ? (
              <>
                <LoaderCircle size={16} strokeWidth={2.4} className="animate-spin" aria-hidden="true" />
                {isEdit ? 'Saving…' : 'Adding…'}
              </>
            ) : isEdit ? (
              <>
                <CheckCircle2 size={16} strokeWidth={2.3} aria-hidden="true" />
                Save changes
              </>
            ) : (
              <>
                <Plus size={17} strokeWidth={2.5} aria-hidden="true" />
                Add to library
              </>
            )}
          </motion.button>
        </div>
      </form>
    </ModalFrame>
  );
}
