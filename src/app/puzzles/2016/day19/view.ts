import { Frame } from '../../puzzle';
import { CircleView } from './solver';

/** The latest circles drawn: from 9 to 27 they show the winners starting again in both parts. */
const SHOWN = 19;

const isPower = (m: number, base: number): boolean => m === 1 || (m % base === 0 && isPower(m / base, base));

/** What the pattern says about the real circle, once its power is found. At most 30 wide, for phones. */
function verdict({ part, n, p, answer }: CircleView): string[] {
  if (p === undefined) return [`n = ${n}`];
  const base = part === 1 ? 2 : 3;
  const lines = [`n = ${n}`, `p = ${p} = ${base}^${Math.round(Math.log(p) / Math.log(base))}`];
  if (answer === undefined) return lines;
  if (n === 1) return [...lines, 'a lone elf wins'];
  const r = n - p;
  lines.push(`r = n − p = ${r}`);
  if (part === 1) lines.push('r takes leave p elves, and', 'elf 2r + 1 starts them: it', `wins, seat ${answer}`);
  else if (r <= p) lines.push('p wins at seat p, then past p', 'the winner goes up by 1 to 2p:', `seat r = ${answer}`);
  else lines.push('past 2p the winner goes up', 'by 2, from p at 2p:', `seat 2r − p = ${answer}`);
  return lines;
}

/** A small circle per line, unrolled from elf 1, W in the winner's seat. */
export function draw(view: CircleView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const base = view.part === 1 ? 2 : 3;
  const first = Math.max(0, view.winners.length - SHOWN);
  const rows = Array.from({ length: SHOWN }, (_, i) => {
    const m = first + i + 1;
    const w = view.winners[m - 1];
    if (!w) return '';
    const mark = isPower(m, base) ? '*' : ' ';
    return `${String(m).padStart(2)}${mark}${'.'.repeat(w - 1)}W${'.'.repeat(m - w)}`;
  });
  const below = verdict(view);
  const lines = [...rows, '', ...Array.from({ length: 6 }, (_, i) => below[i] ?? '')];
  return {
    panels: [{ label: `small circles, * is a power of ${base}`, text: lines.join('\n'), fit: lines.length }],
    input: `${input.trim()} elves`,
  };
}
