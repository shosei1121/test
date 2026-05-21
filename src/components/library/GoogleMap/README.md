# library/GoogleMap

Google Maps 埋込コンポーネント。iframe モード既定。

## Props

`types.ts` 参照。最低限 `address` か `lat/lng` が必要。両方 null なら何も描画しない。

## 使い方

```astro
---
import GoogleMap from '@/components/library/GoogleMap/GoogleMap.astro';
import theme from '/public/theme.json';
const m = theme.features.googleMap;
---

{m?.enabled && (
  <section class="py-20 bg-background">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold mb-8">アクセス</h2>
      <GoogleMap
        address={m.address}
        lat={m.lat}
        lng={m.lng}
        zoom={m.zoom}
        height="450px"
        className="rounded-2xl shadow-lg max-w-4xl mx-auto"
      />
      {m.address && (
        <p class="mt-4 text-center text-muted-foreground">{m.address}</p>
      )}
    </div>
  </section>
)}
```

## 環境変数

- `PUBLIC_GMAP_API_KEY` (任意): Google Maps Embed API キー。設定するとより安定した埋込になる。
  未設定でも `maps.google.com/maps?q=...` 方式で動作する。

## 禁止事項

- このファイル群 (`*.astro`, `types.ts`) を**書き換えない**
- 自前で `<iframe src="https://www.google.com/maps/...">` を書かない
- 住所を Claude が書き換えない (theme.features.googleMap.address から読む)

## 詳細

- 仕様: [docs/handover/phase1-features/02-component-library.md](../../../../../docs/handover/phase1-features/02-component-library.md)
- theme.json スキーマ: [docs/handover/phase1-features/01-site-config-schema.md](../../../../../docs/handover/phase1-features/01-site-config-schema.md)
