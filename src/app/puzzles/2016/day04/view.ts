import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { RoomsView } from './solver';

/** Characters of a name on one row, few enough for a phone. */
const WIDTH = 30;
/** Letters of the tally shown: the five that count and the first left out. */
const RANKS = 6;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** Broken after a dash or space where possible, and padded so that the lines below stay put. */
function wrap(name: string): string[] {
  const rows: string[] = name.match(/.{1,30}$|.{1,30}(?<=[- ])|.{30}/g) ?? [];
  while (rows.length < 2) rows.push('');
  return rows;
}

export function draw(view: RoomsView | undefined, input: string): Frame {
  if (!view?.room) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, room, number, rooms, tally, real, plain, total, found } = view;
  const { name, sector, checksum } = room;

  let middle: string[];
  if (plain === undefined) {
    const longest = tally[0][1];
    middle = Array.from({ length: RANKS }, (_, i) => {
      if (i >= tally.length) return '';
      const [c, n] = tally[i];
      const bar = '#'.repeat(Math.ceil((n * Math.min(longest, WIDTH - 8)) / longest));
      return `${i < 5 ? '>' : ' '} ${c} ${String(n).padStart(2)} ${bar}`;
    });
  } else {
    const by = sector % 26;
    const moved = ALPHABET.slice(by) + ALPHABET.slice(0, by);
    middle = [`each letter moves ${by} on`, ALPHABET, moved, '', ...wrap(plain)];
  }
  let verdict = 'counting letters';
  if (real !== undefined) {
    const top = tally.slice(0, 5).map(([c]) => c).join('');
    verdict = real ? `${top} = ${checksum}: a real room` : `${top} != ${checksum}: a decoy`;
  }
  const sum =
    part === 1 ? `real: ${found}, sectors add to ${total}` : `real rooms so far: ${found}`;
  const lines = [
    ...wrap(name),
    `sector ${sector}  checksum ${checksum}`,
    '',
    ...middle,
    '',
    verdict,
    sum,
  ];
  return {
    panels: [{ label: `room ${number} of ${rooms}`, text: lines.join('\n'), fit: lines.length, columns: 33 }],
    input: drawContext(input, room.at),
  };
}
