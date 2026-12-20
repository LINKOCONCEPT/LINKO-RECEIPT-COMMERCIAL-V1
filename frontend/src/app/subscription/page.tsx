"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api, getToken } from "@/lib/api";

function SubscriptionRedirectInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"PENDING" | "PAID" | "FAILED" | "ERROR">("PENDING");
  const [message, setMessage] = useState("Verifying your payment with Flutterwave…");
  const [busy, setBusy] = useState(false);

  const txRef = params.get("tx_ref") || params.get("reference") || "";

  async function verify(manual = false) {
    if (!txRef) {
      setStatus("ERROR");
      setMessage("No payment reference found in the URL.");
      return;
    }
    const token = getToken();
    if (!token) {
      setStatus("ERROR");
      setMessage("You must be signed in to verify a payment.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.verifySubscription(txRef);
      if (res.status === "PAID") {
        setStatus("PAID");
        setMessage("Payment confirmed. Your subscription is active.");
      } else if (res.status === "FAILED") {
        setStatus("FAILED");
        setMessage("Payment failed. No subscription was activated.");
      } else {
        setStatus("PENDING");
        setMessage(manual
          ? "Still waiting for Flutterwave confirmation. Please try again in a minute."
          : "Waiting for Flutterwave confirmation…");
      }
    } catch (e: any) {
      setStatus("ERROR");
      setMessage(e?.message || "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void verify(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main style={{ minHeight: "100vh", background: "#f8f6f0", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ background: "#fff", border: "1px solid #e6d3a3", borderRadius: 16, padding: 28, maxWidth: 480, width: "100%", textAlign: "center", boxShadow: "0 12px 30px rgba(11,31,58,0.08)" }}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#c5a059", fontWeight: 700 }}>
          LINKO RECEIPT · SUBSCRIPTION
        </p>
        <h1 style={{ color: "#0b1f3a", margin: "10px 0 8px" }}>
          {status === "PAID" && "Payment Confirmed ✅"}
          {status === "PENDING" && "Waiting for Payment Confirmation"}
          {status === "FAILED" && "Payment Failed"}
          {status === "ERROR" && "Verification Error"}
        </h1>
        <p style={{ color: "#6b7280", margin: "0 0 6px" }}>{message}</p>
        {txRef && (
          <p style={{ color: "#9ca3af", fontSize: 12, margin: "0 0 18px" }}>Ref: {txRef}</p>
        )}

        {status === "PAID" && (
          <button
            onClick={() => router.push("/settings")}
            style={{ background: "#0b1f3a", color: "#f5e6c8", border: "none", padding: "12px 24px", borderRadius: 10, cursor: "pointer", fontWeight: 700, width: "100%" }}
          >
            Go to Subscription Settings
          </button>
        )}

        {status === "PENDING" && (
          <div style={{ display: "grid", gap: 8 }}>
            <button
              disabled={busy}
              onClick={() => void verify(true)}
              style={{ background: "#c5a059", color: "#0b1f3a", border: "none", padding: "12px 24px", borderRadius: 10, cursor: "pointer", fontWeight: 700, width: "100%" }}
            >
              {busy ? "Verifying…" : "Verify My Payment"}
            </button>
            <p style={{ fontSize: 12, color: "#9ca3af", margin: 0 }}>
              If you selected Bank Transfer, your payment is confirmed only after Flutterwave verifies it.
            </p>
          </div>
        )}

        {(status === "FAILED" || status === "ERROR") && (
          <button
            onClick={() => router.push("/settings")}
            style={{ background: "#0b1f3a", color: "#f5e6c8", border: "none", padding: "12px 24px", borderRadius: 10, cursor: "pointer", fontWeight: 700, width: "100%" }}
          >
            Back to Settings
          </button>
        )}
      </div>
    </main>
  );
}

export default function SubscriptionRedirectPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading…</div>}>
      <SubscriptionRedirectInner />
    </Suspense>
  );
}