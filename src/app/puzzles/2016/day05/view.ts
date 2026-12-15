import { Frame } from '../../puzzle';
import { DoorView, parse } from './solver';

/** Characters of the door ID and index that fit on a line. */
const WIDTH = 28;

const clip = (text: string) => (text.length > WIDTH ? `…${text.slice(1 - WIDTH)}` : text);

export function draw(view: DoorView | undefined, input: string): Frame {
  const { part = 1, n, skipped = 0, digest, password = '________', place, taken } = view ?? {};
  const id = parse(input);
  const hit = digest?.startsWith('00000');
  // Under the digest: `^` for each zero, `p` for the place and `c` for the character taken.
  let marks = '';
  if (hit) marks = part === 1 ? '^^^^^c' : '^^^^^pc';
  let verdict = 'need 5 leading zeros';
  if (digest && !hit) verdict = 'no five leading zeros';
  else if (digest) {
    const c = digest[part === 1 ? 5 : 6];
    if (place === undefined) verdict = 'five leading zeros!';
    else if (part === 1) verdict = `next character: ${c}`;
    else if (place > 7) verdict = `no place ${digest[5]}: ignored`;
    else if (taken) verdict = `place ${place} gets ${c}`;
    else verdict = `place ${place} is taken: ignored`;
  }
  const tried = n === undefined ? 0 : digest ? n + 1 : n;
  const text = [
    clip(n === undefined ? id : `${id} + ${n}`),
    '',
    `MD5  ${digest?.slice(0, 16) ?? '?'.repeat(16)}`,
    `     ${marks}`,
    `     ${digest?.slice(16) ?? '?'.repeat(16)}`,
    verdict,
    '',
    `password  ${[...password].join(' ')}`,
    `place     ${[...'01234567'].join(' ')}`,
    '',
    `tried ${tried}${skipped ? ` (${skipped} skipped)` : ''}`,
  ];
  return { panels: [{ text: text.join('\n'), fit: text.length, columns: 34 }], input: clip(id) };
}
