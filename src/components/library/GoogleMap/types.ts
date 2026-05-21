// library/GoogleMap/types.ts
// Props 型定義 (2026-04-23 ハンドオフ仕様)

export type EmbedMode = 'gbp' | 'address';

export interface GoogleMapProps {
  /** 埋込方式 (default 'address') */
  mode?: EmbedMode;
  /** mode='gbp' のとき: 顧客が Google Maps の共有メニューから取得した iframe HTML または共有 URL */
  embedCode?: string;
  /** mode='address' のとき: 住所 (Google Maps Embed API に渡す) */
  address?: string | null;
  /** 緯度 (文字列 or 数値、空文字可) */
  lat?: number | string | null;
  /** 経度 (同上) */
  lng?: number | string | null;
  /** ズームレベル (default 16、mode='address' のみ有効) */
  zoom?: number;
  /** aria-label 用ラベル */
  label?: string | null;
  /** iframe 高さ CSS (default '400px') */
  height?: string;
  /** 外側 div の追加クラス */
  className?: string;
}
