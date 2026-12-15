// Reads design tokens from the loaded global stylesheet, so the docs pages
// always reflect the real values and can't drift from the Sass sources.

export interface Token {
  /** Custom property name without the leading dashes, e.g. `lk-color-primary-500`. */
  name: string;
  /** Declared value, e.g. `#3366f5` or `var(--lk-color-primary-600)`. */
  value: string;
}

function collect(rules: CSSRuleList, out: Map<string, string>): void {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSStyleRule && rule.selectorText === ':root') {
      for (const prop of Array.from(rule.style)) {
        if (prop.startsWith('--lk-')) {
          out.set(prop, rule.style.getPropertyValue(prop).trim());
        }
      }
    }
  }
}

/** All `--lk-*` tokens whose name (after `--lk-`) starts with `prefix`, in declaration order. */
export function getTokens(prefix: string): Token[] {
  const found = new Map<string, string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      collect(sheet.cssRules, found);
    } catch {
      // Cross-origin stylesheets are not readable; tokens are same-origin.
    }
  }
  return [...found]
    .filter(([prop]) => prop.slice('--lk-'.length).startsWith(prefix))
    .map(([prop, value]) => ({ name: prop.slice(2), value }));
}

export const cssVar = (token: Token): string => `var(--${token.name})`;
