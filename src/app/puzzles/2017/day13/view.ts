import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { COLS, ROWS, ScanView } from './solver';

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
    clip(from === to ? `pattern repeats every ${from}` : `repeats every ${from} -> ${to}`),
    `open so far: ${open}`,
    clip(`smallest: ${smallest.length ? smallest.join(' ') : 'none'}`),
    '',
    ...log,
    ...Array<string>(ROWS - log.length).fill(''),
    clip(sieving ? `row +k·M, col r (${COLS} max)` : ''),
    sieving ? 'o kept  . caught' : '',
  ];
}

export function draw(view: ScanView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const lines = view.part === 1 ? firewall(view) : sieve(view);
  return {
    panels: [
      {
        label: view.part === 1 ? 'the firewall' : 'the sieve over delays',
        text: lines.join('\n'),
        fit: lines.length,
      },
    ],
    input: drawContext(input, view.index),
  };
}
