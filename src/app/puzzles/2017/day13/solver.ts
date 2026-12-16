import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input and on the run, well above a real one, so that a run stays short. */
export const MAX_LINES = 1000;
export const MAX_DEPTH = 1_000_000;
export const MAX_RANGE = 10_000;
/** The most delays part 2 keeps as a list; past this it tries them one by one. */
export const MAX_OPEN = 500_000;
export const MAX_CHECKS = 200_000_000;
/** Sizes of what a step carries for the animation. */
export const ROWS = 10;
export const COLS = 20;
/** Part 2 shows this many copies and tries one by one, then only now and then. */
const SHOWN = 64;
const EVERY = 100_000;

export interface Layer {
  depth: number;
  range: number;
  /** Where its line starts in the input. */
  start: number;
}

export interface LayerRow {
  depth: number;
  range: number;
  /** Where the scanner is when the packet arrives, -1 if not reached yet. */
  pos: number;
}

export interface SievePeriod {
  period: number;
  /** The delays mod `period` that get caught, ascending. */
  blocked: readonly number[];
}

export type ScanView =
  | { part: 1; rows: readonly LayerRow[]; current: number; severity: number; index: number }
  | {
      part: 2;
      sieving: SievePeriod | null;
      /** The delays repeat every `from`, and `to` once this period is in. */
      from: number;
      to: number;
      open: number;
      smallest: readonly number[];
      /** The latest copies or tries, one line of the animation each. */
      log: readonly string[];
      index: number;
    };

/** Reads `depth: range` lines, in order of depth. */
export function parse(input: string): Layer[] {
  const layers: Layer[] = [];
  const depths = new Set<number>();
  let number = 1;
  let end = 0;
  for (const { 0: line, index } of input.matchAll(/[^\r\n]+/g)) {
    number += input.slice(end, index).split('\n').length - 1;
    end = index + line.length;
    if (!line.trim()) continue;
    const found = /^\s*(\d{1,9})\s*:\s*(\d{1,9})\s*$/.exec(line);
    const depth = Number(found?.[1]);
    const range = Number(found?.[2]);
    if (!found || depth > MAX_DEPTH || range < 1 || range > MAX_RANGE) {
      throw new Error(
        `Line ${number} is not "depth: range", depth up to ${MAX_DEPTH}, range 1 to ${MAX_RANGE}: ${line.slice(0, 30)}`,
      );
    }
    if (depths.has(depth)) throw new Error(`Line ${number} repeats depth ${depth}`);
    if (layers.length >= MAX_LINES) throw new Error(`More than ${MAX_LINES} lines`);
    depths.add(depth);
    layers.push({ depth, range, start: index });
  }
  if (!layers.length) throw new Error('The input must be one line per layer, like "0: 3"');
  return layers.sort((a, b) => a.depth - b.depth);
}

/** How long a scanner takes to be back at the top. With range 1 it never leaves. */
export const periodOf = (range: number) => Math.max(1, 2 * range - 2);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function* severity(input: string): Generator<Step<ScanView>, number, void> {
  const layers = parse(input);
  let total = 0;
  const step = (line: string, current: number): Step<ScanView> => {
    const first = Math.max(0, Math.min(current - ROWS / 2, layers.length - ROWS));
    const rows = layers.slice(first, first + ROWS).map(({ depth, range }, i) => {
      const time = depth % periodOf(range);
      const pos = time < range ? time : periodOf(range) - time;
      return { depth, range, pos: first + i > current ? -1 : pos };
    });
    const layer = layers[current];
    const vars: Step['vars'] = { severity: total };
    if (layer) Object.assign(vars, { depth: layer.depth, range: layer.range });
    return {
      line,
      vars,
      view: {
        part: 1,
        rows,
        current: current - first,
        severity: total,
        index: line === 'done' ? -1 : (layer?.start ?? -1),
      },
    };
  };
  yield step('start', -1);
  for (const [i, { depth, range }] of layers.entries()) {
    yield step('layer', i);
    if (depth % periodOf(range) === 0) {
      total += depth * range;
      yield step('caught', i);
    }
  }
  yield step('done', layers.length - 1);
  return total;
}

/**
 * A delay is caught at a layer when delay ≡ -depth (mod period). Keeps the delays that get through, among
 * those below the lcm of the periods seen so far, and copies them up as that lcm grows.
 */
function* delay(input: string): Generator<Step<ScanView>, number | null, void> {
  const layers = parse(input);
  const byPeriod = new Map<number, { mask: Uint8Array; blocked: number[]; start: number }>();
  for (const { depth, range, start } of layers) {
    const p = periodOf(range);
    let entry = byPeriod.get(p);
    if (!entry) byPeriod.set(p, (entry = { mask: new Uint8Array(p), blocked: [], start }));
    const residue = (p - (depth % p)) % p;
    if (!entry.mask[residue]) entry.blocked.push(residue);
    entry.mask[residue] = 1;
  }
  for (const { blocked } of byPeriod.values()) blocked.sort((a, b) => a - b);

  let open = [0];
  let m = 1;
  let to = 1;
  let sieving: number | null = null;
  let log: readonly string[] = [];
  const note = (text: string) => (log = [...log.slice(1 - ROWS), text]);
  const step = (line: string): Step<ScanView> => {
    const entry = sieving === null ? undefined : byPeriod.get(sieving);
    const vars: Step['vars'] = { M: m, open: open.length };
    if (sieving !== null) vars['p'] = sieving;
    return {
      line,
      vars,
      view: {
        part: 2,
        sieving: entry ? { period: sieving!, blocked: entry.blocked } : null,
        from: m,
        to,
        open: open.length,
        smallest: open.slice(0, 6),
        log,
        index: line === 'done' ? -1 : (entry?.start ?? -1),
      },
    };
  };

  yield step('start');
  // A period with every delay blocked settles it at once.
  for (const [p, { blocked }] of byPeriod) {
    if (blocked.length === p) {
      sieving = p;
      open = [];
      yield step('full');
      return null;
    }
  }

  const left = new Set(byPeriod.keys());
  while (left.size) {
    // The cheapest next: the one that makes the fewest copies.
    let p = 0;
    let copies = Infinity;
    for (const q of left) {
      const n = q / gcd(m, q);
      if (n < copies || (n === copies && q < p)) [p, copies] = [q, n];
    }
    if (open.length * copies > MAX_OPEN || m * copies > Number.MAX_SAFE_INTEGER) break;
    left.delete(p);
    sieving = p;
    to = m * copies;
    log = [];
    yield step('period');
    const { mask } = byPeriod.get(p)!;
    const next: number[] = [];
    for (let k = 0; k < copies; k++) {
      let marks = '';
      for (let i = 0; i < open.length; i++) {
        const x = open[i] + k * m;
        const free = !mask[x % p];
        if (free) next.push(x);
        if (i < COLS) marks += free ? 'o' : '.';
      }
      if (k < SHOWN || k === copies - 1) {
        note(`${`+${k * m}`.padStart(8)} ${marks}`);
        yield step('copy');
      }
    }
    open = next;
    m = to;
    yield step('keep');
    if (!open.length) {
      yield step('never');
      return null;
    }
  }

  if (!left.size) {
    yield step('done');
    return open[0];
  }

  // Too many to list: go through them in order and test the periods not yet sieved.
  sieving = null;
  log = [];
  const rest = [...left].sort((a, b) => a - b).map((p) => ({ p, mask: byPeriod.get(p)!.mask }));
  // Beyond the lcm of every period the pattern only repeats.
  let all = m;
  for (const { p } of rest) all *= p / gcd(all % p, p);
  let checks = 0;
  let tried = 0;
  for (let base = 0; base < all; base += m) {
    for (const r of open) {
      const x = base + r;
      let by = 0;
      for (const { p, mask } of rest) {
        checks++;
        if (mask[x % p]) {
          by = p;
          break;
        }
      }
      if (checks > MAX_CHECKS || x > Number.MAX_SAFE_INTEGER) {
        throw new Error('Gave up: the periods in this input leave too many delays to try');
      }
      if (++tried <= SHOWN || tried % EVERY === 0 || !by) {
        note(`${`${x}`.padStart(10)} ${by ? `caught, p=${by}` : 'gets through'}`);
        yield step('try');
      }
      if (!by) {
        yield step('done');
        return x;
      }
    }
  }
  yield step('none');
  return null;
}

/** Part 1: the severity of leaving at once. Part 2: the first delay that is never caught, or null. */
export function scanners(part: Part): Solver<ScanView> {
  return part === 1 ? severity : delay;
}
