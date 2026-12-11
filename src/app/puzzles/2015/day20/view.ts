import { Frame } from '../../puzzle';
import { PresentsView, WINDOW } from './solver';

const BAR = 20;

/** The target and progress, the houses just finished with their presents, and the best house so far. */
export function draw(view: PresentsView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, target, limit, lo, hi, checked, from, window, best, bestHouse, found } = view;
  const filled = Math.round((hi / limit) * BAR);
  const rows = Array.from({ length: WINDOW }, (_, k) => {
    if (k >= window.length) return '';
    const house = from + k;
    return `${String(house).padStart(9)} ${String(window[k]).padStart(10)}${window[k] >= target ? ' *' : ''}`;
  });
  const lines = [
    `target  ${target}`,
    `houses  1 to ${limit}`,
    lo ? `elves   ${lo} to ${hi}` : 'elves   -',
    `[${'#'.repeat(filled)}${'-'.repeat(BAR - filled)}]`,
    `checked houses  ${checked}`,
    '',
    '    house   presents',
    ...rows,
    '',
    best ? `best  ${best} presents` : 'best  -',
    best ? `      at house ${bestHouse}` : '',
    found ? `answer  house ${found}` : part === 2 ? '(elves stop at 50 houses)' : '',
  ];
  return {
    panels: [{ label: 'presents by house', text: lines.join('\n'), fit: lines.length }],
    input: `target ${target}`,
  };
}
