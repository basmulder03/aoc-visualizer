import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { AuntView, NAMES, relation, TARGET } from './solver';

const NAME = 11;

/** The property being checked, or else the whole line of the Sue. */
function focus({ index, checking }: AuntView, input: string): Focus {
  const [start, end] = line(input, index);
  if (checking === undefined) return { ranges: [[start, end]] };
  // The solver only accepts known names, so none needs escaping.
  const pair = new RegExp(`\\b${checking}:\\s+-?\\d+`).exec(input.slice(start, end))!;
  const from = start + pair.index;
  return { ranges: [[from, from + pair[0].length]] };
}

/** One row per target property, always all ten, so the panel keeps its height. */
export function draw(view: AuntView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, sue, listed, verdicts, eliminated, total, found } = view;
  const rows = NAMES.map((name) => {
    const mark = !(name in listed) ? ' ' : !(name in verdicts) ? '?' : verdicts[name] ? 'ok' : 'XX';
    const value = name in listed ? String(listed[name]) : '-';
    return `${name.padEnd(NAME)} ${value.padStart(3)} ${relation(part, name)} ${String(TARGET[name]).padStart(2)}  ${mark}`;
  });
  const text = [
    `Sue ${sue}${found ? '  <- the one' : ''}`,
    `${'property'.padEnd(NAME)} Sue    target`,
    ...rows,
    ' ',
    `ruled out  ${eliminated} of ${total}`,
  ];
  return {
    panels: [{ label: 'the Sues', text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
