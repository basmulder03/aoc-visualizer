import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { FractalView, parse } from './solver';

const ROWS = 9;
const CELL = 9;

/** The most common 3x3 patterns side by side, each with its count underneath. */
function patterns(view: FractalView): string[] {
  const cells = view.top.map((t) => ({ rows: t.pattern.split('/'), label: `x${t.count}` }));
  const lines = [0, 1, 2].map((y) => cells.map((c) => c.rows[y].padEnd(CELL)).join('').trimEnd());
  return [`${view.distinct} different 3x3 blocks`, 'most common:', ...lines, cells.map((c) => c.label.padEnd(CELL)).join('').trimEnd()];
}

let cached: { input: string; lineOf: Map<string, number> } | undefined;

/** The line of the rule just applied, which may match it turned or flipped. */
function focus({ rule }: FractalView, input: string): Focus | undefined {
  if (!rule) return undefined;
  if (cached?.input !== input) {
    const lineOf = new Map<string, number>();
    const rules = input.split('\n').filter((text) => text.trim());
    // As in `parse` of the whole input, a later rule wins.
    rules.forEach((text, n) => {
      for (const block of parse(text).keys()) lineOf.set(block, n);
    });
    cached = { input, lineOf };
  }
  const n = cached.lineOf.get(rule.split(' ')[0])!;
  // Rules are looked up in no order, so the rest of the input stays as readable.
  return { ranges: [line(input, n)], dim: false };
}

/** The picture while it is small, else the blocks counted instead, and the rule just applied. */
export function draw(view: FractalView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const body = view.grid ? [...view.grid] : patterns(view);
  const text = [
    `iteration ${view.iteration}/${view.of}`,
    `size ${view.size}x${view.size}  lit ${view.lit}`,
    '',
    ...body,
    ...Array(Math.max(0, ROWS - body.length)).fill(''),
    '',
    view.rule ?? '',
  ];
  return {
    panels: [{ label: '# lit  . dark', text: text.join('\n'), fit: text.length, columns: 36 }],
    focus: focus(view, input),
  };
}
