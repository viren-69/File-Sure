/**
 * Company data repository.
 * Parses src/data/companies.csv once, derives metadata from CIN, and builds
 * pre-indexed search fields so runtime search across 600 rows is instantaneous.
 */
import rawCsv from './companies.csv?raw';
import {
  normalizeText,
  tokenize,
  extractCoreTokens,
  compactText,
  normalizeCin,
} from '../lib/normalize.js';

/**
 * Lightweight RFC-4180-compatible CSV parser (supports quoted fields and CRLF/LF).
 */
function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const char = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && next === '\n') {
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());

  return rows.slice(1).map((values) => {
    const record = {};
    headers.forEach((header, idx) => {
      record[header] = (values[idx] ?? '').trim();
    });
    return record;
  });
}

function buildSearchIndex(company) {
  const nameNormalized = normalizeText(company.name);
  const nameTokens = tokenize(nameNormalized);
  const nameCoreTokens = extractCoreTokens(nameTokens);
  const nameCore = nameCoreTokens.join(' ');

  const oldNameNormalized = normalizeText(company.old_name);
  const oldNameTokens = tokenize(oldNameNormalized);
  const oldNameCoreTokens = extractCoreTokens(oldNameTokens);
  const oldNameCore = oldNameCoreTokens.join(' ');

  return {
    cinCompact: normalizeCin(company.company_number),
    nameNormalized,
    nameTokens,
    nameCore,
    nameCoreTokens,
    nameCompact: compactText(company.name),
    nameCoreCompact: nameCoreTokens.join(''),
    oldNameNormalized,
    oldNameTokens,
    oldNameCore,
    oldNameCoreTokens,
    oldNameCompact: compactText(company.old_name),
    oldNameCoreCompact: oldNameCoreTokens.join(''),
  };
}

function enrichCompany(raw) {
  const cin = raw.company_number || '';
  const isPrivate = cin.includes('PTC') || raw.name.includes('Private Limited');
  const paidUpCapital = Number(raw.paid_up_capital_inr) || 0;
  const incorporatedYear = Number((raw.incorporated || '').slice(0, 4)) || null;

  return {
    ...raw,
    paid_up_capital_inr: paidUpCapital,
    entityType: isPrivate ? 'Private Limited' : 'Public Limited',
    entityShort: isPrivate ? 'Pvt' : 'Public',
    incorporatedYear,
    searchIndex: buildSearchIndex(raw),
  };
}

let cachedCompanies = null;
let cachedFilterOptions = null;

/**
 * Returns all pre-indexed company records (parsed once and cached).
 */
export function getCompanies() {
  if (!cachedCompanies) {
    cachedCompanies = parseCsvRows(rawCsv).map(enrichCompany);
  }
  return cachedCompanies;
}

/**
 * Returns unique states and statuses with their dataset counts for filter controls.
 */
export function getFilterOptions() {
  if (cachedFilterOptions) return cachedFilterOptions;

  const companies = getCompanies();
  const stateCounts = new Map();
  const statusCounts = new Map();

  for (const company of companies) {
    stateCounts.set(company.state, (stateCounts.get(company.state) || 0) + 1);
    statusCounts.set(company.status, (statusCounts.get(company.status) || 0) + 1);
  }

  const states = Array.from(stateCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([value, count]) => ({ value, count }));

  const statusOrder = ['Active', 'Amalgamated', 'Under Liquidation', 'Strike Off'];
  const statuses = Array.from(statusCounts.entries())
    .sort((a, b) => {
      const idxA = statusOrder.indexOf(a[0]);
      const idxB = statusOrder.indexOf(b[0]);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    })
    .map(([value, count]) => ({ value, count }));

  cachedFilterOptions = { states, statuses };
  return cachedFilterOptions;
}
