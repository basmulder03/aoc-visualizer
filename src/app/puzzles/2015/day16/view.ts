import { Frame } from '../../puzzle';
import { AuntView, NAMES, relation, TARGET } from './solver';

const NAME = 11;

/** One row per target property, always all ten, so the panel keeps its height. */
export function draw(view: AuntView | undefined): Frame {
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
    input: `${total} Sues`,
  };
}
