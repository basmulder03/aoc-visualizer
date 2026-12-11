import { Frame } from '../../puzzle';
import { MedicineView } from './solver';

const WIDTH = 40;

/** The molecule in rows of 40, with `^` under the characters at `at`..`at + length`. */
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
  const { part, molecule, at, length, rule, rules, distinct, fresh, steps, longest, done, stuck } = view;
  const rowCount = Math.ceil(Math.max(longest, 1) / WIDTH);
  const label = part === 1 ? 'the medicine molecule' : 'working back to e';
  const status = part === 1 ? `distinct molecules  ${distinct}${done ? '  (all)' : ''}` : `replacements  ${steps}${stuck ? '  (stuck, no answer)' : done ? '  (reached e)' : ''}`;
  const lines = [
    `rules  ${rules}`,
    part === 1
      ? `rule   ${rule || '-'}${rule ? `  at ${at + 1}${fresh ? '  (new)' : '  (seen before)'}` : ''}`
      : `undo   ${rule || '-'}${rule ? `  at ${at + 1}` : ''}`,
    '',
    ...wrap(molecule, at, length, rowCount),
    '',
    status,
  ];
  return {
    panels: [{ label, text: lines.join('\n'), fit: lines.length }],
    input: `${rules} rules`,
  };
}
