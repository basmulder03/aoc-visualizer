import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { ContainerView } from './solver';

const PER_ROW = 6;
const CELL = 5;

/** The containers six to a row, sizes above, `[#]` under the ones in the combination. */
export function draw(view: ContainerView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, sizes, chosen, sum, target, found, fewest, atFewest, done } = view;
  const rows: string[] = [];
  for (let from = 0; from < sizes.length; from += PER_ROW) {
    const cells = sizes.slice(from, from + PER_ROW);
    rows.push(cells.map((size) => String(size).padStart(CELL - 1) + ' ').join('').trimEnd());
    rows.push(cells.map((_, k) => (chosen[from + k] ? ' [#] ' : ' [ ] ')).join('').trimEnd());
  }
  const text = [
    `target  ${target}`,
    `sum     ${sum}`,
    '',
    ...rows,
    '',
    `combinations  ${found}${done ? '  (all)' : ''}`,
    ...(part === 2 ? [`fewest used  ${fewest || '-'}`, `with that few ${atFewest}`] : []),
  ];
  // Container `i` is the `i`th line. The one taken last comes first.
  const ranges = chosen.flatMap((taken, i) => (taken ? [line(input, i)] : [])).reverse();
  return {
    panels: [{ label: 'the containers', text: text.join('\n'), fit: text.length }],
    input: `${sizes.length} containers`,
    focus: ranges.length ? { ranges, dim: false } : undefined,
  };
}
