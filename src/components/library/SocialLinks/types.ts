// library/SocialLinks/types.ts
// Flat props (2026-04-23 ハンドオフ仕様)

export type SocialPlatform = 'instagram' | 'x' | 'facebook' | 'line' | 'youtube' | 'tiktok';

export interface SocialLinksProps {
  instagram?: string;
  x?: string;
  facebook?: string;
  line?: string;
  youtube?: string;
  tiktok?: string;
  size?: number;
  className?: string;
  ariaLabel?: string;
}
