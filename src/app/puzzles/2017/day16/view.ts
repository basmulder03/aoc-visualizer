import { Frame } from '../../puzzle';
import { drawContext } from '../../../shared/renderers/input-context';
import { PROGRAMS, PromenadeView } from './solver';

export const WIDTH = 34;
const ROWS = 12;

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** What the move does, in words. */
function describe(move: string): string {
  const [, kind, first, second] = /^([sxp])(\w+)(?:\/(\w+))?$/.exec(move) ?? [];
  if (kind === 's') return `spin: last ${first} to the front`;
  if (kind === 'x') return `swap positions ${first} and ${second}`;
  if (kind === 'p') return `swap programs ${first} and ${second}`;
  return '';
}

/** The line of programs, a marker under the positions the move touched, and the positions. */
function lineOf(view: PromenadeView): string[] {
  const marks = Array.from({ length: PROGRAMS.length }, (_, i) => (view.marks.includes(i) ? '^' : ' '));
  return [`  ${view.line}`, `  ${marks.join('')}`, `  ${'0123456789'.repeat(2).slice(0, PROGRAMS.length)}`];
}

function one(view: PromenadeView): string[] {
  const { moveNo, moves, move } = view;
  return [
    clip(moveNo ? `move ${moveNo} of ${moves}` : `${moves} moves in the dance`),
    '',
    ...lineOf(view),
    '',
    clip(move ? `move: ${move}` : ''),
    clip(describe(move)),
    ...Array<string>(ROWS - 8).fill(''),
  ];
}

function billion(view: PromenadeView): string[] {
  const { dances, seen, repeat, cycle, left } = view;
  return [
    clip(`dance ${dances}`),
    '',
    ...lineOf({ ...view, marks: [] }),
    '',
    `lines seen so far: ${seen}`,
    repeat >= 0 ? clip(`same as after dance ${repeat}`) : seen ? 'a line not seen before' : '',
    clip(cycle ? `cycle length: ${cycle} dances` : ''),
    clip(cycle ? `dances still to run: ${left}` : ''),
    '',
    '',
  ];
}

export function draw(view: PromenadeView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const lines = view.part === 1 ? one(view) : billion(view);
  return {
    panels: [{ label: 'the line of programs', text: lines.join('\n'), fit: ROWS, columns: WIDTH }],
    input: drawContext(input, view.part === 1 ? view.at : -1),
  };
}
