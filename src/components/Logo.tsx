export function Logo() {
  return (
    <a
      className="inline-flex shrink-0 items-center gap-2.5 rounded-lg justify-self-start group"
      href="#top"
      aria-label="Cutroom — back to top"
    >
      <span
        className="flex shrink-0 transition-transform duration-200 ease-out group-hover:scale-105"
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" width="30" height="30" fill="none">
          <rect width="32" height="32" rx="8" fill="#3b82f6" />
          <rect x="7" y="13" width="3" height="6" rx="1.5" fill="#0c0c0d" />
          <rect x="12" y="8" width="3" height="16" rx="1.5" fill="#0c0c0d" />
          <rect x="17" y="10.5" width="3" height="11" rx="1.5" fill="#0c0c0d" />
          <rect x="22" y="13.5" width="3" height="5" rx="1.5" fill="#0c0c0d" />
        </svg>
      </span>
      <span className="font-display text-xl font-bold tracking-[-0.03em] text-paper">
        cutroom
      </span>
    </a>
  );
}
