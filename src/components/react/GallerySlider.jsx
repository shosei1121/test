import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function GallerySlider({ images = [] }) {
  const [index, setIndex] = useState(0);

  if (!images.length) return null;

  const prev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const next = () => setIndex((i) => (i + 1) % images.length);

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
        <img
          src={images[index].src}
          alt={images[index].alt || `ギャラリー画像 ${index + 1}`}
          className="w-full h-full object-cover transition-opacity duration-500"
          loading="lazy"
        />
      </div>
      <button
        type="button"
        onClick={prev}
        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md transition"
        aria-label="前へ"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={next}
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md transition"
        aria-label="次へ"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
      <div className="flex justify-center gap-2 mt-4">
        {images.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            className={`w-2 h-2 rounded-full transition ${i === index ? 'bg-primary' : 'bg-muted-foreground/30'}`}
            aria-label={`画像 ${i + 1} に切替`}
          />
        ))}
      </div>
    </div>
  );
}
