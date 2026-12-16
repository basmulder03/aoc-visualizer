import { char } from '../../../input/focus';
import { lineStarts } from '../../../input/line-index';
import { Frame } from '../../puzzle';
import { TubesView, WINDOW } from './solver';

/** The diagram around the walker (`@`), the cells passed as `*`, and what has been found so far. */
export function draw(view: TubesView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, rows, letters, steps, heading, at } = view;
  const grid = Array.from({ length: WINDOW.rows }, (_, k) => rows[k] ?? ' ');
  const text = [...grid, ' ', `heading ${heading}`, `cells: ${steps}`, part === 1 ? `letters: ${letters.slice(-20) || '-'}` : ' '];
  return {
    panels: [{ label: '@ walker  * passed', text: text.join('\n'), fit: text.length, columns: WINDOW.columns + 2 }],
    // The path goes up and down the diagram, so nothing is dimmed.
    focus: at && { ranges: [char(input, lineStarts(input)[at[0]] + at[1])], dim: false },
  };
}
