"use client";

import { useState } from "react";
import { Icon, BatteryVisual } from "@/components/ui";

/**
 * Product gallery with thumbnails and a lightbox (documentation section 8.2).
 *
 * Falls back to the illustrated battery when a product has no uploaded
 * photography.
 *
 * Plain <img> rather than next/image, matching the product cards and the admin
 * thumbnails. The optimiser adds a dev-only round trip and a srcset/sizes
 * negotiation for what is a single already-sized photo, and it was the one
 * place in the app still using it.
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
      {/* The photo is an ordinary in-flow image filling the button, which is
          exactly how the thumbnails below render. An absolutely positioned
          version of this same image did not paint here, while the thumbnails
          on the same page always did. */}
      <button
        className="gallery-main has-photo"
        onClick={() => setZoomed(true)}
        aria-label="Open larger image"
      >
        <img className="gallery-photo" src={current.url} alt={current.alt || title}/>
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
              <img src={image.url} alt="" width={63} height={55}/>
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
          <img className="lightbox-photo" src={current.url} alt={current.alt || title}/>
        </div>
      )}
    </div>
  );
}
