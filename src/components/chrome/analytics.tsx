"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { measurementId, analyticsAllowed } from "@/lib/analytics/events";

/**
 * Google Analytics 4, gated on cookie consent (sections 16 and 17).
 *
 * The script is not injected at all until the visitor accepts. Declining means
 * no request is ever made to Google, rather than a request made with tracking
 * switched off — which is the distinction that matters for DPDP and GDPR.
 */
function AnalyticsInner() {
  const [enabled, setEnabled] = useState(false);
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    setEnabled(analyticsAllowed());
    // The consent banner dispatches this when a choice is made, so the script
    // can load immediately rather than waiting for the next navigation.
    const onConsent = (event: Event) => {
      setEnabled((event as CustomEvent<string>).detail === "accepted");
    };
    window.addEventListener("vl:consent", onConsent);
    return () => window.removeEventListener("vl:consent", onConsent);
  }, []);

  // App Router does not fire a page_view per navigation on its own.
  useEffect(() => {
    if (!enabled || typeof window.gtag !== "function") return;
    const query = params.toString();
    window.gtag("event", "page_view", {
      page_path: query ? `${pathname}?${query}` : pathname,
    });
  }, [enabled, pathname, params]);

  if (!enabled || !measurementId) return null;

  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive"/>
    <Script id="ga4-init" strategy="afterInteractive">
      {`window.dataLayer=window.dataLayer||[];
        function gtag(){dataLayer.push(arguments);}
        window.gtag=gtag;
        gtag('js', new Date());
        gtag('config', '${measurementId}', { send_page_view: false, anonymize_ip: true });`}
    </Script>
  </>;
}

export function Analytics() {
  // useSearchParams needs a Suspense boundary or it opts the whole tree out of
  // static rendering.
  return <Suspense fallback={null}><AnalyticsInner/></Suspense>;
}
