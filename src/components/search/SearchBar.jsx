/**
 * Primary company search input. Designed to command the highest visual focus
 * on the page with calm, institutional styling and crisp keyboard affordances.
 */
import { useEffect, useRef } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../../lib/search.js';

export function SearchBar({ value, onChange, onClear, isSearching = false, placeholder }) {
  const inputRef = useRef(null);
  const showCharCount = value.length >= MAX_QUERY_LENGTH - 20;

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditable
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="space-y-1.5">
      <div className="relative">
        {isSearching ? (
          <Loader2
            aria-label="Searching"
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 animate-spin text-navy-900"
          />
        ) : (
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            placeholder || 'Search name, former name, or CIN…'
          }
          aria-label="Search companies by name, previous name, or CIN"
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          spellCheck="false"
          className="w-full rounded-lg border border-slate-300 bg-white py-3.5 pl-11 pr-12 text-[15px] text-ink-950 shadow-[0_1px_2px_rgba(16,36,55,0.05)] transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-400 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-900/12 sm:py-4 sm:text-[15.5px]"
        />

        {value ? (
          <button
            type="button"
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink-950"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 sm:inline-block"
          >
            /
          </kbd>
        )}
      </div>

      {showCharCount && (
        <p
          aria-live="polite"
          className="pr-0.5 text-right text-[11px] font-medium text-slate-500 tabular-nums"
        >
          {value.length} / {MAX_QUERY_LENGTH} characters
        </p>
      )}
    </div>
  );
}
