import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { DiscsView, arrival } from './solver';

/** The most cells of a disc drawn, larger discs are scaled down. */
const TRACK = 12;

/** A disc unrolled, the slot on the left: only position 0 is drawn there. */
function track(size: number, at: number): string {
  const cells = Math.min(size, TRACK);
  const cell = at && 1 + Math.floor(((at - 1) * (cells - 1)) / (size - 1));
  return `${'.'.repeat(cell)}O${'.'.repeat(cells - cell - 1)}`.padEnd(TRACK);
}

/** Every disc as the capsule would meet it if the button were pressed at time t. */
export function draw(view: DiscsView | undefined, input = ''): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { discs, time, step, aligned, tries } = view;
  const current = Math.min(aligned, discs.length - 1);
  const rows = discs.map((disc, i) => {
    const at = arrival(disc, i, time);
    const mark = i === aligned ? '>' : ' ';
    return `${mark} ${String(i + 1).padStart(2)} ${String(disc.size).padStart(4)} |${track(disc.size, at)} ${i < aligned ? 'ok' : ''}`.trimEnd();
  });
  let status = `waiting for disc ${current + 1}`;
  if (aligned === discs.length) status = 'all lined up: press at t';
  else if (aligned && !tries) status = `disc ${aligned} lined up`;
  const lines = [
    `t    ${time}`,
    `step ${step}`,
    '',
    'disc size |slot at arrival',
    ...rows,
    '',
    status,
    tries ? `moved ${tries} time${tries > 1 ? 's' : ''} by step` : '',
  ];
  // The extra disc of part 2 has no line: its range is empty.
  const [from, to] = view.disc === undefined ? [0, 0] : line(input, view.disc);
  return {
    panels: [{ label: 'falling capsule', text: lines.join('\n'), fit: lines.length }],
    focus: from < to ? { ranges: [[from, to]] } : undefined,
  };
}
