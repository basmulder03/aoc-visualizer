import { Frame } from '../../puzzle';
import { DOORS, SIDE, VaultView, isOpen } from './solver';

const WIDTH = 28;
/** Lines for the latest moves. */
const ROWS = 4;

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/**
 * The rooms, five characters wide, with a door in every inner wall. The doors of the current room are
 * drawn open (a gap) or locked (`#`) once its digest is known; the others depend on the path.
 */
function grid(x: number, y: number, digits?: string): string[] {
  const [up, down, left, right] = DOORS.split('').map((_, door) => digits && (isOpen(digits[door]) ? ' ' : '#'));
  const rooms = Array.from({ length: SIDE }, (_, i) => i);
  const outer = '#'.repeat(6 * SIDE + 1);
  const lines = [outer];
  for (const row of rooms) {
    let line = '#';
    for (const col of rooms) {
      line += col === x && row === y ? '  @  ' : col === SIDE - 1 && row === SIDE - 1 ? '  V  ' : '     ';
      if (col === SIDE - 1) break;
      const beside = row === y && (col === x ? right : col === x - 1 ? left : undefined);
      line += beside || '|';
    }
    lines.push(`${line}#`);
    if (row === SIDE - 1) break;
    const below = rooms.map((col) => {
      const known = col === x && (row === y ? down : row === y - 1 ? up : undefined);
      return known ? known.repeat(5) : ' --- ';
    });
    lines.push(`#${below.join('+')}#`);
  }
  return [...lines, outer];
}

/** The grid, the digits that open the doors, and the path walked so far. */
export function draw(view: VaultView | undefined, input: string): Frame {
  const passcode = view?.passcode ?? input.trim();
  const { part, x = 0, y = 0, length = 0, tail = '', digits, hashed = 0, queued, longest } = view ?? {};
  // Rows are counted from the start of the path, so that moves stay put as it grows.
  const from = Math.max(0, Math.ceil(length / WIDTH) - ROWS) * WIDTH;
  const shown = tail.slice(tail.length - (length - from));
  const lines = [
    `passcode ${passcode}`,
    '',
    ...grid(x, y, digits),
    '@ you  V vault  # locked',
    '',
    `door   ${DOORS.split('').join(' ')}`,
    `digit  ${digits ? digits.split('').join(' ') : '. . . .'}   b-f opens`,
    '',
    `path: ${length} moves${from ? `, from ${from + 1}` : ''}`,
    ...Array.from({ length: ROWS }, (_, i) => shown.slice(i * WIDTH, (i + 1) * WIDTH)),
    '',
    `rooms hashed: ${hashed}`,
    // Before the first step the part is not known.
    part === 1 ? `paths queued: ${queued}` : part === 2 ? `longest: ${longest || 'none yet'}` : '',
  ].map(clip);
  return { panels: [{ text: lines.join('\n'), fit: lines.length }], input: clip(passcode) };
}
