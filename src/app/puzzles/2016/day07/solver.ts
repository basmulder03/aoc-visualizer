import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 1_000_000;
/** Addresses whose every window gets a step; the later ones get one step each. */
const SHOWN = 8;
/** Three-letter patterns of each side kept for showing. */
const LATEST = 4;

export interface Address {
  /** Where the address is in the input, and its length. */
  at: number;
  length: number;
}

export interface AddressView {
  kind: 'address';
  part: Part;
  /** The address being read, its number (0 before the first) and the number of addresses. */
  address?: Address;
  number: number;
  addresses: number;
  /** Where the window starts in the address, -1 if none is being looked at. */
  window: number;
  /** The latest patterns found on each side of the brackets, as written there. */
  outside: readonly string[];
  inside: readonly string[];
  /** Whether the address counts, once known. */
  good?: boolean;
  count: number;
  /** Set on the closing step, when nothing of the input is in use. */
  done?: boolean;
}

/** The addresses, blank lines left out. */
export function parse(input: string): Address[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const addresses: Address[] = [];
  let at = 0;
  input.split('\n').forEach((text, i) => {
    const line = text.trim();
    if (line) {
      if (!/^(?:[a-z]|\[[a-z]*\])+$/.test(line)) {
        throw new Error(`Line ${i + 1} is not lowercase letters with parts in [brackets]`);
      }
      addresses.push({ at: at + text.indexOf(line), length: line.length });
    }
    at += text.length + 1;
  });
  if (!addresses.length) throw new Error('There are no addresses: give one on each line');
  return addresses;
}

export function addresses(part: Part): Solver<AddressView> {
  const size = part === 1 ? 4 : 3;
  return function* (input) {
    const all = parse(input);
    let address: Address | undefined;
    let number = 0;
    let count = 0;
    let window = -1;
    let outside: string[] = [];
    let inside: string[] = [];
    let good: boolean | undefined;
    const at = (line: string, weight?: number): Step<AddressView> => {
      const vars: Step['vars'] = { count };
      if (address && window >= 0) {
        const start = address.at + window;
        vars['window'] = input.slice(start, start + size);
      }
      const view: AddressView = {
        kind: 'address', part, address, number, addresses: all.length, window, outside, inside,
        good, count, done: line === 'done' || undefined,
      };
      return { line, weight, vars, view };
    };

    yield at('start');
    for (address of all) {
      number++;
      const text = input.slice(address.at, address.at + address.length);
      const shown = number <= SHOWN;
      window = -1;
      outside = [];
      inside = [];
      good = undefined;
      if (shown) yield at('read');

      // Part 2: the patterns of each side, written as they would read outside the brackets.
      const out = new Set<string>();
      const inn = new Set<string>();
      let found = false;
      let within = false;
      for (let i = 0; i + size <= text.length; i++) {
        if (text[i] === '[') within = true;
        else if (text[i] === ']') within = false;
        const s = text.slice(i, i + size);
        if (s.includes('[') || s.includes(']')) continue;
        window = i;
        if (shown) yield at('window', 0.5);
        if (s[0] === s[1] || s[0] !== s[size - 1] || (part === 1 && s[1] !== s[2])) continue;
        const latest = [...(within ? inside : outside), s].slice(-LATEST);
        if (within) inside = latest;
        else outside = latest;
        if (part === 1) {
          if (shown) yield at(within ? 'inside' : 'outside', 3);
        } else {
          const key = within ? s[1] + s[0] + s[1] : s;
          (within ? inn : out).add(key);
          if (shown) yield at(within ? 'addIn' : 'addOut', 2);
          if ((within ? out : inn).has(key)) {
            found = true;
            if (shown) yield at(within ? 'matchIn' : 'matchOut', 3);
          }
        }
      }
      window = -1;
      good = part === 1 ? outside.length > 0 && inside.length === 0 : found;
      if (good) count++;
      if (shown) {
        yield at('check', 3);
        if (good) yield at('count', 2);
      } else {
        yield at(good ? 'count' : 'check');
      }
    }
    yield at('done');
    return count;
  };
}
