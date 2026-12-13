import { Frame } from '../../puzzle';
import { Instruction, KEYS, ScrambleView } from './solver';

/** Width of the label before each word. */
const LABEL = 9;

const spaced = (letters: Iterable<string | number>) => [...letters].join(' ');
const row = (label: string, word: string) => `${label.padEnd(LABEL)}${spaced(word)}`;

/** The instruction in few words. */
function short(step: Instruction): string {
  switch (step.op) {
    case 'swapPos':
      return `swap positions ${step.x}, ${step.y}`;
    case 'swapLetter':
      return `swap letters ${step.p}, ${step.q}`;
    case 'left':
    case 'right':
      return `rotate ${step.op} by ${step.n}`;
    case 'based':
      return `rotate based on ${step.c}`;
    case 'reverse':
      return `reverse ${step.x} to ${step.y}`;
    case 'move':
      return `move ${step.x} to ${step.y}`;
  }
}

/** The word in use and how to set it, then the word before and after the instruction. At most 32 wide. */
export function draw(view: ScrambleView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, start, given, number, total, instruction, before, word, trial, done } = view;
  const key = KEYS[part];
  const changed = [...word].map((c, i) => (c === before[i] ? ' ' : '^'));
  const lines = [
    `${key}: ${start}`,
    given ? '(set by your input)' : '(our own word)',
    'set it with an input line',
    `"${key}: <word>"`,
    '',
    number
      ? `${part === 1 ? 'instruction' : 'undoing'} ${number} of ${total}`
      : `${total} instructions`,
    instruction ? short(instruction) : '',
    '',
    row('position', '01234567'),
    row('before', before),
    row('w', word),
    `${' '.repeat(LABEL)}${spaced(changed)}`,
    '',
    trial ? `try k = ${trial.k}: i = ${trial.i}, r = ${trial.r}` : '',
    trial ? row('v', trial.v) : '',
    trial ? row('u', trial.result) : '',
    trial ? (trial.result === before ? 'u = w: v it is' : 'u ≠ w') : '',
    '',
    done ? `result: ${word}` : '',
  ].map((line) => line.trimEnd());
  return {
    panels: [{ label: 'the word', text: lines.join('\n'), fit: lines.length, columns: 32 }],
    input: instruction?.text.replace(/ (with|to|through|of) /, '\n$1 ') ?? `${total} instructions`,
  };
}
