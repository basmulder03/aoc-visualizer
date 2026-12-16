import { Frame } from '../../puzzle';
import { MedicineView } from './solver';

const WIDTH = 30;

/** The molecule in rows of 30, with `^` under the characters at `at`..`at + length`. */
export function wrap(molecule: string, at: number, length: number, rowCount: number): string[] {
  const lines: string[] = [];
  for (let from = 0; from < molecule.length; from += WIDTH) {
    const row = molecule.slice(from, from + WIDTH);
    const lo = Math.max(at - from, 0);
    const hi = Math.min(at + length - from, row.length);
    lines.push(row, hi > lo ? `${' '.repeat(lo)}${'^'.repeat(hi - lo)}` : '');
  }
  while (lines.length < rowCount * 2) lines.push('');
  return lines;
}

/** The molecule wrapped, the match marked under it, and the counters. */
export function draw(view: MedicineView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, molecule, at, length, rule, rules, distinct, fresh, steps, longest, done, stuck, used } = view;
  const rowCount = Math.ceil(Math.max(longest, 1) / WIDTH);
  const label = part === 1 ? 'the medicine molecule' : 'working back to e';
  const status = part === 1 ? `distinct molecules  ${distinct}` : `replacements  ${steps}`;
  const end = part === 1 ? (done ? '(all)' : '') : stuck ? '(stuck, no answer)' : done ? '(reached e)' : '';
  const seen = part === 1 && rule ? (fresh ? '(new)' : '(seen before)') : '';
  // Every line stays within WIDTH columns, and the same lines are always there, so the height is constant.
  const lines = [
    `rules  ${rules}`,
    part === 1 ? 'rule' : 'undo',
    rule || '-',
    rule ? `at ${at + 1}` : '',
    seen,
    '',
    ...wrap(molecule, at, length, rowCount),
    '',
    status,
    end,
  ];
  return {
    panels: [{ label, text: lines.join('\n'), fit: lines.length }],
    input: `${rules} rules`,
    // Part 2 takes the rules out of order, and its molecule is no longer the one in the input.
    focus: used.length ? { ranges: used, dim: part === 1 } : undefined,
  };
}
