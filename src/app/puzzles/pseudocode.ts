import { PseudocodeLine } from './puzzle';

/**
 * Pseudocode written as it appears on screen, except that `<-` becomes `←` and a trailing `@name`
 * is hidden: it is what solver steps refer to. The common indentation is removed.
 */
export function pseudocode({ raw }: TemplateStringsArray): PseudocodeLine[] {
  const lines = raw[0].replace(/^(\s*\n)+|\s+$/g, '').split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return lines.map((line) => {
    const [, text, name] = /^(.*?)(?:\s+@(\w+))?\s*$/.exec(line.slice(indent))!;
    return { name, text: text.replaceAll('<-', '←') };
  });
}

/** Splits a line into keywords and the text between them. String literals are never keywords. */
export function highlight(text: string): { text: string; keyword: boolean }[] {
  return text
    .split(/("[^"]*"|\b(?:for each|while|do|if|then|else|return)\b)/)
    .map((part, i) => ({ text: part, keyword: i % 2 === 1 && !part.startsWith('"') }))
    .filter((segment) => segment.text);
}
