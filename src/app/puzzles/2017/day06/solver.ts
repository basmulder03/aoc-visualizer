import { Part, Solver, Step } from '../../puzzle';

/** Limits on input and run: the map of seen configurations stays around 100 MB at most. */
export const MAX_BANKS = 32;
export const MAX_BLOCKS = 1_000_000;
export const MAX_CYCLES = 200_000;
/** The first cycles get four steps each; after that one cycle in `SAMPLE` gets a step. */
export const DETAIL_CYCLES = 20;
export const SAMPLE = 50;

export interface BankView {
  part: Part;
  banks: readonly number[];
  /** Cycles completed. */
  cycles: number;
  line: string;
  /** The bank picked in this cycle, -1 if none yet, and the blocks it had. */
  picked: number;
  blocks: number;
  /** The cycle at which the last configuration was first seen, once it repeats. */
  first?: number;
  /** Where in the input the picked bank's count starts, -1 if none. */
  index: number;
}

/** The blocks in each bank and where each count starts in the input. */
export function parse(input: string): { banks: number[]; starts: number[] } {
  const banks: number[] = [];
  const starts: number[] = [];
  for (const { 0: text, index } of input.matchAll(/\S+/g)) {
    if (!/^\d+$/.test(text) || Number(text) > MAX_BLOCKS)
      throw new Error(`Not a whole number from 0 to ${MAX_BLOCKS}: ${text.slice(0, 30)}`);
    banks.push(Number(text));
    starts.push(index);
    if (banks.length > MAX_BANKS) throw new Error(`Too many banks: at most ${MAX_BANKS}`);
  }
  if (!banks.length) throw new Error('The input must be a line of block counts');
  return { banks, starts };
}

/** Shares out the fullest bank until a configuration comes back. */
export function reallocation(part: Part, maxCycles = MAX_CYCLES): Solver<BankView> {
  return function* (input) {
    const { banks, starts } = parse(input);
    const n = banks.length;
    const seen = new Map<string, number>();
    let cycles = 0;
    let picked = -1;
    let blocks = 0;
    const step = (line: string, first?: number): Step<BankView> => {
      const vars: Step['vars'] = { cycles };
      if (picked >= 0) Object.assign(vars, { i: picked, blocks });
      if (first !== undefined) vars['first seen'] = first;
      const index = picked < 0 ? -1 : starts[picked];
      const view = { part, banks: [...banks], cycles, line, picked, blocks, first, index };
      return { line, vars, view };
    };

    yield step('start');
    let key = banks.join();
    let first: number | undefined;
    while (first === undefined) {
      if (cycles >= maxCycles) throw new Error(`Gave up after ${maxCycles} cycles`);
      const detail = cycles < DETAIL_CYCLES;
      seen.set(key, cycles);
      if (detail || cycles % SAMPLE === 0) yield step('record');

      picked = 0;
      for (let k = 1; k < n; k++) if (banks[k] > banks[picked]) picked = k;
      blocks = banks[picked];
      if (detail) yield step('pick');
      banks[picked] = 0;
      if (detail) yield step('take');
      const each = Math.floor(blocks / n);
      for (let k = 0; k < n; k++) banks[k] += each;
      for (let k = 1; k <= blocks % n; k++) banks[(picked + k) % n]++;
      cycles++;

      key = banks.join();
      first = seen.get(key);
      // The last deal is always shown.
      if (detail || first !== undefined) yield step('deal');
    }
    yield step('done', first);
    return part === 1 ? cycles : cycles - first;
  };
}
