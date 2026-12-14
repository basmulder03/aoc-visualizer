import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { HexView, Spot } from './solver';

/** The map of the walk: `.` walked over, `S` start, `F` furthest, `@` here. */
export function draw(view: HexView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, number, count, token, distance, furthest, far } = view;
  const map = [...view.map];
  const put = ([x, y]: Spot, c: string) => (map[y] = map[y].slice(0, x) + c + map[y].slice(x + 1));
  // Later ones cover earlier ones.
  put(view.start, 'S');
  if (far && furthest) put(far, 'F');
  put(view.at, '@');

  const lines = [
    `step ${number} of ${count}${token && `: ${token}`}`,
    `distance from S: ${distance}`,
    part === 2 ? `furthest so far: ${furthest}` : ' ',
    ...map,
    part === 2 ? 'S start  @ here  F furthest' : 'S start  @ here',
    view.shrunk ? '. walked (zoomed out)' : '. walked',
  ];
  return {
    panels: [{ label: 'the walk, north up', text: lines.join('\n'), fit: lines.length }],
    input: drawContext(input, view.index),
  };
}
