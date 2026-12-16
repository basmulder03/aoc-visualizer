import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { CoprocessorView } from './solver';

const BAR = 20;

/** Part 1: the program around pc with the registers. Part 2: the numbers tested and a progress bar. */
export function draw(view: CoprocessorView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  let text: string[];
  if (view.part === 1) {
    const reg = (i: number) => `${'abcdefgh'[i]} ${view.registers[i]}`;
    text = [
      `instruction ${view.executed} / ${view.total}`,
      `pc ${view.pc}   muls ${view.muls}`,
      ...[0, 2, 4, 6].map((i) => `${reg(i).padEnd(14)}${reg(i + 1)}`),
      '',
      ...view.listing,
    ];
  } else {
    const filled = Math.round((BAR * view.index) / view.total);
    text = [
      `b ${view.b}   c ${view.c}   step ${view.step}`,
      `candidate ${view.candidate}`,
      `divisor: ${view.divisor < 0 ? '-' : view.divisor === 0 ? 'prime' : view.divisor}`,
      `h ${view.h}`,
      '',
      `[${'#'.repeat(filled)}${'-'.repeat(BAR - filled)}] ${view.index}/${view.total}`,
    ];
  }
  const ranges = view.used?.map((i) => line(input, i));
  return {
    panels: [{ text: text.join('\n'), fit: text.length, columns: 36 }],
    // The program jumps about, so the rest of the input stays as readable.
    focus: ranges && { ranges, dim: false },
  };
}
