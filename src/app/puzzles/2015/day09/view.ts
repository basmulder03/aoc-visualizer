import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { letter, RouteView } from './solver';

/** Characters for a city's name. */
const NAME = 12;

const clip = (name: string) =>
  name.length > NAME ? `${name.slice(0, NAME - 1)}…` : name;

/** The line of the input giving the distance between cities `a` and `b`. */
function distanceLine(input: string, a: string, b: string) {
  const lines = input.split('\n').filter((text) => text.trim());
  const n = lines.findIndex((text) => {
    const [from, , to] = text.trim().split(/\s+/);
    return (from === a && to === b) || (from === b && to === a);
  });
  return line(input, n);
}

const path = (route: number[]) => route.map(letter).join('-');

export function draw(view: RouteView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, cities, number, sets, set, best, trying, answer } = view;
  const kind = part === 1 ? 'shortest' : 'longest';
  const rows = cities.map((name, c) => {
    // The answer numbers the cities in the order visited.
    const mark = answer
      ? `${answer.route.indexOf(c) + 1}.`
      : c === trying?.c
        ? 'to'
        : c === trying?.p
          ? 'from'
          : '';
    const inSet = !set || set & (1 << c);
    const value = inSet ? String(best[c] ?? '?') : '·';
    return `${mark.padEnd(5)}${letter(c)} ${clip(name).padEnd(NAME)}${value.padStart(11)}`;
  });
  // None of these may be empty: a `<pre>` drops an empty last line.
  let below = ['to begin, each city alone', 'is a route of length 0', 'nothing to extend yet'];
  if (answer) {
    below = [`${kind} route:`, path(answer.route), `length ${answer.length}`];
  } else if (trying) {
    const { c, p, route, length, leg, before, kept } = trying;
    const compare = part === 1 ? 'shorter' : 'longer';
    const verdict = kept
      ? 'kept'
      : before === undefined
        ? 'first one'
        : (part === 1 ? length + leg < before : length + leg > before)
          ? `${compare} than ${before}`
          : `not ${compare} than ${before}`;
    below = [
      `${path(route)}, then ${letter(p)} to ${letter(c)}`,
      `${length} + ${leg} = ${length + leg}`,
      verdict,
    ];
  }
  // The same number of lines at every step, so that nothing moves while playing.
  const text = [
    set ? `set ${number} of ${sets}` : `${cities.length} cities, ${sets} sets`,
    `${''.padEnd(7)}${'city'.padEnd(NAME)}${kind.padStart(11)}`,
    ...rows,
    '',
    ...below,
  ];
  return {
    panels: [{ label: `${kind} route through the set, ending at each city`, text: text.join('\n'), fit: text.length }],
    // A line is read again for other sets, so none are dimmed.
    focus: trying && { ranges: [distanceLine(input, cities[trying.p], cities[trying.c])], dim: false },
  };
}
