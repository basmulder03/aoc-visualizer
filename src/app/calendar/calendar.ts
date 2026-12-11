import {
  Component,
  computed,
  inject,
  InjectionToken,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { hasPuzzle, puzzleTitle } from '../puzzles/registry';

const FIRST_YEAR = 2015;

export const TODAY = new InjectionToken<Date>('TODAY', {
  providedIn: 'root',
  factory: () => new Date(),
});

/** The newest year with puzzles: this year from December, else last year. At least 2025. */
function lastYear(today: Date): number {
  const december = today.getMonth() === 11;
  return Math.max(2025, today.getFullYear() - (december ? 0 : 1));
}

/** Advent of Code has had 12 days a year since 2025, and 25 before. */
function daysIn(year: number): number {
  return year < 2025 ? 25 : 12;
}

/** The puzzle picker: a tab per year above that year's days. Days we have not built are disabled. */
@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.html',
  styleUrl: './calendar.css',
})
export class Calendar {
  /** The puzzle on show. */
  readonly year = input.required<number>();
  readonly day = input.required<number>();
  readonly picked = output<{ year: number; day: number }>();

  protected readonly years = Array.from(
    { length: lastYear(inject(TODAY)) - FIRST_YEAR + 1 },
    (_, i) => FIRST_YEAR + i,
  );
  /** The open tab. Browsing it does not change the puzzle on show. */
  protected readonly tab = linkedSignal(() => this.year());
  protected readonly days = computed(() =>
    Array.from({ length: daysIn(this.tab()) }, (_, i) => ({
      day: i + 1,
      built: hasPuzzle(this.tab(), i + 1),
      title: puzzleTitle(this.tab(), i + 1),
    })),
  );
}
