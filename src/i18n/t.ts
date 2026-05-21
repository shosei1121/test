/**
 * i18n ヘルパ — 詳細仕様は docs/I18N.md を参照
 *
 * 契約:
 *   t(key, locale)          ドット区切りキーから文字列を引く
 *   getLocale(pathname, base) URL から locale を判定する
 *   locales                 サポート言語の配列 (readonly)
 *   defaultLocale           既定言語 ('ja')
 *
 * 新言語を追加するときは:
 *   1. src/i18n/{locale}.json を作成
 *   2. 下の import と dicts に追加
 *   3. locales 配列に追加
 *   4. astro.config.mjs の i18n.locales にも追加
 */
import ja from './ja.json';
import en from './en.json';

export const locales = ['ja', 'en'] as const;
export type Locale = typeof locales[number];
export const defaultLocale: Locale = 'ja';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const dicts: Record<Locale, any> = { ja, en };

/**
 * キーで辞書から文字列を引く。
 * 例: t('common.nav.home', 'en') → 'Home'
 *
 * キーが見つからない場合は defaultLocale にフォールバック。
 * それでも見つからなければキー自体を返す (画面で欠落を即座に発見できる)。
 */
export function t(key: string, locale: Locale = defaultLocale): string {
  const parts = key.split('.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cur: any = dicts[locale];
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') { cur = undefined; break; }
    cur = cur[p];
  }
  if (typeof cur === 'string') return cur;
  if (locale !== defaultLocale) return t(key, defaultLocale);
  return key;
}

/**
 * URL pathname から locale を判定。
 * 例:
 *   getLocale('/my-repo/a/en/about/', '/my-repo/a/') → 'en'
 *   getLocale('/my-repo/a/about/',     '/my-repo/a/') → 'ja'
 *   getLocale('/en/about/',             '/')          → 'en'
 */
export function getLocale(pathname: string, base: string = '/'): Locale {
  const normalizedBase = base.endsWith('/') ? base : base + '/';
  const rest = pathname.startsWith(normalizedBase)
    ? pathname.slice(normalizedBase.length)
    : pathname.replace(/^\/+/, '');
  const first = rest.split('/')[0];
  return (locales as readonly string[]).includes(first) ? (first as Locale) : defaultLocale;
}

/**
 * 現在 pathname を locale 無視版に正規化する (locale プレフィクス除去)。
 * LanguageSwitcher / hreflang で他 locale の URL を組み立てる際に使う。
 *
 * 例:
 *   stripLocale('/my-repo/a/en/about/', '/my-repo/a/') → 'about/'
 *   stripLocale('/my-repo/a/about/',     '/my-repo/a/') → 'about/'
 */
export function stripLocale(pathname: string, base: string = '/'): string {
  const normalizedBase = base.endsWith('/') ? base : base + '/';
  let rest = pathname.startsWith(normalizedBase)
    ? pathname.slice(normalizedBase.length)
    : pathname.replace(/^\/+/, '');
  const first = rest.split('/')[0];
  if ((locales as readonly string[]).includes(first) && first !== defaultLocale) {
    rest = rest.slice(first.length + 1); // "en/" を剥がす
  }
  return rest;
}

/**
 * locale と正規化済み path から URL パス (BASE 付き) を組み立てる。
 * 例:
 *   buildLocaleUrl('en', 'about/', '/my-repo/a/') → '/my-repo/a/en/about/'
 *   buildLocaleUrl('ja', 'about/', '/my-repo/a/') → '/my-repo/a/about/'
 */
export function buildLocaleUrl(locale: Locale, normalizedPath: string, base: string = '/'): string {
  const normalizedBase = base.endsWith('/') ? base : base + '/';
  const prefix = locale === defaultLocale ? '' : locale + '/';
  return normalizedBase + prefix + normalizedPath;
}

/**
 * og:locale 値マッピング。新言語追加時はここにも足すこと。
 */
export const ogLocaleMap: Record<Locale, string> = {
  ja: 'ja_JP',
  en: 'en_US',
};

/**
 * LanguageSwitcher 表示ラベル (locale の "短い名前")。
 */
export const localeLabels: Record<Locale, string> = {
  ja: 'JA',
  en: 'EN',
};
