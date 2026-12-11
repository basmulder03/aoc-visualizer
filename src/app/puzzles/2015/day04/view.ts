import { Frame } from '../../puzzle';
import { HashView, parse } from './solver';

/** Characters of the key and number that fit on a line. */
const WIDTH = 28;

const clip = (text: string) => (text.length > WIDTH ? `…${text.slice(1 - WIDTH)}` : text);

export function draw(view: HashView | undefined, input: string): Frame {
  const { target = 5, n = 0, skipped = 0, digest, zeros, best = 0, bestN = 0 } = view ?? {};
  const key = parse(input);
  // Under the digest: `^` for each zero found, `-` for each still needed.
  const marks = zeros === undefined ? '' : '^'.repeat(Math.min(zeros, target)).padEnd(target, '-');
  const verdict = zeros === undefined
    ? `need ${target} leading zeros`
    : zeros >= target
      ? `${zeros} of ${target} zeros: found!`
      : `${zeros} of ${target} zeros`;
  const tried = digest ? n : Math.max(0, n - 1);
  const text = [
    clip(n ? `${key} + ${n}` : key),
    '',
    `MD5  ${digest?.slice(0, 16) ?? '?'.repeat(16)}`,
    `     ${marks}`,
    `     ${digest?.slice(16) ?? '?'.repeat(16)}`,
    verdict,
    '',
    `tried ${tried}${skipped ? ` (${skipped} skipped)` : ''}`,
    best ? `best  ${best} zeros at n = ${bestN}` : 'best  no zeros yet',
  ];
  return { panels: [{ text: text.join('\n') }], input: clip(key) };
}
