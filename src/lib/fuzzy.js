/**
 * Fuzzy string matching helpers using Damerau-Levenshtein (Optimal String
 * Alignment) distance, which catches insertions, deletions, substitutions,
 * and adjacent letter transpositions (e.g. "Zeprhyus" <-> "Zephyrus").
 */

/**
 * Length-calibrated max edit distance tuned for this dataset:
 * the closest distinct brand names (Aarohan / Manthan) are 3 edits apart,
 * so allowing up to 2 edits on 6+ char tokens catches typos without mixing brands.
 */
export function getMaxEditDistance(tokenLength) {
  if (tokenLength <= 2) return 0;
  if (tokenLength <= 5) return 1;
  return 2;
}

/**
 * Computes Damerau-Levenshtein distance between two lowercase strings.
 * Returns maxDistance + 1 early if the strings are guaranteed to exceed maxDistance.
 */
export function damerauLevenshtein(a, b, maxDistance = 3) {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;

  if (Math.abs(lenA - lenB) > maxDistance) {
    return maxDistance + 1;
  }

  let prevPrev = new Array(lenB + 1).fill(0);
  let prev = Array.from({ length: lenB + 1 }, (_, i) => i);
  let curr = new Array(lenB + 1).fill(0);

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];

    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );

      // Adjacent transposition
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, prevPrev[j - 2] + 1);
      }

      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDistance) {
      return maxDistance + 1;
    }

    const temp = prevPrev;
    prevPrev = prev;
    prev = curr;
    curr = temp;
  }

  return prev[lenB];
}
