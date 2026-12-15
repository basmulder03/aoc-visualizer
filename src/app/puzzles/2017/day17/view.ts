import { Frame } from '../../puzzle';
import { drawContext } from '../../../shared/renderers/input-context';
import { SpinlockView } from './solver';

export const WIDTH = 34;
const ROWS = 9;
/** Values shown on each side of the current one. */
const SIDE = 2;

/** The values around the current one in the ring, as in `1 (2) 0`; places the ring is too short for are blank. */
export function around(ring: readonly number[], pos: number, digits: number): string {
  const reach = Math.floor((ring.length - 1) / 2);
  const parts: string[] = [];
  for (let o = -SIDE; o <= SIDE; o++) {
    const value = Math.abs(o) <= reach ? String(ring[(((pos + o) % ring.length) + ring.length) % ring.length]) : '';
    parts.push((o === 0 ? `(${value})` : value).padStart(digits + 2));
  }
  return parts.join(' ');
}

function one(view: SpinlockView): string[] {
  const { ring, pos, next, inserts, size } = view;
  const done = view.line === 'done';
  const digits = String(inserts).length;
  const last = next - (done ? 0 : 1);
  return [
    next > 1 || done ? `inserted ${last} of ${inserts}` : `${inserts} values to insert`,
    '',
    around(ring, pos, digits),
    '',
    `step size: ${size}`,
    `current place: ${pos} of ${ring.length}`,
    '',
    done ? `value after ${inserts}: ${ring[(ring.indexOf(inserts) + 1) % ring.length]}` : '',
    '',
  ];
}

function many(view: SpinlockView): string[] {
  const { next, inserts, pos, after, found, skipped, size } = view;
  const done = view.line === 'done';
  return [
    `insert ${Math.min(next, inserts)} of ${inserts}`.slice(0, WIDTH),
    '',
    `step size: ${size}`,
    `current place: ${pos}`,
    `value after 0: ${after < 0 ? '-' : after}`,
    found ? `*** new value after 0: ${after}` : '',
    `inserts jumped over: ${skipped}`,
    view.line === 'skip' ? 'jump to the next wrap' : '',
    done ? 'done' : '',
  ].map((text) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text));
}

export function draw(view: SpinlockView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const lines = view.part === 1 ? one(view) : many(view);
  return {
    panels: [{ label: 'the circular buffer', text: lines.join('\n'), fit: ROWS, columns: WIDTH }],
    input: drawContext(input, -1),
  };
}
