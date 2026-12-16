import { lineAt, lineStarts } from '../../../input/line-index';
import { Frame } from '../../puzzle';
import { MachineView, WINDOW } from './solver';

const fit = (text: string) => (text.length > WINDOW ? `${text.slice(0, WINDOW - 1)}…` : text);

/** The counts, then the tape around the cursor with a `^` under the cursor, and the rule just used. */
/** Line `n` of the input, blank lines counted. */
function rawLine(input: string, n: number): [number, number] {
  const start = lineStarts(input)[n];
  return [start, start + lineAt(input, n).length];
}

export function draw(view: MachineView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  if (view.part === 2) {
    const text = 'There is no part 2.\n\nDay 25 has one puzzle only:\nthe story just ends here.';
    return { panels: [{ label: 'the end', text }] };
  }
  const lines = [
    `step ${view.step} / ${view.steps}`,
    `state ${view.state}`,
    `ones on the tape: ${view.ones}`,
    '',
    view.cells,
    `${' '.repeat(WINDOW >> 1)}^`,
    '',
    view.rule,
  ].map(fit);
  const { reads } = view;
  return {
    panels: [{ label: '. is 0  # is 1', text: lines.join('\n'), fit: lines.length, columns: WINDOW }],
    // Rules are run again and again, so no lines are dimmed.
    focus: typeof reads === 'number' ? { ranges: [rawLine(input, reads)], dim: false } : reads,
  };
}
