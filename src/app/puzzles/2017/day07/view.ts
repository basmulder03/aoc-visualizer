import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { SHOWN, TowerRow, TowerView } from './solver';

const WIDTH = 30;
const clip = (text: string, width = WIDTH) =>
  text.length > width ? `${text.slice(0, width - 1)}…` : text;

/** Part 1: a line of the input. Part 2: a program's own weight and its total. */
function line(part: number, { mark, name, weight, total, holds }: TowerRow): string {
  if (part === 1) return clip(`${mark} ${name} (${weight})${holds ? ` -> ${holds}` : ''}`);
  const sum = total === undefined ? '' : String(total);
  return `${mark} ${clip(name, 8).padEnd(8)} ${String(weight).padStart(7)} ${sum.padStart(11)}`.trimEnd();
}

export function draw(view: TowerView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, head, rows, note, index } = view;
  const text = [
    clip(head),
    ...(part === 1 ? [] : ['  name      weight       total']),
    // Spaces keep empty lines in a `<pre>`.
    ...Array.from({ length: SHOWN }, (_, k) => (rows[k] ? line(part, rows[k]) : ' ')),
    clip(note),
  ];
  const label = part === 1 ? '> now, * held by another' : 'total = own + all it holds';
  return {
    panels: [{ label, text: text.join('\n'), fit: text.length }],
    input: drawContext(input, index),
  };
}
