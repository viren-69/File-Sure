/**
 * Custom hook bridging company data, search/filter state, sorting, and pagination
 * so UI components stay stateless and focused on presentation.
 */
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { getCompanies, getFilterOptions } from '../data/companyRepository.js';
import { searchCompanies } from '../lib/search.js';
import { DEFAULT_PAGE_SIZE } from '../constants/company.js';

export function useCompanySearch() {
  const [query, setQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [sortBy, setSortBy] = useState('relevance');
  const [visibleCount, setVisibleCount] = useState(DEFAULT_PAGE_SIZE);
  const deferredQuery = useDeferredValue(query);
  const isSearching = query !== deferredQuery;

  const companies = useMemo(() => getCompanies(), []);
  const baseFilterOptions = useMemo(() => getFilterOptions(), []);

  const searchOutput = useMemo(
    () =>
      searchCompanies(
        companies,
        deferredQuery,
        { state: selectedState, status: selectedStatus },
        sortBy
      ),
    [companies, deferredQuery, selectedState, selectedStatus, sortBy]
  );

  const filterOptions = useMemo(
    () => ({
      states: baseFilterOptions.states.map(({ value }) => ({
        value,
        count: searchOutput.facets.states[value] ?? 0,
      })),
      statuses: baseFilterOptions.statuses.map(({ value }) => ({
        value,
        count: searchOutput.facets.statuses[value] ?? 0,
      })),
    }),
    [baseFilterOptions, searchOutput.facets]
  );

  // Reset pagination whenever the query, filters, or sort order changes
  useEffect(() => {
    setVisibleCount(DEFAULT_PAGE_SIZE);
  }, [deferredQuery, selectedState, selectedStatus, sortBy]);

  const visibleResults = useMemo(
    () => searchOutput.results.slice(0, visibleCount),
    [searchOutput.results, visibleCount]
  );

  const remainingCount = Math.max(0, searchOutput.results.length - visibleResults.length);

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => prev + DEFAULT_PAGE_SIZE);
  }, []);

  const clearFilters = useCallback(() => {
    setSelectedState('');
    setSelectedStatus('');
  }, []);

  const resetAll = useCallback(() => {
    setQuery('');
    setSelectedState('');
    setSelectedStatus('');
    setSortBy('relevance');
  }, []);

  return {
    query,
    setQuery,
    selectedState,
    setSelectedState,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    filterOptions,
    results: visibleResults,
    totalMatchedCount: searchOutput.results.length,
    totalCount: companies.length,
    hiddenByFilters: searchOutput.hiddenByFilters,
    duplicateNameGroups: searchOutput.duplicateNameGroups,
    suggestion: searchOutput.suggestion,
    hasQuery: searchOutput.hasQuery,
    isTruncated: searchOutput.isTruncated,
    emptyReason: searchOutput.emptyReason,
    isSearching,
    remainingCount,
    loadMore,
    clearFilters,
    resetAll,
  };
}
