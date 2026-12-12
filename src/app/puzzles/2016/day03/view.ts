import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { TrianglesView } from './solver';

export function draw(view: TrianglesView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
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

  let verdict = '';
  if (pick >= 0) {
    const [a, b, c] = (part === 1 ? [...rows[pick]] : rows.map((row) => row[pick])).sort(
      (x, y) => x - y,
    );
    const passed = a + b > c;
    verdict = `${a} + ${b} = ${a + b} ${passed ? '>' : '<='} ${c}\n${
      passed ? 'can be a triangle' : 'cannot be a triangle'
    }`;
  }
  const last = first + rows.length - 1;
  return {
    panels: [
      { label: `lines ${first}-${last} of ${lines}`, text: table.join('\n') },
      { label: `${count} of ${checked} checked can be triangles`, text: verdict },
    ],
    input: drawContext(input, view.index),
  };
}
