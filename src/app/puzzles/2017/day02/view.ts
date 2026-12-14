import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { SheetView, SHOWN } from './solver';

const PER_LINE = 4;

/** The page of the row, each number followed by its mark. Spaces keep empty lines in a `<pre>`. */
function grid({ part, cells, from, at, divisor, low, high }: SheetView): string[] {
  const mark = (value: number, i: number) => {
    if (part === 2) return i === divisor ? '/' : i === at ? '?' : ' ';
    return i === at ? '*' : value === low ? '<' : value === high ? '>' : ' ';
  };
  return Array.from({ length: SHOWN / PER_LINE }, (_, line) => {
    const start = line * PER_LINE;
    const text = cells
      .slice(start, start + PER_LINE)
      .map((value, k) => `${String(value).padStart(6)}${mark(value, from + start + k)}`);
    return text.join('') || ' ';
  });
}

/** What the current row has given so far. */
function findings({ part, low, high, trial, pair }: SheetView): string[] {
  if (part === 1) {
    if (low === undefined) return [' ', ' '];
    return [`low ${low}  high ${high}`, `difference ${high! - low}`];
  }
  const tried = trial ? `${trial[1]} / ${trial[0]}: ${trial[1] % trial[0] ? 'no' : 'yes'}` : ' ';
  return [tried, pair ? `pair ${pair[1]} / ${pair[0]} = ${pair[1] / pair[0]}` : ' '];
}

export function draw(view: SheetView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, row, rows, n, cells, from, sorted, total, done, index } = view;
  const range = `${from + 1}-${from + cells.length} of ${n}`;
  const text = [
    done ? `all ${rows} rows done` : `row ${row + 1} of ${rows}`,
    `${sorted ? 'sorted' : 'numbers'} ${range}`,
    ...grid(view),
    ...findings(view),
    `total ${total}`,
  ];
  const label = part === 1 ? '* read  < low  > high' : '/ divisor  ? tried';
  return { panels: [{ label, text: text.join('\n'), fit: text.length }], input: drawContext(input, index) };
}
