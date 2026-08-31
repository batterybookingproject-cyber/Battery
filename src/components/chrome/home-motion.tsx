"use client";

import { useEffect } from "react";

/**
 * Reveals the marketing sections only as they enter the viewport. This is
 * intentionally small: page content still renders normally without
 * JavaScript, while the enhanced experience gets a single, calm transition.
 */
export function HomeMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-home] [data-reveal]"));
    if (!sections.length) return;

    root.dataset.homeMotion = "ready";

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8%" },
    );

    requestAnimationFrame(() => sections.forEach(section => observer.observe(section)));

    return () => {
      observer.disconnect();
      delete root.dataset.homeMotion;
    };
  }, []);

  return null;
}
