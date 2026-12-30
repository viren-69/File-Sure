/**
 * Root page component.
 * Clean masthead search band anchored on pure white above the neutral
 * directory canvas so company search commands primary focus.
 */
import { Header } from './components/layout/Header.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { Container } from './components/layout/Container.jsx';
import { SearchBar } from './components/search/SearchBar.jsx';
import { QuickExamples } from './components/search/QuickExamples.jsx';
import { FilterBar } from './components/search/FilterBar.jsx';
import { ActiveFilters } from './components/search/ActiveFilters.jsx';
import { CompanyList } from './components/companies/CompanyList.jsx';
import { useCompanySearch } from './hooks/useCompanySearch.js';

export default function App() {
  const {
    query,
    setQuery,
    selectedState,
    setSelectedState,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    filterOptions,
    results,
    totalMatchedCount,
    totalCount,
    hiddenByFilters,
    duplicateNameGroups,
    suggestion,
    hasQuery,
    isTruncated,
    emptyReason,
    isSearching,
    remainingCount,
    loadMore,
    clearFilters,
    resetAll,
  } = useCompanySearch();

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas">
      <Header totalCount={totalCount} onBrandClick={resetAll} />

      <main className="flex-1">
        {/* Crisp Masthead Search Band */}
        <section className="border-b border-slate-200 bg-white pb-6 pt-7 sm:pb-7 sm:pt-9">
          <Container className="space-y-5">
            <div className="max-w-2xl space-y-1.5">
              <h1 className="text-[26px] font-bold tracking-[-0.025em] text-navy-900 sm:text-[30px]">
                Company Search
              </h1>
              <p className="text-sm text-slate-600 sm:text-[15px]">
                Verify registered Indian companies by legal name, former name, or CIN.
              </p>
            </div>

            <div className="space-y-3">
              <SearchBar
                value={query}
                onChange={setQuery}
                onClear={() => setQuery('')}
                isSearching={isSearching}
              />

              {!hasQuery && <QuickExamples onSelect={setQuery} />}

              <div className="pt-1">
                <FilterBar
                  states={filterOptions.states}
                  statuses={filterOptions.statuses}
                  selectedState={selectedState}
                  onStateChange={setSelectedState}
                  selectedStatus={selectedStatus}
                  onStatusChange={setSelectedStatus}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                />
              </div>

              <ActiveFilters
                selectedState={selectedState}
                selectedStatus={selectedStatus}
                onClearState={() => setSelectedState('')}
                onClearStatus={() => setSelectedStatus('')}
                onClearAll={clearFilters}
              />
            </div>
          </Container>
        </section>

        {/* Directory Results Canvas */}
        <section className="pt-6 sm:pt-7">
          <Container>
            <CompanyList
              results={results}
              totalMatchedCount={totalMatchedCount}
              totalCount={totalCount}
              hasQuery={hasQuery}
              isTruncated={isTruncated}
              emptyReason={emptyReason}
              isSearching={isSearching}
              query={query}
              selectedState={selectedState}
              selectedStatus={selectedStatus}
              hiddenByFilters={hiddenByFilters}
              duplicateNameGroups={duplicateNameGroups}
              suggestion={suggestion}
              remainingCount={remainingCount}
              onLoadMore={loadMore}
              onClearFilters={clearFilters}
              onApplySuggestion={setQuery}
              onSelectExample={setQuery}
              onReset={resetAll}
            />
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
