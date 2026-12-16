import { Frame } from '../../puzzle';
import { OUTLINE_ROWS, WalkView } from './solver';

const WIDTH = 44;

export function draw(view: WalkView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { outline, total, visited, skipped, summary, part, done } = view;
  const rows = outline.map(({ depth, label, text, note }, i) => {
    const key = label ? `${label}: ` : '';
    const left = `${i === outline.length - 1 && !summary ? '> ' : '  '}${' '.repeat(Math.min(depth, 6) * 2)}${key}${text}`;
    return `${left.padEnd(WIDTH - 9)}${note}`.slice(0, WIDTH);
  });
  const text = [
    ...rows,
    ...Array<string>(Math.max(0, OUTLINE_ROWS - rows.length)).fill(' '),
    ' ',
    summary ? `${visited} nodes, most not shown` : `nodes visited  ${visited}`,
    part === 2 ? `objects skipped  ${skipped}` : ' ',
    `total  ${total}`,
  ];
  return {
    panels: [{ label: 'walking the document', text: text.join('\n'), fit: text.length, columns: WIDTH }],
    // The walk is over the parsed document, which has no positions in the input.
    focus: done ? undefined : 'all',
  };
}
