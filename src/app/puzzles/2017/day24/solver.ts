import { Solver, Step } from '../../puzzle';

/** Extensions shown one by one before sampling, then one in this many (doubling every SAMPLES samples). */
const SLOW_NODES = 60;
const SAMPLE_EVERY = 1000;
const SAMPLES = 50;
/** New bests shown as steps; later ones are only seen in the next sampled step. */
const MAX_BEST_STEPS = 50;

export interface BridgeView {
  part: 1 | 2;
  /** Number of components, and the length of the longest `a/b` text, to size the picture. */
  count: number;
  width: number;
  nodes: number;
  strength: number;
  length: number;
  bestStrength: number;
  bestLength: number;
  /** Components as `open/far`, from the starting port. */
  current: readonly string[];
  best: readonly string[];
  /** The components of `current`, counted from 0 as listed in the input. */
  path: readonly number[];
}

function parse(input: string): [number, number][] {
  const parts = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text, i): [number, number] => {
      const m = /^(\d+)\/(\d+)$/.exec(text);
      if (!m) throw new Error(`Line ${i + 1}: "${text}" is not a/b with two whole numbers`);
      return [Number(m[1]), Number(m[2])];
    });
  if (!parts.some(([a, b]) => a === 0 || b === 0)) throw new Error('No component has a port of 0 to start from');
  return parts;
}

/**
 * Depth-first search over every bridge from port 0, with an explicit stack. One search finds both answers:
 * part 1 keeps the strongest bridge, part 2 the strongest of the longest.
 */
export function* bridges(input: string, longest: boolean): Generator<Step<BridgeView>, number, void> {
  const parts = parse(input);
  const adjacent = new Map<number, number[]>();
  parts.forEach(([a, b], i) => {
    for (const port of a === b ? [a] : [a, b]) adjacent.set(port, [...(adjacent.get(port) ?? []), i]);
  });
  const used = new Uint8Array(parts.length);
  const width = Math.max(...parts.map(([a, b]) => `${a}/${b}`.length));
  // Per depth: the open port, the next candidate in its list, the strength so far; and the component used.
  const ports = [0];
  const next = [0];
  const sums = [0];
  const path: number[] = [];
  const text = (i: number, port: number) => (parts[i][0] === port ? `${port}/${parts[i][1]}` : `${port}/${parts[i][0]}`);
  const chain = () => path.map((c, d) => text(c, ports[d]));

  let nodes = 0;
  let bestStrength = 0;
  let bestLength = 0;
  let best: string[] = [];
  let bestSteps = 0;
  let every = SAMPLE_EVERY;
  let samples = 0;
  const step = (line: string): Step<BridgeView> => ({
    line,
    vars: { nodes, best: bestStrength },
    view: {
      part: longest ? 2 : 1, count: parts.length, width, nodes,
      strength: sums[path.length], length: path.length, bestStrength, bestLength, current: chain(), best: [...best], path: [...path],
    },
  });

  yield step('start');
  for (let depth = 0; depth >= 0; ) {
    const list = adjacent.get(ports[depth]) ?? [];
    let k = next[depth];
    while (k < list.length && used[list[k]]) k++;
    if (k === list.length) {
      if (depth > 0) {
        used[path.pop()!] = 0;
        if (nodes <= SLOW_NODES) yield step('backtrack');
      }
      depth--;
      continue;
    }
    next[depth] = k + 1;
    const c = list[k];
    const [a, b] = parts[c];
    used[c] = 1;
    path.push(c);
    ports[depth + 1] = ports[depth] === a ? b : a;
    next[depth + 1] = 0;
    sums[depth + 1] = sums[depth] + a + b;
    depth++;
    nodes++;
    const better = longest
      ? depth > bestLength || (depth === bestLength && sums[depth] > bestStrength)
      : sums[depth] > bestStrength;
    let sampled = nodes <= SLOW_NODES;
    if (!sampled && nodes % every === 0) {
      sampled = true;
      if (++samples % SAMPLES === 0) every *= 2;
    }
    if (better) {
      bestStrength = sums[depth];
      bestLength = depth;
      best = chain();
    }
    if (sampled) yield step('extend');
    if (better && bestSteps++ < MAX_BEST_STEPS) yield step('best');
  }
  yield step('done');
  return bestStrength;
}

/** Part 1: the strength of the strongest bridge. */
export const strongest: Solver<BridgeView> = (input) => bridges(input, false);

/** Part 2: the strength of the strongest among the longest bridges. */
export const longest: Solver<BridgeView> = (input) => bridges(input, true);
