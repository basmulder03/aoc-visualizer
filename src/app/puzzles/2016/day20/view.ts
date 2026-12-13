import { Frame } from '../../puzzle';
import { BlocklistView, CELL, CELLS, SHOWN } from './solver';

/** What is known once the sweep ends. */
function verdict({ part, answer }: BlocklistView): string {
  if (answer === undefined) return '';
  if (answer === null) return 'every address is blocked';
  return part === 1 ? `lowest allowed: ${answer}` : `allowed in all: ${answer}`;
}

/** The address line with the current range under it, then the merged blocks. At most 32 wide. */
export function draw(view: BlocklistView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { range, number, ranges, blocks, merged, cells } = view;
  const bar = cells.map((c) => (c === CELL ? '#' : c ? '+' : '.')).join('');
  const [from, to] = range?.map((address) => Math.floor(address / CELL)) ?? [0, -1];
  const lines = [
    '0'.padEnd(CELLS - 6) + '2^32−1',
    bar,
    ' '.repeat(from) + '^'.repeat(to - from + 1),
    '# blocked  + partly  . not seen',
    '',
    range ? `range ${number} of ${ranges}, sorted` : `${ranges} ranges`,
    range ? `  ${range[0]} – ${range[1]}` : '',
    '',
    `merged blocks: ${merged}`,
    merged > blocks.length ? '  …' : '',
    ...Array.from({ length: SHOWN }, (_, i) => (blocks[i] ? `  ${blocks[i][0]} – ${blocks[i][1]}` : '')),
    '',
    verdict(view),
  ];
  return {
    panels: [{ label: 'addresses', text: lines.join('\n'), fit: lines.length, columns: CELLS }],
    input: range ? `${range[0]}-${range[1]}` : input.trim().split('\n', 1)[0],
  };
}
