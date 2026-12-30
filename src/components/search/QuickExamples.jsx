/**
 * Quiet inline example hint keeping focus on the search input.
 */
export function QuickExamples({ onSelect }) {
  const linkClass =
    'font-medium text-slate-700 underline decoration-slate-300 underline-offset-[3px] transition-colors hover:text-accent-700 hover:decoration-accent-700/60';

  return (
    <p className="text-xs text-slate-500">
      Try{' '}
      <button type="button" onClick={() => onSelect('Manthan Logistics')} className={linkClass}>
        Manthan Logistics
      </button>
      ,{' '}
      <button
        type="button"
        onClick={() => onSelect('Everline Foods Pvt Ltd')}
        className={linkClass}
      >
        Everline Foods
      </button>
      , or{' '}
      <button
        type="button"
        onClick={() => onSelect('U91543WB1991PTC100411')}
        className={`${linkClass} font-mono text-[11px]`}
      >
        U91543WB1991PTC100411
      </button>
    </p>
  );
}
