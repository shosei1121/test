# HP制作 サイト生成指示書

## 🚨 絶対に守る 6 条 (過去事故再発防止、冒頭厳守)

コーディング開始前に必ず目を通すこと。違反すると顧客サイトに目に見える形で不具合が出る。

### 1. 画面に出る全テキストは **`t('path', locale)` で書く** (2026-05〜 新アーキ)

このサイトは i18n 化された多言語サイト。Claude が書く全ての .astro / .jsx で、画面に表示される文字列は **必ず `t(...)` 経由で参照**する。

**最初に `src/i18n/ja.json` を Read** すること。パイプラインが事前生成しており `common.*` / `home.*` / `about.*` / `services.*` / `contact.*` / `news.*` の階層が完成済み。

✅ 正解:
```astro
---
import { t, buildLocaleUrl, getLocale } from '../i18n/t';
import type { Locale } from '../i18n/t';
const BASE = import.meta.env.BASE_URL;
const locale: Locale = getLocale(Astro.url.pathname, BASE);
---
<h2>{t('common.footer.pricing', locale)}</h2>
<a href={buildLocaleUrl(locale, 'about/', BASE)}>{t('common.nav.about', locale)}</a>
```

**シグネチャ厳守** — t.ts の定義通り渡すこと。間違えると SSR 時 `TypeError: pathname.startsWith is not a function` 等で**ページレンダー中に死んで dist に HTML が 1 枚も出ない**:
- `getLocale(pathname: string, base: string)` ← `Astro` オブジェクトを直接渡さない。必ず `Astro.url.pathname` と `BASE` の 2 引数
- `buildLocaleUrl(locale: Locale, normalizedPath: string, base: string)` ← 第1引数は `locale`、第2引数が path。順序を逆にしない

❌ 禁止 (旧経路は廃止 — 日本語インラインは EN ページで翻訳されない):
```astro
<h2>料金</h2>
const items = [{ label: '会社概要', href: '/about/' }];
```

**理由**: 旧仕様 (日本語インライン → Haiku が抽出して t() 化) は 2026-05 のアーキ転換で廃止。新仕様では Sonnet が `i18n-prebake.sh` 段階で完全な ja.json を生成し、後段の Haiku は ja→en 翻訳のみ。Claude が日本語インラインで書くと **EN ページに日本語がそのまま残る** (機械抽出経路が無い)。パイプライン末尾のゲートで未解決 t() キーが残った variant は **Lambda デプロイが中止**される。

### ja.json に新規キーが必要なら直接 Edit する

ja.json の階層に必要なキーが無い場合は **`src/i18n/ja.json` を直接 Edit** してから t() を呼ぶ。
nested 構造を維持し flat dot-path は禁止。日本語の自然な value を入れる (en.json は後段で Haiku が自動翻訳するので Claude は触らない)。

✅ OK:
```json
{ "home": { "hero": { "new_subtitle": "職人の手仕事を、毎日に。" } } }
```

❌ NG (flat dot-path — t.ts が key.split(".") で nested を辿るため絶対に解決されない):
```json
{ "home.hero.new_subtitle": "職人の手仕事を、毎日に。" }
```

**i18n 関数の import** — `t / getLocale / buildLocaleUrl` は全て `i18n/t.ts` の named export:

✅ 正解:
```astro
import { t, getLocale, buildLocaleUrl } from '../i18n/t';
import type { Locale } from '../i18n/t';
```

❌ 禁止 (存在しないモジュール — ビルド即失敗):
```
import { buildLocaleUrl } from '../i18n/buildLocaleUrl';  // 無い
import { getLocale } from '../i18n/getLocale';            // 無い
```

### 2. `src/components/library/*` の既存コンポーネントを **自前で再実装しない**

`theme.json.features.*` が有効な機能は、必ず `library/<Name>/` を import して使う。詳細は末尾「★ 機能コンポーネントは library/ から呼ぶこと」節。自前で Google Map iframe / SNS アイコン / ContactForm を書くのは禁止。

### 3. ContactForm に **受信メアドや token を渡さない** (2026-05-07 廃止)

ContactForm.astro は widget API (`POST {apiBase}/contact/{siteId}`) に直接 POST する設計。受信メアドは widget 側 `sites.contact_to_email` で管理。コード/HTML/theme.json のいずれにも書かない。旧 `src/lib/contact-token.ts` + `siteToken` prop は廃止。

✅ 正しい呼び出し: `<ContactForm fields={c.fields} previewMode={c.previewMode} />`

### 4. 画像は `public/images/manifest.json` に定義されたパスのみ使う

独自ファイル名を `.astro` 中に書かない。manifest の `path` をそのまま `<img src>` に。詳細は末尾「画像素材」節。

### 5. `<Layout>` の canonical/OGP/JSON-LD を自前で書かない

Layout.astro の props (`title`, `description`, `breadcrumbs`, `structuredData` 等) に渡す。

### 6. `public/` 配下のファイルを **import 文で参照しない** (2026-04-24 事故)

`public/` は Astro の静的アセット置き場で、Vite のモジュールグラフ外。`.astro` / `.jsx` / `.ts` から `import ... from '../public/xxx'` すると **ビルドが即座に失敗** (`Could not resolve "../public/..."`).

❌ 禁止: `import theme from '../public/theme.json';`
✅ 色参照は CSS 変数 (`var(--color-primary)`) または Tailwind alias (`bg-primary`)。`public/theme.css` は prebuild が自動生成し Layout.astro が `<link>` で読み込む。runtime で theme.json が必要な場合のみ `fetch(${BASE}theme.json)`。他の JSON は `src/data/` に置いて import。

**理由**: 2026-04-24 に Claude が import を書き、i18n 化で `src/pages/en/*.astro` に複製時パスが解決不能になり、dist/ HTML 0 ファイル → S3 に meta.json だけ上がって CloudFront 403 事故。

---

## ⚡ 効率ルール (2026-05-12 追加、cache コスト削減)

このサイト生成は 3バリアント並列で動くため、無駄なツール呼び出しがそのまま課金に響く。以下を守ること:

1. **Edit 直後の同ファイル Read 禁止** — 自分が書いた直後のファイルを「確認のため」再 Read しない。ビルドが最終検証として走る
2. **同一ファイル Edit は 2 回まで** — 3回目以降は設計を見直すサイン。書き直し前に Edit ではなく Write (full content) を使う
3. **検証目的の grep / ls / find を打たない** — `grep -rn "t('"` 等の「ルール違反確認」は不要 (パイプライン側で検証する)。プロンプトで指示された範囲のファイルのみ操作する
4. **ファイル一覧・brief 要約は本プロンプトに既に注入済み** — 「まず ls で構造を確認」「find で何があるか調べる」は不要。提供された情報から直接コードを書く

---

## 技術スタック
- **Astro**（静的サイトジェネレーター）— `.astro` でページ作成
- **React**（Islands Architecture）— インタラクティブ部分のみ `client:load` / `client:visible`
- **Tailwind CSS v4** / **shadcn/ui (`@base-ui/react` ベース)** / **Lucide React** アイコン
- **自動sitemap生成**（@astrojs/sitemap）

## i18n は事前生成済み — Claude は最初から t() で書く (2026-05〜)

### 基本方針
- **英語ページは常に生成される** (`lib/i18nify.sh` が毎回 `/en/` を作る)
- **LanguageSwitcher の表示だけが `theme.features.multilingual.enabled` で条件分岐** (default false: 入口非表示だがページは存在 / true: ボタン表示)
- 顧客が後から多言語プラン加入 → `theme.json` の 1 ビット flip だけで即時公開

### Claude の指示
`src/i18n/ja.json` は **lib/i18n-prebake.sh が brief.json から事前生成済み**。
Claude (Sonnet) は最初から `t('path', locale)` で書く。詳細は冒頭「絶対に守る 6 条」の第1条。

### パイプラインの後段が自動でやること
1. ja.json → en.json 翻訳 (lib/i18nify.sh Phase B, Haiku)
2. en.json の欠損キー補完 (Phase B', Haiku)
3. src/pages/*.astro を src/pages/en/ に複製 (import パス書換)
4. 未解決 t() キー検証 → 残っていれば Lambda デプロイ中止

### LanguageSwitcher の扱い
`template/src/components/LanguageSwitcher.astro` は既に配置済み。`theme.features.multilingual.enabled` に応じて自動で表示/非表示を切り替える。**書き換えない / 削除しない**。詳細は [I18N.md](I18N.md)。

## ページ一覧の出処

**必須生成ページ一覧は `public/images/manifest.json` に既に書いてある**。それだけ見れば良い。

manifest は案件の `mode` で異なる経路で作られるが、`required_pages` (必須4: home/about/contact/news) と `six_pages` (フォーム/既存サイト由来) に正規化済 — **Claude は出処を意識する必要なし**。

## Astro ページの書き方

### 基本構造
```astro
---
import Layout from '../layouts/Layout.astro';
import Header from '../components/Header.astro';
import Footer from '../components/Footer.astro';
import ContactForm from '../components/react/ContactForm';
---

<Layout title="ページタイトル" description="SEO用の説明文">
  <Header />
  <main>
    <section class="py-20 bg-background">
      <div class="container mx-auto px-4">
        <h1 class="text-4xl font-bold">見出し</h1>
        <p class="mt-4 text-muted-foreground">説明文</p>
      </div>
    </section>
    <ContactForm client:visible />
  </main>
  <Footer />
</Layout>
```

### client ディレクティブ
- `client:load` — 即時 (ナビ、ハンバーガー)
- `client:visible` — 表示時 (フォーム、アコーディオン、ギャラリー)
- なし — 静的HTML (大半はこれ)

### SEO 必須
- 全ページに `<Layout title="..." description="...">`
- 見出し `<h1>` → `<h2>` → `<h3>` 階層遵守
- 画像に `alt` 必須
- セマンティックHTML (`<header>`, `<main>`, `<section>`, `<footer>`, `<nav>`, `<article>`)
- **`<nav>` を直書きしない** — 必ず [Header.astro](../src/components/Header.astro) 経由

### Layout.astro の props
| prop | 用途 |
|---|---|
| `title` | ページタイトル (必須) |
| `description` | meta description / og:description |
| `siteName` | ブランド名 |
| `pathname` | canonical / og:url 用 (省略時 Astro.url.pathname) |
| `ogImage` | OGP/Twitter 画像 (相対パス可、絶対URLに自動変換) |
| `ogType` | `website` / `article` / `profile` |
| `breadcrumbs` | `[{ name, url }]` — BreadcrumbList JSON-LD 自動生成 |
| `structuredData` | 追加 JSON-LD (LocalBusiness / Article 等) |
| `noindex` | true で `noindex, nofollow` |

### 構造化データ JSON-LD ルール

**必ず入れること**:
- **トップページ** — `LocalBusiness` (実店舗あり) または `Organization` (サービス業)
- **下層ページ全て** — `breadcrumbs` 必須
- **記事ページ** — `Article` / `BlogPosting`、`ogType='article'`

LocalBusiness 例 (index.astro):
```astro
const localBusiness = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: '株式会社○○',
  description: '東京都新宿区の建設会社',
  url: 'https://example.com/',
  telephone: '+81-3-1234-5678',
  address: { '@type': 'PostalAddress', addressLocality: '新宿区', addressRegion: '東京都', addressCountry: 'JP' },
};
```

BreadcrumbList 例 (下層ページ):
```astro
const BASE = import.meta.env.BASE_URL;
const breadcrumbs = [
  { name: 'ホーム', url: BASE },
  { name: '会社概要', url: BASE + 'about/' },
];
<Layout breadcrumbs={breadcrumbs} ...>
  <main>
    <nav aria-label="パンくずリスト" class="container mx-auto px-4 py-3 text-sm">
      <ol class="flex flex-wrap gap-2 text-muted-foreground">
        {breadcrumbs.map((b, i) => (
          <li class="flex items-center gap-2">
            {i > 0 && <span>›</span>}
            {i === breadcrumbs.length - 1
              ? <span class="text-foreground">{b.name}</span>
              : <a href={b.url} class="hover:text-foreground">{b.name}</a>}
          </li>
        ))}
      </ol>
    </nav>
  </main>
</Layout>
```

### 下層ページの必須項目
1. `<Layout>` に `breadcrumbs` を渡す
2. `<main>` 直下に画面表示用パンくず (上記コード)
3. `<Header siteName="..." />` を置く (素の `<nav>` 直書きは禁止)
4. `ogImage` にそのページ専用ヒーロー画像を指定

## ファイル構成

```
src/
  pages/    ← Astroページ — ルーティングはファイル名で自動
  layouts/Layout.astro    ← 共通HTMLレイアウト (head, meta, OGP)
  components/
    Header.astro / Footer.astro    ← 静的部分
    ui/             ← shadcn/ui (React .tsx 既存)
    react/          ← MobileNav, ContactForm, FAQAccordion, GallerySlider
    library/        ← ★ 編集禁止: GoogleMap, SocialLinks, ContactForm, Announcements 等
  hooks/, lib/, styles/globals.css (編集禁止)
public/
  theme.json     ← ★ 色/フォント/角丸 SSOT (管理画面から書き換わる)
  theme.css      ← ★ prebuild が theme.json から自動生成 (手編集禁止)
  images/        ← manifest.json + コード連動で自動生成
```

## ★ 色・フォント指定の厳格規則（最優先）

サイトは管理画面から色/フォント/テキストを編集できる。コード中で hex やフォント名を直書きすると編集機構が壊れる。

### 色

**必ず以下のいずれか**:
- CSS 変数直接参照: `color: var(--color-primary)`
- Tailwind arbitrary: `bg-[var(--color-primary)]`, `text-[var(--color-text-base)]`
- shadcn alias: `bg-primary`, `text-foreground`, `bg-muted`, `text-muted-foreground`, `bg-accent`, `bg-secondary`

**絶対禁止**:
- `bg-[#cc0a0a]` のような hex 直書き
- `style="color: #xxx"` / `style="background: rgb(...)"`
- `style="--primary: #xxx"` での上書き
- `globals.css` の `:root` / `@theme inline` 編集
- `public/theme.json` / `public/theme.css` 編集

**利用可能な色トークン**:
- `--color-primary` (alias `--primary`) / ブランドメイン
- `--color-secondary` (alias `--secondary`) / サブ
- `--color-accent` (alias `--accent`) / アクセント
- `--color-bg-base` (alias `--background`) / 基本背景
- `--color-bg-alt` (alias `--muted`) / 補助背景
- `--color-text-base` (alias `--foreground`) / 本文
- `--color-text-muted` (alias `--muted-foreground`) / 補足

派生が必要な場合は `bg-primary/10` の opacity 調整、または `color-mix(in oklch, var(--color-primary) 30%, white)`。

### フォント (2026-05〜 TONE 駆動の固定9種)

- `var(--font-heading)` / `var(--font-body)` を参照
- shadcn の `font-sans` は `--font-body` にマップ済
- `<link href="fonts.googleapis.com/...">` 追加禁止
- `@import url(...)` 禁止
- `font-family: 'Playfair Display'` 等のフォント名直書き禁止

Layout.astro が `public/theme.json` を読んで自動で Google Fonts `<link>` をビルド時に埋め込む。

### Astro vs React
| 用途 | 形式 |
|---|---|
| ページレイアウト / ヘッダー / ヒーロー / カード | `.astro` (静的) |
| モバイルメニュー / FAQ / フォーム / ギャラリー | React `.jsx` + `client:visible` (or `client:load`) |

## shadcn/ui コンポーネント活用

利用可能: Button, Card, Badge, Separator, Accordion, NavigationMenu, Sheet

### ⚠️ 最重要: `asChild` prop は絶対に使わない (`@base-ui/react` 非対応)

Radix UI の `asChild` は使えない。Trigger 自身の `<button>` と子の `<Button>` が両方描画されて `<button>` ネストになり、React error #418 (hydration mismatch) が発生する。

**正しいパターン**: `render` prop に child 要素を丸ごと渡す:
```jsx
<SheetTrigger
  render={
    <Button variant="ghost" size="icon" className="md:hidden" aria-label="メニューを開く">
      <Menu className="h-6 w-6" />
    </Button>
  }
/>
```

❌ 禁止 (実際にハイドレーションエラー発生): `<SheetTrigger asChild><Button>...</Button></SheetTrigger>`

同ルールが AccordionTrigger / DialogTrigger / PopoverTrigger 等、全ての base-ui プリミティブに適用。

### アイコン
必ず **Lucide React**: `import { Phone, Mail, MapPin, ArrowRight, Check } from "lucide-react"`。自作SVG禁止。

## Header コンポーネント (既配置)

[src/components/Header.astro](../src/components/Header.astro) が `<header><nav>...</nav></header>` のセマンティクスと MobileNav 連携を提供。**ページ側で再実装しない**。

```astro
import Header from '../components/Header.astro';
const BASE = import.meta.env.BASE_URL;
const navItems = [
  { label: 'ホーム', href: BASE },
  { label: '会社概要', href: BASE + 'about/' },
  ...
];
<Header siteName="株式会社○○" navItems={navItems} />
```

色・フォント・レイアウトは variant ディレクトリ内で編集可。ただし `<header>` / `<nav>` セマンティクスは維持。

## アニメーション

CSS: `.animate-fade-in`, `.animate-slide-up` が globals.css に定義済み。

スクロールアニメーション:
```astro
<section class="opacity-0 translate-y-8 transition-all duration-700" data-animate>...</section>
<script>
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('opacity-0', 'translate-y-8');
        entry.target.classList.add('opacity-100', 'translate-y-0');
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('[data-animate]').forEach(el => observer.observe(el));
</script>
```

ホバー: `hover:scale-105 hover:shadow-lg transition-all duration-300`

## 画像素材 (コード連動 + manifest.json)

画像はコーディング **完了後** に自動生成。コーディング時点では画像ファイルは存在しない。

### ★ 最重要ルール

1. **manifest.json を最初に Read** — `public/images/manifest.json` に 14スロットの画像定義 (path, subject_ja, suggested_placement, aspect_ratio) が記載
2. **manifest の path のみ使用** — 独自ファイル名は絶対に作らない
3. **alt は subject_ja ベースで具体的な日本語** — これが画像生成プロンプトになる
4. **同じ画像を使い回さない** — 同一パスは2箇所まで (原則1箇所)。足りない場合は背景グラデーション / テキスト中心のレイアウトに変える
5. **スクレイプ画像は絶対使用禁止** — `_scrape-archive/extracted/`, `ref1/`, `ref2/` は人間レビュー用アーカイブ。生成サイトでは一切使用不可。`public/images/extracted/`, `public/images/ref1/`, `public/images/ref2/` は存在しないので参照禁止

### フォルダ構成 (14スロット)
```
public/images/
  manifest.json          ← ★ 最初に Read
  hero/{home,about,services,contact}-hero.png    (16:9) ヒーロー
  sections/home-{service-01,02,03,feature-01,02}.png    (4:3) カード/特徴
  gallery/work-{01,02,03,04}.png    (16:9) 実績・施工事例
  team/team-photo.png    (16:9) チーム写真
```

### ページ別画像配置
| ページ | 必須 | 追加 |
|---|---|---|
| index | hero/home-hero | sections/home-service-01~03, home-feature-01~02 |
| about | hero/about-hero | team/team-photo, gallery/work-01 |
| services | hero/services-hero | sections/home-service-01~03 |
| contact | hero/contact-hero | — |
| news | hero/home-hero (流用) | — |
| 施工事例 | hero/services-hero (流用) | gallery/work-01~04 |
| FAQ/料金 | hero/about-hero (流用) | sections/home-feature-01~02 |

### 画像使用 (BASE_URL 経由)
```astro
const BASE = import.meta.env.BASE_URL;
<!-- ヒーロー背景 -->
<section style={`background-image: url('${BASE}images/hero/home-hero.png');`}>...</section>
<!-- インライン -->
<img src={`${BASE}images/sections/home-service-01.png`} alt="建設現場での基礎工事の様子" class="w-full" loading="lazy" />
```

## 3パターン差別化 (brief.json の variants.A/B/C)

- **A = Faithful** — tone/color を忠実に解釈したストレート
- **B = Amplified** — 同じ tone/color を振り切って最大化
- **C = Counterpoint** — 対比的にあえて抑えたサブトル/エディトリアル

brief.json から参照:
- `variants.${VARIANT}.direction` / `directionJa` / `moodKeywords` / `differentiator` / `paletteOverride`
- `design.typography.headlineFamily` / `bodyFamily` (共通)
- `design.palette` (共通ベース)

## サブディレクトリ配信対応 (BASE_URL)

CloudFront + S3 のサブディレクトリ配信前提 (例: `/kabushikigaisha-aifuraggu-6/a/`)。

すべての内部リンクと画像パスは **`import.meta.env.BASE_URL`** 経由必須:

```astro
const BASE = import.meta.env.BASE_URL;

<!-- ❌ ダメ: 絶対パス - サブディレクトリで壊れる -->
<a href="/about">会社概要</a>
<img src="/images/hero/home-hero.png" />

<!-- ✅ OK -->
<a href={`${BASE}about/`}>会社概要</a>
<img src={`${BASE}images/hero/home-hero.png`} />
```

### trailing slash
`trailingSlash: 'always'` 設定済み。`BASE + 'about/'` で書く (`BASE + 'about'` はリダイレクト発生)。

### React コンポーネントへのリンク
prop で渡す方が安全:
```astro
import MobileNav from '../components/react/MobileNav.jsx';
const BASE = import.meta.env.BASE_URL;
const navItems = [{ label: 'ホーム', href: BASE }, { label: '会社概要', href: BASE + 'about/' }];
<MobileNav client:load navItems={navItems} />
```

## React コンポーネント既存ファイルの扱い

`src/components/react/` に配置済 (動作確認済):
- `MobileNav.jsx` (navItems prop)
- `ContactForm.jsx`
- `FAQAccordion.jsx` (items: `[{question, answer}]`)
- `GallerySlider.jsx` (images: `[{src, alt}]`)

### 必須ルール
1. **既存 `.jsx` は書き換えない** (import 行含む)
2. 新規 React は **1行目に `import React from 'react';` 必須** (Astro + React 19 SSR で `React.createElement` 解決バグあり)
3. Astroページから `import MobileNav from '../components/react/MobileNav.jsx'` で使用
4. `client:load` / `client:visible` 必須

### 厳禁
- 既存 `.jsx` の import 行削除・改変 → `React is not defined` でビルド失敗
- `.tsx` で type 追加 (このプロジェクトは .jsx 統一)
- react-router-dom 追加

## ブラウザ互換性

**モダンブラウザのみ対応** (直近2世代 Chrome/Edge/Safari/Firefox、iOS 15+、Android 11+)。Tailwind v4 / `@base-ui/react` / `:has()` / `backdrop-filter` / container queries 前提。古い環境向け polyfill/フォールバックは入れない (受注時にクライアントと合意済)。

- `:has()` / `backdrop-filter` が効かない環境でも**レイアウトは崩れない**ようにする
- JS依存のハンバーガー等は静的fallback不要

## ★ library/ コンポーネント (書き換え禁止ゾーン)

以下は **自前実装絶対禁止**。必ず `src/components/library/<Name>/` を import。

| 機能 | コンポーネント | 設定元 |
|---|---|---|
| 地図埋込 | `<GoogleMap />` | `theme.features.googleMap` (`mode: 'gbp'` or `'address'`) |
| SNS リンク | `<SocialLinks />` | `theme.features.snsLinks` (flat 構造) |
| GA4 / GTM | `<Analytics />` (Layout.astro の `<head>`) | `theme.features.analytics` |
| Cookie バナー | `<CookieConsent />` (Layout.astro の `</body>` 前) | `theme.features.cookieConsent` |
| お問い合わせフォーム | `<ContactForm />` | `theme.features.contact` + Layout の widget meta |
| お知らせ一覧 | `<Announcements />` | `theme.features.announcements` + Layout の widget meta |

### 使い方
```astro
import GoogleMap from '@/components/library/GoogleMap/GoogleMap.astro';
import SocialLinks from '@/components/library/SocialLinks/SocialLinks.astro';
import ContactForm from '@/components/library/ContactForm/ContactForm.astro';
import Announcements from '@/components/library/Announcements/Announcements.astro';
import theme from '/public/theme.json';
const gm = theme.features?.googleMap;
const sl = theme.features?.snsLinks;

{gm?.enabled && (
  <GoogleMap mode={gm.mode} embedCode={gm.embedCode} address={gm.address} lat={gm.lat} lng={gm.lng} className="rounded-2xl shadow-lg" />
)}
{sl?.enabled && (
  <SocialLinks instagram={sl.instagram} x={sl.x} facebook={sl.facebook} line={sl.line} youtube={sl.youtube} tiktok={sl.tiktok} />
)}
{theme.features?.contact?.enabled && (
  <ContactForm fields={theme.features.contact.fields} previewMode={theme.features.contact.previewMode} />
)}
{theme.features?.announcements?.enabled && (
  <section class="py-20 bg-background">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold mb-8 text-center">お知らせ</h2>
      <Announcements limit={5} className="max-w-3xl mx-auto" />
    </div>
  </section>
)}
```

### library/ 禁止事項
1. `src/components/library/**` のファイルを**一切編集しない**
2. library/ 同名コンポーネントを自前で**再実装しない**
3. 設定値 (住所、SNS URL、GA ID、受信メアド) を **theme.json から読まずコード内に直書きしない**
4. ContactForm に **受信メアド・token を渡さない** (旧 `src/lib/contact-token.ts` 廃止)
5. **`<ContactForm />` を props なしで呼ばない** — `fields={c.fields} previewMode={c.previewMode}` は必須。
   省略すると `previewMode` デフォルト値 `false` が使われ、フォームがサンプル用メールに実際に送信される。
6. **お知らせ記事を `<article>` / `<li>` / `<ul>` で自前実装しない** — `<Announcements />` を置くだけでよい。
   自前で書くとサンプルデータが表示されず、架空の固定記事が表示されてしまう。

違反すると: 管理画面の設定変更が反映されない、お問い合わせ送信先が混乱、デザイン一貫性喪失、保守コスト増。

---

## 禁止事項まとめ
- 自作SVGアイコン (Lucide React を使う)
- CSS Modules (Tailwind 統一)
- アニメーションなし / 画像なしのプレースホルダーのみのページ
- npm run dev / npm start の実行
- React SPA ルーティング (react-router-dom) — Astro ファイルベースを使う
- 既存 `src/components/react/*.jsx` の import 削除 (ビルド失敗)
- `<Layout>` に canonical/OGP/JSON-LD 自前記述 — props に渡す
- `<nav>` 直書き — Header.astro 経由
- 下層ページのパンくず省略 — `breadcrumbs` prop + 画面表示の両方必須
- library/ 配下の自前再実装
