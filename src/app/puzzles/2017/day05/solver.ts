import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input and on the run, well above a real one, so that a run stays short. */
export const MAX_LINES = 2000;
export const MAX_OFFSET = 1_000_000;
export const MAX_JUMPS = 100_000_000;
/** The first jumps get three steps each; after that one jump in `SAMPLE[part]` gets a step. */
export const DETAIL_JUMPS = 50;
export const SAMPLE = { 1: 1000, 2: 50_000 } as const;
/** The offsets shown around the pointer. */
export const SHOWN = 9;

export interface JumpView {
  part: Part;
  length: number;
  /** The pointer; outside the list once done. */
  at: number;
  jumps: number;
  /** The offsets around the pointer, the first one at index `from`. */
  from: number;
  cells: readonly number[];
  /** The offset just read, until the jump is made. */
  offset?: number;
  /** Set once the offset just read has been changed. */
  changed: boolean;
  done: boolean;
  /** Where in the input the offset at the pointer starts, -1 if outside. */
  index: number;
}

/** The offsets and where each starts in the input. Blank lines are skipped. */
export function parse(input: string): { offsets: Int32Array; starts: number[] } {
  const values: number[] = [];
  const starts: number[] = [];
  for (const { 0: line, index } of input.matchAll(/.+/g)) {
    const text = line.trim();
    if (!text) continue;
    if (!/^-?\d+$/.test(text) || Math.abs(Number(text)) > MAX_OFFSET)
      throw new Error(`Not a whole number up to ${MAX_OFFSET} either way: ${text.slice(0, 30)}`);
    values.push(Number(text));
    starts.push(index + line.indexOf(text));
    if (values.length > MAX_LINES)
      throw new Error(`The input is too long: at most ${MAX_LINES} lines`);
  }
  if (!values.length) throw new Error('The input must be one number per line');
  return { offsets: Int32Array.from(values), starts };
}

/** Makes up to `count` jumps from `at`, without steps: this is where nearly all the time goes. */
function leap(offsets: Int32Array, part: Part, at: number, count: number) {
  let made = 0;
  while (made < count && at >= 0 && at < offsets.length) {
    const offset = offsets[at];
    offsets[at] = part === 2 && offset >= 3 ? offset - 1 : offset + 1;
    at += offset;
    made++;
  }
  return { at, made };
}

/** Counts the jumps until the pointer leaves a list whose offsets change as they are used. */
export function jumpList(part: Part): Solver<JumpView> {
  return function* (input) {
    const { offsets, starts } = parse(input);
    const length = offsets.length;
    let at = 0;
    let jumps = 0;
    const inside = () => at >= 0 && at < length;
    const step = (line: string, offset?: number, changed = false): Step<JumpView> => {
      const from = Math.max(0, Math.min(at - (SHOWN >> 1), length - SHOWN));
      const vars: Step['vars'] = { i: at, jumps };
      if (offset !== undefined) vars['offset'] = offset;
      const view: JumpView = {
        part,
        length,
        at,
        jumps,
        from,
        cells: Array.from(offsets.subarray(from, from + SHOWN)),
        offset,
        changed,
        done: line === 'done',
        index: inside() ? starts[at] : -1,
      };
      return { line, vars, view };
    };

    yield step('start');
    while (inside() && jumps < DETAIL_JUMPS) {
      const offset = offsets[at];
      yield step('read', offset);
      const lower = part === 2 && offset >= 3;
      offsets[at] += lower ? -1 : 1;
      yield step(lower ? 'lower' : 'raise', offset, true);
      at += offset;
      jumps++;
      yield step('jump');
    }
    while (inside()) {
      if (jumps >= MAX_JUMPS) throw new Error(`Gave up after ${MAX_JUMPS} jumps`);
      // Up to the next multiple of the sample size.
      const next = SAMPLE[part] - (jumps % SAMPLE[part]);
      const leapt = leap(offsets, part, at, Math.min(next, MAX_JUMPS - jumps));
      at = leapt.at;
      jumps += leapt.made;
      if (inside()) yield step('jump');
    }
    yield step('done');
    return jumps;
  };
}
