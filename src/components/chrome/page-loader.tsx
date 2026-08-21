"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Full-screen loading overlay that shows the BatteryBooking logo
 * with a pulse animation during page navigations.
 */
export function PageLoader() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);

  // Show loader on initial page load
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  // Show loader on route change
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, [pathname]);

  if (!loading) return null;

  return (
    <div className="page-loader">
      <div className="page-loader-content">
        <img src="/images/logo.jpg" alt="BatteryBooking" className="loader-logo" />
        <div className="loader-bar"><div className="loader-bar-fill" /></div>
      </div>
    </div>
  );
}
