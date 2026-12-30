/**
 * Subtle monochrome indicator explaining why a record matched when it wasn't
 * a direct current-name hit (previous name, CIN match, or spelling match).
 */
export function MatchBadge({ matchField, matchType }) {
  if (!matchField) return null;

  let label = null;
  if (matchField === 'old_name') {
    label = 'Matched former name';
  } else if (matchField === 'company_number') {
    label = matchType === 'fuzzy' ? 'Close CIN match' : 'Matched CIN';
  } else if (matchType === 'fuzzy') {
    label = 'Similar spelling';
  }

  if (!label) return null;

  return (
    <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600">
      {label}
    </span>
  );
}
