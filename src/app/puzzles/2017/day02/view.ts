import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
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

/** The numbers being looked at, or else the whole row. */
function focus({ row, started, done, index, divisorIndex }: SheetView, input: string): Focus | undefined {
  if (!started || done) return undefined;
  if (index < 0) return { ranges: [line(input, row)] };
  const number = (start: number) => {
    const word = /\S+/y;
    word.lastIndex = start;
    word.test(input);
    return [start, word.lastIndex] as const;
  };
  return { ranges: [index, divisorIndex].filter((i) => i >= 0).map(number) };
}

export function draw(view: SheetView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, row, rows, n, cells, from, sorted, total, done } = view;
  const range = `${from + 1}-${from + cells.length} of ${n}`;
  const text = [
    done ? `all ${rows} rows done` : `row ${row + 1} of ${rows}`,
    `${sorted ? 'sorted' : 'numbers'} ${range}`,
    ...grid(view),
    ...findings(view),
    `total ${total}`,
  ];
  const label = part === 1 ? '* read  < low  > high' : '/ divisor  ? tried';
  const panel = { label, text: text.join('\n'), fit: text.length };
  return { panels: [panel], focus: focus(view, input) };
}
