import { Focus, Frame } from '../../puzzle';
import { BankView } from './solver';

const BAR = 16;

/** One bank per line: `>` the picked one, `+` those that got one of the left-over blocks. */
function rows({ banks, line, picked }: BankView, blocks: number): string[] {
  const n = banks.length;
  const top = Math.max(1, ...banks);
  return banks.map((count, k) => {
    const after = (k - picked + n) % n;
    const extra = line === 'deal' && after > 0 && after <= blocks % n;
    const mark = k === picked && line !== 'record' ? '>' : extra ? '+' : ' ';
    const bar = '#'.repeat(Math.ceil((count * BAR) / top));
    return `${mark} ${String(k).padStart(2)} ${String(count).padStart(8)} ${bar}`.trimEnd();
  });
}

function note({ part, banks, cycles, line, picked, blocks, first }: BankView): string {
  if (line === 'pick') return `bank ${picked} is the fullest`;
  if (line === 'take') return `take its ${blocks} blocks`;
  if (line === 'deal')
    return `each +${Math.floor(blocks / banks.length)}, ${blocks % banks.length} get 1 more`;
  if (line !== 'done') return ' ';
  return part === 1 ? `seen before: ${cycles} cycles` : `from ${first}: loop of ${cycles - first!}`;
}

/** The picked bank's count, or everything while the whole configuration is recorded. */
function focus({ line, index }: BankView, input: string): Focus | undefined {
  if (line === 'start' || line === 'done') return undefined;
  if (line === 'record') return 'all';
  const count = /\d+/y;
  count.lastIndex = index;
  count.test(input);
  // Banks are picked in any order.
  return { ranges: [[index, count.lastIndex]], dim: false };
}

export function draw(view: BankView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const text = [`cycles ${view.cycles}`, ...rows(view, view.blocks), note(view)];
  return {
    panels: [{ label: '> picked, + one more', text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
