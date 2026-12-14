import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, well above a real one, so that a run stays short. */
export const MAX_LINES = 20_000;
export const MAX_LINKS_PER_LINE = 1000;
export const MAX_LINKS = 200_000;
export const MAX_PROGRAMS = 40_000;
const MAX_ID = 999_999_999;
/** The map has one cell for a program, or for a bucket of them when there are more programs than cells. */
export const WIDTH = 28;
export const ROWS = 16;

export interface GroupView {
  part: Part;
  /** One string of WIDTH characters per row, ROWS rows. `.` none seen, `o` some, `#` all, `*` all, current group. */
  map: readonly string[];
  /** The program being looked at, -1 if none, and the ones it is connected to. */
  current: number;
  links: readonly number[];
  /** Programs waiting on the stack, in the current group, and (part 2) groups found so far. */
  waiting: number;
  size: number;
  groups: number;
  /** Where in the input the line of the current program starts, -1 if none. */
  index: number;
}

interface Pipes {
  /** Program numbers, ascending. */
  ids: number[];
  /** For each program (by place in `ids`), the places of the ones it is connected to. */
  links: number[][];
  /** Where each program's first line starts in the input, -1 if it has none. */
  starts: number[];
}

/** Reads `A <-> B, C` lines. Every program named anywhere counts, and a pipe goes both ways. */
export function parse(input: string): Pipes {
  const lines: { id: number; to: number[]; start: number }[] = [];
  const known = new Set<number>();
  let total = 0;
  let number = 1;
  let end = 0;
  for (const { 0: line, index } of input.matchAll(/[^\r\n]+/g)) {
    number += input.slice(end, index).split('\n').length - 1;
    end = index + line.length;
    if (!line.trim()) continue;
    const found = /^\s*(\d{1,9})\s*<->\s*(\d{1,9}(?:\s*,\s*\d{1,9})*)\s*$/.exec(line);
    if (!found) {
      throw new Error(
        `Line ${number} is not "A <-> B, C" with numbers up to ${MAX_ID}: ${line.slice(0, 30)}`,
      );
    }
    if (lines.length >= MAX_LINES) throw new Error(`More than ${MAX_LINES} lines`);
    const to = found[2].split(',').map(Number);
    if (to.length > MAX_LINKS_PER_LINE) {
      throw new Error(`Line ${number} lists more than ${MAX_LINKS_PER_LINE} programs`);
    }
    total += to.length;
    if (total > MAX_LINKS) throw new Error(`More than ${MAX_LINKS} connections`);
    lines.push({ id: Number(found[1]), to, start: index });
    known.add(Number(found[1]));
    for (const id of to) known.add(id);
    if (known.size > MAX_PROGRAMS) throw new Error(`More than ${MAX_PROGRAMS} programs`);
  }
  if (!lines.length) throw new Error('The input must be one line per program, like "0 <-> 2, 3"');
  const ids = [...known].sort((a, b) => a - b);
  const place = new Map(ids.map((id, i) => [id, i]));
  const links = ids.map(() => [] as number[]);
  const starts = ids.map(() => -1);
  for (const { id, to, start } of lines) {
    const a = place.get(id)!;
    if (starts[a] < 0) starts[a] = start;
    for (const other of to) {
      const b = place.get(other)!;
      links[a].push(b);
      links[b].push(a);
    }
  }
  return { ids, links, starts };
}

/** Part 1: the size of the group of program 0. Part 2: how many groups there are. */
export function groups(part: Part): Solver<GroupView> {
  return function* (input) {
    const { ids, links, starts } = parse(input);
    const n = ids.length;
    if (part === 1 && ids[0] !== 0) throw new Error('There is no program 0');

    // Map cell of each program, how many programs each cell stands for, how many are seen.
    const cells = Math.min(n, WIDTH * ROWS);
    const cellOf = (i: number) => Math.floor((i * cells) / n);
    const total = new Int32Array(cells);
    for (let i = 0; i < n; i++) total[cellOf(i)]++;
    const now = new Int32Array(cells);
    const before = new Int32Array(cells);

    const seen = new Uint8Array(n);
    const stack: number[] = [];
    let current = -1;
    let size = 0;
    let count = 0;

    // The map rows, changed one cell at a time. Steps share the rows until they change.
    let map: readonly string[] = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: WIDTH }, (_, x) => (r * WIDTH + x < cells ? '.' : ' ')).join(''),
    );
    const touched: number[] = [];
    const refresh = (c: number) => {
      const some = now[c] + before[c];
      let char = '.';
      if (c === (current < 0 ? -1 : cellOf(current))) char = '@';
      else if (some) char = some < total[c] ? 'o' : now[c] && part === 2 ? '*' : '#';
      const [r, x] = [Math.floor(c / WIDTH), c % WIDTH];
      if (map[r][x] !== char) map = map.with(r, map[r].slice(0, x) + char + map[r].slice(x + 1));
    };
    const look = (i: number) => {
      const was = current < 0 ? -1 : cellOf(current);
      current = i;
      if (was >= 0) refresh(was);
      if (i >= 0) refresh(cellOf(i));
    };
    const step = (line: string): Step<GroupView> => {
      const vars: Step['vars'] = { size, waiting: stack.length };
      if (current >= 0) vars['p'] = ids[current];
      if (part === 2) vars['groups'] = count;
      return {
        line,
        vars,
        view: {
          part,
          map,
          current: current < 0 ? -1 : ids[current],
          links: current < 0 ? [] : [...new Set(links[current])].map((i) => ids[i]),
          waiting: stack.length,
          size,
          groups: count,
          index: current < 0 ? -1 : starts[current],
        },
      };
    };
    const see = (i: number) => {
      seen[i] = 1;
      now[cellOf(i)]++;
      touched.push(cellOf(i));
      refresh(cellOf(i));
      size++;
      stack.push(i);
    };

    function* search(from: number, first: string) {
      see(from);
      yield step(first);
      while (stack.length) {
        look(stack.pop()!);
        yield step('visit');
        let pushed = false;
        for (const next of links[current]) {
          if (seen[next]) continue;
          see(next);
          pushed = true;
        }
        if (pushed) yield step('push');
      }
      look(-1);
    }

    if (part === 1) {
      yield* search(0, 'start');
      yield step('done');
      return size;
    }
    for (let p = 0; p < n; p++) {
      if (seen[p]) continue;
      count++;
      size = 0;
      yield* search(p, 'group');
      for (const c of new Set(touched)) {
        before[c] += now[c];
        now[c] = 0;
        refresh(c);
      }
      touched.length = 0;
    }
    yield step('done');
    return count;
  };
}
