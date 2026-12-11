import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_REPLACEMENTS, medicine, parse } from './solver';

function run(part: Part, input: string) {
  const solver = medicine(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** A small independent reference, written the plain way (no generator, `startsWith` at every index). */
function reference(input: string): [number, number] {
  const lines = input.trim().split('\n').map((l) => l.trim());
  const blank = lines.indexOf('');
  const rules = (blank === -1 ? [] : lines.slice(0, blank)).filter((l) => l.includes('=>')).map((l) => l.split(' => '));
  const molecule = lines.at(-1)!;
  const made = new Set<string>();
  for (const [from, to] of rules) {
    for (let i = 0; i + from.length <= molecule.length; i++) {
      if (molecule.startsWith(from, i)) made.add(molecule.slice(0, i) + to + molecule.slice(i + from.length));
    }
  }
  const back = rules.map(([from, to]) => ({ from: to, to: from })).sort((a, b) => b.from.length - a.from.length);
  let current = molecule;
  let count = 0;
  while (current !== 'e') {
    const rule = back.find((r) => current.includes(r.from));
    if (!rule || count > 10000) return [made.size, -1];
    const i = current.indexOf(rule.from);
    current = current.slice(0, i) + rule.to + current.slice(i + rule.from.length);
    count++;
  }
  return [made.size, count];
}

const make = (rules: string[], molecule: string) => `${rules.join('\n')}\n\n${molecule}`;

// All made up. Each of these is also checked against the reference above.
const OVERLAP = make(['aa => b', 'ab => a', 'e => aa'], 'aaaab');
const DUPLICATES = make(['x => yz', 'y => xz', 'z => z', 'xy => yz', 'e => x'], 'xyxy');
const LOOPING = make(['A => A', 'e => A'], 'AAA'); // turned around, A => A fits for ever
const GROWING = make(['e => Q', 'Q => QQ', 'R => S'], 'SQ');
const NO_MATCH = make(['a => b', 'e => a'], 'ccc');
const NO_RULES = '\nxyz';
const IS_E = make(['e => ab', 'a => c'], 'e');
const LONGER = make(['e => AB', 'A => x', 'B => y', 'B => yy'], 'xyy'); // yy is undone as one B, not y twice

// Made up by expanding forwards from e with rules that only lengthen. The expected answers are what the
// reference Python solution prints for them, and all of these end at e.
const GROWN_SHORT = make(
  ['Hf => BdHf', 'Kf => HfKf', 'Md => KfMd', 'Ch => MdCh', 'Hc => ChHc', 'Jg => JgCg', 'e => HcEd'],
  'BdHfKfMdChHcEd',
);
const GROWN_DECOYS = make(
  ['Ff => EaFf', 'Bb => BbKb', 'Kd => FfKd', 'Bd => BdEg', 'Jf => KdJf', 'Ka => JfKa', 'Af => KaAf', 'Lb => AfLb', 'Ef => LbEf', 'Md => MdJd', 'Ld => EfLd', 'Ga => GaNg', 'Kh => LdKh', 'e => KhDc'],
  'EaFfKdJfKaAfLbEfLdKhDc',
);
const GROWN_LONG = make(
  ['Be => HfBe', 'Fa => BeFa', 'Lb => LbKc', 'Kb => FaKb', 'Na => KbNa', 'Gb => NaGb', 'Pa => GbPa', 'Hb => PaHb', 'Nd => HbNd', 'Ed => NdEd', 'Ka => EdKa', 'Lf => KaLf', 'Ff => FfCf', 'e => LfCa'],
  'HfBeFaKbNaGbPaHbNdEdKaLfCa',
);

describe('2015 day 19', () => {
  it.each([
    ['the example', example, 3, 5],
    ['overlapping matches', OVERLAP, 4, -1],
    ['results that are the same', DUPLICATES, 6, -1],
    ['a rule that turns into itself', LOOPING, 1, -1],
    ['a rule that grows when turned around', GROWING, 1, -1],
    ['no match', NO_MATCH, 0, -1],
    ['no rules', NO_RULES, 0, -1],
    ['the molecule e', IS_E, 1, 0],
    ['a longer right side tried first', LONGER, 0, 3],
    ['made-up short expansion', GROWN_SHORT, 5, 6],
    ['made-up decoys expansion', GROWN_DECOYS, 9, 10],
    ['made-up long expansion', GROWN_LONG, 12, 12],
  ])('agrees with the reference on %s', (_, input, one, two) => {
    expect(reference(input)).toEqual([one, two]);
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('tolerates CRLF and a trailing newline', () => {
    const crlf = `${example.replaceAll('\n', '\r\n')}\r\n`;
    expect(parse(crlf)).toEqual(parse(example));
    expect(run(1, crlf).answer).toBe(3);
    expect(run(2, crlf).answer).toBe(5);
  });

  it('gives part 1 a step per rule and place, numbered from 1, then the end', () => {
    const { steps } = run(1, example);
    expect(steps.map((s) => s.line)).toEqual(['start', 'match', 'match', 'match', 'match', 'done']);
    expect(steps[1].vars).toEqual({ rule: 'b => bq', pos: 5, distinct: 1 });
    expect(steps[1].view).toMatchObject({ at: 4, length: 1, fresh: true });
    // q => qq at the first q, then at the second one, which makes the molecule b => bq made.
    expect(steps[3].view).toMatchObject({ rule: 'q => qq', at: 5, distinct: 2, fresh: false });
    expect(steps.at(-1)!.view).toMatchObject({ distinct: 3, done: true });
  });

  it('gives part 2 a step per replacement, longest right side first, first occurrence', () => {
    const { steps } = run(2, example);
    expect(steps.map((s) => s.line)).toEqual(['start', 'replace', 'replace', 'replace', 'replace', 'replace', 'done']);
    expect(steps.map((s) => s.view.molecule)).toEqual(['Fzxqbq', 'Fzxqb', 'Dxqb', 'Cqb', 'Ab', 'e', 'e']);
    expect(steps[1].view).toMatchObject({ rule: 'b => bq', at: 4, length: 1, steps: 1 });
    expect(steps.at(-1)!.vars).toEqual({ steps: 5 });
  });

  it('gives up on a run that never ends, after the most replacements', () => {
    const { steps, answer } = run(2, LOOPING);
    expect(answer).toBe(-1);
    expect(steps).toHaveLength(MAX_REPLACEMENTS + 2);
    expect(steps.at(-1)).toMatchObject({ line: 'stuck', view: { stuck: true } });
  });

  it('is deterministic', () => {
    expect(run(2, LONGER)).toEqual(run(2, LONGER));
  });

  it('handles 500 characters and 40 rules', () => {
    const rules = Array.from({ length: 40 }, (_, k) => `${String.fromCharCode(65 + (k % 20))}${k < 20 ? '' : 'a'} => ${String.fromCharCode(65 + ((k * 7) % 20))}${'abc'[k % 3]}`);
    const molecule = Array.from({ length: 250 }, (_, k) => `${String.fromCharCode(65 + ((k * 3) % 20))}${k % 2 ? 'a' : 'b'}`).join('');
    const input = make(rules, molecule);
    expect(molecule).toHaveLength(500);
    const started = performance.now();
    expect(run(1, input).answer).toBe(reference(input)[0]);
    expect(run(2, input).answer).toBe(reference(input)[1]);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it.each([
    ['', 'The input has no molecule'],
    ['a => b\n\n', 'The input has no molecule'],
    ['a => \n\nabc', 'Line 1 is not a rule'],
    ['a => b => c\n\nabc', 'Line 1 is not a rule'],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
