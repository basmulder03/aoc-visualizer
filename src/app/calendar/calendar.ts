import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { puzzles } from '../puzzles/registry';

const FIRST_YEAR = 2015;
const LAST_YEAR = 2025;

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
    { length: LAST_YEAR - FIRST_YEAR + 1 },
    (_, i) => FIRST_YEAR + i,
  );
  /** The open tab. Browsing it does not change the puzzle on show. */
  protected readonly tab = linkedSignal(() => this.year());
  protected readonly days = computed(() =>
    Array.from({ length: daysIn(this.tab()) }, (_, i) => ({
      day: i + 1,
      puzzle: puzzles.find((p) => p.year === this.tab() && p.day === i + 1),
    })),
  );
}
