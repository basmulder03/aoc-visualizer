import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { BalanceView } from './solver';

const PER_ROW = 8;
const cell = (w: number, mark = ' ') => `${mark}${String(w).padStart(4)}`;
const list = (weights: readonly number[]) => weights.join(' ');
const fit = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

/** The packages with the candidate group marked, the groups it leaves, and the best group so far. */
export function draw(view: BalanceView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { groups, weights, target, size, group, product, others, best, bestProduct, candidates, checks, uses } = view;
  const rows: string[] = [];
  for (let i = 0; i < weights.length; i += PER_ROW) {
    rows.push(weights.slice(i, i + PER_ROW).map((w, k) => cell(w, group.includes(i + k) ? '*' : ' ')).join(''));
  }
  const sum = group.reduce((s, i) => s + weights[i], 0);
  const lines = [
    `${groups} groups of weight ${target}, packages of ${size || '-'}`,
    '',
    ...rows,
    '',
    group.length ? `group 1  ${list(group.map((i) => weights[i]))}` : 'group 1  -',
    group.length ? `weight ${sum}  product ${product}` : '',
    others === undefined ? '' : others ? '' : 'the rest does not split',
    ...Array.from({ length: groups - 1 }, (_, k) => (others ? `group ${k + 2}  ${list(others[k])}` : '')),
    '',
    best.length ? `best  ${list(best)}` : 'best  -',
    best.length ? `      product ${bestProduct}` : '',
    `candidates ${candidates}  checks ${checks}`,
  ].map(fit);
  return {
    panels: [{ label: 'the sleigh', text: lines.join('\n'), fit: lines.length, columns: 40 }],
    input: `${weights.length} packages`,
    // A package is in many candidates, so no lines are dimmed.
    focus: typeof uses === 'object' ? { ranges: uses.map((n) => line(input, n)), dim: false } : uses,
  };
}
