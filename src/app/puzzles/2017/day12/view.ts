import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { GroupView, WIDTH } from './solver';

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** The map of programs in ascending order: `.` none seen, `o` some, `#` all, `*` all in this group, `@` here. */
export function draw(view: GroupView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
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
    input: drawContext(input, view.index),
  };
}
