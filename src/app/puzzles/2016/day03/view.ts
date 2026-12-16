import { line, lines as linesOf } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { TrianglesView } from './solver';

/** The block as it is taken, then the line (part 1) or the column of numbers (part 2) checked. */
function focus(view: TrianglesView, input: string): Focus | undefined {
  const { part, rows, first, pick, index, done } = view;
  if (index < 0 || done) return undefined;
  if (pick < 0) return { ranges: linesOf(input, first - 1, rows.length) };
  if (part === 1) return { ranges: [line(input, first - 1 + pick)] };
  return {
    ranges: linesOf(input, first - 1, rows.length).map(([start, end]) => {
      const word = [...input.slice(start, end).matchAll(/\S+/g)][pick];
      return [start + word.index, start + word.index + word[0].length] as const;
    }),
  };
}

export function draw(view: TrianglesView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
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
    focus: focus(view, input),
  };
}
