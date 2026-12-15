import { Frame } from '../../puzzle';
import { MachineView, WINDOW } from './solver';

const fit = (text: string) => (text.length > WINDOW ? `${text.slice(0, WINDOW - 1)}…` : text);

/** The counts, then the tape around the cursor with a `^` under the cursor, and the rule just used. */
export function draw(view: MachineView | undefined): Frame {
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
  return {
    panels: [{ label: '. is 0  # is 1', text: lines.join('\n'), fit: lines.length, columns: WINDOW }],
  };
}
