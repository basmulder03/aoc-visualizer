import { Focus, Frame } from '../../puzzle';
import { GroupView, WIDTH } from './solver';

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** The line of the current program. */
function focus(index: number, input: string): Focus | undefined {
  if (index < 0) return undefined;
  const end = input.indexOf('\n', index);
  // The search visits lines out of order, so the rest of the input stays as readable.
  return { ranges: [[index, end < 0 ? input.length : end]], dim: false };
}

/** The map of programs in ascending order: `.` none seen, `o` some, `#` all, `*` all in this group, `@` here. */
export function draw(view: GroupView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, current, links, waiting, size, groups } = view;
  const lines = [
    clip(current < 0 ? 'at: none' : `at: ${current}`),
    clip(`linked: ${links.length ? links.join(', ') : '-'}`),
    clip(`waiting: ${waiting}  in group: ${size}`),
    part === 2 ? clip(`groups so far: ${groups}`) : ' ',
    ...view.map,
    part === 2 ? '. none o some # done * now' : '. none  o some  # seen',
    '@ here  cell = 1+ programs',
  ];
  return {
    panels: [{ label: 'programs, smallest first', text: lines.join('\n'), fit: lines.length }],
    focus: focus(view.index, input),
  };
}
