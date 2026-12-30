/**
 * Pure search & ranking engine (zero React dependencies).
 *
 * Implements tiered matching tailored to this dataset:
 *  1. Structured CIN / company number matching (exact -> prefix -> substring -> optional 1-char typo)
 *  2. Current company name matching (exact -> core ignoring India/suffix -> compact/space-insensitive -> token/prefix/fuzzy)
 *  3. Previous company name (old_name) matching (ranked slightly below equivalent current-name matches)
 *
 * Filters are intentionally applied AFTER scoring so empty states can tell users
 * when matching companies exist outside their active State or Status filters.
 */
import {
  normalizeText,
  tokenize,
  extractCoreTokens,
  compactText,
  normalizeCin,
} from './normalize.js';
import { damerauLevenshtein, getMaxEditDistance } from './fuzzy.js';

const STATUS_PRIORITY = {
  Active: 0,
  Amalgamated: 1,
  'Under Liquidation': 2,
  'Strike Off': 3,
};

const CIN_LIKE_PATTERN =
  /^[UL][0-9][0-9A-Z]+$|^[0-9]{4,}$|^[A-Z]{2}[0-9]{3,}$|\b(PTC|PLC)\b/;
export const MAX_QUERY_LENGTH = 120;
const MAX_QUERY_TOKENS = 12;
const VOCAB_CACHE = new WeakMap();

/**
 * Evaluates a single query token against an array of target tokens.
 * Returns { score: 0..1, type: 'exact'|'prefix'|'fuzzy', matchedToken }.
 */
function matchTokenAgainstList(queryToken, targetTokens) {
  let best = { score: 0, type: null, matchedToken: null };

  for (const target of targetTokens) {
    if (queryToken === target) {
      return { score: 1, type: 'exact', matchedToken: target };
    }

    if (target.startsWith(queryToken) && queryToken.length >= 2) {
      const prefixScore = 0.85 + Math.min(0.1, (queryToken.length / target.length) * 0.1);
      if (prefixScore > best.score) {
        best = { score: prefixScore, type: 'prefix', matchedToken: target };
      }
      continue;
    }

    // Substring match for longer partials (e.g. "peak" inside "bluepeak", "line" inside "everline")
    if (queryToken.length >= 3 && target.includes(queryToken)) {
      const subScore = 0.72 + Math.min(0.08, (queryToken.length / target.length) * 0.08);
      if (subScore > best.score) {
        best = { score: subScore, type: 'prefix', matchedToken: target };
      }
      continue;
    }

    // Fuzzy Damerau-Levenshtein match for spelling mistakes & transpositions
    const maxDist = getMaxEditDistance(queryToken.length);
    if (maxDist > 0 && Math.abs(queryToken.length - target.length) <= maxDist) {
      const dist = damerauLevenshtein(queryToken, target, maxDist);
      if (dist <= maxDist) {
        const fuzzyScore = dist === 1 ? 0.68 : 0.52;
        if (fuzzyScore > best.score) {
          best = { score: fuzzyScore, type: 'fuzzy', matchedToken: target };
        }
      }
    }
  }

  return best;
}

/**
 * Matches a query against one name field (either current `name` or `old_name`).
 * Returns null if no meaningful match, otherwise { score, matchType, highlightTerms }.
 */
function scoreNameField(queryInfo, normalized, core, compact, coreCompact, coreTokens, allTokens) {
  if (!normalized) return null;

  const {
    normalized: qNorm,
    compact: qCompact,
    core: qCore,
    coreTokens: qCoreTokens,
    allTokens: qAllTokens,
    isBoilerplateOnly,
  } = queryInfo;

  // 1. Exact full normalized match (bridges "Pvt Ltd" <-> "Private Limited", case, parens)
  if (qNorm && normalized === qNorm) {
    const expandedTerms = new Set(qAllTokens);
    if (expandedTerms.has('private')) expandedTerms.add('pvt');
    if (expandedTerms.has('limited')) expandedTerms.add('ltd');
    return {
      score: 980,
      matchType: 'exact',
      highlightTerms: Array.from(expandedTerms),
    };
  }

  // 2. Exact core match (ignores "India" / "(India)" and legal suffix variations)
  if (!isBoilerplateOnly && qCore && core && core === qCore) {
    // Small tie-breaker bonus when the user's suffix/modifier (e.g. "Limited" vs "Private Limited") matches
    let modifierBonus = 0;
    if (qAllTokens.length > qCoreTokens.length) {
      const queryMods = qAllTokens.filter((t) => !qCoreTokens.includes(t));
      const hits = queryMods.filter((m) => allTokens.includes(m)).length;
      const hasPrivateMismatch =
        (allTokens.includes('private') && !queryMods.includes('private')) ||
        (!allTokens.includes('private') && queryMods.includes('private'));
      modifierBonus = Math.round((hits / queryMods.length) * 16) - (hasPrivateMismatch ? 10 : 0);
    }
    return {
      score: 915 + modifierBonus,
      matchType: 'exact',
      highlightTerms: qCoreTokens,
    };
  }

  // 3. Exact space-insensitive match ("blue peak" <-> "bluepeak", "kaveriyatrading" <-> "kaveriya trading")
  if (qCompact.length >= 4 && (compact === qCompact || (!isBoilerplateOnly && coreCompact === qCompact))) {
    const matchingTokens = coreTokens.filter(
      (tok) => qCompact.includes(tok) || tok.includes(qCompact)
    );
    return {
      score: 885,
      matchType: 'partial',
      highlightTerms: Array.from(
        new Set([...(qCoreTokens.length > 0 ? qCoreTokens : qAllTokens), ...matchingTokens])
      ),
    };
  }

  // 4. Direct substring match on normalized or compact text
  if (qNorm.length >= 3 && (normalized.startsWith(qNorm) || core.startsWith(qNorm))) {
    return {
      score: 855,
      matchType: 'partial',
      highlightTerms: qCoreTokens.length > 0 ? qCoreTokens : qAllTokens,
    };
  }

  if (qNorm.length >= 3 && normalized.includes(qNorm)) {
    return {
      score: 810,
      matchType: 'partial',
      highlightTerms: qCoreTokens.length > 0 ? qCoreTokens : qAllTokens,
    };
  }

  if (qCompact.length >= 4 && (compact.includes(qCompact) || coreCompact.includes(qCompact))) {
    // Highlight both original tokens and compact token (e.g. "blue peak" -> "Bluepeak")
    const matchingTokens = coreTokens.filter(
      (tok) => qCompact.includes(tok) || tok.includes(qCompact)
    );
    return {
      score: 800,
      matchType: 'partial',
      highlightTerms: Array.from(
        new Set([...(qCoreTokens.length > 0 ? qCoreTokens : qAllTokens), ...matchingTokens, qCompact])
      ),
    };
  }

  // 5. Token-by-token matching (handles partial multi-word queries, reordered words, and typos)
  const queryTokensToScore = isBoilerplateOnly ? qAllTokens : qCoreTokens;
  const targetTokensToScore = isBoilerplateOnly ? allTokens : coreTokens;

  if (queryTokensToScore.length === 0 || targetTokensToScore.length === 0) {
    return null;
  }

  let totalScore = 0;
  let matchedCount = 0;
  let hasFuzzy = false;
  let hasPrefix = false;
  const highlightTerms = [];

  for (let i = 0; i < queryTokensToScore.length; i += 1) {
    const qToken = queryTokensToScore[i];
    const match = matchTokenAgainstList(qToken, targetTokensToScore);

    // Check joined adjacent query tokens (e.g. "blue" + "peak" matching "bluepeak")
    if (match.score < 0.85 && i < queryTokensToScore.length - 1) {
      const joined = qToken + queryTokensToScore[i + 1];
      const joinedMatch = matchTokenAgainstList(joined, targetTokensToScore);
      if (joinedMatch.score >= 0.8) {
        totalScore += joinedMatch.score * 2;
        matchedCount += 2;
        if (joinedMatch.type === 'fuzzy') hasFuzzy = true;
        if (joinedMatch.type === 'prefix') hasPrefix = true;
        highlightTerms.push(joinedMatch.matchedToken);
        i += 1;
        continue;
      }
    }

    if (match.score > 0) {
      totalScore += match.score;
      matchedCount += 1;
      if (match.type === 'fuzzy') hasFuzzy = true;
      if (match.type === 'prefix') hasPrefix = true;
      highlightTerms.push(match.matchedToken);
    } else {
      // Allow typo fallback across concatenated adjacent target tokens
      // (e.g. "everlinefods" <-> "everline" + "foods", "kaveriyatradng" <-> "kaveriya" + "trading")
      let joinedMatched = false;
      if (qToken.length >= 7 && targetTokensToScore.length >= 2) {
        const pairCandidates = [];
        for (let t = 0; t < targetTokensToScore.length - 1; t += 1) {
          pairCandidates.push({
            joined: targetTokensToScore[t] + targetTokensToScore[t + 1],
            parts: [targetTokensToScore[t], targetTokensToScore[t + 1]],
          });
        }

        let bestPair = null;
        let bestDist = 3;
        for (const candidate of pairCandidates) {
          const dist = damerauLevenshtein(qToken, candidate.joined, 2);
          if (dist <= 2 && dist < bestDist) {
            bestDist = dist;
            bestPair = candidate;
          }
        }

        if (bestPair) {
          totalScore += bestDist === 1 ? 0.72 : 0.56;
          matchedCount += 1;
          hasFuzzy = true;
          highlightTerms.push(...bestPair.parts);
          joinedMatched = true;
        }
      }

      if (!joinedMatched && qToken.length >= 5 && coreCompact.includes(qToken)) {
        totalScore += 0.72;
        matchedCount += 1;
        hasPrefix = true;
        highlightTerms.push(qToken);
      }
    }
  }

  const coverage = matchedCount / queryTokensToScore.length;
  const avgScore = totalScore / queryTokensToScore.length;

  // Require full token coverage for 1-2 word queries; >= 66% for longer queries
  const minCoverage = queryTokensToScore.length <= 2 ? 1 : 0.66;
  if (coverage < minCoverage || avgScore < 0.5) {
    return null;
  }

  // Slight bonus for matching the primary/leading brand word cleanly
  const firstTokenBoost =
    targetTokensToScore[0] &&
    (targetTokensToScore[0] === queryTokensToScore[0] ||
      targetTokensToScore[0].startsWith(queryTokensToScore[0]))
      ? 24
      : 0;

  // Light bonus if non-boilerplate query also matches entity type/India modifier
  let modifierBonus = 0;
  if (!isBoilerplateOnly && qAllTokens.length > qCoreTokens.length) {
    const queryMods = qAllTokens.filter((t) => !qCoreTokens.includes(t));
    const hits = queryMods.filter((m) => allTokens.includes(m)).length;
    modifierBonus = (hits / queryMods.length) * 18;
  }

  const matchType = hasFuzzy ? 'fuzzy' : hasPrefix ? 'partial' : 'exact';
  const baseScore = matchType === 'exact' ? 760 : matchType === 'partial' ? 680 : 540;

  return {
    score: Math.round(baseScore + avgScore * 80 + firstTokenBoost + modifierBonus),
    matchType,
    highlightTerms: Array.from(new Set(highlightTerms)),
  };
}

/**
 * Matches a query against the structured 21-char CIN company number.
 */
function scoreCin(queryCin, targetCin) {
  if (!queryCin || queryCin.length < 3) return null;

  if (targetCin === queryCin) {
    return { score: 1000, matchType: 'exact', highlightTerms: [targetCin] };
  }
  if (targetCin.startsWith(queryCin)) {
    return { score: 930, matchType: 'prefix', highlightTerms: [queryCin] };
  }
  if (targetCin.includes(queryCin)) {
    return { score: 870, matchType: 'partial', highlightTerms: [queryCin] };
  }

  // Only allow a 1-char typo on longer CIN-like inputs to avoid noisy digit matches
  if (queryCin.length >= 10 && CIN_LIKE_PATTERN.test(queryCin)) {
    if (damerauLevenshtein(queryCin, targetCin, 1) <= 1) {
      return { score: 620, matchType: 'fuzzy', highlightTerms: [] };
    }
    // Check substring near-match for 1-char typo in 21-char pasted CIN
    if (queryCin.length === targetCin.length && damerauLevenshtein(queryCin, targetCin, 2) <= 2) {
      return { score: 560, matchType: 'fuzzy', highlightTerms: [] };
    }
  }

  return null;
}

/**
 * Evaluates a single company against the parsed query and returns match metadata.
 */
function evaluateCompany(company, queryInfo) {
  const idx = company.searchIndex;
  let best = null;

  // 1. CIN match path
  if (queryInfo.isCinLike || queryInfo.cin.length >= 5) {
    const cinHit = scoreCin(queryInfo.cin, idx.cinCompact);
    if (cinHit) {
      best = {
        ...cinHit,
        matchField: 'company_number',
      };
    }
  }

  // 2. Current company name match
  const nameHit = scoreNameField(
    queryInfo,
    idx.nameNormalized,
    idx.nameCore,
    idx.nameCompact,
    idx.nameCoreCompact,
    idx.nameCoreTokens,
    idx.nameTokens
  );
  if (nameHit && (!best || nameHit.score > best.score)) {
    best = {
      ...nameHit,
      matchField: 'name',
    };
  }

  // 3. Previous company name (old_name) match — slight offset keeps current-name
  // exact collisions ranked above former-name matches.
  if (company.old_name) {
    const oldHit = scoreNameField(
      queryInfo,
      idx.oldNameNormalized,
      idx.oldNameCore,
      idx.oldNameCompact,
      idx.oldNameCoreCompact,
      idx.oldNameCoreTokens,
      idx.oldNameTokens
    );
    if (oldHit) {
      const adjustedScore = oldHit.score - 35;
      if (!best || adjustedScore > best.score) {
        best = {
          ...oldHit,
          score: adjustedScore,
          matchField: 'old_name',
        };
      }
    }
  }

  return best;
}

function getVocabulary(companies) {
  let vocab = VOCAB_CACHE.get(companies);
  if (vocab) return vocab;

  vocab = new Set();
  for (const company of companies) {
    for (const token of company.searchIndex.nameCoreTokens) vocab.add(token);
    for (const token of company.searchIndex.oldNameCoreTokens) vocab.add(token);
  }
  VOCAB_CACHE.set(companies, vocab);
  return vocab;
}

/**
 * Builds a helpful "Did you mean...?" suggestion when a query returns zero matches.
 */
function findDidYouMeanSuggestion(companies, queryInfo) {
  if (queryInfo.isCinLike || queryInfo.coreTokens.length === 0) return null;

  const vocab = getVocabulary(companies);

  let improved = false;
  const correctedTokens = queryInfo.coreTokens.map((qToken) => {
    if (vocab.has(qToken) || qToken.length < 3) return qToken;

    let bestToken = null;
    let bestDist = 4; // Slightly looser than search threshold for suggestions

    for (const word of vocab) {
      const maxAllowed = Math.min(3, Math.max(2, Math.floor(word.length / 2.5)));
      if (Math.abs(qToken.length - word.length) > maxAllowed) continue;
      const dist = damerauLevenshtein(qToken, word, maxAllowed);
      if (dist <= maxAllowed && dist < bestDist) {
        bestDist = dist;
        bestToken = word;
      }
    }

    if (bestToken) {
      improved = true;
      return bestToken;
    }
    return qToken;
  });

  if (!improved) return null;
  const suggestion = correctedTokens
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return suggestion.toLowerCase() === queryInfo.core ? null : suggestion;
}

function compareCompanies(a, b, sortBy, hasQuery) {
  if (sortBy === 'relevance' && hasQuery) {
    if (b.score !== a.score) return b.score - a.score;
  }

  if (sortBy === 'name_asc') {
    const nameDiff = a.company.name.localeCompare(b.company.name);
    if (nameDiff !== 0) return nameDiff;
    return a.company.company_number.localeCompare(b.company.company_number);
  }

  if (sortBy === 'newest') {
    const dateDiff = b.company.incorporated.localeCompare(a.company.incorporated);
    if (dateDiff !== 0) return dateDiff;
  }

  if (sortBy === 'oldest') {
    const dateDiff = a.company.incorporated.localeCompare(b.company.incorporated);
    if (dateDiff !== 0) return dateDiff;
  }

  if (sortBy === 'capital_desc') {
    const capDiff = b.company.paid_up_capital_inr - a.company.paid_up_capital_inr;
    if (capDiff !== 0) return capDiff;
  }

  // Deterministic tie-breaker: Active first -> newest incorporated -> name -> CIN
  const statusDiff =
    (STATUS_PRIORITY[a.company.status] ?? 9) - (STATUS_PRIORITY[b.company.status] ?? 9);
  if (statusDiff !== 0) return statusDiff;

  const dateDiff = b.company.incorporated.localeCompare(a.company.incorporated);
  if (dateDiff !== 0) return dateDiff;

  const nameDiff = a.company.name.localeCompare(b.company.name);
  if (nameDiff !== 0) return nameDiff;

  return a.company.company_number.localeCompare(b.company.company_number);
}

/**
 * Main search entrypoint.
 * Returns { results, totalUnfilteredMatches, hiddenByFilters, duplicateNames, suggestion, hasQuery }.
 */
export function searchCompanies(companies, rawQuery = '', filters = {}, sortBy = 'relevance') {
  const trimmedRaw = String(rawQuery || '').trim();
  const isTruncated = trimmedRaw.length > MAX_QUERY_LENGTH;
  const effectiveRaw = isTruncated ? trimmedRaw.slice(0, MAX_QUERY_LENGTH) : trimmedRaw;

  const normalized = normalizeText(effectiveRaw);
  const allTokens = Array.from(new Set(tokenize(normalized))).slice(0, MAX_QUERY_TOKENS);
  const coreTokens = extractCoreTokens(allTokens);
  const cin = normalizeCin(effectiveRaw);
  const compact = compactText(effectiveRaw);

  const hasQuery = trimmedRaw.length > 0;
  const hasUsableTerms = allTokens.length > 0 || cin.replace(/[^A-Z0-9]/g, '').length > 0;
  const queryInfo = {
    raw: effectiveRaw,
    normalized: allTokens.join(' '),
    compact,
    allTokens,
    coreTokens,
    core: coreTokens.join(' '),
    cin,
    isBoilerplateOnly: allTokens.length > 0 && coreTokens.length === 0,
    isCinLike: CIN_LIKE_PATTERN.test(cin) && cin.replace(/[^A-Z0-9]/g, '').length >= 3,
    isInvalidCharacters: hasQuery && !hasUsableTerms,
  };

  // 1. Score all companies before applying filters
  let scoredMatches;
  if (!hasQuery) {
    scoredMatches = companies.map((company) => ({
      company,
      score: 0,
      matchField: null,
      matchType: null,
      highlightTerms: [],
    }));
  } else if (queryInfo.isInvalidCharacters) {
    scoredMatches = [];
  } else {
    scoredMatches = [];
    for (const company of companies) {
      const hit = evaluateCompany(company, queryInfo);
      if (hit) {
        scoredMatches.push({ company, ...hit });
      }
    }
  }

  // 2. Compute dynamic facet counts BEFORE applying each respective filter
  //    so dropdowns accurately reflect how many matches remain for each option.
  const stateFilter = filters.state || '';
  const statusFilter = filters.status || '';

  const stateCounts = new Map();
  const statusCounts = new Map();

  for (const item of scoredMatches) {
    if (!statusFilter || item.company.status === statusFilter) {
      stateCounts.set(item.company.state, (stateCounts.get(item.company.state) || 0) + 1);
    }
    if (!stateFilter || item.company.state === stateFilter) {
      statusCounts.set(item.company.status, (statusCounts.get(item.company.status) || 0) + 1);
    }
  }

  // 3. Apply State & Status filters (logical AND with search query)
  const filteredMatches = scoredMatches.filter((item) => {
    if (stateFilter && item.company.state !== stateFilter) return false;
    if (statusFilter && item.company.status !== statusFilter) return false;
    return true;
  });

  // 4. Sort deterministically
  filteredMatches.sort((a, b) => compareCompanies(a, b, sortBy, hasQuery));

  // 5. Identify duplicate exact company names across the FULL filtered result set
  const nameCounts = new Map();
  for (const item of filteredMatches) {
    nameCounts.set(item.company.name, (nameCounts.get(item.company.name) || 0) + 1);
  }
  const duplicateNameGroups = Array.from(nameCounts.values()).filter((c) => c > 1).length;
  const enrichedResults = filteredMatches.map((item) => ({
    ...item,
    sharedNameCount: nameCounts.get(item.company.name) || 1,
  }));

  // 6. Classify empty state reason and build optional "Did you mean...?" suggestion
  const hiddenByFilters = Math.max(0, scoredMatches.length - filteredMatches.length);
  let emptyReason = null;
  if (filteredMatches.length === 0) {
    if (hiddenByFilters > 0) {
      emptyReason = 'filter_conflict';
    } else if (queryInfo.isInvalidCharacters) {
      emptyReason = 'invalid_characters';
    } else if (hasQuery && queryInfo.isCinLike) {
      emptyReason = 'cin_not_found';
    } else if (hasQuery) {
      emptyReason = 'no_matches';
    } else {
      emptyReason = 'filters_only';
    }
  }

  const suggestion =
    hasQuery && scoredMatches.length === 0 && !queryInfo.isInvalidCharacters
      ? findDidYouMeanSuggestion(companies, queryInfo)
      : null;

  return {
    results: enrichedResults,
    totalUnfilteredMatches: scoredMatches.length,
    hiddenByFilters,
    duplicateNameGroups,
    suggestion,
    hasQuery,
    isTruncated,
    emptyReason,
    facets: {
      states: Object.fromEntries(stateCounts),
      statuses: Object.fromEntries(statusCounts),
    },
  };
}
