# library/Analytics

Google Analytics 4 / Google Tag Manager スクリプトタグを `<head>` に挿入するコンポーネント。
**Layout.astro の <head> 内でのみ使用する**。ページコンポーネントに置かない。

## Props

- `ga4Id`: 例 `"G-ABC123"`、null なら挿入しない
- `gtmId`: 例 `"GTM-XXXX"`、null なら挿入しない
- `anonymizeIp`: GDPR 対応 (default true)

## 使い方 (Layout.astro の head 内)

```astro
---
import Analytics from '@/components/library/Analytics/Analytics.astro';
import theme from '/public/theme.json';
const a = theme.features.analytics;
---
<head>
  <!-- 既存 meta / OGP ... -->
  {a?.enabled && <Analytics ga4Id={a.ga4Id} gtmId={a.gtmId} anonymizeIp={a.anonymizeIp} />}
</head>
```

## 注意

- GA4 ID のフォーマット (`/^G-[A-Z0-9]+$/`) と GTM ID (`/^GTM-[A-Z0-9]+$/`) を内部でチェック。
  不正な値は何も挿入しない (XSS 防御)
- `gtmId` + `ga4Id` 併用可。GTM 経由で GA4 を設定するなら ga4Id は null 可

## 禁止

- 自前で `<script async src="https://www.googletagmanager.com/...">` を書かない
- このファイルを書き換えない
