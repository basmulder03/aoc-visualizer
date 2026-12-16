import { Answer, Part, Solver, Step } from '../../puzzle';

export const MAX_PACKAGES = 40;
export const MAX_WEIGHT = 10_000;
/** Past this many, candidates and failed checks are searched without a step each. */
export const MAX_CANDIDATE_STEPS = 2000;

export interface BalanceView {
  part: Part;
  /** Number of groups. */
  groups: number;
  /** The weights, heaviest first. The same array in every step. */
  weights: readonly number[];
  target: number;
  /** The group size being tried, 0 before the first. */
  size: number;
  /** Indices into `weights` of the group 1 candidate. */
  group: readonly number[];
  /** The candidate's quantum entanglement. */
  product: string;
  /** The other groups once the rest was checked: undefined before, null if it does not split. */
  others?: readonly (readonly number[])[] | null;
  /** The best group so far, as weights. */
  best: readonly number[];
  bestProduct: string;
  candidates: number;
  checks: number;
  /** What the step reads: all packages, or these (counted from 0 as listed in the input). */
  uses?: 'all' | readonly number[];
}

/** One whole weight per line, from 1 to MAX_WEIGHT, at most MAX_PACKAGES of them. */
export function parse(input: string): number[] {
  const weights = input
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const shown = line.length > 30 ? `${line.slice(0, 30)}…` : line;
      if (!/^\d+$/.test(line)) throw new Error(`"${shown}" is not a whole weight`);
      const weight = Number(line);
      if (weight < 1 || weight > MAX_WEIGHT) throw new Error(`A weight must be from 1 to ${MAX_WEIGHT}, not "${shown}"`);
      return weight;
    });
  if (!weights.length) throw new Error('The input has no packages');
  if (weights.length > MAX_PACKAGES) throw new Error(`The input has ${weights.length} packages, at most ${MAX_PACKAGES} are allowed`);
  return weights;
}

/** Splits weights (heaviest first, summing to `count * target`) into `count` groups of weight `target`. */
export function split(items: readonly number[], count: number, target: number): number[][] | null {
  if (count === 1) return [[...items]];
  if (count === 2) {
    // Subset sum: first[w] is the item that first made weight w reachable, so walking back uses each item once.
    const first = new Int32Array(target + 1).fill(-1);
    first[0] = items.length;
    items.forEach((weight, i) => {
      for (let w = target; w >= weight; w--) if (first[w] < 0 && first[w - weight] >= 0) first[w] = i;
    });
    if (first[target] < 0) return null;
    const used = new Set<number>();
    for (let w = target; w > 0; w -= items[first[w]]) used.add(first[w]);
    return [items.filter((_, i) => used.has(i)), items.filter((_, i) => !used.has(i))];
  }
  // The group holding the heaviest item is one of the groups: try each way to fill it, then split the rest.
  const left = items.map((_, i) => items.slice(i).reduce((a, b) => a + b, 0));
  const fill = (from: number, sum: number, taken: number[]): number[][] | null => {
    if (sum === target) {
      const rest = items.filter((_, i) => !taken.includes(i));
      const others = split(rest, count - 1, target);
      return others && [taken.map((i) => items[i]), ...others];
    }
    for (let i = from; i < items.length; i++) {
      if (sum + left[i] < target) return null;
      if (sum + items[i] > target || (i > from && items[i] === items[i - 1])) continue;
      const found = fill(i + 1, sum + items[i], [...taken, i]);
      if (found) return found;
    }
    return null;
  };
  return fill(1, items[0], [0]);
}

/** Every set of `size` indices (as increasing arrays) whose weights sum to `target`, by pruned depth-first search. */
function* groupsOf(weights: readonly number[], size: number, target: number): Generator<number[]> {
  const n = weights.length;
  const prefix = [0];
  for (const w of weights) prefix.push(prefix[prefix.length - 1] + w);
  const chosen: number[] = [];
  function* extend(from: number, left: number, sum: number): Generator<number[]> {
    if (left === 0) {
      if (sum === target) yield [...chosen];
      return;
    }
    const lightest = prefix[n] - prefix[n - left + 1];
    for (let i = from; i <= n - left; i++) {
      if (i > from && weights[i] === weights[i - 1]) continue;
      // Heaviest weights still to come are the next ones: too little here means too little further on.
      if (sum + prefix[i + left] - prefix[i] < target) break;
      if (sum + weights[i] + lightest > target) continue;
      chosen.push(i);
      yield* extend(i + 1, left - 1, sum + weights[i]);
      chosen.pop();
    }
  }
  yield* extend(0, size, 0);
}

/**
 * Splits the packages into `groups` groups of equal weight. Group 1 has the fewest packages, then the
 * smallest product of weights, and the rest must split into groups - 1 equal groups. Sizes are tried
 * from 1 up, so the first size with a valid group is the fewest. The answer is the product, or null when
 * the total does not divide, a package is heavier than a group, or no valid split exists. Needs BigInt past 2^53, so a larger answer is text.
 */
export function balance(part: Part): Solver<BalanceView> {
  const groups = part === 1 ? 3 : 4;
  return function* (input) {
    const listed = parse(input);
    /** Where each of the sorted weights is in the input. */
    const order = listed.map((_, i) => i).sort((a, b) => listed[b] - listed[a]);
    const weights = order.map((i) => listed[i]);
    const total = weights.reduce((a, b) => a + b, 0);
    const target = total / groups;
    let best: number[] = [];
    let bestProduct: bigint | undefined;
    let candidates = 0;
    let checks = 0;
    let size = 0;
    let group: readonly number[] = [];
    let product = 0n;
    let others: BalanceView['others'];
    const step = (line: string, vars: Step['vars']): Step<BalanceView> => ({
      line,
      vars,
      view: {
        part, groups, weights, target, size, group, product: String(product), others,
        best: best.map((i) => weights[i]), bestProduct: bestProduct === undefined ? '' : String(bestProduct),
        candidates, checks,
        uses:
          line === 'size' || line === 'check'
            ? 'all'
            : line === 'candidate' || line === 'best'
              ? group.map((i) => order[i])
              : undefined,
      },
    });

    yield step('start', { total, groups });
    if (!Number.isInteger(target) || weights[0] > target) {
      yield step('impossible', { total, groups });
      return null;
    }
    for (size = 1; size <= weights.length; size++) {
      group = [];
      others = undefined;
      yield step('size', { size, target });
      for (const found of groupsOf(weights, size, target)) {
        group = found;
        product = found.reduce((p, i) => p * BigInt(weights[i]), 1n);
        others = undefined;
        candidates++;
        const better = bestProduct === undefined || product < bestProduct;
        if (candidates <= MAX_CANDIDATE_STEPS) yield step('candidate', { size, product: String(product), candidates });
        if (!better) continue;
        const rest = weights.filter((_, i) => !found.includes(i));
        const parts = split(rest, groups - 1, target);
        checks++;
        others = parts;
        if (parts || checks <= MAX_CANDIDATE_STEPS) {
          yield step('check', { size, product: String(product), splits: parts ? 'yes' : 'no', checks });
        }
        if (!parts) continue;
        best = found;
        bestProduct = product;
        yield step('best', { size, best: String(product) });
      }
      if (bestProduct !== undefined) break;
    }
    others = undefined;
    if (bestProduct === undefined) {
      yield step('none', { checks });
      return null;
    }
    const answer: Answer = bestProduct <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(bestProduct) : String(bestProduct);
    yield step('found', { answer });
    return answer;
  };
}
