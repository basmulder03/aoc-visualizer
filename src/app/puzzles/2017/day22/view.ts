import { Frame } from '../../puzzle';
import { VirusView, WINDOW } from './solver';

/** The nodes around the carrier, drawn as the way it faces, with the counts above. */
export function draw(view: VirusView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const text = [
    `burst ${view.burst} / ${view.bursts}`,
    `infections caused: ${view.infections}`,
    `on '${view.here}', facing ${view.facing}`,
    '',
    ...view.rows,
  ];
  return {
    panels: [
      {
        label: view.part === 1 ? '. clean  # infected  ^>v< carrier' : '. clean  W weakened  # infected  F flagged  ^>v< carrier',
        text: text.join('\n'),
        fit: text.length,
        columns: WINDOW.columns,
      },
    ],
    focus: view.working ? 'all' : undefined,
  };
}
