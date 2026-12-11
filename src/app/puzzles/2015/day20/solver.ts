import { Part, Solver, Step } from '../../puzzle';

/** A bigger target would need a sieve too large for a browser tab (an array of up to 80 MB). */
export const MAX_TARGET = 200_000_000;
/** The sieve is worked through in about this many batches of elves, so any size gives a few hundred steps. */
export const BATCHES = 100;
/** The houses shown in the table: the last ones that are final, or the ones around the answer. */
export const WINDOW = 10;

export interface PresentsView {
  part: Part;
  target: number;
  /** The highest house number the sieve covers. */
  limit: number;
  /** The elves of the current batch, `lo` 0 before the first batch. */
  lo: number;
  hi: number;
  /** Houses up to here are final and have been checked against the target. */
  checked: number;
  /** The house the table starts at, and the presents of the WINDOW houses from there (fewer at the start). */
  from: number;
  window: number[];
  /** The most presents any checked house has, and which house (0 for none yet). */
  best: number;
  bestHouse: number;
  /** The house that reaches the target, 0 until it is found. */
  found: number;
}

/** One whole number from 1 to MAX_TARGET. */
export function parse(input: string): number {
  const text = input.trim();
  const shown = text.length > 30 ? `${text.slice(0, 30)}…` : text;
  if (!text) throw new Error('The input has no target');
  if (!/^\d+$/.test(text)) throw new Error(`The input is not a whole number: "${shown}"`);
  const target = Number(text);
  if (target < 1 || target > MAX_TARGET) throw new Error(`The target must be from 1 to ${MAX_TARGET}, not "${shown}"`);
  return target;
}

/**
 * A sieve: elf k adds its presents to the houses k, 2k, 3k, ... (part 2: only k to 50k).
 *
 * Elf N alone brings at least `target` to house N in part 1 (10N >= target), and in part 2 elf
 * ceil(target / 11) <= N does so at its own house, so the answer is at most `limit` = N = ceil(target / 10)
 * and no house above it needs a count.
 *
 * Early stop. Only elves k <= h can visit house h, so once elves 1..e have run, every house h <= e has all
 * its presents and is final. The elves go in batches. After each, the houses not yet checked up to the
 * last elf run are checked in order. The first one to reach the target is the lowest house that does: all
 * houses below it are final and were below the target, so no lower house can ever reach it. This is the
 * same answer as sieving every elf and then scanning from house 1, as the elves after e only change houses
 * above e. A Uint32Array holds the counts: no house up to 200 000 000 / 10 has more than about 1.1 * 10^9.
 */
export function presents(part: Part): Solver<PresentsView> {
  return function* (input) {
    const target = parse(input);
    const limit = Math.max(1, Math.ceil(target / 10));
    const batch = Math.ceil(limit / BATCHES);
    const each = part === 1 ? 10 : 11;
    const reach = part === 1 ? limit : 50; // houses per elf, at most
    const counts = new Uint32Array(limit + 1);
    let lo = 0;
    let hi = 0;
    let checked = 0;
    let best = 0;
    let bestHouse = 0;
    let found = 0;
    const step = (line: string, vars: Step['vars']): Step<PresentsView> => {
      // The table ends at the front, or just past the answer when it is found, and never past `hi`.
      const end = found ? Math.min(hi, found + 3) : hi;
      const from = Math.max(1, end - WINDOW + 1);
      const window = Array.from(counts.subarray(from, Math.max(from, end + 1)));
      return { line, vars, view: { part, target, limit, lo, hi, checked, from, window, best, bestHouse, found } };
    };

    yield step('start', { target, limit });
    while (hi < limit) {
      lo = hi + 1;
      hi = Math.min(limit, hi + batch);
      for (let elf = lo; elf <= hi; elf++) {
        const add = each * elf;
        const last = part === 1 ? limit : Math.min(limit, elf * reach);
        for (let house = elf; house <= last; house += elf) counts[house] += add;
      }
      yield step('sieve', { elves: `${lo}-${hi}` });
      for (let house = checked + 1; house <= hi; house++) {
        const total = counts[house];
        if (total > best) [best, bestHouse] = [total, house];
        if (total >= target) {
          found = house;
          checked = house;
          yield step('found', { house, presents: total });
          return house;
        }
      }
      checked = hi;
      yield step('check', { checked, best });
    }
    // Not reached: house `limit` is final after the last batch and reaches the target.
    throw new Error('No house reaches the target');
  };
}
