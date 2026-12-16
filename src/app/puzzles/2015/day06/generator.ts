import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, Generated, InputGenerator, Part } from '../../puzzle';
import { Instruction, SIZE } from './solver';

const MAX_LINES = 500;
const AREA = SIZE * SIZE;

type Random = (bound: number) => number;
type Action = Instruction['action'];

const count: Field = {
  name: 'instructions',
  label: 'Instructions',
  min: 1,
  max: MAX_LINES,
  default: 300,
};
const fields: Record<Part, readonly Field[]> = {
  1: [{ name: 'total', label: 'Lights on', min: 0, max: AREA, default: 400_000 }, count],
  2: [
    {
      name: 'total',
      label: 'Total brightness',
      min: 0,
      max: 2 * AREA * MAX_LINES,
      default: 15_000_000,
    },
    count,
  ],
};

function line(action: Action, x: number, y: number, width: number, height: number): string {
  const verb = action === 'toggle' ? action : `turn ${action}`;
  return `${verb} ${x},${y} through ${x + width - 1},${y + height - 1}`;
}

/** A rectangle of this size at a random place. */
function place(action: Action, width: number, height: number, random: Random): string {
  return line(action, random(SIZE - width + 1), random(SIZE - height + 1), width, height);
}

/** A rectangle with random corners. */
function anywhere(action: Action, random: Random): string {
  const [x1, y1, x2, y2] = [random(SIZE), random(SIZE), random(SIZE), random(SIZE)];
  const [width, height] = [Math.abs(x1 - x2) + 1, Math.abs(y1 - y2) + 1];
  return line(action, Math.min(x1, x2), Math.min(y1, y2), width, height);
}

/** The sides of a random rectangle with exactly this area, if the grid holds one. */
function sides(area: number, random: Random): [number, number] | undefined {
  const all: [number, number][] = [];
  for (let width = 1; width <= SIZE; width++) {
    const height = area / width;
    if (Number.isInteger(height) && height >= 1 && height <= SIZE) all.push([width, height]);
  }
  return all.length ? all[random(all.length)] : undefined;
}

/** `area` lights as whole rows and part of one more, turned on across the grid or down it. */
function block(area: number, random: Random): string[] {
  const rows = Math.floor(area / SIZE);
  const rest = area % SIZE;
  const top = random(SIZE - rows - (rest ? 1 : 0) + 1);
  const turned = random(2) === 0;
  const on = (x: number, y: number, width: number, height: number) =>
    turned ? line('on', y, x, height, width) : line('on', x, y, width, height);
  const lines = rows ? [on(0, top, SIZE, rows)] : [];
  if (rest) lines.push(on(random(SIZE - rest + 1), top + rows, rest, 1));
  return lines;
}

/** Noise, then everything off, then exactly the wanted lights. */
function lit(wanted: number, size: number, random: Random): Generated {
  if (size === 1) {
    if (!wanted) return { input: anywhere('off', random) };
    const found = sides(wanted, random);
    if (found) return { input: place(random(2) ? 'on' : 'toggle', ...found, random) };
    const error = `No single rectangle on the grid has ${wanted} lights.`;
    return { error, kind: 'impossible' };
  }
  const last = block(wanted, random);
  // With two lines there may be no room to turn everything off, and on a dark grid no need.
  if (last.length < size) last.unshift(line('off', 0, 0, SIZE, SIZE));
  const actions = ['on', 'off', 'toggle'] as const;
  const noise = Array.from({ length: size - last.length }, () =>
    anywhere(actions[random(3)], random),
  );
  return { input: [...noise, ...last].join('\n') };
}

/** Only raises brightness, so that what each line adds is known and the order does not matter. */
function bright(wanted: number, size: number, random: Random): Generated {
  const impossible = (error: string) => ({ error, kind: 'impossible' }) as const;
  const tooLarge = {
    error: `Cannot build a total brightness of ${wanted} with ${size} instructions.`,
    kind: 'unsupported',
  } as const;
  if (wanted > 2 * AREA * size) {
    return impossible(`${size} instructions add at most ${2 * AREA * size} brightness.`);
  }
  if (wanted < size) {
    // Too little for every line to add some: turning off dark lights adds nothing.
    const lines = Array.from({ length: wanted ? size - 1 : size }, () => anywhere('off', random));
    if (wanted) lines.push(place('on', ...sides(wanted, random)!, random));
    return { input: lines.join('\n') };
  }
  if (size === 1) {
    const once = sides(wanted, random);
    if (once) return { input: place('on', ...once, random) };
    const twice = sides(wanted / 2, random);
    if (twice) return { input: place('toggle', ...twice, random) };
    return impossible(`No single instruction adds ${wanted} brightness.`);
  }
  if (size > 2 && wanted > AREA * (size - 1)) return tooLarge;

  // Random rectangles near the average still needed, leaving about two lines' worth for the end.
  const reserve = Math.min(Math.floor((2 * wanted) / size), AREA / 2);
  const lines: string[] = [];
  let left = wanted;
  for (let others = size - 2; others > 0; others--) {
    const mean = (left - reserve) / others;
    const spread = others > 1 ? Math.max(0, Math.min(mean, (2 * AREA - mean) / 2)) : 0;
    const aim = Math.min(
      Math.max(1, Math.round(mean - spread) + random(2 * Math.floor(spread) + 1)),
      left - reserve - (others - 1),
      2 * AREA,
    );
    const factor = aim > AREA || (aim > 1 && random(2) === 0) ? 2 : 1;
    const area = Math.max(1, Math.floor(aim / factor));
    const width = Math.min(
      Math.max(Math.round((Math.sqrt(area) * (50 + random(100))) / 100), Math.ceil(area / SIZE)),
      Math.min(area, SIZE),
    );
    const height = Math.floor(area / width);
    lines.push(place(factor === 2 ? 'toggle' : 'on', width, height, random));
    left -= factor * width * height;
  }

  // The rest is at least 2, as two rectangles that are turned on.
  if (left > AREA) {
    const other = sides(left - AREA, random);
    if (!other) return tooLarge;
    lines.push(line('on', 0, 0, SIZE, SIZE), place('on', ...other, random));
  } else {
    let last = block(left, random);
    if (last.length === 1) {
      const first =
        left >= 2 * SIZE && left % SIZE === 0
          ? SIZE * (1 + random(left / SIZE - 1))
          : 1 + random(left - 1);
      last = [...block(first, random), ...block(left - first, random)];
    }
    lines.push(...last);
  }
  for (let i = lines.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  return { input: lines.join('\n') };
}

export const generator: InputGenerator = {
  fields: (part) => fields[part],
  generate(part, values, seed) {
    for (const { name, label, min, max } of fields[part]) {
      const value = values[name];
      if (Number.isInteger(value) && name === 'total' && value < 0) {
        return { error: 'Not possible: the total cannot be negative.', kind: 'impossible' };
      }
      if (Number.isInteger(value) && name === 'total' && value > max) {
        if (part === 1) {
          return { error: `Not possible: the grid only has ${AREA} lights.`, kind: 'impossible' };
        }
        return { error: `Not possible with at most ${MAX_LINES} instructions.`, kind: 'unsupported' };
      }
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    const { total, instructions } = values;
    return (part === 1 ? lit : bright)(total, instructions, seededRandom(seed));
  },
};
