import { line as inputLine } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { LineView } from './solver';

const PAGE = 8;

/** Part 2 has two columns: a long word is cut so that both fit a phone. */
const clip = (text: string) => (text.length > 12 ? `${text.slice(0, 11)}~` : text);

/** The page of the line: `+` in the set, `?` being looked at, `!` already there. */
function list({ part, words, keys, at, added, repeat }: LineView, from: number): string[] {
  return Array.from({ length: PAGE }, (_, k) => {
    const i = from + k;
    if (i >= words.length) return ' ';
    const mark = i < added ? '+' : i !== at ? ' ' : repeat ? '!' : '?';
    if (part === 1) return `${mark} ${words[i]}`;
    return `${mark} ${clip(words[i]).padEnd(14)}${clip(keys[i] ?? '')}`.trimEnd();
  });
}

function verdict({ part, words, keys, at, added, repeat }: LineView): string {
  if (repeat) return `${clip((part === 1 ? words : keys)[at])} seen: invalid`;
  return added === words.length ? 'no repeat: valid' : ' ';
}

/** The word being looked at, or else the whole line. */
function focus(view: LineView, input: string): Focus | undefined {
  const { started, done, line, words, at, index } = view;
  if (!started || done) return undefined;
  return { ranges: [index < 0 ? inputLine(input, line) : [index, index + words[at].length]] };
}

export function draw(view: LineView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, line, lines, words, at, added, valid, done } = view;
  // Once a line is read to the end there is no current word: stay on its last page.
  const shown = at >= 0 ? at : added ? words.length - 1 : 0;
  const from = shown - (shown % PAGE);
  const text = [
    done ? `all ${lines} lines done` : `line ${line + 1} of ${lines}`,
    `words ${from + 1}-${Math.min(from + PAGE, words.length)} of ${words.length}`,
    ...list(view, from),
    verdict(view),
    `in set ${added}  valid ${valid}`,
  ];
  const label = part === 1 ? '+ in set  ! seen' : 'word, key  + in set  ! seen';
  return {
    panels: [{ label, text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
