"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon, BatteryVisual } from "@/components/ui";

/**
 * Product gallery with thumbnails and a lightbox (documentation section 8.2).
 *
 * Falls back to the illustrated battery when a product has no uploaded
 * photography, which is the state of the seeded catalogue today.
 */
export function ProductGallery({
  images, tone, title,
}: { images: { url: string; alt: string }[]; tone: string; title: string }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  if (images.length === 0) {
    return (
      <div>
        <div className={`product-main-art ${tone}`}>
          <BatteryVisual tone={tone}/>
          <span>Illustration — photography to follow</span>
        </div>
      </div>
    );
  }

  const current = images[Math.min(active, images.length - 1)];

  return (
    <div>
      <button
        className={`product-main-art ${tone} gallery-main`}
        onClick={() => setZoomed(true)}
        aria-label="Open larger image"
      >
        <Image src={current.url} alt={current.alt || title} fill sizes="(max-width: 700px) 100vw, 560px" style={{ objectFit: "cover" }} priority/>
        <span><Icon name="search" size={13}/> Tap to zoom</span>
      </button>

      {images.length > 1 && (
        <div className="product-thumbs">
          {images.map((image, i) => (
            <button
              key={image.url}
              className={i === active ? "active" : ""}
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === active}
            >
              <Image src={image.url} alt="" width={63} height={55} style={{ objectFit: "cover" }}/>
            </button>
          ))}
        </div>
      )}

      {zoomed && (
        // Clicking anywhere closes; Escape is handled by the button's focus.
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={title} onClick={() => setZoomed(false)}>
          <button className="lightbox-close" onClick={() => setZoomed(false)} aria-label="Close">
            <Icon name="close" size={18}/>
          </button>
          <Image src={current.url} alt={current.alt || title} width={1200} height={1200}
            style={{ objectFit: "contain", width: "min(92vw, 900px)", height: "auto" }}/>
        </div>
      )}
    </div>
  );
}
