import { Part, Solver, Step } from '../../puzzle';

/** Ready bots that a step shows. */
export const SHOWN = 3;
/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 100_000;
// Three digits for chips, bots and outputs, so that the chips fit their slots and the lines stay within a phone width.
const VALUE = /^value (\d{1,3}) goes to bot (\d{1,3})$/;
const RULE = /^bot (\d{1,3}) gives low to (bot|output) (\d{1,3}) and high to (bot|output) (\d{1,3})$/;

export interface Target {
  kind: 'bot' | 'output';
  n: number;
}

export interface Rule {
  low: Target;
  high: Target;
  text: string;
}

export interface BotsView {
  kind: 'bots';
  part: Part;
  /** The bot taken from the queue: what it still holds and what its two receivers hold. */
  turn?: {
    bot: number;
    low?: number;
    high?: number;
    to: (Target & { chips: number[] })[];
  };
  /** The first `SHOWN` bots of the queue. */
  ready: number[];
  waiting: number;
  /** The chips in outputs 0, 1 and 2. */
  outputs: (number | undefined)[];
  compared: number;
  bots: number;
  rule?: string;
  /** Set on the closing step, when no rule is in use. */
  done?: boolean;
}

/** The starting chips and each bot's rule. Blank lines are skipped. */
export function parse(input: string) {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const values: { chip: number; bot: number }[] = [];
  const rules = new Map<number, Rule>();
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const value = VALUE.exec(text);
    const rule = RULE.exec(text);
    if (value) {
      values.push({ chip: Number(value[1]), bot: Number(value[2]) });
    } else if (rule) {
      const [, bot, lowKind, low, highKind, high] = rule;
      if (rules.has(Number(bot))) throw new Error(`Line ${i + 1} instructs bot ${bot} again`);
      rules.set(Number(bot), {
        low: { kind: lowKind as Target['kind'], n: Number(low) },
        high: { kind: highKind as Target['kind'], n: Number(high) },
        text,
      });
    } else {
      throw new Error(`Line ${i + 1} is not a value or bot instruction`);
    }
  }
  if (!values.length) throw new Error('No value goes to any bot');
  return { values, rules };
}

export function bots(part: Part): Solver<BotsView> {
  return function* (input) {
    const { values, rules } = parse(input);
    const held = new Map<number, number[]>();
    const outputs = new Map<number, number>();
    /** Bots holding two chips, in the order they got the second; those before `head` are done. */
    const ready: number[] = [];
    let head = 0;

    // A bot is never given a third chip, so each is queued once and the run ends.
    const give = ({ kind, n }: Target, chip: number) => {
      if (kind === 'output') {
        if (n <= 2 && outputs.has(n)) throw new Error(`Output ${n} gets a second chip`);
        outputs.set(n, chip);
        return;
      }
      const chips = held.get(n) ?? [];
      if (chips.length === 2) throw new Error(`Bot ${n} is given a third chip`);
      held.set(n, [...chips, chip]);
      if (chips.length === 1) ready.push(n);
    };

    let turn: { bot: number; low: number; high: number; rule: Rule; given: number } | undefined;
    const at = (line: string): Step<BotsView> => {
      const vars: Step['vars'] = { 'ready bots': ready.length - head };
      if (turn) Object.assign(vars, { b: turn.bot, low: turn.low, high: turn.high });
      // A bot passed on keeps its two chips in `held`, to refuse any more.
      const chips = (to: Target) => {
        if (to.kind === 'bot') return [...(held.get(to.n) ?? [])];
        const chip = outputs.get(to.n);
        return chip === undefined ? [] : [chip];
      };
      return {
        line,
        vars,
        view: {
          kind: 'bots',
          part,
          turn: turn && {
            bot: turn.bot,
            low: turn.given < 1 ? turn.low : undefined,
            high: turn.given < 2 ? turn.high : undefined,
            to: [turn.rule.low, turn.rule.high].map((to) => ({ ...to, chips: chips(to) })),
          },
          ready: ready.slice(head, head + SHOWN),
          waiting: ready.length - head,
          outputs: [0, 1, 2].map((n) => outputs.get(n)),
          compared: head,
          bots: rules.size,
          rule: turn?.rule.text,
          done: line === 'done' || undefined,
        },
      };
    };

    for (const { chip, bot } of values) give({ kind: 'bot', n: bot }, chip);
    yield at('start');
    while (head < ready.length) {
      const bot = ready[head++];
      const rule = rules.get(bot);
      if (!rule) throw new Error(`Bot ${bot} holds two chips but has no instruction`);
      const [low, high] = held.get(bot)!.toSorted((a, b) => a - b);
      turn = { bot, low, high, rule, given: 0 };
      yield at('take');
      if (part === 1 && low === 17 && high === 61) {
        yield at('done');
        return bot;
      }
      give(rule.low, low);
      turn.given = 1;
      yield at('low');
      give(rule.high, high);
      turn.given = 2;
      yield at('high');
    }
    if (part === 1) throw new Error('No bot ever compares chips 61 and 17');
    const product = [0, 1, 2].reduce((total, n) => {
      const chip = outputs.get(n);
      if (chip === undefined) throw new Error(`Output ${n} never gets a chip`);
      return total * chip;
    }, 1);
    turn = undefined;
    yield at('done');
    return product;
  };
}
