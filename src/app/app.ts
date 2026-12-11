import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { loadInput, saveInput } from './player/input-store';
import { drawContext, drawLift, LIFT_ROWS } from './player/lift';
import { Player } from './player/player';
import { FloorView } from './puzzles/2015/day01';
import { inputUrl, puzzleUrl } from './puzzles/links';
import { Part } from './puzzles/puzzle';
import { findPuzzle, puzzles } from './puzzles/registry';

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

  protected readonly speeds = [1, 4, 16, 100, 1000, 10_000, 100_000];
  protected readonly years = [...new Set(puzzles.map((puzzle) => puzzle.year))];
  protected readonly year = signal(puzzles[0].year);
  protected readonly day = signal(puzzles[0].day);
  protected readonly part = signal<Part>(1);
  protected readonly days = computed(() => puzzles.filter((p) => p.year === this.year()));
  protected readonly puzzle = computed(() => findPuzzle(this.year(), this.day())!);
  protected readonly puzzleUrl = computed(() => puzzleUrl(this.year(), this.day()));
  protected readonly inputUrl = computed(() => inputUrl(this.year(), this.day()));
  protected readonly pseudocode = computed(() => this.puzzle().parts[this.part()].pseudocode);

  /** `null` means the example is in use. */
  protected readonly ownInput = signal<string | null>(null);
  protected readonly unsaved = signal(false);
  private readonly input = computed(() => this.ownInput() ?? this.puzzle().example);

  // Day 1 is the only visualisation so far.
  private readonly view = computed(() => this.player.shown()?.step.view as FloorView | undefined);
  /** Lowest floor drawn. It only moves when the lift would leave the window. */
  private readonly bottom = linkedSignal<number, number>({
    source: () => this.view()?.floor ?? 0,
    computation: (floor, previous) => {
      const old = previous?.value ?? floor - Math.floor(LIFT_ROWS / 2);
      return Math.max(floor - LIFT_ROWS + 2, Math.min(old, floor - 1));
    },
  });
  protected readonly lift = computed(() => drawLift(this.view()?.floor ?? 0, this.bottom()));
  protected readonly context = computed(() => drawContext(this.input(), this.view()?.index ?? -1));
  protected readonly vars = computed(() => Object.entries(this.player.shown()?.step.vars ?? {}));

  constructor() {
    this.open();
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
