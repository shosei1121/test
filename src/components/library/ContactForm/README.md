# library/ContactForm

お問い合わせフォーム。送信は widget API (`POST {apiBase}/contact/{siteId}`) に直接行う。

## 仕組み (2026-05-07 更新, feat/widget-integration)

- `Layout.astro` が全ページに `<meta name="widget-site-id">` `<meta name="widget-api-base">` をベイク
- ContactForm 内 inline script が submit 時にこの meta を読み、widget API を JSON で叩く
- 受信メアド (`contact_to_email`) は widget 側 `sites` レコードに保管され、ブラウザには出さない
- Origin 検証は widget 側 `sites.allowed_origins` で実施 (旧 SITE_TOKEN は廃止)
- 営業デモ・プレビュー段階は siteId=`sample-001` 固定。商談成立後に form-server が
  `dist/**/*.html` を sed 置換して本番 siteId に切替

## Props

- `fields`: 表示するフィールドの配列 (`name|email|phone|company|message`)
- `successMessage`: 送信完了表示テキスト
- `previewMode`: `true` で送信を無効化 (UI のみ提示、誤送信防止用)
- `className`: 外側 form の Tailwind クラス

## 使い方

```astro
---
import ContactForm from '@/components/library/ContactForm/ContactForm.astro';
import theme from '/public/theme.json';
const c = theme.features.contact;
---
<ContactForm
  fields={c.fields}
  previewMode={c.previewMode}
  className="max-w-2xl mx-auto"
/>
```

## セキュリティ設計

- 受信メアドはコード/HTML/theme.json のいずれにも出さない (widget 側 `sites.contact_to_email` が SSOT)
- Origin 検証は widget API 側で実施 (`sites.allowed_origins`)
- honeypot (`name="website"`) でシンプル bot 対策
- 旧 JWT (`SITE_CONTACT_TOKEN`) 方式は廃止 — `src/lib/contact-token.ts` は不要

## 禁止

- このファイルを書き換えない
- Claude が自前でフォームを書かない (`<form><input type="email"/>...</form>` は禁止)
- 受信メアドをコード中に直書きしない
- `<meta name="widget-site-id">` `<meta name="widget-api-base">` を Layout から削除しない
