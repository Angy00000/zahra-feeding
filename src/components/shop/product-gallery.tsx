"use client";

import { useEffect, useRef, useState } from "react";
import { ProductImage } from "@/components/product-image";

export type GalleryImage = { url: string; alt: string; color: string | null };

export function ProductGallery({ images, color, name }: { images: GalleryImage[]; color: string | null; name: string }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  // Quand la couleur change, on affiche la première photo de cette couleur.
  useEffect(() => {
    if (!color) return;
    const i = images.findIndex((im) => im.color === color);
    if (i >= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronise la photo avec la couleur choisie
      setIndex(i);
      track.current?.scrollTo({ left: i * (track.current.clientWidth), behavior: "smooth" });
    }
  }, [color, images]);

  if (!images.length) return <div className="aspect-[4/5] rounded-2xl bg-sand" />;

  const go = (i: number) => {
    setIndex(i);
    track.current?.scrollTo({ left: i * (track.current.clientWidth), behavior: "smooth" });
  };

  return (
    <div className="lg:grid lg:grid-cols-[72px_1fr] lg:gap-4">
      <div className="order-2 hidden flex-col gap-3 lg:flex">
        {images.map((im, i) => (
          <button key={im.url + i} onClick={() => go(i)} aria-label={`Photo ${i + 1}`}
            className={`relative aspect-[4/5] overflow-hidden rounded-lg border-2 ${i === index ? "border-ink" : "border-transparent"}`}>
            <ProductImage src={im.url} alt="" fill sizes="72px" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="relative order-1 lg:order-2">
        <div
          ref={track}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory overflow-x-auto sm:mx-0 sm:rounded-2xl"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== index) setIndex(i);
          }}
        >
          {images.map((im, i) => (
            <div key={im.url + i} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-sand">
              <ProductImage src={im.url} alt={im.alt || `${name}, photo ${i + 1}`} fill priority={i === 0}
                sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          ))}
        </div>
        {images.length > 1 ? (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden">
            {images.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-ink" : "w-1.5 bg-ink/30"}`} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
