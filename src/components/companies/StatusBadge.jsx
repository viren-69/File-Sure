/**
 * Restrained status badge with colored dot indicator for rapid legal status scanning.
 */
import { COMPANY_STATUS_STYLES } from '../../constants/company.js';

export function StatusBadge({ status }) {
  const style = COMPANY_STATUS_STYLES[status] || {
    label: status || 'Unknown',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${style.badgeClass}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`}
        aria-hidden="true"
      />
      {style.label}
    </span>
  );
}
