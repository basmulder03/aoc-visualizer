import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { TrianglesView } from './solver';

/** The two shorter sides reach each other over the longest one, or fall short. */
const CLOSED = ['    /\\', '   /  \\', '  /    \\', ' /______\\'];
const OPEN = ['', '', '  /    \\', ' /______\\'];

export function draw(view: TrianglesView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: OPEN.join('\n') }], input: drawContext(input, -1) };
  const { part, rows, first, lines, pick, checked, count } = view;

  const marked = (row: number, column: number) => pick === (part === 1 ? row : column);
  const table = rows.map((sides, row) =>
    sides
      .map((n, column) => {
        const side = String(n).padStart(4);
        return marked(row, column) ? `[${side}]` : ` ${side} `;
      })
      .join(''),
  );

  let verdict = ['', '', ...OPEN.map(() => '')];
  if (pick >= 0) {
    const [a, b, c] = (part === 1 ? [...rows[pick]] : rows.map((row) => row[pick])).sort(
      (x, y) => x - y,
    );
    const passed = a + b > c;
    verdict = [
      `${a} + ${b} = ${a + b} ${passed ? '>' : '<='} ${c}`,
      passed ? 'can be a triangle' : 'cannot be a triangle',
      ...(passed ? CLOSED : OPEN),
    ];
  }
  const last = first + rows.length - 1;
  return {
    panels: [
      { label: `lines ${first}-${last} of ${lines}`, text: table.join('\n') },
      { label: `${count} of ${checked} checked can be`, text: verdict.join('\n') },
    ],
    input: drawContext(input, view.index),
  };
}
