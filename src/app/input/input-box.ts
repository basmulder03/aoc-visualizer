import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { Puzzle } from '../puzzles/puzzle';
import { lineAt, lineStarts } from './line-index';

/** Pasted text longer than this is used at once, without putting it in the textarea. */
const LONG_PASTE = 10_000;
/** In pixels, as is the height of the list, which input-box.css repeats. */
const LINE_HEIGHT = 20;
const LIST_HEIGHT = 240;
/** Lines rendered beyond each edge of the list, so that scrolling shows no gap. */
const OVERSCAN = 10;

/** The input in use, shown line by line, and the textarea to replace it. */
@Component({
  selector: 'app-input-box',
  templateUrl: './input-box.html',
  styleUrl: './input-box.css',
})
export class InputBox {
  /** The input in use: the user's own if `own`, else the example. */
  readonly text = input.required<string>();
  readonly own = input.required<boolean>();
  readonly puzzle = input.required<Puzzle | undefined>();
  readonly loading = input.required<boolean>();
  readonly unsaved = input.required<boolean>();
  /** The part of the input being read, if the day shows one. */
  readonly reading = input<string>();
  /** New input to use, or `null` for the example. */
  readonly used = output<string | null>();

  protected readonly lineHeight = LINE_HEIGHT;
  protected readonly editing = linkedSignal({
    source: () => [this.puzzle(), this.text()],
    computation: () => false,
  });
  protected readonly prefill = computed(() => (this.text().length <= LONG_PASTE ? this.text() : ''));
  protected readonly total = computed(() => lineStarts(this.text()).length);
  /** In characters, so that scrolling down does not change the width. */
  protected readonly longest = computed(() =>
    lineStarts(this.text()).reduce(
      (longest, start, i, starts) =>
        Math.max(longest, (starts[i + 1] ?? this.text().length + 1) - start - 1),
      0,
    ),
  );
  private readonly scrollTop = linkedSignal({
    source: () => [this.text(), this.editing()],
    computation: () => 0,
  });
  protected readonly first = computed(() =>
    Math.max(0, Math.floor(this.scrollTop() / LINE_HEIGHT) - OVERSCAN),
  );
  protected readonly lines = computed(() => {
    const first = this.first();
    const end = Math.min(this.total(), first + LIST_HEIGHT / LINE_HEIGHT + 2 * OVERSCAN);
    return Array.from({ length: end - first }, (_, i) => ({
      index: first + i,
      text: lineAt(this.text(), first + i),
    }));
  });
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly draft = viewChild<ElementRef<HTMLTextAreaElement>>('draft');

  constructor() {
    // New input starts at the top.
    afterRenderEffect(() => {
      this.text();
      const list = this.list()?.nativeElement;
      if (list) list.scrollTop = 0;
    });
    // Selected, so that pasting replaces the old input.
    afterRenderEffect(() => {
      const draft = this.draft()?.nativeElement;
      draft?.focus();
      draft?.select();
    });
  }

  protected scrolled(list: HTMLElement): void {
    this.scrollTop.set(list.scrollTop);
  }

  protected use(text: string | null): void {
    this.editing.set(false);
    this.used.emit(text);
  }

  protected paste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (this.loading() || !this.puzzle() || text.length <= LONG_PASTE) return;
    event.preventDefault();
    this.use(text);
  }
}
