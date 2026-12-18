"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, getStoredUser, clearSession } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

const NAVY = "#0b1f3a";
const NAVY_LIGHT = "#14233d";
const CREAM = "#f8f6f0";
const GOLD = "#c5a059";
const GOLD_LIGHT = "#e6d3a3";

type Section = "overview" | "subscribers" | "payments" | "governance" | "audit" | "performance" | "settings";

function fmtDate(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function fmtMoney(n: number) {
  return "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function adminFetch(path: string) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export default function AdminPage() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<any>(null);
  const [subscribers, setSubscribers] = useState<any>(null);
  const [payments, setPayments] = useState<any>(null);
  const [governance, setGovernance] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [performance, setPerformance] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [search, setSearch] = useState("");

 const loadAll = async () => {
  setLoading(true);
  setError("");
  const results = await Promise.allSettled([
    adminFetch("/api/platform/executive/overview"),
    adminFetch("/api/platform/admin/subscribers"),
    adminFetch("/api/platform/executive/payments"),
    adminFetch("/api/platform/executive/governance"),
    adminFetch("/api/platform/executive/audit"),
    adminFetch("/api/platform/executive/performance"),
    adminFetch("/api/platform/executive/settings")
  ]);

  const [ov, subs, pay, gov, aud, perf, setg] = results;
  if (ov.status === "fulfilled") setOverview(ov.value);
  if (subs.status === "fulfilled") setSubscribers(subs.value);
  if (pay.status === "fulfilled") setPayments(pay.value);
  if (gov.status === "fulfilled") setGovernance(gov.value);
  if (aud.status === "fulfilled") setAudit(aud.value);
  if (perf.status === "fulfilled") setPerformance(perf.value);
  if (setg.status === "fulfilled") setSettings(setg.value);

  const failed = results.filter(r => r.status === "rejected") as PromiseRejectedResult[];
  if (failed.length === results.length) {
    const msg = String(failed[0]?.reason?.message || "Unable to load executive dashboard");
    if (/invalid token|unauthorized|session expired/i.test(msg)) {
      clearSession();
      router.replace("/login");
      return;
    }
    setError(msg);
  } else if (failed.length > 0) {
    setError(`${failed.length} section(s) failed to load — the rest are available.`);
  }
  setLoading(false);
};

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user) {
      router.replace("/login");
      return;
    }
    void loadAll();
  }, [router]);

  const filteredSubscribers = (subscribers?.subscribers || []).filter((s: any) =>
    !search.trim()
      ? true
      : s.businessName?.toLowerCase().includes(search.trim().toLowerCase())
  );

  const whatsappReminder = (s: any) => {
    const phone = String(s.ownerPhone || s.businessPhone || "").replace(/[^0-9]/g, "");
    const intl = phone.startsWith("0") ? "234" + phone.slice(1) : phone;
    const msg = `Hello ${s.ownerName && s.ownerName !== "—" ? s.ownerName : s.businessName}, this is LINKOCONCEPT LTD. Your LINKO RECEIPT subscription for ${s.businessName} is currently ${s.accessStatus}. Kindly renew (₦1,670/month) to restore full access. Thank you.`;
    window.open(`https://wa.me/${intl}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const cardStyle: React.CSSProperties = {
    background: "#fff",
    border: `1px solid ${GOLD_LIGHT}`,
    borderRadius: 16,
    padding: 16
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    color: "#6b7280",
    display: "block",
    marginBottom: 4
  };

  if (loading) {
    return (
      <main style={{ minHeight: "100vh", background: CREAM, display: "grid", placeItems: "center", color: NAVY }}>
        <p>Loading Executive Command Dashboard…</p>
      </main>
    );
  }

  return (
    <main style={{ minHeight: "100vh", background: CREAM, color: NAVY, paddingBottom: 40 }}>
      {/* Executive Navy Header */}
      <header style={{ background: NAVY_LIGHT, color: "#f5e6c8", padding: "22px 18px", borderBottom: `3px solid ${GOLD}` }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 1 }}>LINKO RECEIPT</h1>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: GOLD_LIGHT, letterSpacing: 1 }}>
                LINKOCONCEPT LTD · EXECUTIVE OFFICE
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ background: "#14532d", color: "#86efac", padding: "4px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700 }}>
                EXECUTIVE
              </span>
              <button
                onClick={() => { clearSession(); router.replace("/login"); }}
                style={{ background: "transparent", color: "#f5e6c8", border: `1px solid ${GOLD}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer" }}
              >
                Sign out
              </button>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <h2 style={{ margin: 0, fontSize: 26 }}>Good evening.</h2>
            <p style={{ margin: "4px 0 0", opacity: 0.9, fontSize: 13 }}>
              Executive overview · Commercial operations
            </p>
            <p style={{ margin: "8px 0 0", fontSize: 12, color: GOLD_LIGHT }}>
              ✓ Governed operations · Verified records · Controlled access
            </p>
          </div>
        </div>
      </header>

      {/* Restrained Navigation Tabs */}
      <nav style={{ background: "#fff", borderBottom: `1px solid ${GOLD_LIGHT}`, overflowX: "auto" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", gap: 4, padding: "8px 12px" }}>
          {([
            ["overview", "01 Overview"],
            ["subscribers", "02 Subscribers"],
            ["payments", "03 Payments"],
            ["governance", "04 Governance"],
            ["audit", "05 Audit"],
            ["performance", "06 Performance"],
            ["settings", "07 Settings"]
          ] as [Section, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSection(key)}
              style={{
                padding: "8px 12px",
                borderRadius: 999,
                border: `1px solid ${section === key ? GOLD : "transparent"}`,
                background: section === key ? NAVY : "transparent",
                color: section === key ? "#f5e6c8" : NAVY,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "18px 14px" }}>
        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", padding: 12, borderRadius: 12, marginBottom: 14 }}>
            {error}
          </div>
        )}

        {/* 01 OVERVIEW */}
        {section === "overview" && overview && (
          <>
            <h3 style={{ marginTop: 0 }}>Executive overview</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <div style={{ ...cardStyle, background: NAVY_LIGHT, color: "#f5e6c8", borderColor: GOLD }}>
                <span style={{ fontSize: 12, opacity: 0.85 }}>Total subscribers</span>
                <div style={{ fontSize: 28, fontWeight: 800, margin: "8px 0" }}>{overview.cards.totalSubscribers}</div>
                <small style={{ opacity: 0.8 }}>Registered businesses</small>
              </div>
              <div style={cardStyle}>
                <span style={labelStyle}>Active subscriptions</span>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#14532d" }}>{overview.cards.activeSubscriptions}</div>
                <small>Currently entitled</small>
              </div>
              <div style={cardStyle}>
                <span style={labelStyle}>Expired subscriptions</span>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#991b1b" }}>{overview.cards.expiredSubscriptions}</div>
                <small>Renewal required</small>
              </div>
              <div style={cardStyle}>
                <span style={labelStyle}>Verified payments</span>
                <div style={{ fontSize: 28, fontWeight: 800 }}>{overview.cards.verifiedPayments.count}</div>
                <small>{fmtMoney(overview.cards.verifiedPayments.totalAmountNgn)} confirmed</small>
              </div>
            </div>

            <h3 style={{ marginTop: 22 }}>Executive control</h3>
            <div style={{ ...cardStyle, display: "grid", gap: 10 }}>
              {Object.entries(overview.executiveControl).map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1ede2", paddingBottom: 8 }}>
                  <span style={{ textTransform: "capitalize" }}>{k.replace(/([A-Z])/g, " $1")}</span>
                  <span style={{ background: "#f5efe0", color: NAVY, borderRadius: 999, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>{String(v)}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 16, fontSize: 12, color: "#6b7280" }}>
              Registration: {overview.system.isRegistrationOpen ? "OPEN" : "CLOSED"} · Max subscribers: {overview.system.maxSubscribers} · Monthly price: {fmtMoney(overview.system.monthlyPriceNgn)}
            </div>
          </>
        )}

        {/* 02 SUBSCRIBERS */}
        {section === "subscribers" && subscribers && (
          <>
            <h3 style={{ marginTop: 0 }}>Subscriber management</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 14 }}>
              <div style={cardStyle}><span style={labelStyle}>Total subscribers</span><b style={{ fontSize: 22 }}>{subscribers.summary.totalSubscribers}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Active</span><b style={{ fontSize: 22, color: "#14532d" }}>{subscribers.summary.activeSubscribers}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Expired</span><b style={{ fontSize: 22, color: "#991b1b" }}>{subscribers.summary.expiredSubscribers}</b></div>
            </div>

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search business name..."
              style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${GOLD_LIGHT}`, marginBottom: 14 }}
            />

            <div style={{ display: "grid", gap: 10 }}>
              {filteredSubscribers.map((s: any) => (
                <div key={s.businessId} style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <div>
                      <b>{s.businessName}</b>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>
                        {s.ownerName} · {s.ownerPhone}
                      </div>
                    </div>
                    <span
                      style={{
                        alignSelf: "flex-start",
                        padding: "4px 10px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        background:
                          s.accessStatus === "ACTIVE"
                            ? "#dcfce7"
                            : s.accessStatus === "GRACE_PERIOD"
                            ? "#fef3c7"
                            : "#fee2e2",
                        color:
                          s.accessStatus === "ACTIVE"
                            ? "#166534"
                            : s.accessStatus === "GRACE_PERIOD"
                            ? "#92400e"
                            : "#991b1b"
                      }}
                    >
                      {s.accessStatus}
                    </span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8, marginTop: 10, fontSize: 12 }}>
                    <div><span style={labelStyle}>Plan</span>{s.plan}</div>
                    <div><span style={labelStyle}>Amount paid</span>{fmtMoney(s.planAmountNgn)}</div>
                    <div><span style={labelStyle}>Date paid</span>{fmtDate(s.datePaid)}</div>
                    <div><span style={labelStyle}>Next renewal</span>{fmtDate(s.nextRenewalDate)}</div>
                    <div><span style={labelStyle}>Payment method</span>{s.paymentMethod}</div>
                  </div>

                  {(s.accessStatus === "EXPIRED" || s.accessStatus === "READ_ONLY") && (
                    <button
                      onClick={() => whatsappReminder(s)}
                      style={{ marginTop: 10, background: "#0f7a4d", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                    >
                      Remind for WhatsApp
                    </button>
                  )}
                </div>
              ))}
              {filteredSubscribers.length === 0 && <p>No subscribers found.</p>}
            </div>
          </>
        )}

        {/* 03 PAYMENTS */}
        {section === "payments" && payments && (
          <>
            <h3 style={{ marginTop: 0 }}>Payments & Revenue control</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 14 }}>
              <div style={cardStyle}><span style={labelStyle}>Verified</span><b>{payments.summary.verifiedCount}</b> · <b>{fmtMoney(payments.summary.verifiedTotalNgn)}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Pending</span><b>{payments.summary.pendingCount}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Failed</span><b>{payments.summary.failedCount}</b></div>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {payments.payments.map((p: any) => (
                <div key={p.id} style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <b>{p.businessName}</b>
                    <span>{p.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                    {fmtMoney(p.amountNgn)} · {p.paymentMethod || p.currency} · Ref: {p.reference} · {fmtDate(p.paidAt || p.createdAt)}
                  </div>
                </div>
              ))}
              {payments.payments.length === 0 && <p>No payments recorded yet.</p>}
            </div>
          </>
        )}

        {/* 04 GOVERNANCE */}
        {section === "governance" && governance && (
          <>
            <h3 style={{ marginTop: 0 }}>Subscription governance</h3>
            <div style={{ ...cardStyle, marginBottom: 12 }}>
              <b>Plans</b>
              {governance.plans.map((p: any) => (
                <div key={p.code} style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 13 }}>
                  <span>{p.label}</span>
                  <span>{p.priceNgn != null ? fmtMoney(p.priceNgn) : "—"} · <b>{p.status}</b></span>
                </div>
              ))}
            </div>
            <div style={cardStyle}>
              <b>Rules</b>
              <ul style={{ fontSize: 13, lineHeight: 1.8, marginTop: 8 }}>
                <li>Trial: {governance.rules.trialDays} days, once only</li>
                <li>Renewal warning: {governance.rules.renewalWarningDays} days before expiry</li>
                <li>Grace period: {governance.rules.gracePeriodDays} days after expiry</li>
                <li>After grace: Read-Only mode (view only)</li>
              </ul>
            </div>
          </>
        )}

        {/* 05 AUDIT */}
        {section === "audit" && audit && (
          <>
            <h3 style={{ marginTop: 0 }}>Security and audit</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {audit.logs.map((l: any) => (
                <div key={l.id} style={{ ...cardStyle, padding: 12, fontSize: 12 }}>
                  <b>{l.action}</b> · {l.businessName} · {fmtDate(l.createdAt)}
                </div>
              ))}
              {audit.logs.length === 0 && <p>No audit logs yet.</p>}
            </div>
          </>
        )}

        {/* 06 PERFORMANCE */}
        {section === "performance" && performance && (
          <>
            <h3 style={{ marginTop: 0 }}>Business performance</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <div style={cardStyle}><span style={labelStyle}>Total subscribers</span><b style={{ fontSize: 24 }}>{performance.metrics.totalSubscribers}</b></div>
              <div style={cardStyle}><span style={labelStyle}>New (last 30 days)</span><b style={{ fontSize: 24 }}>{performance.metrics.newSubscribersLast30Days}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Revenue collected</span><b style={{ fontSize: 24 }}>{fmtMoney(performance.metrics.revenueCollectedNgn)}</b></div>
              <div style={cardStyle}><span style={labelStyle}>Payment success rate</span><b style={{ fontSize: 24 }}>{performance.metrics.paymentSuccessRatePercent}%</b></div>
            </div>
          </>
        )}

     {/* 07 SETTINGS */}
        {section === "settings" && settings && (
          <>
            <h3 style={{ marginTop: 0 }}>Company and system settings</h3>

            <div style={{ ...cardStyle, marginBottom: 12 }}>
              <b>{settings.company.legalName}</b>
              <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>
                {settings.company.rcNumber} · {settings.company.product}
              </div>
              <div style={{ fontSize: 12, marginTop: 6 }}>{settings.company.motto}</div>
            </div>

            <div style={{ ...cardStyle, marginBottom: 12 }}>
              <b>Payment provider</b>
              <div style={{ fontSize: 13, marginTop: 6 }}>
                {settings.provider.name} · Configured: {settings.provider.configured ? "Yes" : "No"} · Public key: {settings.provider.publicKeyConfigured ? "Yes" : "No"} · Webhook: {settings.provider.webhookHashConfigured ? "Yes" : "No"}
              </div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                Secret keys are never exposed in this dashboard.
              </div>
            </div>

            <div style={{ ...cardStyle, marginBottom: 12 }}>
              <b>Administration & access</b>
              <div style={{ fontSize: 13, marginTop: 6, lineHeight: 1.8 }}>
                <div>Admin emails configured: <b>{settings.administration.adminEmailsConfigured}</b></div>
                <div>Registration: <b>{settings.administration.registrationOpen ? "OPEN" : "CLOSED"}</b></div>
                <div>Max subscribers: <b>{settings.administration.maxSubscribers}</b></div>
              </div>
            </div>

            <div style={cardStyle}>
              <b>System health & backup</b>
              <div style={{ fontSize: 13, marginTop: 6, lineHeight: 1.8 }}>
                <div>Backend status: <b>{settings.system.backendStatus}</b></div>
                <div>Database: <b>{settings.system.database}</b></div>
                <div>Server time (UTC): <b>{settings.system.serverTimeUtc}</b></div>
              </div>
            </div>
          </>
        )}
      </div>

      <footer style={{ background: "#efe9da", borderTop: `1px solid ${GOLD_LIGHT}`, padding: "16px 14px", textAlign: "center", marginTop: 24 }}>
        <b style={{ fontSize: 13 }}>LINKOCONCEPT LTD</b>
        <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4, letterSpacing: 0.5 }}>
          BUILT WITH INTENTION. STRUCTURED WITH DISCIPLINE. DESIGNED TO LAST.
        </div>
      </footer>
    </main>
  );
}