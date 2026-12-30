/**
 * Editorial company record card built for CAs, lawyers, and business owners.
 * Prioritizes the registered company name while arranging CIN, state,
 * incorporation date, paid-up capital, and former name cleanly for rapid disambiguation.
 */
import { memo, useEffect, useRef, useState } from 'react';
import { Check, Copy, History } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';
import { MatchBadge } from './MatchBadge.jsx';
import { HighlightText } from '../common/HighlightText.jsx';
import {
  formatCapitalExact,
  formatCapitalShort,
  formatCompanyAge,
  formatDate,
} from '../../lib/format.js';

export const CompanyCard = memo(function CompanyCard({
  company,
  matchField = null,
  matchType = null,
  highlightTerms = [],
  sharedNameCount = 1,
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCin = async () => {
    try {
      await navigator.clipboard.writeText(company.company_number);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const age = formatCompanyAge(company.incorporated);
  const nameHighlights = matchField === 'name' ? highlightTerms : [];
  const oldNameHighlights = matchField === 'old_name' ? highlightTerms : [];
  const cinHighlights = matchField === 'company_number' ? highlightTerms : [];
  const matchedOldName = matchField === 'old_name';
  const hasSharedName = sharedNameCount > 1;

  return (
    <article className="rounded-lg border border-slate-200/90 bg-white px-4 py-4 transition-colors duration-150 hover:border-slate-300 sm:px-5 sm:py-4.5">
      {/* Identity Row: Registered Company Name (Primary Focus) + Status */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ink-950 sm:text-[17px]">
              <HighlightText
                text={company.name}
                terms={nameHighlights}
                variant="name"
              />
            </h3>
            <MatchBadge matchField={matchField} matchType={matchType} />
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>{company.entityType}</span>
            {hasSharedName && (
              <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                Shared name · {sharedNameCount} records
              </span>
            )}
          </div>

          {company.old_name && (
            <p
              className={`mt-1 inline-flex max-w-full flex-wrap items-center gap-1.5 rounded px-2 py-0.5 text-xs ${
                matchedOldName
                  ? 'border border-slate-200 bg-slate-50 text-ink-950'
                  : 'text-slate-600'
              }`}
            >
              <History
                className="h-3.5 w-3.5 shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <span className="text-slate-500">Formerly</span>
              <span className="font-medium text-slate-800">
                <HighlightText
                  text={company.old_name}
                  terms={oldNameHighlights}
                  variant="oldName"
                />
              </span>
            </p>
          )}
        </div>

        <div className="self-start pt-0.5">
          <StatusBadge status={company.status} />
        </div>
      </div>

      {/* Registry Details Strip */}
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-slate-100 pt-3 lg:grid-cols-12 lg:items-start">
        {/* CIN (Primary Unique Identifier) */}
        <div className="col-span-2 lg:col-span-4">
          <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
            CIN (Company Number)
          </dt>
          <dd className="mt-1 flex items-center gap-1.5">
            <span className="break-all rounded border border-slate-200 bg-slate-50/80 px-2 py-0.5 font-mono text-[12px] font-medium text-slate-900 tabular-nums">
              <HighlightText
                text={company.company_number}
                terms={cinHighlights}
                variant="cin"
              />
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.company_number}`}
              title={copied ? 'Copied' : 'Copy CIN'}
              className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded px-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-900/20"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-800">Copied</span>
                </>
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <span className="sr-only" aria-live="polite">
              {copied ? `CIN ${company.company_number} copied to clipboard` : ''}
            </span>
          </dd>
        </div>

        {/* State / Jurisdiction */}
        <div className="lg:col-span-3">
          <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
            State
          </dt>
          <dd className="mt-1 truncate text-[13px] font-medium text-slate-900">
            {company.state}
          </dd>
        </div>

        {/* Incorporation Date */}
        <div className="lg:col-span-3">
          <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
            Incorporated
          </dt>
          <dd className="mt-1 whitespace-nowrap text-[13px] font-medium text-slate-900 tabular-nums">
            {formatDate(company.incorporated)}
          </dd>
          {age && (
            <dd className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {age} old
            </dd>
          )}
        </div>

        {/* Paid-up Capital — balanced row on mobile, right-aligned on desktop flush with StatusBadge */}
        <div className="col-span-2 flex items-baseline justify-between border-t border-slate-100/80 pt-2.5 lg:col-span-2 lg:block lg:border-0 lg:pt-0 lg:text-right">
          <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
            Paid-up Capital
          </dt>
          <dd className="text-right lg:mt-1">
            <span className="block text-[13px] font-semibold text-navy-900 tabular-nums">
              {formatCapitalShort(company.paid_up_capital_inr)}
            </span>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              {formatCapitalExact(company.paid_up_capital_inr)}
            </span>
          </dd>
        </div>
      </dl>
    </article>
  );
});
