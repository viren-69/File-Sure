/**
 * Safe text highlighter rendering subtle <mark> highlights around matched
 * query terms without using dangerouslySetInnerHTML.
 */
import { getHighlightSegments } from '../../lib/format.js';

const VARIANT_CLASSES = {
  name: 'rounded-[2px] bg-amber-100/90 px-[1px] text-ink-950',
  oldName: 'rounded-[2px] bg-amber-100/90 px-[1px] text-ink-950',
  cin: 'rounded-[2px] bg-blue-100/90 px-[1px] text-ink-950',
};

export function HighlightText({ text, terms = [], variant = 'name' }) {
  if (!text) return null;
  const segments = getHighlightSegments(text, terms);
  const markClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.name;

  return segments.map((segment, index) =>
    segment.highlight ? (
      <mark key={`${segment.text}-${index}`} className={markClass}>
        {segment.text}
      </mark>
    ) : (
      <span key={`${segment.text}-${index}`}>{segment.text}</span>
    )
  );
}
