import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, well above a real one. They keep every total an exact number. */
export const MAX_PROGRAMS = 10_000;
export const MAX_WEIGHT = 1_000_000;
/** The programs shown at once. */
export const SHOWN = 9;

export interface Tower {
  names: string[];
  weights: number[];
  /** What each program holds, as positions in the input. */
  kids: number[][];
  /** -1 for the bottom program. */
  parent: number[];
  root: number;
  /** Every program, the bottom one first, then level by level. */
  order: number[];
  /** Where in the input each program's line starts. */
  starts: number[];
}

export interface TowerRow {
  mark: string;
  name: string;
  weight: number;
  /** Weight of the program and all above it, once summed (part 2). */
  total?: number;
  /** The first of the names the line lists (part 1). */
  holds?: string;
}

export interface TowerView {
  part: Part;
  head: string;
  rows: readonly TowerRow[];
  note: string;
  /** Where in the input the current program's line starts, -1 if none. */
  index: number;
}

const short = (name: string) => (name.length > 20 ? `${name.slice(0, 19)}…` : name);

/** Reads the list and checks that it is one tower. */
export function parse(input: string): Tower {
  const names: string[] = [];
  const weights: number[] = [];
  const lists: string[][] = [];
  const starts: number[] = [];
  const ids = new Map<string, number>();
  for (const { 0: line, index } of input.matchAll(/.+/g)) {
    if (!line.trim()) continue;
    const found = /^\s*([a-z]+)\s*\((\d+)\)\s*(?:->(\s*[a-z]+\s*(?:,\s*[a-z]+\s*)*))?$/i.exec(
      line.trimEnd(),
    );
    const weight = Number(found?.[2]);
    if (!found || weight < 1 || weight > MAX_WEIGHT)
      throw new Error(
        `Not "name (weight)" or "name (weight) -> a, b", weight 1 to ${MAX_WEIGHT}: ${line.slice(0, 40)}`,
      );
    const name = found[1];
    if (ids.has(name)) throw new Error(`Listed twice: ${short(name)}`);
    ids.set(name, names.length);
    names.push(name);
    weights.push(weight);
    lists.push(found[3]?.split(',').map((child) => child.trim()) ?? []);
    starts.push(index);
    if (names.length > MAX_PROGRAMS) throw new Error(`Too many programs: at most ${MAX_PROGRAMS}`);
  }
  if (!names.length) throw new Error('The input must be one program per line');

  const parent = names.map(() => -1);
  const kids = lists.map((list, p) =>
    list.map((name) => {
      const child = ids.get(name);
      if (child === undefined) throw new Error(`No line for ${short(name)}`);
      if (parent[child] >= 0) throw new Error(`${short(name)} is held twice`);
      parent[child] = p;
      return child;
    }),
  );
  const roots = names.map((_, p) => p).filter((p) => parent[p] < 0);
  if (roots.length > 1)
    throw new Error(
      `More than one bottom program: ${short(names[roots[0]])} and ${short(names[roots[1]])}`,
    );
  // A loop, not recursion: a tower can be thousands of programs high.
  const order = [...roots];
  for (let i = 0; i < order.length; i++) for (const child of kids[order[i]]) order.push(child);
  // With at most one holder each, whatever the bottom program does not reach is in a circle.
  if (order.length < names.length) throw new Error('Some programs hold each other in a circle');
  return { names, weights, kids, parent, root: roots[0], order, starts };
}

/** The rows around position `at` of `list`. */
function around(list: readonly number[], at: number, row: (p: number) => TowerRow): TowerRow[] {
  const from = Math.max(0, Math.min(at - (SHOWN >> 1), list.length - SHOWN));
  return list.slice(from, from + SHOWN).map(row);
}

/** Finds the bottom program (part 1), or what the one wrong weight should be (part 2). */
export function tower(part: Part): Solver<TowerView> {
  return function* (input) {
    const { names, weights, kids, parent, root, order, starts } = parse(input);
    const n = names.length;
    const all = names.map((_, p) => p);
    const step = (
      line: string,
      vars: Step['vars'],
      head: string,
      rows: TowerRow[],
      note = ' ',
      at = -1,
    ): Step<TowerView> => ({
      line,
      vars,
      view: { part, head, rows, note, index: at < 0 ? -1 : starts[at] },
    });

    if (part === 1) {
      const listed = new Set<number>();
      const lines = (at: number) =>
        around(all, at, (p) => ({
          mark: `${p === at ? '>' : ' '}${listed.has(p) ? '*' : ' '}`,
          name: names[p],
          weight: weights[p],
          holds: kids[p]
            .slice(0, 8)
            .map((child) => names[child])
            .join(', '),
        }));
      yield step('start', {}, `${n} programs`, lines(0));
      for (let p = 0; p < n; p++) {
        for (const child of kids[p]) listed.add(child);
        const vars = { program: names[p], listed: listed.size };
        yield step(
          'read',
          vars,
          `line ${p + 1} of ${n}`,
          lines(p),
          `it holds ${kids[p].length}`,
          p,
        );
      }
      for (let p = 0; ; p++) {
        const vars = { p: names[p], listed: listed.size };
        const head = `looking: ${p + 1} of ${n}`;
        const held = listed.has(p);
        yield step('check', vars, head, lines(p), held ? 'held by another' : 'held by none', p);
        if (held) continue;
        yield step('done', vars, head, lines(p), `bottom: ${short(names[p])}`, p);
        return names[p];
      }
    }

    const total = [...weights];
    const done = new Array<boolean>(n).fill(false);
    const row = (p: number, marked: number, shown = true): TowerRow => ({
      mark: p === marked ? '>' : ' ',
      name: names[p],
      weight: weights[p],
      total: shown ? total[p] : undefined,
    });
    // Leaves first is `order` backwards.
    const leaves = [...order].reverse();
    /** The programs that `q` shares a holder with, `q` marked. */
    const family = (q: number, marked = q) => {
      const members = parent[q] < 0 ? [q] : kids[parent[q]];
      return around(members, members.indexOf(marked), (p) => row(p, marked));
    };

    yield step(
      'start',
      { root: names[root] },
      `${n} programs`,
      around(leaves, 0, (p) => row(p, -1, false)),
    );
    let odd = -1;
    for (let i = 0; i < n; i++) {
      const p = leaves[i];
      let differ = false;
      for (const child of kids[p]) {
        total[p] += total[child];
        differ ||= total[child] !== total[kids[p][0]];
      }
      done[p] = true;
      const head = `summed ${i + 1} of ${n}`;
      const rows = around(leaves, i, (q) => row(q, p, done[q]));
      const vars = { p: names[p], total: total[p] };
      yield step('sum', vars, head, rows, `it holds ${kids[p].length}`, p);
      if (differ && odd < 0) {
        odd = p;
        const first = kids[p][0];
        yield step(
          'found',
          { f: names[p] },
          `held by ${short(names[p])}`,
          family(first, -1),
          'totals differ',
          p,
        );
      }
    }
    if (odd < 0) throw new Error('The tower is already balanced: no weight to correct');

    const several = () => new Error('No single weight can balance this tower');
    const above = kids[odd];
    const head = `held by ${short(names[odd])}`;
    /** The programs held by f that could be at fault, and what each would have to gain. */
    let tops: [number, number][];
    if (above.length > 2) {
      const [a, b, c] = above.map((p) => total[p]);
      const usual = a === b || a === c ? a : b;
      const unlike = above.filter((p) => total[p] !== usual);
      if (unlike.length !== 1) throw several();
      const w = unlike[0];
      const d = usual - total[w];
      tops = [[w, d]];
      yield step('odd', { w: names[w], d }, head, family(w), 'unlike the others', w);
    } else {
      const [a, b] = above;
      const gap = total[b] - total[a];
      let q = odd;
      const climb = () =>
        step('climb', { q: names[q] }, 'going down', family(q), 'an only child?', q);
      yield climb();
      while (parent[q] >= 0 && kids[parent[q]].length === 1) {
        q = parent[q];
        yield climb();
      }
      if (parent[q] >= 0) {
        const s = kids[parent[q]].find((p) => p !== q)!;
        const d = total[s] - total[q];
        yield step(
          'sibling',
          { q: names[q], s: names[s], d },
          'beside q',
          family(q),
          `q needs ${d}`,
          q,
        );
        if (Math.abs(d) !== Math.abs(gap)) throw several();
        tops = [[d === gap ? a : b, d]];
      } else {
        // Nothing to compare with: either of the two, if its weight can stay positive.
        tops = [
          [a, gap],
          [b, -gap],
        ];
      }
    }
    // A program held alone by one of these could be at fault just as well.
    const fits: [number, number][] = [];
    for (const [top, change] of tops) {
      for (let p = top; ; p = kids[p][0]) {
        if (weights[p] + change > 0) fits.push([p, change]);
        if (kids[p].length !== 1) break;
      }
    }
    if (!fits.length) throw several();
    // Only the weight is asked for, so candidates that agree on it are one answer.
    const value = ([p, change]: [number, number]) => weights[p] + change;
    const other = fits.find((fit) => value(fit) !== value(fits[0]));
    if (other)
      throw new Error(
        `Two answers: ${short(names[fits[0][0]])} or ${short(names[other[0]])} could be wrong, nothing tells which`,
      );
    const [wrong, d] = fits[0];
    if (above.length === 2)
      yield step('pick', { w: names[wrong], d }, head, family(wrong), 'd balances this one', wrong);

    // Shown from here on with the corrected weight.
    weights[wrong] += d;
    for (let p = wrong; p >= 0; p = parent[p]) total[p] += d;
    if (kids.some((list) => list.some((p) => total[p] !== total[list[0]]))) throw several();
    const vars = { w: names[wrong], d };
    yield step('verify', vars, head, family(wrong), 'now all balance', wrong);
    const answer = weights[wrong];
    yield step('done', vars, head, family(wrong), `should weigh ${answer}`, wrong);
    return answer;
  };
}
