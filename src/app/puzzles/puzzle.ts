export type Part = 1 | 2;

/** `null` means the input has no answer, e.g. the thing searched for never happens. */
export type Answer = number | null;

/** One moment of a running solver. Keep it small: a long input yields millions of these. */
export interface Step<View = unknown> {
  /** Index into the part's `pseudocode`. */
  line: number;
  vars: Record<string, number | string>;
  /** What the animation needs to draw this moment. Never a copy of the input. */
  view: View;
}

/** Must be deterministic (it is replayed to seek backwards) and yield a new object every time. */
export type Solver<View = unknown> = (input: string) => Generator<Step<View>, Answer, void>;

export interface PuzzlePart<View = unknown> {
  pseudocode: readonly string[];
  solve: Solver<View>;
}

export interface Puzzle<View = unknown> {
  year: number;
  day: number;
  title: string;
  /** Made up by us, never a real puzzle input. */
  example: string;
  parts: Record<Part, PuzzlePart<View>>;
}
