interface HighlightProps {
  text: string;
  query: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Wraps every case-insensitive match of the search terms in a <mark>. */
export function Highlight({ text, query }: HighlightProps) {
  const terms = query.trim().split(/\s+/).filter((term) => term.length > 0);
  if (terms.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const pieces = text.split(pattern);
  const loweredTerms = new Set(terms.map((term) => term.toLowerCase()));

  return (
    <>
      {pieces.map((piece, index) =>
        loweredTerms.has(piece.toLowerCase()) ? (
          <mark
            key={`${piece}-${index}`}
            className="rounded-sm bg-accent/25 px-0.5 -mx-0.5 text-[#bfdbfe]"
          >
            {piece}
          </mark>
        ) : (
          <span key={`${piece}-${index}`}>{piece}</span>
        ),
      )}
    </>
  );
}
