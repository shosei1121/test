#!/usr/bin/env node
// public/theme.json → public/theme.css を生成し、fonts.*.options を
// src/lib/font-whitelist.json から再同期する。
//
// astro build 前 (npm run prebuild) に実行される。
//
// 命名規則 (spec §3-3):
//   colors.primary    → --color-primary
//   colors.bgBase     → --color-bg-base  (camelCase → kebab-case)
//   fonts.heading     → --font-heading
//   radius.button     → --radius-button
//
// 加えて、shadcn/Tailwind 互換性のため以下の alias を :root に出力する:
//   --primary          : var(--color-primary)
//   --background       : var(--color-bg-base)
//   --foreground       : var(--color-text-base)
//   --muted            : var(--color-bg-alt)
//   --muted-foreground : var(--color-text-muted)
//   --accent           : var(--color-accent)
//   --secondary        : var(--color-secondary)
//
// フォント方針 (2026-05〜):
//   theme.tone (formData.atmosphere) があれば font-tone-map.json から
//   JP+EN フォントペアを再導出して fonts.{heading,body}.value を上書きする。
//   tone が無い場合は既存 value を whitelist 内に矯正する (coerceFont)。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const themePath = path.join(projectRoot, 'public', 'theme.json');
const cssPath = path.join(projectRoot, 'public', 'theme.css');
const whitelistPath = path.join(projectRoot, 'src', 'lib', 'font-whitelist.json');
const toneMapPath = path.join(projectRoot, 'src', 'lib', 'font-tone-map.json');

if (!fs.existsSync(themePath)) {
  console.error(`[build-theme-css] theme.json not found: ${themePath}`);
  process.exit(1);
}
if (!fs.existsSync(whitelistPath)) {
  console.error(`[build-theme-css] font-whitelist.json not found: ${whitelistPath}`);
  process.exit(1);
}

const theme = JSON.parse(fs.readFileSync(themePath, 'utf8'));
const whitelist = JSON.parse(fs.readFileSync(whitelistPath, 'utf8'));
const toneMap = fs.existsSync(toneMapPath) ? JSON.parse(fs.readFileSync(toneMapPath, 'utf8')) : null;

function formatFamilyCss(family) {
  return family.includes(' ') ? `'${family}'` : family;
}
function categoryFallback(category) {
  return String(category || '').includes('serif') ? 'serif' : 'sans-serif';
}
function whitelistToOptions(entries) {
  return entries.map((e) => `${formatFamilyCss(e.family)}, ${categoryFallback(e.category)}`);
}
// value から全ファミリ名を抽出 (generic は除外)
function extractAllFamilies(cssValue) {
  return String(cssValue ?? '')
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter((f) => f && !['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'].includes(f.toLowerCase()));
}
function extractGeneric(cssValue) {
  const lower = (cssValue ?? '').toLowerCase();
  if (lower.includes('sans-serif')) return 'sans-serif';
  if (lower.includes('serif')) return 'serif';
  if (lower.includes('monospace')) return 'monospace';
  return 'sans-serif';
}
function entryToCss(e) {
  return `${formatFamilyCss(e.family)}, ${categoryFallback(e.category)}`;
}

// tone (formData.atmosphere) → font-tone-map から正規化
function resolveTone(rawTone) {
  if (!toneMap || !rawTone) return null;
  const trimmed = String(rawTone).trim();
  if (!trimmed) return null;
  if (toneMap.tones?.[trimmed]) return trimmed;
  const aliasTarget = toneMap._aliases?.[trimmed];
  if (aliasTarget && toneMap.tones?.[aliasTarget]) return aliasTarget;
  for (const knownTone of Object.keys(toneMap.tones || {})) {
    if (trimmed.includes(knownTone) || knownTone.includes(trimmed)) return knownTone;
  }
  return null;
}

// tone から決定論的に font value を組み立てる ('EN', 'JP', generic)
function fontValueForTone(tone) {
  if (!toneMap) return null;
  const resolved = resolveTone(tone);
  const pair = resolved ? toneMap.tones[resolved] : toneMap.default;
  if (!pair?.jp || !pair?.en) return null;
  return {
    resolved,
    value: `'${pair.en}', '${pair.jp}', ${pair.generic || 'sans-serif'}`,
  };
}

// whitelist に入っているファミリだけ残し、それ以外は黙って落とす。
// 全部消えてしまうなら whitelist 先頭にフォールバック。
function coerceFontValue(cssValue, kind) {
  const pool = whitelist[kind];
  const families = extractAllFamilies(cssValue);
  const generic = extractGeneric(cssValue);
  const kept = families.filter((f) => pool.some((e) => e.family === f));
  if (kept.length === 0) {
    const fallback = pool[0];
    const coerced = entryToCss(fallback);
    console.log(`[build-theme-css] coerce ${kind}: "${cssValue}" 全て whitelist 外 → "${coerced}"`);
    return coerced;
  }
  if (kept.length === families.length) {
    return cssValue;
  }
  const coerced = `${kept.map((f) => formatFamilyCss(f)).join(', ')}, ${generic}`;
  console.log(`[build-theme-css] coerce ${kind}: "${cssValue}" → "${coerced}" (whitelist 外を除去)`);
  return coerced;
}

// 1) tone があれば tone 駆動で再導出 (admin 再ビルドや Claude が theme を弄った
//    後でも、tone から決まる正しいフォントペアに揃える)
const toneFromTheme = (theme.tone || theme.fonts?.heading?.tone || theme.fonts?.body?.tone || '').toString();
const toneDriven = fontValueForTone(toneFromTheme);

if (theme.fonts?.heading) {
  theme.fonts.heading.options = whitelistToOptions(whitelist.heading);
  if (toneDriven) {
    theme.fonts.heading.value = toneDriven.value;
    theme.fonts.heading.tone = toneDriven.resolved || '';
  } else {
    theme.fonts.heading.value = coerceFontValue(theme.fonts.heading.value, 'heading');
  }
}
if (theme.fonts?.body) {
  theme.fonts.body.options = whitelistToOptions(whitelist.body);
  if (toneDriven) {
    theme.fonts.body.value = toneDriven.value;
    theme.fonts.body.tone = toneDriven.resolved || '';
  } else {
    theme.fonts.body.value = coerceFontValue(theme.fonts.body.value, 'body');
  }
}
if (toneDriven) {
  theme.tone = toneDriven.resolved || '';
  console.log(`[build-theme-css] tone="${toneFromTheme}" → fonts.{heading,body} = ${toneDriven.value}`);
}
fs.writeFileSync(themePath, JSON.stringify(theme, null, 2) + '\n');

function kebab(s) {
  return s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

const colorLines = [];
for (const [key, entry] of Object.entries(theme.colors ?? {})) {
  colorLines.push(`  --color-${kebab(key)}: ${entry.value};`);
}
const fontLines = [];
for (const [key, entry] of Object.entries(theme.fonts ?? {})) {
  fontLines.push(`  --font-${kebab(key)}: ${entry.value};`);
}
const radiusLines = [];
for (const [key, entry] of Object.entries(theme.radius ?? {})) {
  radiusLines.push(`  --radius-${kebab(key)}: ${entry.value};`);
}

const aliasLines = [];
const pushAlias = (shadcnVar, colorKey) => {
  if (theme.colors?.[colorKey]) {
    aliasLines.push(`  --${shadcnVar}: var(--color-${kebab(colorKey)});`);
  }
};
pushAlias('primary', 'primary');
pushAlias('secondary', 'secondary');
pushAlias('accent', 'accent');
pushAlias('background', 'bgBase');
pushAlias('muted', 'bgAlt');
pushAlias('foreground', 'textBase');
pushAlias('muted-foreground', 'textMuted');

const out = [
  '/* Auto-generated by scripts/build-theme-css.mjs — do not edit by hand. */',
  '/* SSOT: public/theme.json  (camelCase → kebab-case, ネストは "-" 区切り) */',
  ':root {',
  ...colorLines,
  ...fontLines,
  ...radiusLines,
  '  /* shadcn/Tailwind alias (UI コンポーネントが参照する) */',
  ...aliasLines,
  '}',
  '',
].join('\n');

fs.writeFileSync(cssPath, out);
console.log(`[build-theme-css] wrote ${path.relative(projectRoot, cssPath)} (${colorLines.length} colors, ${fontLines.length} fonts, ${radiusLines.length} radii)`);
