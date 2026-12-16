/** The chosen display mode of the input, kept in localStorage. Storage may be disabled or full. */
export const displays = [
  { id: 'wheel', label: 'Wheel' },
  { id: 'list', label: 'Plain list' },
  { id: 'wrapped', label: 'Wrapped' },
] as const;
export type Display = (typeof displays)[number]['id'];

const KEY = 'aoc-input-display';

export function loadDisplay(): Display {
  try {
    const stored = localStorage.getItem(KEY);
    return displays.find(({ id }) => id === stored)?.id ?? 'wheel';
  } catch {
    return 'wheel';
  }
}

export function saveDisplay(display: Display): void {
  try {
    localStorage.setItem(KEY, display);
  } catch {
    // The choice still applies until the page is reloaded.
  }
}
