import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// ============ サブディレクトリ配信対応 ============
// CloudFront + S3 prefix (例: /kabushikigaisha-aifuraggu-6/a/) で配信する場合
// ビルド時に BASE_PATH / SITE_URL を環境変数で渡す:
//   BASE_PATH=/kabushikigaisha-aifuraggu-6/a/ \
//   SITE_URL=https://d1flqjrphhmqje.cloudfront.net \
//   npm run build
// env 未指定時はローカル開発想定で '/' / example.com を使用
const BASE_PATH = process.env.BASE_PATH || '/';
const SITE_URL = process.env.SITE_URL || 'https://example.com';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  output: 'static',
  // URLの末尾にスラッシュを必須にして /about → /about/ の自動リダイレクトを回避
  // CloudFront では /about/index.html が配信されるため
  trailingSlash: 'always',
  // ============ i18n 設定 — 詳細は docs/I18N.md ============
  // prefixDefaultLocale: false → ja は /about/、en は /en/about/
  // 新言語を追加するときは: locales 配列に追加 + src/i18n/{locale}.json 作成 +
  // src/i18n/t.ts の locales / dicts に登録 + src/pages/{locale}/ を作成
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    // .jsx/.tsx 両方を automatic runtime で処理し、import React 不要にする
    // (SSR prerender で React.createElement 参照が解決できないバグへの対策)
    react({
      include: ['**/react/**/*.jsx', '**/react/**/*.tsx', '**/*.tsx'],
    }),
    sitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    esbuild: {
      // fallback: Vite が .jsx を直接ハンドルする際にも automatic runtime を強制
      jsx: 'automatic',
      jsxImportSource: 'react',
    },
  },
});
