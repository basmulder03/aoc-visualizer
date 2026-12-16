import { Focus, Frame } from '../../puzzle';
import { compact, FileView } from './solver';

/** Characters of the file on one row, few enough for a phone. */
const WIDTH = 28;
/** Rows of the file shown at once, each with a row of marks; longer ones scroll. */
const ROWS = 5;

/** The file around `at`, `^` under the marker or character read and `-` under a marker's data. */
function file(text: string, at: number, marker: number, end: number): string[] {
  const rows = Math.ceil(text.length / WIDTH);
  const current = Math.floor(Math.max(0, at) / WIDTH);
  const first = Math.max(0, Math.min(current - 1, rows - ROWS));
  return Array.from({ length: Math.min(ROWS, rows) }, (_, row) => {
    const from = (first + row) * WIDTH;
    const marks = Array.from({ length: WIDTH }, (_, column) => {
      const i = from + column;
      if (at < 0 || i < at) return ' ';
      if (i < at + Math.max(1, marker)) return '^';
      return marker && i < end ? '-' : ' ';
    });
    return [text.slice(from, from + WIDTH), marks.join('').trimEnd()];
  }).flat();
}

let cached: { input: string; offsets: number[] } | undefined;

/** The character or marker read, and in part 1 the data it repeats, in the input with its whitespace. */
function focus({ part, at, marker, end }: FileView, input: string): Focus | undefined {
  if (at < 0) return undefined;
  if (cached?.input !== input) {
    cached = { input, offsets: Array.from(input.matchAll(/\S/g), (match) => match.index) };
  }
  const after = !marker ? at + 1 : part === 1 ? end : at + marker;
  return { ranges: [[cached.offsets[at], cached.offsets[after - 1] + 1]] };
}

export function draw(view: FileView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, at, marker, end, times, depth, added, length } = view;
  const text = compact(input);
  const data = end - at - marker;
  let doing = '';
  if (marker && part === 1) doing = `${data} characters x ${times} = ${added}`;
  else if (marker) doing = `the next ${data} count x ${times}`;
  else if (at >= 0) doing = `1 character x ${times} = ${added}`;
  const lines = [
    ...file(text, at, marker, end),
    '',
    doing,
    part === 2 ? `inside ${depth} marker${depth === 1 ? '' : 's'}` : '',
    `length so far: ${length}`,
  ];
  return {
    panels: [
      { label: `file of ${text.length} characters`, text: lines.join('\n'), fit: lines.length },
    ],
    focus: focus(view, input),
  };
}
