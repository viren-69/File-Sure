/**
 * Renders the results summary line, calm legal disambiguation notice,
 * crisp vertical list of company records, and understated pagination control.
 */
import { CompanyCard } from './CompanyCard.jsx';
import { EmptyState } from '../common/EmptyState.jsx';
import { truncateDisplayText } from '../../lib/format.js';

export function CompanyList({
  results = [],
  totalMatchedCount = 0,
  totalCount = 0,
  hasQuery = false,
  isTruncated = false,
  emptyReason = null,
  isSearching = false,
  query = '',
  selectedState = '',
  selectedStatus = '',
  hiddenByFilters = 0,
  duplicateNameGroups = 0,
  suggestion = null,
  remainingCount = 0,
  onLoadMore,
  onClearFilters,
  onApplySuggestion,
  onSelectExample,
  onReset,
}) {
  if (totalMatchedCount === 0) {
    return (
      <EmptyState
        query={query}
        emptyReason={emptyReason}
        selectedState={selectedState}
        selectedStatus={selectedStatus}
        hiddenByFilters={hiddenByFilters}
        suggestion={suggestion}
        onClearFilters={onClearFilters}
        onApplySuggestion={onApplySuggestion}
        onSelectExample={onSelectExample}
        onReset={onReset}
      />
    );
  }

  const displayQuery = truncateDisplayText(query, 48);

  return (
    <section aria-label="Company search results" className="space-y-3">
      {/* Results Summary Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-0.5 text-[13px]">
        <p className="text-slate-600" aria-live="polite">
          {isSearching ? (
            <span className="text-slate-500">Updating results…</span>
          ) : (
            <>
              Showing{' '}
              <span className="font-semibold text-ink-950 tabular-nums">
                {results.length.toLocaleString('en-IN')}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-ink-950 tabular-nums">
                {totalMatchedCount.toLocaleString('en-IN')}
              </span>{' '}
              {totalMatchedCount === 1 ? 'company' : 'companies'}
              {hasQuery && displayQuery && (
                <>
                  {' '}
                  for{' '}
                  <span className="break-words font-semibold text-ink-950">
                    “{displayQuery}”
                  </span>
                </>
              )}
              {(selectedState || selectedStatus) && (
                <span className="text-slate-500">
                  {' '}
                  in {[selectedState, selectedStatus].filter(Boolean).join(' · ')}
                </span>
              )}
              {!hasQuery && totalMatchedCount !== totalCount && (
                <span className="text-slate-500">
                  {' '}
                  (from {totalCount.toLocaleString('en-IN')})
                </span>
              )}
            </>
          )}
        </p>

        {hiddenByFilters > 0 && hasQuery && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-xs font-medium text-accent-700 underline decoration-accent-700/30 underline-offset-[3px] transition-colors hover:decoration-accent-700"
          >
            +{hiddenByFilters} outside filters · Show all
          </button>
        )}
      </div>

      {isTruncated && (
        <p className="border-l-2 border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-600">
          Your search query was shortened to the first 120 characters to keep results fast.
        </p>
      )}

      {/* Discreet compliance notice when multiple results share the exact same name */}
      {hasQuery && duplicateNameGroups > 0 && (
        <p className="border-l-2 border-navy-900/35 bg-white px-3.5 py-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">
            Multiple records share an identical name.
          </span>{' '}
          Compare CIN, state, incorporation date, and paid-up capital to confirm the exact
          entity.
        </p>
      )}

      {/* Result Cards */}
      <div
        className={`space-y-2.5 transition-opacity duration-150 ${
          isSearching ? 'opacity-65' : 'opacity-100'
        }`}
      >
        {results.map((item) => (
          <CompanyCard
            key={item.company.company_number}
            company={item.company}
            matchField={item.matchField}
            matchType={item.matchType}
            highlightTerms={item.highlightTerms}
            sharedNameCount={item.sharedNameCount || 1}
          />
        ))}
      </div>

      {/* Pagination Footer */}
      {remainingCount > 0 && (
        <div className="flex flex-col items-center gap-2 pt-4">
          <button
            type="button"
            onClick={onLoadMore}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-[13px] font-semibold text-ink-950 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900/15"
          >
            Load {Math.min(remainingCount, 20)} more companies
            <span className="ml-2 font-normal text-slate-500 tabular-nums">
              ({remainingCount} remaining)
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
