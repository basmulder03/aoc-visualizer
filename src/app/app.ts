import { Component, computed, DOCUMENT, effect, inject, linkedSignal, signal } from '@angular/core';
import { loadInput, saveInput } from './player/input-store';
import { Player } from './player/player';
import { formatDuration } from './player/timing';
import { inputUrl, puzzleUrl } from './puzzles/links';
import { highlight } from './puzzles/pseudocode';
import { Frame, Part } from './puzzles/puzzle';
import { findPuzzle, puzzles } from './puzzles/registry';
import { loadTheme, saveTheme, Theme, themes } from './theme-store';

/** Pasted text longer than this is used at once, without putting it in the textarea. */
const LONG_PASTE = 10_000;

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  providers: [Player],
})
export class App {
  protected readonly player = inject(Player);

  protected readonly themes = themes;
  protected readonly theme = signal(loadTheme());
  protected readonly speeds = [1, 4, 16, 100, 1000, 10_000, 100_000];
  protected readonly timeLeft = computed(() => formatDuration(this.player.secondsLeft()));
  protected readonly years = [...new Set(puzzles.map((puzzle) => puzzle.year))];
  protected readonly year = signal(puzzles[0].year);
  protected readonly day = signal(puzzles[0].day);
  protected readonly part = signal<Part>(1);
  protected readonly days = computed(() => puzzles.filter((p) => p.year === this.year()));
  protected readonly puzzle = computed(() => findPuzzle(this.year(), this.day())!);
  protected readonly puzzleUrl = computed(() => puzzleUrl(this.year(), this.day()));
  protected readonly inputUrl = computed(() => inputUrl(this.year(), this.day()));
  protected readonly pseudocode = computed(() =>
    this.puzzle().parts[this.part()].pseudocode.map((line) => ({
      ...line,
      segments: highlight(line.text),
    })),
  );

  /** `null` means the example is in use. */
  protected readonly ownInput = signal<string | null>(null);
  protected readonly unsaved = signal(false);
  private readonly input = computed(() => this.ownInput() ?? this.puzzle().example);

  protected readonly frame = linkedSignal({
    source: () => ({
      puzzle: this.puzzle(),
      view: this.player.shown()?.step.view,
      input: this.input(),
    }),
    computation: ({ puzzle, view, input }, previous?: { source: unknown; value: Frame }): Frame =>
      puzzle.draw(view, input, previous?.value),
  });
  protected readonly vars = computed(() => Object.entries(this.player.shown()?.step.vars ?? {}));

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    // styles.css picks the colours from this; `system` follows the device.
    effect(() => (root.dataset['theme'] = this.theme()));
    this.open();
  }

  protected selectTheme(theme: Theme): void {
    this.theme.set(theme);
    saveTheme(theme);
  }

  protected selectYear(year: number): void {
    this.year.set(year);
    this.selectDay(this.days()[0].day);
  }

  protected selectDay(day: number): void {
    this.day.set(day);
    this.open();
  }

  protected selectPart(part: Part): void {
    this.part.set(part);
    this.load();
  }

  /** Saves `input` for this day (`null` goes back to the example) and runs it. */
  protected useInput(input: string | null): void {
    this.unsaved.set(!saveInput(this.year(), this.day(), input));
    this.ownInput.set(input);
    this.load();
  }

  protected paste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (text.length <= LONG_PASTE) return;
    event.preventDefault();
    this.useInput(text);
  }

  private open(): void {
    this.ownInput.set(loadInput(this.year(), this.day()));
    this.unsaved.set(false);
    this.load();
  }

  private load(): void {
    this.player.load(this.year(), this.day(), this.part(), this.input());
  }
}
