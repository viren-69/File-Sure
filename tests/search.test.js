import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  normalizeText,
  tokenize,
  extractCoreTokens,
  compactText,
  normalizeCin,
} from '../src/lib/normalize.js';
import { damerauLevenshtein, getMaxEditDistance } from '../src/lib/fuzzy.js';
import { searchCompanies, MAX_QUERY_LENGTH } from '../src/lib/search.js';
import {
  formatCapitalShort,
  formatCapitalExact,
  formatDate,
  getHighlightSegments,
  truncateDisplayText,
} from '../src/lib/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const csvPath = path.resolve(__dirname, '../src/data/companies.csv');

function loadCompaniesForTest() {
  const csv = fs.readFileSync(csvPath, 'utf8');
  const lines = csv.trim().split(/\r?\n/);
  const headers = lines[0].split(',').map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(',');
    const raw = {};
    headers.forEach((h, i) => {
      raw[h] = (values[i] ?? '').trim();
    });
    const nameNormalized = normalizeText(raw.name);
    const nameTokens = tokenize(nameNormalized);
    const nameCoreTokens = extractCoreTokens(nameTokens);
    const oldNorm = normalizeText(raw.old_name);
    const oldTokens = tokenize(oldNorm);
    const oldCoreTokens = extractCoreTokens(oldTokens);

    return {
      ...raw,
      paid_up_capital_inr: Number(raw.paid_up_capital_inr),
      entityType: raw.company_number.includes('PTC') ? 'Private Limited' : 'Public Limited',
      searchIndex: {
        cinCompact: normalizeCin(raw.company_number),
        nameNormalized,
        nameTokens,
        nameCore: nameCoreTokens.join(' '),
        nameCoreTokens,
        nameCompact: compactText(raw.name),
        nameCoreCompact: nameCoreTokens.join(''),
        oldNameNormalized: oldNorm,
        oldNameTokens: oldTokens,
        oldNameCore: oldCoreTokens.join(' '),
        oldNameCoreTokens: oldCoreTokens,
        oldNameCompact: compactText(raw.old_name),
        oldNameCoreCompact: oldCoreTokens.join(''),
      },
    };
  });
}

const companies = loadCompaniesForTest();
const brands = Array.from(new Set(companies.map((c) => c.name.split(' ')[0])));
const sectors = Array.from(new Set(companies.map((c) => c.name.split(' ')[1])));
const states = Array.from(new Set(companies.map((c) => c.state)));
const statuses = Array.from(new Set(companies.map((c) => c.status)));

describe('Dataset integrity', () => {
  it('loads all 600 unique companies from CSV', () => {
    assert.equal(companies.length, 600);
    assert.equal(new Set(companies.map((c) => c.company_number)).size, 600);
    assert.equal(companies.filter((c) => c.old_name).length, 90);
  });
});

describe('Normalization & fuzzy helpers', () => {
  it('canonicalizes abbreviations, case, punctuation, and extra spaces', () => {
    assert.equal(normalizeText('  Girnar  Infra (India)  Pvt.  Ltd. '), 'girnar infra india private limited');
    assert.equal(normalizeText('Kaveriya  Pvt  Limted'), 'kaveriya private limited');
    assert.equal(normalizeText('!@#$%^&*()'), '');
    assert.equal(compactText('Blue Peak   Infra'), 'bluepeakinfra');
    assert.equal(normalizeCin(' u 91543-wb 1991 ptc 100411 '), 'U91543WB1991PTC100411');
  });

  it('computes Damerau-Levenshtein distances including adjacent transpositions', () => {
    assert.equal(damerauLevenshtein('zephyrus', 'zeprhyus', 2), 2);
    assert.equal(damerauLevenshtein('kaveriya', 'kaveirya', 2), 1);
    assert.equal(damerauLevenshtein('vasundhra', 'vasundhara', 2), 1);
    assert.equal(damerauLevenshtein('foods', 'fods', 2), 1);
    assert.equal(damerauLevenshtein('aarohan', 'manthan', 2), 3);
    assert.equal(getMaxEditDistance(2), 0);
    assert.equal(getMaxEditDistance(4), 1);
    assert.equal(getMaxEditDistance(8), 2);
  });
});

describe('Exact company name search', () => {
  it('finds every single one of the 600 companies in the exact top tier (score 980)', () => {
    const failures = [];
    for (const company of companies) {
      const res = searchCompanies(companies, company.name);
      const top = res.results[0];
      const selfHit = res.results.find((r) => r.company.company_number === company.company_number);
      if (!selfHit || selfHit.score !== 980 || !top || top.score !== 980) {
        failures.push({ cin: company.company_number, name: company.name, selfScore: selfHit?.score, topScore: top?.score });
      }
    }
    assert.deepEqual(failures, []);
  });

  it('handles (India) parentheses vs plain India identically', () => {
    const resParens = searchCompanies(companies, 'Girnar Infra (India) Limited');
    const resPlain = searchCompanies(companies, 'Girnar Infra India Limited');
    assert.equal(resParens.results[0].company.name, 'Girnar Infra (India) Limited');
    assert.equal(resPlain.results[0].company.name, 'Girnar Infra (India) Limited');
    assert.equal(resParens.results[0].score, 980);
    assert.equal(resPlain.results[0].score, 980);
  });
});

describe('Partial & spacing-insensitive search', () => {
  it('matches prefixes, interior substrings, reordered tokens, and missing/extra spaces', () => {
    const cases = [
      { q: 'sahy', expectedBrand: 'Sahyadriya' },
      { q: 'peak', expectedBrand: 'Bluepeak' },
      { q: 'blue peak', expectedBrand: 'Bluepeak' },
      { q: 'blue   peak', expectedBrand: 'Bluepeak' },
      { q: 'kaveriyatrading', expectedName: 'Kaveriya Trading Private Limited' },
      { q: 'logistics manthan', expectedName: 'Manthan Logistics Private Limited' },
      { q: 'sahy health', expectedBrand: 'Sahyadriya' },
      { q: 'software', expectedWord: 'Software' },
    ];

    for (const tc of cases) {
      const res = searchCompanies(companies, tc.q);
      assert.ok(res.results.length > 0, `Expected matches for "${tc.q}"`);
      if (tc.expectedBrand) {
        assert.ok(
          res.results[0].company.name.startsWith(tc.expectedBrand),
          `Expected "${tc.expectedBrand}" first for "${tc.q}", got "${res.results[0].company.name}"`
        );
      }
      if (tc.expectedName) {
        assert.equal(res.results[0].company.name, tc.expectedName, `Query "${tc.q}"`);
      }
      if (tc.expectedWord) {
        assert.ok(res.results.every((r) => r.company.name.includes(tc.expectedWord) || r.company.old_name.includes(tc.expectedWord)));
      }
    }
  });
});

describe('Misspelled company name search', () => {
  it('finds every brand word with a 1-letter deletion in the middle', () => {
    const misses = [];
    for (const brand of brands) {
      const mid = Math.floor(brand.length / 2);
      const typo = brand.slice(0, mid) + brand.slice(mid + 1);
      const res = searchCompanies(companies, typo);
      const topBrand = res.results[0]?.company.name.split(' ')[0];
      if (res.results.length === 0 || topBrand !== brand) {
        misses.push({ brand, typo, count: res.results.length, top: res.results[0]?.company.name });
      }
    }
    assert.deepEqual(misses, []);
  });

  it('finds every sector word with a 1-letter deletion', () => {
    const misses = [];
    for (const sector of sectors) {
      if (sector.length <= 4) {
        // e.g. "Agro" -> "Aro", "Food" -> "Fod"
        const typo = sector.slice(0, 1) + sector.slice(2);
        const res = searchCompanies(companies, typo);
        const hit = res.results.some((r) => r.company.name.includes(sector));
        if (!hit) misses.push({ sector, typo, count: res.results.length });
        continue;
      }
      const mid = Math.floor(sector.length / 2);
      const typo = sector.slice(0, mid) + sector.slice(mid + 1);
      const res = searchCompanies(companies, typo);
      const hit = res.results[0]?.company.name.includes(sector);
      if (!hit) misses.push({ sector, typo, count: res.results.length, top: res.results[0]?.company.name });
    }
    assert.deepEqual(misses, []);
  });

  it('handles adjacent letter transpositions, suffix typos, and joined+typo queries', () => {
    const cases = [
      ['Zeprhyus', 'Zephyrus'],
      ['Kaveirya', 'Kaveriya'],
      ['Vasundhara', 'Vasundhra'],
      ['everlinefods', 'Everline'],
      ['manthanlogstics', 'Manthan Logistics'],
      ['kaveriya pvt limted', 'Kaveriya'],
      ['bluepeakchemcals', 'Bluepeak Chemicals'],
    ];

    for (const [q, expected] of cases) {
      const res = searchCompanies(companies, q);
      assert.ok(res.results.length > 0, `Expected match for "${q}"`);
      const top = res.results[0].company;
      assert.ok(
        top.name.includes(expected) || top.old_name.includes(expected),
        `Expected "${expected}" on top for "${q}", got name="${top.name}" old="${top.old_name}"`
      );
    }
  });
});

describe('Old company name search', () => {
  it('finds all 90 renamed companies when searching their exact old_name', () => {
    const failures = [];
    for (const company of companies.filter((c) => c.old_name)) {
      const res = searchCompanies(companies, company.old_name);
      const found = res.results.find((r) => r.company.company_number === company.company_number);
      if (!found) {
        failures.push({ cin: company.company_number, name: company.name, old_name: company.old_name });
      }
    }
    assert.deepEqual(failures, []);
  });

  it('bridges Pvt Ltd and Private Limited on old_name queries', () => {
    const res = searchCompanies(companies, 'Everline Foods Private Limited');
    assert.equal(res.results.length, 1);
    assert.equal(res.results[0].company.company_number, 'U91543WB1991PTC100411');
    assert.equal(res.results[0].matchField, 'old_name');
  });

  it('ranks current-name exact matches strictly above old_name collisions', () => {
    const res = searchCompanies(companies, 'Udayan Healthcare Limited');
    assert.ok(res.results.length >= 4);
    const firstOldIdx = res.results.findIndex((r) => r.matchField === 'old_name');
    assert.ok(firstOldIdx > 0, 'Expected at least one current-name match before old_name matches');
    for (let i = 0; i < firstOldIdx; i += 1) {
      assert.equal(res.results[i].matchField, 'name');
      assert.ok(res.results[i].score > res.results[firstOldIdx].score);
    }
  });
});

describe('Company number (CIN) search', () => {
  it('returns the exact matching company at #1 with score 1000 for all 600 CINs', () => {
    const failures = [];
    for (const company of companies) {
      const res = searchCompanies(companies, company.company_number);
      if (
        res.results.length !== 1 ||
        res.results[0].company.company_number !== company.company_number ||
        res.results[0].score !== 1000
      ) {
        failures.push({ cin: company.company_number, count: res.results.length, score: res.results[0]?.score });
      }
    }
    assert.deepEqual(failures, []);
  });

  it('supports lowercase, spaced, prefix, middle, suffix, entity code, and 1-char typo CIN searches', () => {
    assert.equal(searchCompanies(companies, 'u91543wb1991ptc100411').results[0].company.company_number, 'U91543WB1991PTC100411');
    assert.equal(searchCompanies(companies, 'U 91543 WB 1991 PTC 100411').results[0].company.company_number, 'U91543WB1991PTC100411');
    assert.equal(searchCompanies(companies, 'U164').results[0].company.company_number, 'U16488TG1997PTC100685');
    assert.equal(searchCompanies(companies, 'U16').results[0].company.company_number.startsWith('U16'), true);
    assert.equal(searchCompanies(companies, '100411').results[0].company.company_number, 'U91543WB1991PTC100411');
    assert.ok(searchCompanies(companies, 'TG1997').results.every((r) => r.company.company_number.includes('TG1997')));
    assert.equal(searchCompanies(companies, 'PTC').results.length, companies.filter((c) => c.company_number.includes('PTC')).length);
    assert.equal(searchCompanies(companies, 'PLC').results.length, companies.filter((c) => c.company_number.includes('PLC')).length);
    assert.equal(searchCompanies(companies, '2023').results.length, companies.filter((c) => c.company_number.includes('2023')).length);
    assert.equal(searchCompanies(companies, 'U91543WB1991PTC100412').results[0].matchType, 'fuzzy');
  });

  it('classifies non-existent CINs as cin_not_found with zero results', () => {
    for (const fakeCin of ['U99999XX2025PTC999999', '999999999', 'L12345MH2020PLC999999']) {
      const res = searchCompanies(companies, fakeCin);
      assert.equal(res.results.length, 0);
      assert.equal(res.emptyReason, 'cin_not_found');
    }
  });
});

describe('Case insensitivity & similar-name ranking', () => {
  it('produces identical results across lowercase, uppercase, and mixed case', () => {
    const lower = searchCompanies(companies, 'chandika textiles private limited').results.map((r) => r.company.company_number);
    const upper = searchCompanies(companies, 'CHANDIKA TEXTILES PRIVATE LIMITED').results.map((r) => r.company.company_number);
    const mixed = searchCompanies(companies, 'ChAnDiKa TeXtIlEs PrIvAtE LiMiTeD').results.map((r) => r.company.company_number);
    assert.deepEqual(lower, upper);
    assert.deepEqual(lower, mixed);
  });

  it('ranks exact Private Limited > India Private Limited > Limited deterministically', () => {
    const res = searchCompanies(companies, 'Manthan Logistics Private Limited');
    assert.equal(res.results.length, 7);
    assert.equal(res.results[0].score, 980);
    assert.equal(res.results[0].company.status, 'Active');
    assert.equal(res.results[0].sharedNameCount, 5);
    assert.equal(res.results[5].company.name, 'Manthan Logistics India Private Limited');
    assert.equal(res.results[6].company.name, 'Manthan Logistics Limited');

    // Repeatable order
    const res2 = searchCompanies(companies, 'Manthan Logistics Private Limited');
    assert.deepEqual(
      res.results.map((r) => r.company.company_number),
      res2.results.map((r) => r.company.company_number)
    );
  });

  it('prioritizes Public Limited when searching "Girnar Infra Limited"', () => {
    const res = searchCompanies(companies, 'Girnar Infra Limited');
    assert.equal(res.results[0].company.name, 'Girnar Infra (India) Limited');
    assert.ok(res.results[0].score > res.results[1].score);
  });

  it('prioritizes India modifier when searching "Kaveriya Trading India"', () => {
    const res = searchCompanies(companies, 'Kaveriya Trading India');
    assert.equal(res.results[0].company.name, 'Kaveriya Trading India Private Limited');
    assert.ok(res.results[0].score > res.results[1].score);
  });

  it('handles 2-edit typos on long brand names', () => {
    for (const [typo, brand] of [
      ['Kaveiray', 'Kaveriya'],
      ['Vasundahra', 'Vasundhra'],
      ['Sahiyadrya', 'Sahyadriya'],
    ]) {
      const res = searchCompanies(companies, typo);
      assert.ok(res.results.length > 0, `Expected match for "${typo}"`);
      assert.ok(res.results[0].company.name.startsWith(brand));
    }
  });
});

describe('Empty, whitespace, very long, and invalid inputs', () => {
  it('returns all 600 companies for empty and spaces-only input', () => {
    for (const q of ['', '   ', '\t\n  ']) {
      const res = searchCompanies(companies, q);
      assert.equal(res.hasQuery, false);
      assert.equal(res.results.length, 600);
      assert.equal(res.emptyReason, null);
    }
  });

  it('caps and processes a 2,800-char query quickly without crashing', () => {
    const longQuery = 'Chandika '.repeat(200) + 'UnknownWord'.repeat(50);
    const start = performance.now();
    const res = searchCompanies(companies, longQuery);
    const elapsed = performance.now() - start;
    assert.equal(res.isTruncated, true);
    assert.ok(elapsed < 50, `Expected <50ms, took ${elapsed.toFixed(2)}ms`);
    assert.ok(MAX_QUERY_LENGTH === 120);
  });

  it('rejects random symbols, gibberish, and unrelated company names', () => {
    const sym = searchCompanies(companies, '!@#$%^&*()');
    assert.equal(sym.results.length, 0);
    assert.equal(sym.emptyReason, 'invalid_characters');

    for (const q of ['asdkjhgkjashdg', 'x7!z?q99#', 'microsoft', 'infosys', 'reliance', 'zomato']) {
      const res = searchCompanies(companies, q);
      assert.equal(res.results.length, 0, `Expected 0 results for "${q}"`);
      assert.equal(res.emptyReason, 'no_matches');
    }
  });
});

describe('State filter, status filter, and combined filtering', () => {
  it('filters accurately for every individual state', () => {
    for (const state of states) {
      const expectedCount = companies.filter((c) => c.state === state).length;
      const res = searchCompanies(companies, '', { state });
      assert.equal(res.results.length, expectedCount);
      assert.ok(res.results.every((r) => r.company.state === state));
    }
  });

  it('filters accurately for every individual status', () => {
    for (const status of statuses) {
      const expectedCount = companies.filter((c) => c.status === status).length;
      const res = searchCompanies(companies, '', { status });
      assert.equal(res.results.length, expectedCount);
      assert.ok(res.results.every((r) => r.company.status === status));
    }
  });

  it('applies query + state + status as a strict AND with accurate facets', () => {
    const res = searchCompanies(companies, 'Devgiri', { state: 'Maharashtra', status: 'Active' });
    assert.equal(res.results.length, 3);
    assert.ok(
      res.results.every(
        (r) =>
          (r.company.name.includes('Devgiri') || r.company.old_name.includes('Devgiri')) &&
          r.company.state === 'Maharashtra' &&
          r.company.status === 'Active'
      )
    );
    assert.equal(res.facets.statuses.Active, 3);
    assert.equal(res.facets.states.Maharashtra, 3);
    assert.ok(res.hiddenByFilters > 0);
  });

  it('reports filter_conflict when query matches exist outside active filters', () => {
    const res = searchCompanies(companies, 'Everline Foods', { state: 'Maharashtra', status: 'Strike Off' });
    assert.equal(res.results.length, 0);
    assert.equal(res.hiddenByFilters, 1);
    assert.equal(res.emptyReason, 'filter_conflict');
  });

  it('sorts correctly for name_asc, newest, oldest, and capital_desc', () => {
    const byName = searchCompanies(companies, '', {}, 'name_asc').results;
    assert.ok(byName[0].company.name <= byName[1].company.name);

    const newest = searchCompanies(companies, '', {}, 'newest').results;
    assert.ok(newest[0].company.incorporated >= newest[newest.length - 1].company.incorporated);

    const oldest = searchCompanies(companies, '', {}, 'oldest').results;
    assert.ok(oldest[0].company.incorporated <= oldest[oldest.length - 1].company.incorporated);

    const byCap = searchCompanies(companies, '', {}, 'capital_desc').results;
    assert.ok(byCap[0].company.paid_up_capital_inr >= byCap[byCap.length - 1].company.paid_up_capital_inr);
  });
});

describe('Formatting helpers', () => {
  it('formats Indian currency, dates, truncation, and highlights safely', () => {
    assert.equal(formatCapitalShort(42900000), '₹4.29 Cr');
    assert.equal(formatCapitalShort(4900000), '₹49.0 L');
    assert.equal(formatCapitalExact(42900000), '₹4,29,00,000');
    assert.equal(formatDate('2023-07-22'), '22 Jul 2023');
    assert.equal(truncateDisplayText('a'.repeat(80), 20), `${'a'.repeat(20)}…`);
    assert.deepEqual(getHighlightSegments('Bluepeak Infra', ['Bluepeak']), [
      { text: 'Bluepeak', highlight: true },
      { text: ' Infra', highlight: false },
    ]);
  });
});
