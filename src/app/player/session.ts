import { Answer, Step } from '../puzzles/puzzle';

export const BLOCK_SIZE = 1000;
const CACHED_BLOCKS = 4;

/**
 * Random access to the steps of a solver run while holding only a few blocks of them.
 * Seeking to a block that is behind the generator and no longer cached replays from the start.
 */
export class Session<View = unknown> {
  readonly total: number;
  readonly answer: Answer;
  private readonly blocks = new Map<number, Step<View>[]>();
  private run: Generator<Step<View>, Answer, void>;
  /** Index of the step that `run` yields next. */
  private position = 0;

  constructor(private readonly start: () => Generator<Step<View>, Answer, void>) {
    const counting = start();
    let total = 0;
    let next = counting.next();
    for (; !next.done; next = counting.next()) total++;
    this.total = total;
    this.answer = next.value;
    this.run = start();
  }

  step(index: number): Step<View> {
    if (!Number.isInteger(index) || index < 0 || index >= this.total) {
      throw new RangeError(`No step ${index}, there are ${this.total}`);
    }
    return this.block(Math.floor(index / BLOCK_SIZE))[index % BLOCK_SIZE];
  }

  /** Up to `count` steps starting at `from`, fewer at the end of the run. */
  steps(from: number, count: number): Step<View>[] {
    const length = Math.max(0, Math.min(count, this.total - from));
    return Array.from({ length }, (_, i) => this.step(from + i));
  }

  private block(wanted: number): Step<View>[] {
    const cached = this.blocks.get(wanted);
    if (cached) return cached;

    if (this.position > wanted * BLOCK_SIZE) {
      this.run = this.start();
      this.position = 0;
    }
    let steps: Step<View>[] = [];
    for (let n = this.position / BLOCK_SIZE; n <= wanted; n++) {
      steps = [];
      while (steps.length < BLOCK_SIZE) {
        const next = this.run.next();
        if (next.done) break;
        steps.push(next.value);
      }
      this.position += steps.length;
      // Also keep the blocks just before the wanted one, for stepping backwards.
      if (n > wanted - CACHED_BLOCKS) this.remember(n, steps);
    }
    return steps;
  }

  private remember(n: number, steps: Step<View>[]): void {
    this.blocks.delete(n);
    this.blocks.set(n, steps);
    if (this.blocks.size > CACHED_BLOCKS) {
      this.blocks.delete(this.blocks.keys().next().value!);
    }
  }
}
