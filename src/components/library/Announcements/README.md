# library/Announcements

お知らせ (News / Announcements) 一覧表示コンポーネント。2026-04-23 仕様で旧 Newsletter を置換。

## 現状 (Phase 1a)

**スタブ実装**。`items` が渡されなければ「お知らせはまだありません」を表示するだけ。

## 将来 (Phase 2)

- DynamoDB `sitemeister-content` (PK=contractId, SK=news#publishedAt) から fetch
- 管理画面でお知らせ投稿
- contractId は theme.json から自動取得

## Props

- `limit`: 表示件数 (default 5)
- `items`: `AnnouncementItem[]` (build-time 確定値を渡す場合のみ)
- `emptyMessage`: 空のとき表示するテキスト
- `className`: 外側 div の Tailwind クラス

## 使い方

```astro
---
import Announcements from '@/components/library/Announcements/Announcements.astro';
import theme from '/public/theme.json';
---
{theme.features?.announcements?.enabled && (
  <Announcements limit={5} className="max-w-3xl mx-auto" />
)}
```

## 禁止

- 自前で「お知らせ」HTML を実装しない
- このファイル群を書き換えない
