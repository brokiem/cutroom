import { type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LoaderCircle, LockKeyhole, LogOut, Search, X } from 'lucide-react';
import { Logo } from './Logo';
import { initialsFromEmail } from '../lib/format';
import { ENTER_BASE, ENTER_FAST, EXIT_FAST, MOVE_INDICATOR } from '../lib/motion';

interface HeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  curatorEmail: string | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  query,
  onQueryChange,
  searchInputRef,
  curatorEmail,
  authReady,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-hairline bg-ink">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 md:grid md:h-[72px] md:grid-cols-[1fr_minmax(300px,460px)_1fr] md:gap-6 md:px-6 md:py-0">
        <div className="order-1">
          <Logo />
        </div>

        <div
          className="relative order-3 flex h-10 w-full basis-full items-center rounded-lg border border-hairline bg-ink-soft transition-colors duration-200 hover:border-hairline-strong focus-within:border-accent md:order-2 md:h-11 md:justify-self-center"
          role="search"
        >
          <Search
            className="pointer-events-none absolute left-3.5 text-muted transition-colors duration-200"
            size={17}
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="library-search"
            className="h-full w-full rounded-lg bg-transparent pl-10 pr-11 text-sm font-medium text-paper placeholder:font-normal placeholder:text-muted focus:outline-none"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                if (query) {
                  onQueryChange('');
                } else {
                  event.currentTarget.blur();
                }
              }
            }}
            placeholder="Search tracks, artists, types…"
            aria-label="Search the music library"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
          />

          <AnimatePresence initial={false} mode="wait">
            {query ? (
              <motion.button
                key="clear"
                type="button"
                className="absolute right-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-hairline bg-panel text-paper transition-colors hover:border-transparent hover:bg-accent hover:text-[#061124]"
                onClick={() => {
                  onQueryChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                exit={{ opacity: 0, scale: 0.75, transition: EXIT_FAST }}
              >
                <X size={14} strokeWidth={2.4} aria-hidden="true" />
              </motion.button>
            ) : (
              <motion.kbd
                key="shortcut"
                className="pointer-events-none absolute right-2 hidden h-6 w-6 items-center justify-center rounded-md border border-hairline bg-panel font-mono text-[11px] text-muted sm:inline-flex"
                aria-hidden="true"
                title="Press / to search"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1, transition: ENTER_BASE }}
                exit={{ opacity: 0, scale: 0.85, transition: EXIT_FAST }}
              >
                /
              </motion.kbd>
            )}
          </AnimatePresence>
        </div>

        <div className="order-2 ml-auto flex h-10 min-w-0 items-center justify-end md:order-3 md:ml-0 md:justify-self-end">
          <motion.div
            layout
            transition={MOVE_INDICATOR}
            className="inline-flex h-10 items-center overflow-hidden rounded-lg border border-hairline-strong bg-panel will-change-transform"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {!authReady ? (
                <motion.div
                  key="auth-loading"
                  layout="position"
                  className="inline-flex h-10 w-10 items-center justify-center text-muted"
                  role="status"
                  aria-label="Checking session"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1, transition: ENTER_FAST }}
                  exit={{ opacity: 0, scale: 0.8, transition: EXIT_FAST }}
                >
                  <LoaderCircle size={15} strokeWidth={2.2} className="animate-spin" aria-hidden="true" />
                </motion.div>
              ) : curatorEmail ? (
                <motion.div
                  key="account"
                  layout="position"
                  className="flex h-10 max-w-[260px] items-center gap-2.5 py-1 pl-1.5 pr-1 sm:max-w-[300px]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: ENTER_BASE }}
                  exit={{ opacity: 0, transition: EXIT_FAST }}
                >
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent font-display text-[11px] font-bold text-[#061124]"
                    aria-hidden="true"
                  >
                    {initialsFromEmail(curatorEmail)}
                  </span>
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="text-[11px] font-semibold text-paper">Curator</span>
                    <span
                      className="max-w-[100px] truncate font-mono text-[10px] text-muted sm:max-w-[160px]"
                      title={curatorEmail}
                    >
                      {curatorEmail}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-accent/15 hover:text-accent-soft"
                    onClick={onSignOut}
                    aria-label="Sign out of curator mode"
                    title="Sign out"
                  >
                    <LogOut size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  key="signin"
                  layout="position"
                  type="button"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap border-0 bg-transparent px-3.5 text-[13.5px] font-semibold text-paper transition-colors hover:bg-paper hover:text-ink"
                  onClick={onSignIn}
                  whileTap={{ scale: 0.96 }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: ENTER_BASE }}
                  exit={{ opacity: 0, transition: EXIT_FAST }}
                  aria-label="Curator sign in"
                >
                  <LockKeyhole size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span className="hidden sm:inline">Curator sign in</span>
                  <span className="sm:hidden">Sign in</span>
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </header>
  );
}
