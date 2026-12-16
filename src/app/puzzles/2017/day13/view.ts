import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { COLS, parse, periodOf, ROWS, ScanView } from './solver';

export const WIDTH = 30;
const TRACK = 16;

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** A layer from the top (left) down. Ranges wider than the track are squeezed, the top cell kept apart. */
function track(range: number, pos: number): string {
  const cells = Math.min(range, TRACK);
  const at = range <= TRACK || pos <= 0 ? pos : 1 + Math.floor(((pos - 1) * (TRACK - 1)) / (range - 1));
  return Array.from({ length: cells }, (_, i) => (i === at ? 'S' : '.')).join('');
}

function firewall(view: ScanView & { part: 1 }): string[] {
  const rows = view.rows.map(({ depth, range, pos }, i) => {
    const mark = i === view.current ? '>' : ' ';
    return `${mark}${`${depth}`.padStart(7)} [${track(range, pos)}]${pos === 0 ? ' !' : ''}`;
  });
  return [
    `severity: ${view.severity}`,
    '',
    '  depth  top -> bottom',
    ...rows,
    ...Array<string>(ROWS - rows.length).fill(''),
    'S scanner as you arrive',
    '! it is at the top: caught',
  ];
}

function sieve(view: ScanView & { part: 2 }): string[] {
  const { sieving, from, to, open, smallest, log } = view;
  let blocked = '';
  if (sieving) {
    const { period, blocked: residues } = sieving;
    blocked =
      period <= WIDTH
        ? Array.from({ length: period }, (_, i) => (residues.includes(i) ? 'x' : '.')).join('')
        : residues.slice(0, WIDTH).join(' ');
  }
  return [
    sieving ? `period p = ${sieving.period}` : from > 1 ? 'trying delays one by one' : '',
    sieving ? 'blocked delays mod p:' : '',
    clip(blocked),
    clip(from === to ? `pattern repeats every ${from}` : `repeats ${from} -> ${to}`),
    `open so far: ${open}`,
    clip(`smallest: ${smallest.length ? smallest.join(' ') : 'none'}`),
    '',
    ...log,
    ...Array<string>(ROWS - log.length).fill(''),
    clip(sieving ? `row +k·M, col r (${COLS} max)` : ''),
    sieving ? 'o kept  . caught' : '',
  ];
}

type Range = readonly [number, number];

let cached: { input: string; periods: Map<number, Range[]> } | undefined;

/** The lines of all the layers whose scanner has this period, in input order. */
function periodLines(input: string, period: number): Range[] {
  if (cached?.input !== input) {
    const periods = new Map<number, Range[]>();
    // `parse` sorts by depth: back to the order of the input.
    const layers = parse(input).sort((a, b) => a.start - b.start);
    for (const [n, { range }] of layers.entries()) {
      const p = periodOf(range);
      if (!periods.has(p)) periods.set(p, []);
      periods.get(p)!.push(line(input, n));
    }
    cached = { input, periods };
  }
  return cached.periods.get(period)!;
}

/** Part 1: the layer's line. Part 2: the lines of the period being sieved. */
function focus(view: ScanView, input: string): Focus | undefined {
  if (view.index < 0 || (view.part === 2 && !view.sieving)) return undefined;
  let ranges: Range[];
  if (view.part === 2) ranges = periodLines(input, view.sieving!.period);
  else {
    const end = input.indexOf('\n', view.index);
    ranges = [[view.index, end < 0 ? input.length : end]];
  }
  // Layers are taken by depth or period, so the rest of the input stays as readable.
  return { ranges, dim: false };
}

export function draw(view: ScanView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const lines = view.part === 1 ? firewall(view) : sieve(view);
  return {
    panels: [
      {
        label: view.part === 1 ? 'the firewall' : 'the sieve over delays',
        text: lines.join('\n'),
        fit: lines.length,
      },
    ],
    focus: focus(view, input),
  };
}
