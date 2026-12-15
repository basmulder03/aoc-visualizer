import { Solver, Step } from '../../puzzle';

/** The picture every run starts from, the same for everybody. */
export const START = ['.#.', '..#', '###'] as const;

export interface FractalView {
  part: 1 | 2;
  iteration: number;
  of: number;
  /** Side of the whole picture, which is too big to hold in the later iterations. */
  size: number;
  lit: number;
  /** The picture itself, while it is small enough to show. */
  grid: readonly string[] | null;
  /** The rule just applied, e.g. `../.# => #../.../...`. */
  rule: string | null;
  /** Number of different 3x3 patterns, once the picture is counted by pattern instead. */
  distinct: number;
  /** The most common 3x3 patterns, with how often each occurs in the picture. */
  top: readonly { pattern: string; count: number }[];
}

type Rules = ReadonlyMap<string, string>;

const flip = (g: readonly string[]) => g.map((row) => [...row].reverse().join(''));
const turn = (g: readonly string[]) => g.map((_, r) => g.map((row) => row[r]).reverse().join(''));

/** Rules as `a/b => c/d`, stored under every rotation and flip of the left side. */
export function parse(input: string): Rules {
  const rules = new Map<string, string>();
  for (const line of input.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = /^\s*([.#/]+)\s*=>\s*([.#/]+)\s*$/.exec(line);
    const left = m?.[1].split('/');
    if (!m || !left || left.length < 2 || left.length > 3 || left.some((r) => r.length !== left.length))
      throw new Error(`Cannot read a rule from "${line.trim()}"`);
    let g = left;
    for (let k = 0; k < 4; k++, g = turn(g)) {
      rules.set(g.join('/'), m[2]);
      rules.set(flip(g).join('/'), m[2]);
    }
  }
  return rules;
}

const lit = (pattern: string) => [...pattern].filter((c) => c === '#').length;

/** The pieces of side `k` that a grid divides into, row by row, each as a `/`-joined key. */
function blocks(grid: readonly string[], k: number): string[] {
  const out: string[] = [];
  for (let r = 0; r < grid.length; r += k)
    for (let c = 0; c < grid.length; c += k) out.push(grid.slice(r, r + k).map((row) => row.slice(c, c + k)).join('/'));
  return out;
}

/** Puts blocks of side `k` (keys, row by row) together again into one grid. */
function join(pieces: readonly string[], k: number): string[] {
  const per = Math.round(Math.sqrt(pieces.length));
  const grid: string[] = [];
  for (let r = 0; r < per; r++)
    for (let y = 0; y < k; y++) grid.push(pieces.slice(r * per, r * per + per).map((p) => p.split('/')[y]).join(''));
  return grid;
}

const grown = (size: number) => (size % 2 === 0 ? (size / 2) * 3 : (size / 3) * 4);

function rule(rules: Rules, block: string): string {
  const out = rules.get(block);
  if (out === undefined) throw new Error(`No rule matches ${block}`);
  return out;
}

/** Runs the art for a number of iterations; counts 3x3 patterns, since three iterations never mix them. */
const fractal = (iterations: number, part: 1 | 2): Solver<FractalView> =>
  function* (input) {
    const rules = parse(input);
    let grid: string[] | null = [...START];
    let iteration = 0;
    let size = 3;
    let ruleText: string | null = null;
    let counts = new Map<string, number>();
    let total = lit(START.join(''));
    const step = (line: string): Step<FractalView> => ({
      line,
      vars: { n: iteration, size, lit: total },
      view: {
        part,
        iteration,
        of: iterations,
        size,
        lit: total,
        grid: grid && [...grid],
        rule: ruleText,
        distinct: counts.size,
        top: [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 4).map(([pattern, count]) => ({ pattern, count })),
      },
    });

    yield step('start');
    for (; iteration < Math.min(iterations, 3); ) {
      const k = size % 2 === 0 ? 2 : 3;
      const pieces: string[] = [];
      for (const block of blocks(grid, k)) {
        const out = rule(rules, block);
        ruleText = `${block} => ${out}`;
        pieces.push(out);
        yield step('match');
      }
      ruleText = null;
      size = grown(size);
      grid = join(pieces, k + 1);
      total = lit(grid.join(''));
      iteration++;
      yield step('replace');
    }
    if (iteration === iterations) return total;

    // Three iterations turn each 3x3 pattern into nine 3x3 patterns, so only their counts matter.
    const grow = (g: string[]) => {
      const k = g.length % 2 === 0 ? 2 : 3;
      return join(blocks(g, k).map((b) => rule(rules, b)), k + 1);
    };
    const triple = new Map<string, string[]>();
    const three = (p: string) => blocks(grow(grow(grow(p.split('/')))), 3);
    const sum = () => [...counts].reduce((s, [p, k]) => s + k * lit(p), 0);
    for (const p of blocks(grid, 3)) counts.set(p, (counts.get(p) ?? 0) + 1);
    grid = null;
    yield step('tally');

    for (; iterations - iteration >= 3; iteration += 3) {
      const next = new Map<string, number>();
      for (const [p, k] of counts) {
        if (!triple.has(p)) triple.set(p, three(p));
        for (const q of triple.get(p)!) next.set(q, (next.get(q) ?? 0) + k);
      }
      counts = next;
      size *= 3;
      total = sum();
      yield step('expand');
    }

    // Fewer than three iterations are left: grow each pattern on its own.
    const rest = iterations - iteration;
    if (rest) {
      total = 0;
      for (const [p, k] of counts) {
        let g = p.split('/');
        for (let i = 0; i < rest; i++) g = grow(g);
        total += k * lit(g.join(''));
      }
      for (let i = 0; i < rest; i++) size = grown(size);
      iteration = iterations;
      yield step('rest');
    }
    yield step('done');
    return total;
  };

export const five = fractal(5, 1);
export const eighteen = fractal(18, 2);
