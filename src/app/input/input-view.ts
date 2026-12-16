import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Focus } from '../puzzles/puzzle';
import { Display } from './display-store';
import { indexAt, lineAt, lineOf, lineStarts } from './line-index';

/** In pixels, as is the height of the list, which input-view.css repeats. */
const LINE_HEIGHT = 20;
const LIST_HEIGHT = 240;
/** The list's left padding, 0.5rem in input-view.css. */
const PADDING = 8;
/** Lines rendered beyond each edge of the list, so that scrolling shows no gap. */
const OVERSCAN = 10;
/** Characters rendered of each line, and how many of them are left of the list's left edge. */
const SLICE = 600;
const SLICE_BEFORE = 100;
/** The most characters in a wrapped row, which bounds how much of one line is rendered. */
const MAX_COLUMNS = 150;
/** Milliseconds in which a glide covers about two thirds of what is left. */
const GLIDE = 80;

/** The input line by line, only the part near the scroll position, with the focus highlighted. */
@Component({
  selector: 'app-input-view',
  templateUrl: './input-view.html',
  styleUrl: './input-view.css',
})
export class InputView {
  readonly text = input.required<string>();
  readonly focus = input<Focus>();
  readonly display = input<Display>('list');

  /** Characters in a wrapped row, and the width of the list they were measured from. */
  private readonly columns = signal(40);
  private readonly width = signal(0);
  /** Where each rendered row starts: the lines, or the pieces they wrap into. */
  private readonly rows = computed(() => {
    const text = this.text();
    const starts = lineStarts(text);
    if (this.display() !== 'wrapped') return starts;
    const columns = this.columns();
    return starts.flatMap((start, i) =>
      Array.from(
        { length: Math.max(1, Math.ceil(lineAt(text, i).length / columns)) },
        (_, row) => start + row * columns,
      ),
    );
  });

  protected readonly lineHeight = LINE_HEIGHT;
  protected readonly total = computed(() => this.rows().length);
  /** In characters, so that scrolling down does not change the width. */
  protected readonly longest = computed(() =>
    lineStarts(this.text()).reduce(
      (longest, start, i, starts) =>
        Math.max(longest, (starts[i + 1] ?? this.text().length + 1) - start - 1),
      0,
    ),
  );
  private readonly scrollTop = linkedSignal({ source: this.text, computation: () => 0 });
  /** The character at the left edge. */
  private readonly column = linkedSignal({ source: this.text, computation: () => 0 });
  protected readonly first = computed(() =>
    Math.max(0, Math.floor(this.scrollTop() / LINE_HEIGHT) - OVERSCAN),
  );
  protected readonly skipped = computed(() => Math.max(0, this.column() - SLICE_BEFORE));

  private readonly ranges = computed(() => {
    const focus = this.focus();
    if (!focus || focus === 'all') return [];
    return focus.ranges.filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0]);
  });
  /** The first range: a new frame with the same one must not scroll the list again. */
  private readonly target = computed(() => this.ranges().at(0), {
    equal: (a, b) => a?.[0] === b?.[0] && a?.[1] === b?.[1],
  });
  /** Lines before this one are dimmed. */
  private readonly current = computed(() => {
    const focus = this.focus();
    const target = this.target();
    return target && focus !== 'all' && focus?.dim !== false ? lineOf(this.text(), target[0]) : 0;
  });

  protected readonly lines = computed(() => {
    const text = this.text();
    const starts = lineStarts(text);
    const rows = this.rows();
    const wrapped = this.display() === 'wrapped';
    const columns = this.columns();
    const ranges = this.ranges();
    const skipped = this.skipped();
    const first = this.first();
    const end = Math.min(this.total(), first + LIST_HEIGHT / LINE_HEIGHT + 2 * OVERSCAN);
    return Array.from({ length: end - first }, (_, i) => {
      const index = first + i;
      const number = lineOf(text, rows[index]);
      const whole = lineAt(text, number);
      const start = rows[index];
      const offset = start - starts[number];
      const hits = ranges.filter(
        ([from, to]) => from <= starts[number] + whole.length && to > starts[number],
      );
      const shown = wrapped
        ? whole.slice(offset, offset + columns)
        : whole.slice(skipped, skipped + SLICE);
      const left = wrapped ? 0 : skipped;
      const segments: { text: string; marked: boolean }[] = [];
      let done = 0;
      const add = (to: number, marked: boolean) => {
        if (to <= done) return;
        segments.push({ text: shown.slice(done, to), marked });
        done = to;
      };
      for (const [from, to] of hits) {
        add(Math.min(from - start - left, shown.length), false);
        add(Math.min(to - start - left, shown.length), true);
      }
      add(shown.length, false);
      return { index, segments, current: hits.length > 0, past: number < this.current() };
    });
  });

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly ruler = viewChild.required<ElementRef<HTMLElement>>('ruler');

  /** Where a glide is heading, and its pending animation frame. */
  private goal?: {
    top: number;
    left: number;
    slack: { top: number; left: number };
  };
  private frame = 0;

  constructor() {
    let shown: { text: string; display: Display; columns: number } | undefined;
    let followed = false;
    const destroy = inject(DestroyRef);
    // New input starts at the top, and a new focus is brought into the list with a margin.
    afterRenderEffect(() => {
      const text = this.text();
      const display = this.display();
      const columns = this.columns();
      const target = this.target();
      this.width();
      const list = this.list().nativeElement;
      const ch = this.charWidth();
      const width = list.clientWidth || 320;
      if (display === 'wrapped') {
        const fits = Math.floor((width - 2 * PADDING) / ch);
        const measured = Math.max(1, Math.min(MAX_COLUMNS, fits));
        // Scrolling waits until the rows of this width are rendered.
        if (measured !== columns) return this.columns.set(measured);
      }
      const newText = text !== shown?.text;
      const fresh = newText || display !== shown?.display || columns !== shown.columns;
      shown = { text, display, columns };
      if (fresh) {
        this.stop();
        followed = false;
      }
      let { top, left } = this.goal ?? { top: list.scrollTop, left: list.scrollLeft };
      if (newText) top = left = 0;
      if (display === 'wrapped') left = 0;
      if (target) {
        const height = list.clientHeight || LIST_HEIGHT;
        const row = indexAt(this.rows(), target[0]);
        const y = row * LINE_HEIGHT;
        const margin = height / 4;
        top = Math.max(0, Math.min(y - margin, Math.max(top, y + LINE_HEIGHT + margin - height)));
        if (display === 'list') {
          const start = lineStarts(text)[row];
          const x = PADDING + (target[0] - start) * ch;
          const xEnd = Math.min(PADDING + (target[1] - start) * ch, x + width / 2);
          left = Math.max(0, Math.min(x - width / 4, Math.max(left, xEnd + width / 4 - width)));
        }
      }
      const jump =
        fresh || !followed || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      followed ||= !!target;
      if (jump) {
        this.stop();
        this.moveTo(list, top, left);
      } else if (target) {
        // Less than the margins above, so that a lagging glide keeps the focus in the list.
        const slack = { top: (list.clientHeight || LIST_HEIGHT) / 4 - 1, left: width / 4 - 1 };
        this.glide(list, top, left, slack);
      }
    });
    // A new width wraps the lines differently.
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const list = this.list().nativeElement;
      const observer = new ResizeObserver(() => this.width.set(list.clientWidth));
      observer.observe(list);
      destroy.onDestroy(() => observer.disconnect());
    });
    destroy.onDestroy(() => this.stop());
  }

  /** Only the list itself scrolls, never the page. */
  private moveTo(list: HTMLElement, top: number, left: number): void {
    list.scrollTop = top;
    list.scrollLeft = left;
    this.scrolled(list);
  }

  /** Eases towards the goal, which may move while on the way, never trailing it by more than slack. */
  private glide(
    list: HTMLElement,
    top: number,
    left: number,
    slack: { top: number; left: number },
  ): void {
    this.goal = { top, left, slack };
    if (this.frame) return;
    // Kept here because the browser rounds what is written to the list.
    let at = { top: list.scrollTop, left: list.scrollLeft };
    let written = at;
    let last = performance.now();
    const step = () => {
      // Someone else has scrolled the list.
      const moved =
        Math.abs(list.scrollTop - written.top) > 1 || Math.abs(list.scrollLeft - written.left) > 1;
      if (moved) return this.stop();
      const now = performance.now();
      const share = 1 - Math.exp((last - now) / GLIDE);
      last = now;
      const goal = this.goal!;
      const ease = (from: number, to: number, most: number) =>
        Math.max(to - most, Math.min(to + most, from + (to - from) * share));
      at = {
        top: ease(at.top, goal.top, goal.slack.top),
        left: ease(at.left, goal.left, goal.slack.left),
      };
      const done = Math.abs(goal.top - at.top) < 1 && Math.abs(goal.left - at.left) < 1;
      if (done) at = goal;
      this.moveTo(list, at.top, at.left);
      written = { top: list.scrollTop, left: list.scrollLeft };
      if (done) this.stop();
      else this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  protected stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.goal = undefined;
  }

  /** In pixels. The fallback, like those above, is for tests, which have no layout. */
  private charWidth(): number {
    return this.ruler().nativeElement.getBoundingClientRect().width / 10 || 8;
  }

  protected scrolled(list: HTMLElement): void {
    this.scrollTop.set(list.scrollTop);
    const ch = this.charWidth();
    this.column.set(Math.floor(list.scrollLeft / ch));
  }
}
