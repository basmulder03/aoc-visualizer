import { Part, Solver, Step } from '../../puzzle';

/** The table has 2ⁿ × n entries, and a run of 12 cities already takes over 135,000 steps. */
export const MAX_CITIES = 12;

export interface RouteView {
  part: Part;
  /** In order of appearance. City `i` is shown as the i-th letter. */
  cities: string[];
  /** Which set of two or more cities this is, counted from 1, and how many there are. */
  number: number;
  sets: number;
  /** The cities in the current set, as a bit mask. 0 at the start. */
  set: number;
  /** For each city, the best length through the set ending there, if known yet. */
  best: (number | undefined)[];
  /** The route being extended from `p` to `c`, and the lengths involved. */
  trying?: {
    c: number;
    p: number;
    route: number[];
    length: number;
    leg: number;
    /** What `best[S, c]` was before this route. */
    before?: number;
    kept: boolean;
  };
  /** The best route over all cities, once found. */
  answer?: { route: number[]; length: number };
}

export const letter = (city: number) => String.fromCharCode(65 + city);

const LINE = /^([A-Za-z]+) to ([A-Za-z]+) = (\d{1,6})$/;

const clip = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** The cities and the distance between each two. Blank lines are skipped. */
export function parse(input: string): { cities: string[]; distance: number[][] } {
  const ids = new Map<string, number>();
  const distance: number[][] = [];
  const id = (name: string) => {
    let found = ids.get(name);
    if (found === undefined) {
      if (ids.size === MAX_CITIES) {
        throw new Error(`Too many cities: at most ${MAX_CITIES} can be solved here`);
      }
      ids.set(name, (found = ids.size));
      distance.push([]);
    }
    return found;
  };
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    if (!match || match[1] === match[2]) {
      throw new Error(`Line ${i + 1} is not a distance between two cities: "${clip(text)}"`);
    }
    const [a, b] = [id(match[1]), id(match[2])];
    if (distance[a][b] !== undefined) {
      throw new Error(`Line ${i + 1} gives a distance a second time: "${clip(text)}"`);
    }
    distance[a][b] = distance[b][a] = Number(match[3]);
  }
  const cities = [...ids.keys()];
  if (!cities.length) throw new Error('The input has no distances');
  for (const [a, from] of cities.entries()) {
    for (const [b, to] of cities.entries()) {
      if (a < b && distance[a][b] === undefined) {
        throw new Error(`No distance between ${clip(from)} and ${clip(to)}`);
      }
    }
  }
  return { cities, distance };
}

/** Held–Karp: the best route through a set of cities extends one through a smaller set. */
export function routes(part: Part): Solver<RouteView> {
  return function* (input) {
    const { cities, distance } = parse(input);
    const n = cities.length;
    const all = (1 << n) - 1;
    const sets = all - n;
    const better = (a: number, b: number) => (part === 1 ? a < b : a > b);
    // Both indexed by `set * n + end`. -1 means not known.
    const best = new Float64Array((all + 1) * n).fill(-1);
    const previous = new Int8Array((all + 1) * n).fill(-1);
    for (let c = 0; c < n; c++) best[(1 << c) * n + c] = 0;

    const members = (set: number) => cities.map((_, c) => c).filter((c) => set & (1 << c));
    const letters = (set: number) => members(set).map(letter).join('');
    const route = (set: number, end: number) => {
      const found = [];
      for (let c = end; c >= 0; ) {
        found.unshift(c);
        const before = previous[set * n + c];
        set &= ~(1 << c);
        c = before;
      }
      return found;
    };
    let number = 0;
    const step = (
      line: string,
      set: number,
      vars: Step['vars'],
      more: Pick<RouteView, 'trying' | 'answer'> = {},
    ): Step<RouteView> => {
      const values = cities.map((_, c) => {
        const value = set ? best[set * n + c] : 0;
        return value < 0 ? undefined : value;
      });
      return { line, vars, view: { part, cities, number, sets, set, best: values, ...more } };
    };

    yield step('start', 0, {});
    for (let set = 1; set <= all; set++) {
      if ((set & (set - 1)) === 0) continue; // a single city
      number++;
      for (const c of members(set)) {
        const rest = set & ~(1 << c);
        const here = set * n + c;
        for (const p of members(rest)) {
          const length = best[rest * n + p];
          const leg = distance[p][c];
          const d = length + leg;
          const before = best[here] < 0 ? undefined : best[here];
          const trying = { c, p, route: route(rest, p), length, leg, before, kept: false };
          const vars = { S: letters(set), c: letter(c), p: letter(p), d };
          yield step('try', set, vars, { trying });
          if (before === undefined || better(d, before)) {
            best[here] = d;
            previous[here] = p;
            yield step('keep', set, vars, { trying: { ...trying, kept: true } });
          }
        }
      }
    }
    let end = 0;
    for (let c = 1; c < n; c++) if (better(best[all * n + c], best[all * n + end])) end = c;
    const length = best[all * n + end];
    yield step('done', all, { S: letters(all), c: letter(end) }, {
      answer: { route: route(all, end), length },
    });
    return length;
  };
}
