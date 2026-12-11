import { Frame } from '../../puzzle';
import { letter, SeatingView } from './solver';

/** The table: seats around an oval, 7 lines of 21 columns. */
const RING_WIDTH = 21;
const RING_HEIGHT = 7;
const NAME = 10;
const WIDTH = 45;

const clip = (name: string) => (name.length > NAME ? `${name.slice(0, NAME - 1)}…` : name);

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

const word = (seats: number[]) => seats.map(letter).join('');

/** Seat `k` of `n`, clockwise from the top. */
const seat = (k: number, n: number) => {
  const angle = (2 * Math.PI * k) / n;
  const col = Math.round((RING_WIDTH - 1) / 2 + 8.5 * Math.sin(angle));
  const row = Math.round((RING_HEIGHT - 1) / 2 - 3 * Math.cos(angle));
  return { col, row };
};

function ring(n: number, seats: number[], marked: number[]): string[] {
  const grid = Array.from({ length: RING_HEIGHT }, () => Array<string>(RING_WIDTH).fill(' '));
  for (let k = 0; k < n; k++) {
    const { col, row } = seat(k, n);
    const guest = seats[k];
    const text = guest === undefined ? '·' : letter(guest);
    grid[row][col] = text;
    if (guest !== undefined && marked.includes(guest)) {
      grid[row][col - 1] = '(';
      grid[row][col + 1] = ')';
    }
  }
  return grid.map((row) => row.join(''));
}

export function draw(view: SeatingView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { guests, number, sets, set, known, tried, trying, answer } = view;
  const n = guests.length;
  // Who sits where: the guests so far, around the table. The one being added is marked.
  const sitting = answer ? answer.seats : trying ? trying.seats.concat(trying.c || []) : [0];
  const marked = trying && !answer ? [trying.p, trying.c] : [];
  const table = ring(n, sitting, marked);

  // None of these may be empty: a `<pre>` drops an empty last line.
  let info = ['A keeps seat 1', 'nothing to extend yet', ' ', ' ', ' ', ' ', ' '];
  const below = `best total  ${answer ? answer.total : '?'}`;
  if (answer) {
    info = ['best seating:', word(answer.seats), `total ${answer.total}`, ' ', ' ', ' ', ' '];
  } else if (trying) {
    const { c, p, seats, length, forward, back, before, kept } = trying;
    const total = length + forward + back;
    const verdict = kept
      ? 'kept'
      : before === undefined
        ? 'first one'
        : total > before
          ? `better than ${before}`
          : `not better than ${before}`;
    info = [
      c === 0 ? `${word(seats)}, back to A` : `${word(seats)}, then ${letter(c)}`,
      `${letter(p)} to ${letter(c)}  ${signed(forward)}`,
      `${letter(c)} to ${letter(p)}  ${signed(back)}`,
      `pair   ${signed(forward + back)}`,
      `${length} + ${forward + back} = ${total}`,
      verdict,
      ' ',
    ];
  }
  const rows = table.map((row, i) => `${row.padEnd(RING_WIDTH + 1)}${info[i]}`.slice(0, WIDTH));
  const text = [
    set ? `set ${number} of ${sets}` : `${n} guests, ${sets} sets`,
    ...rows,
    ' ',
    `table entries known  ${known}`,
    `routes tried  ${tried}`,
    below,
  ];
  const pair = trying && `${clip(guests[trying.p])} and ${clip(guests[trying.c])}: ${signed(trying.forward)}, ${signed(trying.back)}`;
  return {
    panels: [{ label: 'best seating around the table', text: text.join('\n'), fit: text.length }],
    input: pair ?? `${n} guests`,
  };
}
