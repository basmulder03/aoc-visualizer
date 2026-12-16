import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { ALPHABET, TallyView } from './solver';

/** Rows of rankings shown at once; more columns scroll past. */
const ROWS = 8;
/** Leading letters shown in a ranking, before the least frequent one. */
const LEADERS = 3;

/** A column's leaders and its least frequent letter, the picked one in brackets. */
function ranking(column: number[], picked: string | undefined, digits: number): string {
  // The sort is stable, so ties stay alphabetical, as the solver picks them.
  const ranked = [...ALPHABET]
    .map((letter, i) => ({ letter, n: column[i] }))
    .filter(({ n }) => n)
    .sort((a, b) => b.n - a.n);
  const cell = ({ letter, n }: (typeof ranked)[number]) => {
    const text = `${letter}${n}`;
    return (letter === picked ? `[${text}]` : ` ${text} `).padEnd(digits + 3);
  };
  const cells = ranked.slice(0, LEADERS).map(cell);
  const least = ranked.findIndex(({ n }) => n === ranked.at(-1)!.n);
  if (ranked.length > LEADERS + (least < LEADERS ? 0 : 1)) cells.push('…');
  if (least >= LEADERS) cells.push(cell(ranked[least]));
  return cells.join('');
}

/** The line being tallied; a pick rests on the tallies of all of them. */
function focus({ number, message, done }: TallyView, input: string): Focus | undefined {
  if (!number || done) return undefined;
  return message ? 'all' : { ranges: [line(input, number - 1)] };
}

export function draw(view: TallyView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { recent, number, lines, counts, message } = view;

  // The last lines read, padded so that the table below stays put.
  const read = Array.from({ length: 3 }, (_, i) => {
    const j = i - 3 + recent.length;
    return j < 0 ? '' : `${i === 2 ? '>' : ' '} ${recent[j]}`;
  });

  // With many columns, the rows follow the one picked last.
  const current = Math.max(0, message.length - 1);
  const from = Math.max(0, Math.min(current - ROWS / 2, counts.length - ROWS));
  const digits = String(Math.max(...counts.flat())).length;
  const table = counts.slice(from, from + ROWS).map((column, i) => {
    const row = ranking(column, message[from + i], digits);
    return `${String(from + i + 1).padStart(2)} ${row}`.trimEnd();
  });

  const text = [...read, '', ...table, '', 'message', `  ${message.padEnd(counts.length, '_')}`];
  return {
    panels: [{ label: `line ${number} of ${lines}`, text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
