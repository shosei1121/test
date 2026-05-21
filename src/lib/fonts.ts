import whitelistJson from './font-whitelist.json';

export type FontEntry = {
  family: string;
  weights: number[];
  category: string;
  tone: string;
  lang?: 'jp' | 'en';
};

export type FontWhitelist = {
  $schema: string;
  heading: FontEntry[];
  body: FontEntry[];
};

export const fontWhitelist = whitelistJson as FontWhitelist;

const GENERICS = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
]);

export function extractFamily(cssValue: string): string {
  const first = (cssValue ?? '').split(',')[0]?.trim() ?? '';
  return first.replace(/^['"]|['"]$/g, '');
}

// value から全ファミリ名 (generic を除く) を順序通り抽出
export function extractAllFamilies(cssValue: string): string[] {
  return String(cssValue ?? '')
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter((f) => f && !GENERICS.has(f.toLowerCase()));
}

export function formatFamilyCss(family: string): string {
  return family.includes(' ') ? `'${family}'` : family;
}

export function findEntry(
  family: string,
  kind: 'heading' | 'body'
): FontEntry | undefined {
  return fontWhitelist[kind].find((e) => e.family === family);
}

export function categoryFallback(category: string): 'sans-serif' | 'serif' {
  return category.includes('serif') ? 'serif' : 'sans-serif';
}

// theme.fonts.{heading,body}.value から whitelist 該当ファミリの FontEntry を全部返す。
// "'Roboto', 'Noto Sans JP', sans-serif" の様な multi-family value に対応。
export function findEntriesFromValue(
  cssValue: string,
  kind: 'heading' | 'body'
): FontEntry[] {
  const families = extractAllFamilies(cssValue);
  const entries: FontEntry[] = [];
  for (const family of families) {
    const e = findEntry(family, kind);
    if (e) entries.push(e);
  }
  return entries;
}

export function buildGoogleFontsUrl(
  entries: Array<Pick<FontEntry, 'family' | 'weights'>>
): string {
  if (entries.length === 0) return '';
  const deduped = new Map<string, Set<number>>();
  for (const e of entries) {
    if (!e?.family) continue;
    const cur = deduped.get(e.family) ?? new Set<number>();
    e.weights.forEach((w) => cur.add(w));
    deduped.set(e.family, cur);
  }
  const params = Array.from(deduped.entries()).map(([family, weights]) => {
    const familyParam = family.replace(/ /g, '+');
    const weightsParam = Array.from(weights).sort((a, b) => a - b).join(';');
    return `family=${familyParam}:wght@${weightsParam}`;
  });
  return `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap`;
}
