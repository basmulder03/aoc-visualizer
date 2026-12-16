import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the code and the playback stay a sensible size. */
const MAX_CHARACTERS = 100_000;

export interface Room {
  name: string;
  sector: number;
  checksum: string;
  /** Where the room's line starts in the input. */
  at: number;
}

export interface RoomsView {
  kind: 'rooms';
  part: Part;
  /** The room being looked at, its number (0 before the first) and the number of rooms. */
  room?: Room;
  number: number;
  rooms: number;
  /** The name's letters and how often each occurs, the most frequent first. */
  tally: [string, number][];
  /** Whether the checksum matches, once compared. */
  real?: boolean;
  /** The decrypted name, in part 2. */
  plain?: string;
  /** Part 1's running sum, and the number of real rooms so far. */
  total: number;
  found: number;
  /** Set on the closing step, when nothing of the input is in use. */
  done?: boolean;
}

/** The rooms, blank lines left out. */
export function parse(input: string): Room[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const rooms: Room[] = [];
  let at = 0;
  input.split('\n').forEach((text, i) => {
    if (text.trim()) {
      const match = /^([a-z]+(?:-[a-z]+)*)-(\d{1,9})\[([a-z]{5})\]$/.exec(text.trim());
      if (!match || match[1].length > 100) {
        throw new Error(`Line ${i + 1} is not a room like some-name-123[abcde]`);
      }
      const [, name, sector, checksum] = match;
      rooms.push({ name, sector: Number(sector), checksum, at });
    }
    at += text.length + 1;
  });
  if (!rooms.length) throw new Error('There are no rooms: give one on each line');
  return rooms;
}

export function tallyLetters(name: string): [string, number][] {
  const counts = new Map<string, number>();
  for (const c of name.replaceAll('-', '')) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1));
}

/** Each letter moved `by` places on, round the alphabet; dashes become spaces. */
export function shift(name: string, by: number): string {
  return name.replace(/./g, (c) =>
    c === '-' ? ' ' : String.fromCharCode(((c.charCodeAt(0) - 97 + by) % 26) + 97),
  );
}

export function rooms(part: Part): Solver<RoomsView> {
  return function* (input) {
    const all = parse(input);
    let total = 0;
    let found = 0;
    let number = 0;
    let room: Room | undefined;
    let tally: [string, number][] = [];
    let real: boolean | undefined;
    let plain: string | undefined;
    const at = (line: string, weight?: number): Step<RoomsView> => {
      const vars: Step['vars'] = part === 1 ? { total } : {};
      if (room) vars['sector'] = room.sector;
      const view: RoomsView = {
        kind: 'rooms', part, room, number, rooms: all.length, tally, real, plain, total, found,
        done: (line === 'done' || line === 'none') || undefined,
      };
      return { line, weight, vars, view };
    };

    yield at('start');
    for (room of all) {
      number++;
      tally = tallyLetters(room.name);
      real = plain = undefined;
      if (part === 1) yield at('tally');
      real = tally.slice(0, 5).map(([c]) => c).join('') === room.checksum;
      if (real) found++;
      yield at('check', 2);
      if (!real) continue;
      if (part === 1) {
        total += room.sector;
        yield at('add');
      } else {
        plain = shift(room.name, room.sector);
        yield at('decrypt', 2);
        // The first real room that speaks of the north is the one we are after.
        if (plain.includes('north')) {
          yield at('found');
          return room.sector;
        }
      }
    }
    yield at(part === 1 ? 'done' : 'none');
    return part === 1 ? total : null;
  };
}
