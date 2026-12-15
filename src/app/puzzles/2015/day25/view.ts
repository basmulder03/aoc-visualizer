import { Frame } from '../../puzzle';
import { CodeView } from './solver';

const SIDE = 4;

/** The first cells as they are filled, then the exponent's bits as they are used up. */
export function draw(view: CodeView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  if (view.part === 2) {
    const text = 'There is no part 2.\n\nDay 25 has one puzzle only:\nthe story just ends here.';
    return { panels: [{ label: 'the end', text }] };
  }
  const { row, column, cells, diagonal, index, exponent, bit, power, result, code } = view;
  const grid = Array.from({ length: SIDE }, (_, r) => {
    const codes = Array.from({ length: SIDE }, (_, c) => {
      // Cells past the fourth diagonal are never filled here.
      const d = r + c + 1;
      const at = (d * (d - 1)) / 2 + c;
      return (d <= SIDE ? String(cells[at] ?? '.') : '').padStart(9);
    });
    return `${r + 1} ${codes.join('')}`.trimEnd();
  });
  const bits = index ? (index - 1).toString(2) : '';
  const lines = [
    `  ${[1, 2, 3, 4].map((c) => String(c).padStart(9)).join('')}`,
    ...grid,
    '',
    `target  row ${row}  column ${column}`,
    diagonal ? `diagonal  ${diagonal}` : '',
    index ? `index     ${index}` : '',
    '',
    bits ? `n-1 ${bits}` : '',
    exponent > 0 ? `${' '.repeat(4 + bits.length - 1 - bit)}^` : '',
    exponent < 0 ? '' : `b  ${power}`,
    exponent < 0 ? '' : `r  ${result}`,
    code === undefined ? '' : `code  ${code}`,
  ];
  return {
    panels: [{ label: 'the code grid', text: lines.join('\n'), fit: lines.length, columns: 38 }],
    input: `row ${row}, column ${column}`,
  };
}
