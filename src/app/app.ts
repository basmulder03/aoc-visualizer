import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  InjectionToken,
  linkedSignal,
  PendingTasks,
  signal,
  viewChild,
} from '@angular/core';
import { Calendar } from './calendar/calendar';
import { Made } from './input/generator-control';
import { InputBox } from './input/input-box';
import { loadInput, saveInput, toLf } from './player/input-store';
import { Player } from './player/player';
import { formatDuration } from './player/timing';
import { inputUrl, puzzleUrl, solutionUrl } from './puzzles/links';
import { highlight } from './puzzles/pseudocode';
import { Frame, Part, Puzzle } from './puzzles/puzzle';
import { loadPuzzle, puzzleIds } from './puzzles/registry';
import { loadTheme, saveTheme, Theme, themes } from './theme-store';

export const LOAD_PUZZLE = new InjectionToken('LOAD_PUZZLE', {
  providedIn: 'root',
  factory: () => loadPuzzle,
});

export const RELOAD = new InjectionToken('RELOAD', {
  providedIn: 'root',
  factory: () => () => location.reload(),
});

const REOPEN = 'aoc-reopen';

/** The day to start with: the one being retried, else the first. */
function firstPick(): { year: number; day: number } {
  let reopen: string | null = null;
  try {
    reopen = sessionStorage.getItem(REOPEN);
    sessionStorage.removeItem(REOPEN);
  } catch {} // Storage is disabled.
  return puzzleIds.find(({ year, day }) => `${year}/${day}` === reopen) ?? puzzleIds[0];
}

@Component({
  selector: 'app-root',
  imports: [Calendar, InputBox],
  templateUrl: './app.html',
  styleUrl: './app.css',
  providers: [Player],
})
export class App {
  protected readonly player = inject(Player);
  private readonly loadPuzzle = inject(LOAD_PUZZLE);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly reload = inject(RELOAD);

  protected readonly themes = themes;
  /** SVG paths: a screen, a sun and a moon. */
  protected readonly themeIcons: Record<Theme, string> = {
    system: 'M3 4h18v13H3zM5 6v9h14V6zM8 19h8v2H8z',
    light:
      'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z' +
      'M3.5 5L5 3.5l3 3L6.5 8zM16 17.5l1.5-1.5 3 3-1.5 1.5zM3.5 19l3-3L8 17.5l-3 3z' +
      'M16 6.5l3-3L20.5 5l-3 3z',
    dark: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  };
  protected readonly parts: readonly Part[] = [1, 2];
  protected readonly theme = signal(loadTheme());
  protected readonly speeds = [1, 4, 16, 100, 1000, 10_000, 100_000];
  protected readonly timeLeft = computed(() => formatDuration(this.player.secondsLeft()));
  /** The day asked for in the calendar. It is on show once its code has loaded. */
  protected readonly picked = signal(firstPick());
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);
  /** The day on show, whose input is read and saved. */
  protected readonly year = signal(this.picked().year);
  protected readonly day = signal(this.picked().day);
  protected readonly part = signal<Part>(1);
  /** `undefined` until the first one has loaded. */
  protected readonly puzzle = signal<Puzzle | undefined>(undefined);
  protected readonly puzzleUrl = computed(() => puzzleUrl(this.year(), this.day()));
  protected readonly inputUrl = computed(() => inputUrl(this.year(), this.day()));
  protected readonly solutionUrl = computed(() => solutionUrl(this.year(), this.day()));
  /** The pseudocode of both parts; only the selected one is visible. */
  protected readonly listings = computed(() => {
    const puzzle = this.puzzle();
    if (!puzzle) return [];
    return this.parts.map((part) => ({
      part,
      lines: puzzle.parts[part].pseudocode.map((line) => ({
        ...line,
        indent: line.text.length - line.text.trimStart().length,
        segments: highlight(line.text),
      })),
    }));
  });

  /** `null` means the example is in use. */
  protected readonly ownInput = signal<string | null>(null);
  protected readonly unsaved = signal(false);
  /** The last input made by a generator, and the day it is for: replacing it needs no question. */
  private readonly generatedInput = signal<{ day: string; text: string } | undefined>(undefined);
  /** Whether the input in use was pasted, not generated. */
  protected readonly pasted = computed(() => {
    const own = this.ownInput();
    const made = this.generatedInput();
    return own !== null && !(made?.day === `${this.year()}/${this.day()}` && made.text === own);
  });
  /** Set when generating was refused because another tab had saved an input for this day. */
  protected readonly elsewhere = signal(false);
  protected readonly input = computed(() => this.ownInput() ?? this.puzzle()?.example ?? '');

  protected readonly frame = linkedSignal({
    source: () => ({
      puzzle: this.puzzle(),
      view: this.player.shown()?.step.view,
      input: this.input(),
      rate: this.player.rate(),
    }),
    computation: (
      { puzzle, view, input, rate },
      previous?: { source: unknown; value: Frame },
    ): Frame => puzzle?.draw(view, input, previous?.value, rate) ?? { panels: [] },
  });
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly vars = computed(() => Object.entries(this.player.shown()?.step.vars ?? {}));
  /** Whether the answer is a picture in characters, several lines that must not be cut off. */
  protected readonly isPicture = computed(() => String(this.player.answer()).includes('\n'));
  /** Whether the answer on show has just been copied. */
  protected readonly copied = linkedSignal({
    source: () => this.player.answer(),
    computation: () => false,
  });

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    // styles.css picks the colours from this; `system` follows the device.
    effect(() => (root.dataset['theme'] = this.theme()));
    // After rendering, as setting the canvas's size clears it.
    afterRenderEffect(() => {
      const canvas = this.canvas()?.nativeElement;
      const image = this.frame().image;
      if (!canvas || !image) return;
      canvas.getContext('2d')?.putImageData(new ImageData(image.pixels, image.width, image.height), 0, 0);
    });
    void this.open(this.picked());
  }

  protected selectTheme(theme: Theme): void {
    this.theme.set(theme);
    saveTheme(theme);
  }

  protected selectPuzzle(year: number, day: number): void {
    const picked = this.picked();
    // Picking the same day again only matters if it failed to load.
    if (year === picked.year && day === picked.day && !this.loadFailed()) return;
    void this.open({ year, day });
  }

  protected selectPart(part: Part): void {
    this.part.set(part);
    this.load();
  }

  /** Reloads on the picked day, as Chromium remembers a failed `import()` until then. */
  protected retry(): void {
    const { year, day } = this.picked();
    try {
      sessionStorage.setItem(REOPEN, `${year}/${day}`);
    } catch {
      // Storage is disabled: the reload starts on the first day.
    }
    this.reload();
  }

  /** Saves `input` for this day (`null` goes back to the example) and runs it. */
  protected useInput(input: string | null): void {
    const text = input === null ? null : toLf(input);
    this.unsaved.set(!saveInput(this.year(), this.day(), text));
    this.ownInput.set(text);
    this.elsewhere.set(false);
    this.load();
  }

  /** Checked against the live signals, as the component that made it may not have caught up. */
  protected useGenerated({ year, day, part, input, confirmed }: Made): void {
    if (year !== this.year() || day !== this.day() || part !== this.part()) return;
    if (this.ownInput() === null && loadInput(year, day) !== null) {
      this.elsewhere.set(true);
      return;
    }
    if (this.pasted() && !confirmed) return;
    if (input !== this.input() || this.unsaved()) {
      this.useInput(input);
      this.generatedInput.set({ day: `${year}/${day}`, text: toLf(input) });
    }
  }

  protected async copyAnswer(): Promise<void> {
    try {
      await navigator.clipboard.writeText(String(this.player.answer()));
    } catch {
      return; // Blocked or unavailable: the answer can still be selected by hand.
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private load(): void {
    if (!this.puzzle()) return;
    this.player.load(this.year(), this.day(), this.part(), this.input());
  }

  /** Loads the picked day and then shows it, unless another has been picked meanwhile. */
  private async open(picked: { year: number; day: number }): Promise<void> {
    const { year, day } = picked;
    this.picked.set(picked);
    this.loadFailed.set(false);
    // Going back to the puzzle on show must not restart it.
    const shown = !!this.puzzle() && year === this.year() && day === this.day();
    this.loading.set(!shown);
    if (shown) return;
    const done = this.pendingTasks.add();
    try {
      const puzzle = await this.loadPuzzle(year, day);
      if (this.picked() !== picked) return;
      this.loading.set(false);
      this.year.set(year);
      this.day.set(day);
      this.puzzle.set(puzzle);
      this.ownInput.set(loadInput(year, day));
      this.elsewhere.set(false);
      this.unsaved.set(false);
      this.load();
    } catch {
      if (this.picked() !== picked) return;
      this.loading.set(false);
      this.loadFailed.set(true);
    } finally {
      done();
    }
  }
}
