# library/SocialLinks

SNS リンク一覧コンポーネント。footer / CTA セクションで使用。

## Props

- `items`: `SocialLinkItem[]` (`{platform, url}` の配列、url=null は非表示)
- `style`: `'icon-only' | 'icon-label'` (default `'icon-only'`)
- `size`: アイコン px サイズ (default 24)
- `className`: 外側 ul の Tailwind クラス
- `ariaLabel`: `<ul aria-label=...>`

## 使い方

```astro
---
import SocialLinks from '@/components/library/SocialLinks/SocialLinks.astro';
import theme from '/public/theme.json';
const sl = theme.features.socialLinks;
---

{sl?.enabled && sl?.items?.length > 0 && (
  <SocialLinks
    items={sl.items}
    style={sl.style}
    className="justify-center mt-8"
  />
)}
```

## TODO (Phase 1b でアップグレード予定)

現状は Astro コンポーネントでテキストラベルを返すだけ。`lucide-react` アイコン版の React コンポーネント
(`SocialLinks.tsx`) を追加し、`client:visible` で使う選択肢を提供する。

## 禁止

- このファイル群を書き換えない
- Claude が自前の SNS アイコン SVG を書かない
