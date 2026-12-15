import { Frame } from '../../puzzle';
import { FractalView } from './solver';

const ROWS = 9;
const CELL = 9;

/** The most common 3x3 patterns side by side, each with its count underneath. */
function patterns(view: FractalView): string[] {
  const cells = view.top.map((t) => ({ rows: t.pattern.split('/'), label: `x${t.count}` }));
  const lines = [0, 1, 2].map((y) => cells.map((c) => c.rows[y].padEnd(CELL)).join('').trimEnd());
  return [`${view.distinct} different 3x3 blocks`, 'most common:', ...lines, cells.map((c) => c.label.padEnd(CELL)).join('').trimEnd()];
}

/** The picture while it is small, else the blocks counted instead, and the rule just applied. */
export function draw(view: FractalView | undefined): Frame {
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
  return { panels: [{ label: '# lit  . dark', text: text.join('\n'), fit: text.length, columns: 36 }] };
}
