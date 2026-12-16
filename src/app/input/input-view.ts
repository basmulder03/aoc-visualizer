import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { Focus } from '../puzzles/puzzle';
import { lineAt, lineOf, lineStarts } from './line-index';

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

/** The input line by line, only the part near the scroll position, with the focus highlighted. */
@Component({
  selector: 'app-input-view',
  templateUrl: './input-view.html',
  styleUrl: './input-view.css',
})
export class InputView {
  readonly text = input.required<string>();
  readonly focus = input<Focus>();

  protected readonly lineHeight = LINE_HEIGHT;
  protected readonly total = computed(() => lineStarts(this.text()).length);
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
    const ranges = this.ranges();
    const skipped = this.skipped();
    const first = this.first();
    const end = Math.min(this.total(), first + LIST_HEIGHT / LINE_HEIGHT + 2 * OVERSCAN);
    return Array.from({ length: end - first }, (_, i) => {
      const index = first + i;
      const whole = lineAt(text, index);
      const start = starts[index];
      const hits = ranges.filter(([from, to]) => from <= start + whole.length && to > start);
      const shown = whole.slice(skipped, skipped + SLICE);
      const segments: { text: string; marked: boolean }[] = [];
      let done = 0;
      const add = (to: number, marked: boolean) => {
        if (to <= done) return;
        segments.push({ text: shown.slice(done, to), marked });
        done = to;
      };
      for (const [from, to] of hits) {
        add(Math.min(from - start - skipped, shown.length), false);
        add(Math.min(to - start - skipped, shown.length), true);
      }
      add(shown.length, false);
      return { index, segments, current: hits.length > 0, past: index < this.current() };
    });
  });

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly ruler = viewChild.required<ElementRef<HTMLElement>>('ruler');

  constructor() {
    let shownText: string | undefined;
    // New input starts at the top, and a new focus is scrolled into the list if it is outside.
    afterRenderEffect(() => {
      const text = this.text();
      const target = this.target();
      const list = this.list().nativeElement;
      let { scrollTop: top, scrollLeft: left } = list;
      if (text !== shownText) top = left = 0;
      shownText = text;
      const ch = this.charWidth();
      if (target) {
        const height = list.clientHeight || LIST_HEIGHT;
        const width = list.clientWidth || 320;
        const row = lineOf(text, target[0]);
        const y = row * LINE_HEIGHT;
        if (y < top || y + LINE_HEIGHT > top + height) {
          top = Math.max(0, y - (height - LINE_HEIGHT) / 2);
        }
        const start = lineStarts(text)[row];
        const x = PADDING + (target[0] - start) * ch;
        const xEnd = Math.min(PADDING + (target[1] - start) * ch, x + width / 2);
        if (x < left || xEnd > left + width) left = Math.max(0, x - width / 2);
      }
      // Only the list itself scrolls, never the page.
      list.scrollTop = top;
      list.scrollLeft = left;
      this.scrollTop.set(top);
      this.column.set(Math.floor(left / ch));
    });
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
