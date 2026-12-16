import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { BridgeView } from './solver';

const WIDTH = 32;

/** The chain `0/2-2/7`, wrapped to WIDTH characters and padded to `rows` rows. */
function chain(parts: readonly string[], rows: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const p of parts) {
    if (line && line.length + 1 + p.length > WIDTH) (lines.push(line), (line = ''));
    line = line ? `${line}-${p}` : p;
  }
  if (line) lines.push(line);
  return Array.from({ length: rows }, (_, i) => lines[i] ?? '');
}

/** Counters, then the bridge being built and the best one so far, in rows that never change in number. */
export function draw(view: BridgeView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const perRow = Math.max(1, Math.floor((WIDTH + 1) / (view.width + 1)));
  const rows = Math.ceil(view.count / perRow);
  const text = [
    `bridges tried ${view.nodes}`,
    view.part === 1
      ? `best strength ${view.bestStrength}`
      : `best length ${view.bestLength}, strength ${view.bestStrength}`,
    `now: length ${view.length}, strength ${view.strength}`,
    '',
    'current bridge',
    ...chain(view.current, rows),
    '',
    'best so far',
    ...chain(view.best, rows),
  ];
  // The component added last comes first.
  const ranges = view.path.map((i) => line(input, i)).reverse();
  return {
    panels: [{ text: text.join('\n'), fit: text.length, columns: 36 }],
    // The search goes back and forth over the lines, so none are dimmed.
    focus: ranges.length ? { ranges, dim: false } : undefined,
  };
}
