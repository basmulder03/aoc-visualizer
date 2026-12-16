import { Part, Solver, Step } from '../../puzzle';

/** Nodes that get steps; after that the walk runs on and one step sums it up. */
export const DETAIL_STEPS = 40;
/** Visited nodes the outline shows. */
export const OUTLINE_ROWS = 8;

export interface OutlineRow {
  depth: number;
  /** The key or index the node sits under, empty for the document itself. */
  label: string;
  /** How the node reads: a number, a quoted string, or `[n]` / `{n}` for a container. */
  text: string;
  /** What was done with it: `+n` or `-n` added, `skipped`, `open` for a container whose children are queued, else empty. */
  note: string;
}

export interface WalkView {
  part: Part;
  /** The last nodes visited, the current one last. */
  outline: OutlineRow[];
  total: number;
  /** Nodes visited so far, and objects skipped for having a "red" value. */
  visited: number;
  skipped: number;
  /** True for the step that sums up the nodes that were not shown. */
  summary: boolean;
  done: boolean;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
interface Item {
  node: Json;
  depth: number;
  label: string;
}

const isObject = (node: Json): node is { [key: string]: Json } =>
  typeof node === 'object' && node !== null && !Array.isArray(node);

const describe = (node: Json): string => {
  if (typeof node === 'string') return JSON.stringify(node.length > 12 ? node.slice(0, 11) + '…' : node);
  if (Array.isArray(node)) return `[${node.length}]`;
  if (isObject(node)) return `{${Object.keys(node).length}}`;
  return String(node);
};

/** Walking the parsed document with a stack of nodes still to visit, adding up the numbers. */
export function walk(part: Part): Solver<WalkView> {
  return function* (input) {
    let root: Json;
    try {
      root = JSON.parse(input) as Json;
    } catch (e) {
      throw new Error(`The input is not valid JSON: ${e instanceof Error ? e.message : String(e)}`);
    }
    let total = 0;
    let visited = 0;
    let skipped = 0;
    const outline: OutlineRow[] = [];
    const step = (line: string, summary = false): Step<WalkView> => ({
      line,
      vars: { total, visited },
      view: { part, outline: outline.map((row) => ({ ...row })), total, visited, skipped, summary, done: line === 'done' },
    });
    const stack: Item[] = [{ node: root, depth: 0, label: '' }];
    while (stack.length > 0) {
      const { node, depth, label } = stack.pop()!;
      visited++;
      const shown = visited <= DETAIL_STEPS;
      if (shown) {
        outline.push({ depth, label, text: describe(node), note: '' });
        if (outline.length > OUTLINE_ROWS) outline.shift();
        yield step('pop');
      }
      const row = outline.at(-1)!;
      if (typeof node === 'number') {
        total += node;
        row.note = `${node < 0 ? '' : '+'}${node}`;
        if (shown) yield step('add');
      } else if (part === 2 && isObject(node) && Object.values(node).includes('red')) {
        skipped++;
        row.note = 'skipped';
        if (shown) yield step('skip');
      } else if (typeof node === 'object' && node !== null) {
        // Pushed in reverse, so the children come off in the order they are written.
        const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v] as const) : Object.entries(node);
        for (let i = entries.length - 1; i >= 0; i--) {
          stack.push({ node: entries[i][1], depth: depth + 1, label: entries[i][0] });
        }
        row.note = 'open';
        if (shown) yield step('push');
      }
    }
    if (visited > DETAIL_STEPS) yield step('loop', true);
    yield step('done');
    return total;
  };
}
