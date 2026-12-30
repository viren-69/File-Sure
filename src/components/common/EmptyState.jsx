/**
 * Clean, authoritative no-results state handling filter conflicts, non-existent
 * CINs, symbol-only input, zero-match names, and filter-only empty sets.
 */
import { FilterX, Hash, SearchX } from 'lucide-react';
import { truncateDisplayText } from '../../lib/format.js';

export function EmptyState({
  query = '',
  emptyReason = 'no_matches',
  selectedState = '',
  selectedStatus = '',
  hiddenByFilters = 0,
  suggestion = null,
  onClearFilters,
  onApplySuggestion,
  onSelectExample,
  onReset,
}) {
  const hasFilters = Boolean(selectedState || selectedStatus);
  const filterLabel = [selectedState, selectedStatus].filter(Boolean).join(' · ');
  const displayQuery = truncateDisplayText(query, 48);

  // Case 1: Matching companies exist, but active filters hide them all
  if (emptyReason === 'filter_conflict' || (hiddenByFilters > 0 && hasFilters)) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-5 py-12 text-center sm:px-6">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold tracking-[-0.015em] text-ink-950">
          No matches in {filterLabel}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md break-words text-sm text-slate-600">
          <span className="font-semibold text-ink-950 tabular-nums">
            {hiddenByFilters}
          </span>{' '}
          matching {hiddenByFilters === 1 ? 'company exists' : 'companies exist'}
          {displayQuery ? (
            <>
              {' '}
              for <span className="font-medium text-ink-950">“{displayQuery}”</span>
            </>
          ) : null}{' '}
          in other states or statuses.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-md bg-navy-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-navy-800"
          >
            Show all {hiddenByFilters} {hiddenByFilters === 1 ? 'match' : 'matches'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Reset search
          </button>
        </div>
      </div>
    );
  }

  let Icon = SearchX;
  let title = 'No companies match the selected filters';
  let subtitle = null;
  let tips = [
    'Check the spelling or try a shorter brand keyword.',
    'Use fewer words — omit “Private”, “Limited”, or “India”.',
    'Search by the previous company name or 21-digit CIN.',
  ];

  if (emptyReason === 'invalid_characters') {
    title = 'No searchable text found';
    subtitle = `“${displayQuery}” contains only symbols or punctuation. Enter letters, numbers, or a CIN.`;
    tips = [
      'Enter a company name such as “Kaveriya” or “Manthan Logistics”.',
      'Enter a full or partial CIN such as “100411” or “U91543WB1991PTC100411”.',
      'Avoid symbols-only queries.',
    ];
  } else if (emptyReason === 'cin_not_found') {
    Icon = Hash;
    title = `No company found for CIN “${displayQuery}”`;
    subtitle =
      'Verify the digits and state code. Indian CINs follow a 21-character format (e.g. U91543WB1991PTC100411).';
    tips = [
      'Check for swapped letters or digits in the CIN.',
      'Try searching just the last 6 digits of the registration number.',
      'Search by the registered company name or former name instead.',
    ];
  } else if (displayQuery) {
    title = `No companies found for “${displayQuery}”`;
    tips = [
      'Check the spelling of the company name.',
      'Use fewer words or search only the main brand word (e.g. “Bluepeak”).',
      'Search using the previous company name or 21-digit CIN.',
    ];
  }

  if (hasFilters) {
    tips = ['Remove the selected state or status filters to search all 600 companies.', ...tips];
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-5 py-9 text-center sm:px-6 sm:py-10">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>

      <h2 className="mx-auto mt-4 max-w-lg break-words text-[16px] font-semibold tracking-[-0.015em] text-ink-950">
        {title}
      </h2>

      {subtitle && (
        <p className="mx-auto mt-1.5 max-w-md break-words text-sm text-slate-600">
          {subtitle}
        </p>
      )}

      {suggestion && (
        <p className="mt-3 text-sm text-slate-600">
          Did you mean{' '}
          <button
            type="button"
            onClick={() => onApplySuggestion(suggestion)}
            className="font-semibold text-accent-700 underline decoration-accent-700/40 underline-offset-[3px] transition-colors hover:decoration-accent-700"
          >
            {suggestion}
          </button>
          ?
        </p>
      )}

      <div className="mx-auto mt-6 max-w-md rounded-md border border-slate-200/80 bg-slate-50/70 p-4 text-left">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
          Suggestions
        </p>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-700">
          {tips.map((tip) => (
            <li key={tip} className="grid grid-cols-[14px_1fr] gap-1.5">
              <span className="text-slate-400" aria-hidden="true">
                —
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-slate-500">
        <span>Try:</span>
        {['Manthan Logistics', 'Everline Foods Pvt Ltd', 'Kaveriya'].map((label, idx) => (
          <span key={label} className="inline-flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectExample(label)}
              className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-[3px] transition-colors hover:text-accent-700 hover:decoration-accent-700/60"
            >
              {label}
            </button>
            {idx < 2 && (
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
            )}
          </span>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {hasFilters && displayQuery && (
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Remove filters
          </button>
        )}
        <button
          type="button"
          onClick={hasFilters && !displayQuery ? onClearFilters : onReset}
          className="rounded-md bg-navy-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-navy-800"
        >
          {hasFilters && !displayQuery ? 'Clear filters' : 'Reset search and filters'}
        </button>
      </div>
    </div>
  );
}
