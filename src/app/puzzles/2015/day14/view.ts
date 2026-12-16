import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { RaceView } from './solver';

/** Rows of `name bar marker distance points`, at most 29 columns. */
const NAME = 3;
const BAR = 10;
const DISTANCE = 7;
const POINTS = 4;

export function draw(view: RaceView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, seconds, second, names, distance, flying, points, reading } = view;
  const known = distance.filter((d) => d !== undefined);
  const lead = Math.max(0, ...known);
  const rows = names.map((name, i) => {
    const d = distance[i];
    const length = d === undefined || !lead ? 0 : Math.max(d > 0 ? 1 : 0, Math.round((d / lead) * BAR));
    const bar = (d !== undefined && d === lead ? '#' : '=').repeat(length).padEnd(BAR);
    const marker = part === 1 ? ' ' : flying[i] ? '>' : second ? 'z' : ' ';
    const km = d === undefined ? '?' : String(d);
    const pts = part === 2 ? String(points[i]).padStart(POINTS) : '';
    return `${name.slice(0, NAME).padEnd(NAME)} ${bar} ${marker} ${km.padStart(DISTANCE)}${pts && ` ${pts}`}`;
  });
  const text = [
    `second ${second} of ${seconds}`,
    ...rows,
    ' ',
    part === 1 ? `farthest so far  ${lead} km` : `most points  ${Math.max(...points)}`,
  ];
  return {
    panels: [{ label: 'the race', text: text.join('\n'), fit: text.length }],
    input: `${names.length} reindeer`,
    focus: typeof reading === 'number' ? { ranges: [line(input, reading)] } : reading,
  };
}
