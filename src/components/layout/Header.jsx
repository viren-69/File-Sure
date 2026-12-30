/**
 * Minimal, authoritative navigation bar for FileSure Corporate Registry.
 */
import { Container } from './Container.jsx';

export function Header({ totalCount = 0, onBrandClick }) {
  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (onBrandClick) onBrandClick();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <Container className="flex h-14 items-center justify-between gap-4 sm:h-15">
        <button
          type="button"
          onClick={handleClick}
          className="group flex items-center gap-2.5 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900/20"
          aria-label="FileSure Corporate Registry — reset search and scroll to top"
        >
          {/* Minimal architectural ledger emblem */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="6" fill="#102437" />
            <path d="M8.5 8.5H19.5V11H11.2V13.2H17.5V15.6H11.2V19.5H8.5V8.5Z" fill="white" />
            <rect x="15.2" y="17.2" width="4.3" height="2.3" rx="0.5" fill="#93C5FD" />
          </svg>
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-bold tracking-[-0.02em] text-navy-900">
              FileSure
            </span>
            <span className="hidden border-l border-slate-200 pl-2 text-xs font-medium text-slate-500 sm:inline">
              Corporate Registry
            </span>
          </div>
        </button>

        <p className="text-xs font-medium text-slate-500 tabular-nums">
          <span>{totalCount.toLocaleString('en-IN')} entities</span>
          <span className="hidden text-slate-300 sm:inline"> · </span>
          <span className="hidden sm:inline">Sample MCA Directory</span>
        </p>
      </Container>
    </header>
  );
}
