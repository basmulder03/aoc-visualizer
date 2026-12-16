import { Focus, Frame } from '../../puzzle';
import { StringView } from './solver';

/** Letters of the string that fit on a line. */
const WIDTH = 24;

/** `^` under the letters being looked at, `=` under the earlier copy of the pair. */
function marks({ line, at, first }: StringView): Map<number, string> {
  const under = new Map<number, string>();
  if (at < 0 || line === 'check' || line === 'nice') return under;
  if (first !== undefined && line === 'twice') under.set(first - 1, '=').set(first, '=');
  if (line === 'around') return under.set(at - 2, '^').set(at, '^');
  if (['double', 'forbidden', 'remember', 'twice'].includes(line)) under.set(at - 1, '^');
  return under.set(at, '^');
}

const rule = (met: unknown, text: string, broken = false) =>
  `[${broken ? '-' : met ? '+' : ' '}] ${text}`;

function rules({ part, vowels, double, forbidden, twice, around, isNice }: StringView): string[] {
  const done = isNice !== undefined;
  if (part === 1) {
    return [
      rule(vowels >= 3, `3 vowels: ${vowels}`, done && vowels < 3),
      rule(double, `double letter ${double ?? ''}`, done && !double),
      rule(done, forbidden ? `contains ${forbidden}` : 'no ab cd pq xy', !!forbidden),
    ];
  }
  return [
    rule(twice, `pair twice ${twice ?? ''}`, done && !twice),
    rule(around, `repeat around one ${around ?? ''}`, done && !around),
  ];
}

function note({ line, at, first }: StringView): string {
  if (line === 'remember') return 'new pair, remembered';
  if (line !== 'twice') return '';
  return at - first! < 2 ? 'overlaps: does not count' : 'seen before, no overlap';
}

/** The letters marked under the string, the current one first, or else the whole string. */
function focus(view: StringView): Focus | undefined {
  const { index, count, start, end } = view;
  if (index < 0 || index >= count) return undefined;
  const letters = [...marks(view).keys()].reverse().map((i) => [start + i, start + i + 1] as const);
  return { ranges: letters.length ? letters : [[start, end]] };
}

export function draw(view: StringView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { index, count, start, end, at, isNice, nice } = view;
  const length = end - start;
  // The window follows the cursor along a long string.
  const from = Math.max(0, Math.min(at - WIDTH / 2, length - WIDTH));
  const to = Math.min(length, from + WIDTH);
  const letters = input.slice(start + from, start + to).replace(/\s/g, ' ');
  const shown = `${from > 0 ? '…' : ' '}${letters}${to < length ? '…' : ''}`;
  const under = marks(view);
  const cursor = Array.from({ length: to - from }, (_, i) => under.get(from + i) ?? ' ').join('');
  const current = index >= 0 && index < count;
  const title = current
    ? `string ${index + 1} of ${count}`
    : `${count} strings${index < 0 ? '' : ' done'}`;
  const verdict = isNice === undefined ? '' : isNice ? '=> NICE' : '=> naughty';
  const text = [
    title,
    '',
    shown,
    ` ${cursor}`.trimEnd(),
    note(view),
    ...(current ? rules(view) : view.part === 1 ? ['', '', ''] : ['', '']),
    verdict,
    `nice so far: ${nice}`,
  ];
  return {
    panels: [{ text: text.join('\n') }],
    input: current ? undefined : `${count} strings`,
    focus: focus(view),
  };
}
