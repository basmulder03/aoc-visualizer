import { Part, Solver, Step } from '../../puzzle';

/**
 * The amount to fill. The reference solution this mirrors uses 150, except 25 for a list of exactly
 * five containers (our example has five), so that a small example has some answer.
 */
export const targetFor = (containers: readonly number[]) => (containers.length === 5 ? 25 : 150);

/** More containers than this would take too long (2^n branches). */
const MAX_CONTAINERS = 25;
/** Only this many combinations get a step of their own, so a real input stays a few hundred steps. */
export const MAX_FOUND_STEPS = 200;

export interface ContainerView {
  part: Part;
  sizes: number[];
  /** Which containers are in the combination being shown (it is empty at the start and the end). */
  chosen: boolean[];
  sum: number;
  target: number;
  /** Combinations found so far, counting the ones that got no step of their own. */
  found: number;
  /** Fewest containers in any combination found so far (0 while none), and how many use that few. */
  fewest: number;
  atFewest: number;
  done: boolean;
}

/** One size per line. Blank lines are skipped. */
export function parse(input: string): number[] {
  const sizes: number[] = [];
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim();
    if (!text) continue;
    if (!/^\d{1,6}$/.test(text) || Number(text) === 0) {
      throw new Error(`Line ${i + 1} is not a container size: "${text.length > 30 ? `${text.slice(0, 30)}…` : text}"`);
    }
    sizes.push(Number(text));
  }
  if (!sizes.length) throw new Error('The input has no containers');
  if (sizes.length > MAX_CONTAINERS) throw new Error(`At most ${MAX_CONTAINERS} containers, not ${sizes.length}`);
  return sizes;
}

/**
 * Depth first over the containers, each in or out. Containers are told apart by position, so two of the
 * same size give separate combinations. A branch ends when the sum reaches the target (a combination) or
 * passes it, or when the containers run out. Written with an explicit stack, as the recursion would
 * otherwise be a generator inside a generator for every one of up to 2^25 branches.
 */
export function containerCombinations(part: Part): Solver<ContainerView> {
  return function* (input) {
    const sizes = parse(input);
    const n = sizes.length;
    const target = targetFor(sizes);
    const chosen: boolean[] = Array(n).fill(false);
    let found = 0;
    let fewest = 0;
    let atFewest = 0;
    let sum = 0;
    let count = 0;
    const step = (line: string, done: boolean, vars: Step['vars']): Step<ContainerView> => ({
      line,
      vars,
      view: { part, sizes, chosen: done ? chosen.map(() => false) : [...chosen], sum: done ? 0 : sum, target, found, fewest, atFewest, done },
    });

    yield step('start', false, { target });
    // decided[i]: 0 not yet, 1 container i is taken (leaving it out is next), 2 it is left out.
    const decided: (0 | 1 | 2)[] = Array(n).fill(0);
    let i = 0; // the next container to decide
    for (;;) {
      if (sum === target) {
        found++;
        if (fewest === 0 || count < fewest) [fewest, atFewest] = [count, 1];
        else if (count === fewest) atFewest++;
        if (found <= MAX_FOUND_STEPS) yield step('found', false, { found, containers: count });
      }
      if (sum < target && i < n) {
        decided[i] = 1; // take container i first
        chosen[i] = true;
        sum += sizes[i];
        count++;
        i++;
        continue;
      }
      // This branch is over (a combination, too much, or no containers left): back to the last
      // container that was taken, and leave that one out instead.
      i--;
      while (i >= 0 && decided[i] === 2) decided[i--] = 0;
      if (i < 0) break;
      chosen[i] = false;
      sum -= sizes[i];
      count--;
      decided[i] = 2;
      i++;
    }
    yield step('done', true, part === 1 ? { found } : { fewest, atFewest });
    return part === 1 ? found : atFewest;
  };
}
