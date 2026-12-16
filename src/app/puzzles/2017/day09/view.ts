import { Frame } from '../../puzzle';
import { ROWS, StreamView, WIDTH } from './solver';

export function draw(view: StreamView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, at, taken, from, marks, doing, depth, inGarbage, total } = view;
  const text = input.trim();
  // `at` counts in the trimmed stream.
  const read = input.length - input.trimStart().length + at;
  const rows = Math.min(ROWS, Math.ceil(text.length / WIDTH));
  const lines = Array.from({ length: rows }, (_, row) => {
    const start = from + row * WIDTH;
    const under = Array.from({ length: WIDTH }, (_, k) =>
      at >= 0 && start + k >= at && start + k < at + taken
        ? '^'
        : (marks[row * WIDTH + k] ?? ' '),
    );
    // One column per character, whatever was pasted.
    const shown = text.slice(start, start + WIDTH).replace(/[^ -~]/g, '?');
    return [shown, under.join('').trimEnd() || ' '];
  }).flat();
  lines.push(
    ' ',
    doing,
    `depth ${depth}${inGarbage ? ', in garbage' : ''}`,
    `${part === 1 ? 'score' : 'garbage counted'}: ${total}`,
  );
  return {
    panels: [
      { label: 'digit depth, # garbage, x skip', text: lines.join('\n'), fit: lines.length },
    ],
    focus: at < 0 ? undefined : { ranges: [[read, read + taken]] },
  };
}
