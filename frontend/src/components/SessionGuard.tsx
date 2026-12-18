"use client";
import { useEffect, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getToken, touchActivity, checkSessionTimeout } from "@/lib/api";

export default function SessionGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const [warning, setWarning] = useState(false);

  const isAuthPage = pathname?.startsWith("/login");
  const hasToken = typeof window !== "undefined" && !!getToken();

  const onActivity = useCallback(() => {
    if (isAuthPage) return;
    touchActivity();
    setWarning(false);
  }, [isAuthPage]);

  useEffect(() => {
    if (isAuthPage) return;

    const events: (keyof WindowEventMap)[] = ["mousedown", "keydown", "touchstart", "scroll"];
    events.forEach(ev => window.addEventListener(ev, onActivity, { passive: true }));

    const interval = setInterval(() => {
      if (!getToken()) return;
      const state = checkSessionTimeout();
      if (state === "EXPIRED") {
        clearSession();
        setWarning(false);
        window.location.replace("/login?reason=timeout");
      } else if (state === "WARNING") {
        setWarning(true);
      } else {
        setWarning(false);
      }
    }, 10000); // check every 10 seconds

    return () => {
      events.forEach(ev => window.removeEventListener(ev, onActivity));
      clearInterval(interval);
    };
  }, [isAuthPage, onActivity, router]);

  if (isAuthPage || !warning || !hasToken) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(11,31,58,0.72)",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        padding: 16
      }}
    >
      <div
        style={{
          background: "#14233d",
          color: "#f5e6c8",
          border: "2px solid #c5a059",
          borderRadius: 16,
          maxWidth: 420,
          width: "100%",
          padding: 22,
          textAlign: "center",
          boxShadow: "0 20px 50px rgba(0,0,0,0.4)"
        }}
      >
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#c5a059", fontWeight: 700 }}>
          SECURITY NOTICE
        </p>
        <h2 style={{ margin: "10px 0 8px" }}>Session expiring soon</h2>
        <p style={{ margin: "0 0 18px", fontSize: 14, opacity: 0.9 }}>
          You have been inactive. For your security, you will be signed out in 5 minutes unless you continue.
        </p>
        <button
          type="button"
          onClick={onActivity}
          style={{
            width: "100%",
            padding: "12px 16px",
            borderRadius: 10,
            border: "none",
            background: "#c5a059",
            color: "#14233d",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          Continue session
        </button>
      </div>
    </div>
  );
}