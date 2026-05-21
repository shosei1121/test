# library/CookieConsent

Cookie 同意バナー (2026-04-23 仕様、**デフォルト ON**)。

## Props

- `policyUrl`: プライバシーポリシー URL (default `/privacy/`)
- `variant`: `'minimal' | 'detailed'` (現状 minimal のみ実装)
- `className`: 外側 div の追加クラス

## 使い方 (Layout.astro の body 末尾)

```astro
---
import CookieConsent from '@/components/library/CookieConsent/CookieConsent.astro';
import theme from '/public/theme.json';
const cc = theme.features.cookieConsent;
---
<body>
  <slot />
  {cc?.enabled && (
    <CookieConsent policyUrl={cc.policyUrl} variant={cc.variant} />
  )}
</body>
```

## 挙動

- 初回訪問: バナー表示 (0.5秒遅延でレイアウトシフト緩和)
- 「同意する」or「拒否する」: `localStorage['cookie-consent-v2']` に保存
- 次回訪問以降: バナー表示しない
- 「同意」時に `gtag('consent', 'update', { analytics_storage: 'granted' })` を発火 (Consent Mode v2 連動)

## ★ `/privacy/` ページが必要

`policyUrl` の先 (default `/privacy/`) に**プライバシーポリシーページを必ず生成する**。
Claude への指示は [features/cookie-consent/prompt-snippet.md](../../../../features/cookie-consent/prompt-snippet.md) で明示済み。

## 禁止

- このファイルを書き換えない
- 自前 Cookie バナーを実装しない
