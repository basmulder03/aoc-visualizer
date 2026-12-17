import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toLf } from '../player/input-store';
import { Focus, Part, Puzzle } from '../puzzles/puzzle';
import { Display, displays, loadDisplay, saveDisplay } from './display-store';
import { GeneratorControl, Made } from './generator-control';
import { InputView } from './input-view';
import { Wheel } from './wheel';

/** Pasted text longer than this is used at once, without putting it in the textarea. */
const LONG_PASTE = 10_000;
/** The input in use, shown by `Wheel` or `InputView`, and the textarea to replace it. */
@Component({
  selector: 'app-input-box',
  imports: [GeneratorControl, InputView, Wheel],
  templateUrl: './input-box.html',
  styleUrl: './input-box.css',
})
export class InputBox {
  /** The input in use: the user's own if `own`, else the example. */
  readonly text = input.required<string>();
  readonly own = input.required<boolean>();
  /** Whether that input was pasted, not generated: only then does generating ask before replacing it. */
  readonly pasted = input.required<boolean>();
  readonly puzzle = input.required<Puzzle | undefined>();
  readonly loading = input.required<boolean>();
  readonly part = input.required<Part>();
  readonly unsaved = input.required<boolean>();
  /** The part of the input being read, if the day shows one. */
  readonly reading = input<string>();
  readonly focus = input<Focus>();
  /** New input to use, or `null` for the example. */
  readonly used = output<string | null>();
  readonly made = output<Made>();

  protected readonly displays = displays;
  protected readonly display = signal(loadDisplay());

  protected readonly editing = linkedSignal({
    source: () => [this.puzzle(), this.text()],
    computation: () => false,
  });
  protected readonly prefill = computed(() => (this.text().length <= LONG_PASTE ? this.text() : ''));
  private readonly draft = viewChild<ElementRef<HTMLTextAreaElement>>('draft');

  constructor() {
    // Selected, so that pasting replaces the old input.
    afterRenderEffect(() => {
      const draft = this.draft()?.nativeElement;
      draft?.focus();
      draft?.select();
    });
  }

  protected show(display: Display): void {
    this.display.set(display);
    saveDisplay(display);
  }

  protected use(text: string | null): void {
    this.editing.set(false);
    // Using what is already in use must not store the example as the user's own.
    // Unchanged own input that could not be saved is used again, to retry the save.
    const retry = this.own() && this.unsaved();
    if (text === null || retry || toLf(text) !== this.text()) this.used.emit(text);
  }

  protected paste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (this.loading() || !this.puzzle() || text.length <= LONG_PASTE) return;
    event.preventDefault();
    this.use(text);
  }
}
