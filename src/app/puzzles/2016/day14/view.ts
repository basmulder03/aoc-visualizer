import { Frame } from '../../puzzle';
import { AHEAD, KEYS, PadView, STRETCH } from './solver';

const WIDTH = 28;
/** How many of the latest keys are listed. */
const LISTED = 5;
/** The width of the bar that fills up with keys. */
const BAR = 16;

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** A digest on two lines, each followed by a line marking the first `length` of `char` in a row. */
function digestLines(digest: string | undefined, char = '', length = 0): string[] {
  const at = digest ? digest.indexOf(char.repeat(length)) : -1;
  const marks = at < 0 ? '' : ' '.repeat(at) + '^'.repeat(length);
  return [0, 16].flatMap((from) => [
    `  ${digest?.slice(from, from + 16) ?? '.'.repeat(16)}`,
    `  ${marks.slice(from, from + 16)}`,
  ]);
}

/** The index looked at, its digest, the one that confirms it, and the keys so far. */
export function draw(view: PadView | undefined, input: string): Frame {
  const salt = view?.salt ?? input.trim();
  const { part, index = 0, hashed = -1, keys = [], candidate, confirm } = view ?? {};
  const done = keys.length === KEYS && !candidate;
  let verdict = 'hashing ahead';
  if (confirm) verdict = `key ${keys.length}!`;
  else if (candidate) verdict = `no later ${candidate.char.repeat(5)}: not a key`;
  else if (done) verdict = `key ${KEYS} is at index ${index}`;
  const listed = keys.slice(-LISTED).map(
    (key, i) =>
      `${String(keys.length - Math.min(keys.length, LISTED) + i + 1).padStart(2)}  ${String(key.index).padStart(6)}  ${key.char.repeat(3)}  j ${key.confirmedBy}`,
  );
  const filled = Math.floor((keys.length * BAR) / KEYS);
  const lines = [
    `salt   ${salt}`,
    `hashed 0 to ${hashed < 0 ? '-' : hashed}`,
    // Before the first step the part is not known.
    part ? (part === 2 ? `each hashed ${STRETCH + 1} times` : 'each hashed once') : '',
    '',
    `i = ${index}${candidate ? `   c = ${candidate.char}` : ''}`,
    ...digestLines(candidate?.digest, candidate?.char, 3),
    confirm ? `latest five: j = ${confirm.index}` : `five within i+1 to i+${AHEAD}`,
    ...digestLines(confirm?.digest, candidate?.char, 5),
    verdict,
    '',
    `keys [${'#'.repeat(filled).padEnd(BAR, '.')}] ${keys.length}`,
    ...Array.from({ length: LISTED }, (_, i) => listed[i] ?? ''),
  ].map(clip);
  return { panels: [{ text: lines.join('\n'), fit: lines.length }], input: clip(salt) };
}
