import React from 'react';
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

// Sheet は Radix Dialog で content を closed 時に unmount するため、初回 SSR で
// <a> が HTML に出ず、代わりに astro-island の props="..." に escape 済み JSON として
// 埋め込まれる。scripts/rewrite-links.js は HTML リテラルの href しか見ないので
// mobile nav のリンクは書き換え漏れし、CloudFront/S3 サブディレクトリ配信で
// /about/ → 403 AccessDenied になる。そのためクライアント側で補正する。
function toIndexHtml(href) {
  if (!href || typeof href !== 'string') return href;
  if (/^(https?:)?\/\//.test(href)) return href;
  if (href.startsWith('#') || href.startsWith('?')) return href;
  if (href.startsWith('mailto:') || href.startsWith('tel:')) return href;
  // 拡張子付きはそのまま (例: /file.pdf, /foo.html)
  const pathPart = href.split(/[?#]/)[0];
  if (/\.[a-z0-9]+$/i.test(pathPart)) return href;
  if (pathPart.endsWith('/')) {
    const suffix = href.slice(pathPart.length);
    return pathPart + 'index.html' + suffix;
  }
  return href;
}

export default function MobileNav({ navItems = [] }) {
  return (
    <Sheet>
      {/*
        ⚠️ base-ui は Radix の `asChild` をサポートしない。`render` prop 経由で
        child を trigger 要素にする。asChild を渡すと Trigger 自身の <button> と
        子の <Button> が両方描画されて <button> ネストになり、React error #418
        (hydration mismatch) が発生する。
      */}
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="メニューを開く">
            <Menu className="h-6 w-6" />
          </Button>
        }
      />
      <SheetContent side="right">
        <SheetTitle className="sr-only">ナビゲーション</SheetTitle>
        <nav className="flex flex-col gap-4 mt-8">
          {navItems.map(item => (
            <a
              key={item.href}
              href={toIndexHtml(item.href)}
              className="text-lg font-medium hover:text-primary transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
