import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 100_000;
const MARKER = /\((\d+)x(\d+)\)/y;

export interface FileView {
  kind: 'file';
  part: Part;
  /** Where the solver is in the text (the input without whitespace), -1 before and after. */
  at: number;
  /** The length of the marker read there, 0 for an ordinary character. */
  marker: number;
  /** Where that marker's data ends. */
  end: number;
  /** How often the character or data at `at` ends up in the file. */
  times: number;
  /** How many markers' data we are inside (part 2). */
  depth: number;
  added: number;
  length: number;
}

/** Whitespace is not part of the file. */
export function compact(input: string): string {
  return input.replace(/\s/g, '');
}

/**
 * The decompressed length, counted without ever building the file. A marker only reaches as far as
 * the data it is in: a longer one is cut short there, and one cut in half is ordinary text, as is
 * any bracket that is not part of a marker.
 */
export function decompress(part: Part): Solver<FileView> {
  return function* (input) {
    if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
    const text = compact(input);
    if (!text) throw new Error('There is nothing to decompress');

    let length = 0;
    /** Part 2: the data sections we are inside, the innermost last. */
    const sections: { end: number; times: number }[] = [];
    let i = 0;
    const at = (
      line: string,
      vars: Step['vars'],
      now: Partial<FileView> = {},
    ): Step<FileView> => ({
      line,
      vars: { length, ...vars },
      view: {
        kind: 'file', part, at: -1, marker: 0, end: 0, times: 1, depth: sections.length,
        added: 0, length, ...now,
      },
    });
    const add = (amount: number) => {
      length += amount;
      if (!Number.isSafeInteger(length)) throw new Error('The length is too big to count exactly');
    };

    yield at('start', {});
    while (i < text.length) {
      while (sections.length && sections.at(-1)!.end <= i) sections.pop();
      const section = sections.at(-1);
      const limit = section?.end ?? text.length;
      const times = section?.times ?? 1;

      MARKER.lastIndex = i;
      const match = MARKER.exec(text);
      const data = i + (match?.[0].length ?? 0);
      if (!match || data > limit) {
        add(times);
        yield at('plain', part === 1 ? { i } : { i, t: times }, { at: i, times, added: times });
        i++;
        continue;
      }

      const marker = match[0].length;
      const n = Math.min(Number(match[1]), limit - data);
      const r = Number(match[2]);
      const end = data + n;
      if (part === 1) {
        add(n * r);
        yield at('repeat', { i, n, r }, { at: i, marker, end, times: r, added: n * r });
        i = end;
      } else {
        sections.push({ end, times: times * r });
        yield at('open', { i, n, r, t: times * r }, { at: i, marker, end, times: times * r });
        i = data;
      }
    }
    sections.length = 0;
    yield at('done', {});
    return length;
  };
}
