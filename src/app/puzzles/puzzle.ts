export type Part = 1 | 2;

/** `null` means the input has no answer, e.g. the thing searched for never happens. */
export type Answer = number | string | null;

/** One moment of a running solver. Keep it small: a long input yields millions of these. */
export interface Step<View = unknown> {
  /** Name of a line in the part's `pseudocode`. */
  line: string;
  /** Relative playing time at automatic or slow speeds, 1 if absent. */
  weight?: number;
  vars: Record<string, number | string>;
  /** What the animation needs to draw this moment. Never a copy of the input. */
  view: View;
}

/** Must be deterministic (it is replayed to seek backwards) and yield a new object every time. */
export type Solver<View = unknown> = (
  input: string,
) => Generator<Step<View>, Answer, void>;

export interface PseudocodeLine {
  /** What steps refer to. Lines no step points at need none. */
  name?: string;
  text: string;
}

/** A picture for grids too big for ASCII art, shown on a canvas. */
export interface Image {
  label?: string;
  width: number;
  height: number;
  /** RGBA, row by row from the top. */
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

/**
 * The part of the input to highlight: all of it, or `[start, end)` character offsets into the string
 * given to the solver, which has LF line ends. Lines before the first range are dimmed unless `dim`
 * is false.
 */
/**
 * The part of the input in use. Ranges are offsets into it, in any order, except that the first is the
 * one being worked on: the input box scrolls to it and dims the lines before it, unless `dim` is false.
 */
export type Focus = 'all' | { ranges: (readonly [number, number])[]; dim?: boolean };

/** What the animation shows at one moment: blocks of ASCII art, top to bottom, then any image. */
export interface Frame {
  /**
   * `fit`: a number of lines that the text shrinks to fit beside the pseudocode. `columns`: a number of
   * characters that the text shrinks to fit across. `narrow`: what a narrow screen shows instead of the
   * text, always fitted across.
   */
  panels: readonly {
    label?: string;
    text: string;
    fit?: number;
    columns?: number;
    narrow?: { text: string; columns: number };
  }[];
  image?: Image;
  /** The part of the input being read, shown with the input, apart from the animation. */
  input?: string;
  /** Absent for no highlight. */
  focus?: Focus;
  /** Anything the view wants back when drawing the next frame. */
  memo?: unknown;
}

export interface PuzzlePart<View = unknown> {
  pseudocode: readonly PseudocodeLine[];
  solve: Solver<View>;
}

/** A number the visitor chooses for a generated input. */
export interface Field {
  name: string;
  label: string;
  min: number;
  max: number;
  default: number;
}

/** A short text the visitor may type for a generated input. */
export interface TextField {
  name: string;
  label: string;
  /** Shown beside the field: what is accepted and what an empty field does. */
  hint: string;
  maxLength: number;
  default: string;
}

export type Generated =
  | { input: string }
  | { error: string; kind: 'impossible' | 'unsupported' | 'not-found' };

/** Builds an input with the wanted answer. */
export interface InputGenerator {
  fields(part: Part): readonly Field[];
  textFields?(part: Part): readonly TextField[];
  /** `values` and `words` are by field name. The same arguments must always give the same result. */
  generate(
    part: Part,
    values: Record<string, number>,
    seed: number,
    words?: Record<string, string>,
  ): Generated;
}

export interface Puzzle<View = unknown> {
  year: number;
  day: number;
  title: string;
  /** Made up by us, never a real puzzle input. */
  example: string;
  parts: Record<Part, PuzzlePart<View>>;
  generator?: InputGenerator;
  /**
   * Runs on the main thread. `view` is undefined until the first step arrives. `rate` is the
   * steps per second being played, 0 when paused or stepping.
   */
  draw(view: View | undefined, input: string, previous?: Frame, rate?: number): Frame;
}

/** The days of one year: day number to its title and a function that loads its folder. */
export type Days = Record<
  number,
  { title: string; load: () => Promise<{ puzzle: Omit<Puzzle, 'title'> }> }
>;
