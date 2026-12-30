/**
 * Displays active State/Status filters with crisp monochrome chips and removal actions.
 */
import { X } from 'lucide-react';

export function ActiveFilters({
  selectedState,
  selectedStatus,
  onClearState,
  onClearStatus,
  onClearAll,
}) {
  if (!selectedState && !selectedStatus) return null;

  const chipClass =
    'inline-flex min-h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100';

  return (
    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
      <span className="font-medium text-slate-500">Filtered by</span>
      {selectedState && (
        <button
          type="button"
          onClick={onClearState}
          aria-label={`Remove state filter: ${selectedState}`}
          className={chipClass}
        >
          <span>{selectedState}</span>
          <X className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        </button>
      )}
      {selectedStatus && (
        <button
          type="button"
          onClick={onClearStatus}
          aria-label={`Remove status filter: ${selectedStatus}`}
          className={chipClass}
        >
          <span>{selectedStatus}</span>
          <X className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={onClearAll}
        className="ml-1 min-h-7 px-1 font-medium text-slate-600 underline decoration-slate-300 underline-offset-[3px] transition-colors hover:text-ink-950 hover:decoration-slate-500"
      >
        Clear filters
      </button>
    </div>
  );
}
