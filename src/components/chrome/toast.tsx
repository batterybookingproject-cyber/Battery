"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";

type Toast = { id: number; message: string; tone: "ok" | "error" };

const ToastContext = createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});

/** Raise a toast from any client component. */
export const useToast = () => useContext(ToastContext);

/**
 * Toast notifications (documentation section 6.5).
 *
 * Also listens for a `vl:toast` window event, so server-action results can be
 * surfaced from components that are not inside the provider's React tree.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts(list => [...list, { id, message, tone }]);
    // Errors stay longer: they usually need reading twice.
    window.setTimeout(() => {
      setToasts(list => list.filter(t => t.id !== id));
    }, tone === "error" ? 7000 : 4000);
  }, []);

  useEffect(() => {
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; tone?: Toast["tone"] }>).detail;
      if (detail?.message) push(detail.message, detail.tone ?? "ok");
    };
    window.addEventListener("vl:toast", onEvent);
    return () => window.removeEventListener("vl:toast", onEvent);
  }, [push]);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map(toast => (
          <div className={`toast${toast.tone === "error" ? " toast-error" : ""}`} key={toast.id} role="status">
            <Icon name={toast.tone === "error" ? "close" : "check"} size={15}/>
            <span>{toast.message}</span>
            <button onClick={() => setToasts(list => list.filter(t => t.id !== toast.id))} aria-label="Dismiss">
              <Icon name="close" size={13}/>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Fire a toast from outside React, e.g. after a server action resolves. */
export function toast(message: string, tone: Toast["tone"] = "ok") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("vl:toast", { detail: { message, tone } }));
}
