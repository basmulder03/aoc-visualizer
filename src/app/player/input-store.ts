/** The user's own input, kept in localStorage per year and day. Storage may be disabled or full. */
const key = (year: number, day: number) => `aoc-input:${year}-${day}`;

export function loadInput(year: number, day: number): string | null {
  try {
    return localStorage.getItem(key(year, day));
  } catch {
    return null;
  }
}

/** `null` removes the input. Returns false if the change will not survive a reload. */
export function saveInput(year: number, day: number, input: string | null): boolean {
  try {
    // Removing first means an older input cannot come back if the new one does not fit.
    localStorage.removeItem(key(year, day));
    if (input !== null) localStorage.setItem(key(year, day), input);
    return true;
  } catch {
    return false;
  }
}
