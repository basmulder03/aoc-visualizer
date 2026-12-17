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
  untracked,
  viewChild,
} from '@angular/core';
import { Focus } from '../puzzles/puzzle';
import { lineAt, lineOf, lineStarts, segments } from './line-index';

/** Lines shown on each side of the middle one, and the degrees from one to the next. */
const SIDE = 3;
const STEP = 18;
/** In pixels, as in wheel.css: a row's height, the drum's radius and a row's padding. */
const ROW = 30;
const RADIUS = 95;
const PADDING = 8;
/** The most characters shown of a line. */
const MAX_COLUMNS = 150;
/** Milliseconds of a turn; lines that change sooner than this after each other just snap. */
const TURN = 220;
/** Milliseconds in which a glide covers about two thirds of what is left. */
const GLIDE = 80;

/** The input on a turning drum, the line in use flat in the middle. */
@Component({
  selector: 'app-wheel',
  templateUrl: './wheel.html',
  styleUrl: './wheel.css',
})
export class Wheel {
  readonly text = input.required<string>();
  readonly focus = input<Focus>();

  /** As the day gave them: the first is the one followed. */
  private readonly given = computed(() => {
    const focus = this.focus();
    if (!focus || focus === 'all') return [];
    return focus.ranges.filter(([start, end]) => end > start);
  });
  private readonly ranges = computed(() => [...this.given()].sort((a, b) => a[0] - b[0]));
  private readonly target = computed(() => this.given().at(0), {
    equal: (a, b) => a?.[0] === b?.[0] && a?.[1] === b?.[1],
  });
  /** The line last used, kept when a step has no range. */
  private last = { text: '', line: 0 };
  private readonly focused = computed(() => {
    const target = this.target();
    const text = this.text();
    if (target) this.last = { text, line: lineOf(text, target[0]) };
    return this.last.text === text ? this.last.line : 0;
  });
  /** The line in the middle: the focused one, until moved by hand. */
  private readonly middle = linkedSignal({
    source: () => ({ text: this.text(), target: this.target() }),
    computation: () => untracked(this.focused),
  });
  /** Characters that fit in a row. */
  private readonly columns = signal(40);
  private readonly width = signal(0);
  /** The character at the left edge, fractional while gliding. */
  private readonly column = signal(0);

  protected readonly rows = computed(() => {
    const text = this.text();
    const starts = lineStarts(text);
    const middle = this.middle();
    const columns = this.columns();
    const focus = this.focus();
    const past = focus && focus !== 'all' && focus.dim !== false ? this.focused() : 0;
    const first = Math.max(0, middle - SIDE);
    const end = Math.min(starts.length, middle + SIDE + 1);
    return Array.from({ length: end - first }, (_, i) => {
      const index = first + i;
      const whole = lineAt(text, index);
      // Lines of one length stay aligned; a shorter one does not scroll out of sight.
      const column = Math.min(this.column(), Math.max(0, whole.length - columns));
      const left = Math.floor(column);
      const at = starts[index] + left;
      const hits = this.ranges().filter(
        ([from, to]) => from <= starts[index] + whole.length && to > starts[index],
      );
      const away = index - middle;
      return {
        index,
        away,
        transform: `rotateX(${-away * STEP}deg) translateZ(${RADIUS}px)`,
        opacity: 1 - Math.abs(away) * 0.22,
        // One more than fits, to fill the row between two characters.
        segments: segments(whole.slice(left, left + columns + 1), at, hits),
        shift: column - left,
        current: hits.length > 0,
        past: index < past,
      };
    });
  });

  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly drum = viewChild.required<ElementRef<HTMLElement>>('drum');
  private readonly ruler = viewChild.required<ElementRef<HTMLElement>>('ruler');
  private goal = 0;
  private frame = 0;
  /** Pixels dragged or wheeled that have not yet made a whole line. */
  private pending = 0;
  private touch?: { x: number; y: number };

  constructor() {
    const destroy = inject(DestroyRef);
    // Keeps the focus in the row, gliding while it moves along one line.
    let shown: { text: string; line: number; columns: number } | undefined;
    afterRenderEffect(() => {
      const text = this.text();
      const target = this.target();
      this.width();
      const ch = this.ruler().nativeElement.getBoundingClientRect().width / 10 || 8;
      // The fallbacks are for tests, which have no layout.
      const width = this.box().nativeElement.clientWidth || 320;
      const columns = Math.max(1, Math.min(MAX_COLUMNS, Math.floor((width - 2 * PADDING) / ch)));
      this.columns.set(columns);
      const line = untracked(this.focused);
      const same = text === shown?.text && line === shown.line && columns === shown.columns;
      shown = { text, line, columns };
      let goal = 0;
      if (target) {
        const start = lineStarts(text)[line];
        const x = target[0] - start;
        const end = Math.min(target[1] - start, x + columns / 2);
        const from = same ? this.goal : 0;
        const margin = columns / 4;
        const most = Math.max(0, lineAt(text, line).length - columns);
        goal = Math.max(0, Math.min(most, x - margin, Math.max(from, end + margin - columns)));
      }
      this.goal = goal;
      if (!same || reducedMotion()) {
        this.stop();
        this.column.set(goal);
      } else if (!this.frame && goal !== untracked(this.column)) {
        this.glide();
      }
    });
    // Turns the drum to a nearby line. The rows already show it, so it never lags behind.
    let last: { text: string; middle: number } | undefined;
    let changed = -Infinity;
    let turn: Animation | undefined;
    afterRenderEffect(() => {
      const text = this.text();
      const middle = this.middle();
      const from = last;
      last = { text, middle };
      if (!from || (from.text === text && from.middle === middle)) return;
      const now = performance.now();
      const calm = now - changed >= TURN;
      changed = now;
      turn?.cancel();
      const away = middle - from.middle;
      if (from.text !== text || !calm || Math.abs(away) > SIDE || reducedMotion()) return;
      const at = (degrees: number) => ({
        transform: `translateZ(-${RADIUS}px) rotateX(${degrees}deg)`,
      });
      turn = this.drum().nativeElement.animate?.([at(-away * STEP), at(0)], {
        duration: TURN,
        easing: 'ease-out',
      });
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const box = this.box().nativeElement;
      const observer = new ResizeObserver(() => this.width.set(box.clientWidth));
      observer.observe(box);
      destroy.onDestroy(() => observer.disconnect());
    });
    destroy.onDestroy(() => this.stop());
  }

  /** Eases towards the goal, never trailing it so far that the focus leaves the row. */
  private glide(): void {
    let last = performance.now();
    const step = () => {
      const now = performance.now();
      const share = 1 - Math.exp((last - now) / GLIDE);
      last = now;
      const most = Math.max(0, this.columns() / 4 - 1);
      const eased = this.column() + (this.goal - this.column()) * share;
      const next = Math.max(this.goal - most, Math.min(this.goal + most, eased));
      const done = Math.abs(this.goal - next) < 0.1;
      this.column.set(done ? this.goal : next);
      this.frame = done ? 0 : requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  private stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** Moves by hand. False at the first or last line, to leave the scrolling to the page. */
  private move(pixels: number): boolean {
    const last = lineStarts(this.text()).length - 1;
    const middle = this.middle();
    if (pixels === 0 || (pixels < 0 ? middle === 0 : middle === last)) {
      this.pending = 0;
      return false;
    }
    this.pending += pixels;
    const lines = Math.trunc(this.pending / ROW);
    this.pending -= lines * ROW;
    this.middle.set(Math.max(0, Math.min(last, middle + lines)));
    return true;
  }

  protected wheeled(event: WheelEvent): void {
    // With ctrl it zooms. Firefox may count in lines rather than pixels.
    if (event.ctrlKey) return;
    if (this.move(event.deltaY * (event.deltaMode ? ROW : 1))) event.preventDefault();
  }

  protected touched(event: TouchEvent): void {
    const [finger] = event.touches;
    this.touch = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : undefined;
    this.pending = 0;
  }

  protected dragged(event: TouchEvent): void {
    const from = this.touch;
    if (!from || event.touches.length !== 1) return;
    const { clientX: x, clientY: y } = event.touches[0];
    this.touch = { x, y };
    if (Math.abs(x - from.x) > Math.abs(from.y - y)) return;
    if (this.move(from.y - y)) event.preventDefault();
  }

  protected pressed(event: KeyboardEvent): void {
    const lines = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    this.pending = 0;
    if (lines && this.move(lines * ROW)) event.preventDefault();
  }
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
