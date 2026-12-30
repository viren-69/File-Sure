/**
 * Shared company constants: restrained legal status styles, sort options,
 * quick example queries, and pagination defaults.
 */

export const COMPANY_STATUS_STYLES = {
  Active: {
    label: 'Active',
    dotClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-50/80 text-emerald-900 ring-emerald-700/15',
  },
  Amalgamated: {
    label: 'Amalgamated',
    dotClass: 'bg-sky-600',
    badgeClass: 'bg-sky-50/80 text-sky-900 ring-sky-700/15',
  },
  'Strike Off': {
    label: 'Strike Off',
    dotClass: 'bg-rose-600',
    badgeClass: 'bg-rose-50/80 text-rose-900 ring-rose-700/15',
  },
  'Under Liquidation': {
    label: 'Under Liquidation',
    dotClass: 'bg-amber-600',
    badgeClass: 'bg-amber-50/80 text-amber-900 ring-amber-700/20',
  },
};

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'newest', label: 'Newest incorporated' },
  { value: 'oldest', label: 'Oldest incorporated' },
  { value: 'capital_desc', label: 'Highest paid-up capital' },
];

export const DEFAULT_PAGE_SIZE = 20;
