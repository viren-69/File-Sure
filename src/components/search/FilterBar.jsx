/**
 * Clean, understated filter bar for State, Company Status (with live faceted
 * counts), and Sort order. Deliberately quieter than the primary search bar.
 */
import { SORT_OPTIONS } from '../../constants/company.js';

export function FilterBar({
  states = [],
  statuses = [],
  selectedState,
  onStateChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
}) {
  const selectClasses =
    'registry-select w-full rounded-md border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-9 text-[13px] font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-white focus:border-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-900/10';

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:items-center">
      {/* State Filter */}
      <label className="relative block lg:w-56">
        <span className="sr-only">Filter by state</span>
        <select
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          className={`${selectClasses} ${
            selectedState ? 'border-navy-900/45 bg-white text-ink-950' : ''
          }`}
        >
          <option value="">All states</option>
          {states.map(({ value, count }) => (
            <option key={value} value={value}>
              {value} ({count})
            </option>
          ))}
        </select>
        <Chevron />
      </label>

      {/* Status Filter */}
      <label className="relative block lg:w-56">
        <span className="sr-only">Filter by company status</span>
        <select
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className={`${selectClasses} ${
            selectedStatus ? 'border-navy-900/45 bg-white text-ink-950' : ''
          }`}
        >
          <option value="">All statuses</option>
          {statuses.map(({ value, count }) => (
            <option key={value} value={value}>
              {value} ({count})
            </option>
          ))}
        </select>
        <Chevron />
      </label>

      {/* Sort Selector */}
      <label className="flex items-center gap-2 sm:col-span-2 lg:ml-auto lg:w-auto">
        <span className="shrink-0 text-xs font-medium text-slate-500">Sort</span>
        <div className="relative w-full lg:w-48">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort results"
            className={selectClasses}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Chevron />
        </div>
      </label>
    </div>
  );
}

function Chevron() {
  return (
    <svg
      className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
