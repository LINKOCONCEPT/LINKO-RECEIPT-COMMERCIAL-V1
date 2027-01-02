"use client";
import Link from "next/link";
import LanguageText from "./LanguageText";
import { useEffect, useMemo, useState, useRef } from "react";
import { ReceiptText, Users, ChartNoAxesCombined, Settings, BookOpen, Printer, MessageCircle, Plus, Search, Save, X, ChevronRight, Store } from "lucide-react";
import { DEFAULT_DATA, readData, writeData, money, requestPersistentStorage, normaliseReceipt } from "@/lib/store";
import type { AppData, Customer, ReceiptRecord, PaymentMethod } from "@/lib/types";
import { cleanCustomerName, cleanCustomerPhone, normalizeCustomerPhone, validateCustomerName, validateCustomerPhone } from "@/lib/customer-validation";
import { shareReceiptImage } from "@/lib/receipt-sharing";
import { loadBackendData } from "@/lib/backend-sync";
import { api, clearSession, getStoredUser } from "@/lib/api";
import { syncPendingReceipts, getPendingQueueCount } from "@/lib/offline-queue";
import { saveSubCache, getSubCache } from "@/lib/sub-cache";
import { ClearLocalModal, DeleteAccountModal } from '@/components/ConfirmModals';

type Panel = "home" | "customers" | "sales" | "settings" | "book";
type SettingsTab = "profile" | "branding" | "subscription" | "data";
type PlanCode = "MONTHLY" | "SIX_MONTH" | "ONE_YEAR";

const CUR: [string, string, string][] = [
  ["NGN","\u20A6","Nigeria"],["USD","$","United States"],["GBP","\u00A3","United Kingdom"],
  ["EUR","\u20AC","Eurozone"],["AED","\u062F.\u0625","UAE"],["GHS","\u20B5","Ghana"],["ZAR","R","South Africa"],
  ["CAD","C$","Canada"],["AUD","A$","Australia"],["KES","KSh","Kenya"],["INR","\u20B9","India"],
  ["JPY","\u00A5","Japan"],["CNY","\u00A5","China"],["SAR","\uFDFC","Saudi Arabia"],["XOF","CFA","West African CFA"],
  ["XAF","FCFA","Central African CFA"]
];

const toBackendMethod = (m: string) => {
  switch (m) {
    case "Cash": return "CASH";
    case "Bank Transfer": return "BANK_TRANSFER";
    case "Card": return "CARD";
    case "POS": return "POS";
    case "Pay Later (Credit)": return "PAY_LATER";
    default: return "CASH";
  }
};

function paymentLabel(payments: { amount: number }[], index: number, receiptTotal: number) {
  const cumulative = payments.slice(0, index + 1).reduce((s, p) => s + Math.max(0, Number(p.amount) || 0), 0);
  const prev = cumulative - Math.max(0, Number(payments[index]?.amount) || 0);
  if (cumulative >= receiptTotal) return prev <= 0 ? "Full payment" : prev >= receiptTotal ? "Additional payment" : "Final payment";
  return index === 0 ? "Deposit" : "Part payment";
}

export default function HomeApp({ userId, userEmail }: { userId: string; userEmail: string }) {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [panel, setPanel] = useState<Panel>("home");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("profile");
  const [, setReady] = useState(false);
  const [search, setSearch] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notice, setNotice] = useState("");
  const [paymentReceiptId, setPaymentReceiptId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [paymentNote, setPaymentNote] = useState("");
  const [language, setLanguage] = useState<"en" | "pidgin">("en");
  const [showLanguageSetup, setShowLanguageSetup] = useState(false);
  const [subscription, setSubscription] = useState<any | null>(() => getSubCache());
  const [monthlyPrice, setMonthlyPrice] = useState<number>(1670);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [lastReference, setLastReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const [customersExpanded, setCustomersExpanded] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>("MONTHLY");
  const [myPayments, setMyPayments] = useState<any[]>([]);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [liveCountdown, setLiveCountdown] = useState<string>("");
  const [clearOpen, setClearOpen] = useState(false);
const [deleteOpen, setDeleteOpen] = useState(false);
const [deleting, setDeleting] = useState(false);

  const subStatus = subscription?.status || "LOADING";
  const storedUser = getStoredUser();
const isPlatformOwner =
  (storedUser as any)?.platformRole === 'PLATFORM_OWNER' ||
  (storedUser as any)?.isPlatformAdmin === true;
const isReadOnly = isPlatformOwner ? false : Boolean(subscription?.readOnly);


  const blockIfReadOnly = (msg = "Subscription expired. Account is in Read-Only mode. Renew to continue.") => {
    if (isReadOnly) { setNotice(msg); return true; }
    return false;
  };

  const mergePending = (remote: AppData): AppData => {
    try {
      const local = readData(userId);
      const pending = local.receipts.filter(r => r.syncStatus === "PENDING_SYNC");
      if (pending.length === 0) return remote;
      const existingIds = new Set(remote.receipts.map(r => r.id));
      const extra = pending.filter(p => !existingIds.has(p.id));
      return { ...remote, receipts: [...remote.receipts, ...extra] };
    } catch { return remote; }
  };

  const syncFromBackend = async () => {
    try {
      const [remote, subRes, payRes] = await Promise.all([
        loadBackendData(),
        api.getSubscriptionStatus().catch(() => null),
        api.listMySubscriptionPayments().catch(() => null)
      ]);
      if (remote) {
        const merged = mergePending(remote);
        setData(merged);
        setLogoPreview(String((merged.settings as any).logoUrl || ""));
        (writeData as any)(merged, userId, true);
      }
      if (subRes) {
        const sub = subRes.subscription || subRes; setSubscription(sub); saveSubCache(sub);
        if (typeof subRes.monthlyPriceNgn === "number") setMonthlyPrice(subRes.monthlyPriceNgn);
      }
      if (payRes?.payments) setMyPayments(payRes.payments);
      setPendingCount(getPendingQueueCount());
    } catch {}
  };

  useEffect(() => {
    let active = true;
    const local = readData(userId);
    setData(local);
    setLogoPreview(String((local.settings as any).logoUrl || ""));
    setReady(true);
    void requestPersistentStorage();
    setPendingCount(getPendingQueueCount());
    try {
      const saved = localStorage.getItem("linko-receipt-language");
      if (saved === "pidgin" || saved === "en") setLanguage(saved);
      else setShowLanguageSetup(true);
    } catch { setShowLanguageSetup(true); }

    (async () => {
      try {
        const [remote, subRes, payRes] = await Promise.all([
          loadBackendData(),
          api.getSubscriptionStatus().catch(() => null),
          api.listMySubscriptionPayments().catch(() => null)
        ]);
        if (!active) return;
        if (remote) {
          const merged = mergePending(remote);
          setData(merged);
          setLogoPreview(String((merged.settings as any).logoUrl || ""));
          (writeData as any)(merged, userId, true);
        }
        if (subRes) {
          const sub = subRes.subscription || subRes; setSubscription(sub); saveSubCache(sub);
          if (typeof subRes.monthlyPriceNgn === "number") setMonthlyPrice(subRes.monthlyPriceNgn);
        }
        if (payRes?.payments) setMyPayments(payRes.payments);
        setPendingCount(getPendingQueueCount());
      } catch {}
    })();
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    const run = async () => {
      if (typeof navigator === "undefined" || !navigator.onLine) return;
      if (getPendingQueueCount() === 0) { setPendingCount(0); return; }
      const res = await syncPendingReceipts(userId).catch(() => null);
      if (res && res.synced > 0) setData(readData(userId));
      setPendingCount(getPendingQueueCount());
    };
    void run();
    window.addEventListener("online", run);
    window.addEventListener("focus", run);
    const onVis = () => { if (document.visibilityState === "visible") void run(); };
    document.addEventListener("visibilitychange", onVis);
    const t = setInterval(run, 20000);
    return () => {
      window.removeEventListener("online", run);
      window.removeEventListener("focus", run);
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(t);
    };
  }, [userId]);

  useEffect(() => {
    const onFocus = () => void syncFromBackend();
    const onVis = () => { if (document.visibilityState === "visible") void syncFromBackend(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [userId]);

  useEffect(() => {
    if (panel === "customers" || panel === "book" || panel === "sales" || panel === "settings") {
      void syncFromBackend();
    }
  }, [panel]);

  useEffect(() => {
    const endIso = subscription?.subscriptionEndDate;
    if (!endIso) { setLiveCountdown(""); return; }
    const end = new Date(endIso).getTime();
    const tick = () => {
      const diff = end - Date.now();
      if (diff <= 0) { setLiveCountdown("Expired"); return; }
      const d = Math.floor(diff / (24 * 60 * 60 * 1000));
      const h = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      const m = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
      setLiveCountdown(`${d}d ${h}h ${m}m left`);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [subscription?.subscriptionEndDate]);

  const t = (en: string, pg: string) => language === "pidgin" ? pg : en;

  function toggleLanguage() {
    const next = language === "en" ? "pidgin" : "en";
    setLanguage(next);
    try { localStorage.setItem("linko-receipt-language", next); } catch {}
  }

  const today = new Date().toDateString();
  const todayReceipts = useMemo(() => data.receipts.filter(r => new Date(r.date).toDateString() === today), [data.receipts, today]);

  const currencyTotals = (receipts: ReceiptRecord[]) => {
    const totals = new Map<string, number>();
    for (const r of receipts) {
      const code = r.currency || data.settings.currency;
      totals.set(code, (totals.get(code) || 0) + Number(r.total || 0));
    }
    return Array.from(totals.entries()).map(([code, total]) => ({
      code, total,
      symbol: CUR.find(c => c[0] === code)?.[1] || (code === data.settings.currency ? data.settings.currencySymbol : code)
    }));
  };

  const todayTotals = currencyTotals(todayReceipts);
  const now = new Date();
  const weekStart = new Date(now); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const weekReceipts = data.receipts.filter(r => new Date(r.date) >= weekStart && new Date(r.date) <= now);
  const monthReceipts = data.receipts.filter(r => new Date(r.date) >= monthStart && new Date(r.date) <= now);
  const weekTotals = currencyTotals(weekReceipts);
  const monthTotals = currencyTotals(monthReceipts);
  const symbol = data.settings.currencySymbol || "₦";
  const formatTotals = (items: { code: string; total: number; symbol: string }[]) =>
    items.length ? items.map(x => `${x.code} ${money(x.total, x.symbol)}`).join(" · ") : money(0, symbol);

  const recentReceipts = [...data.receipts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  const selectedCustomer = data.customers.find(c => c.id === selectedCustomerId) || null;
  const customerReceipts = selectedCustomer
    ? data.receipts.map(normaliseReceipt).filter(r =>
        r.customerId ? r.customerId === selectedCustomer.id
          : r.customerName.trim().toLowerCase() === selectedCustomer.name.trim().toLowerCase() &&
            (r.customerPhone || "").trim() === (selectedCustomer.phone || "").trim())
    : [];
  const customerTotal = currencyTotals(customerReceipts);
  const customerPaid = currencyTotals(customerReceipts.map(r => ({ ...r, total: r.amountPaid })));
  const customerOutstanding = currencyTotals(customerReceipts.map(r => ({ ...r, total: r.balance || 0 })));

  const filteredCustomers = data.customers.filter(c => (c.name + " " + (c.phone || "") + " " + (c.address || "")).toLowerCase().includes(search.toLowerCase()));
  const displayedCustomers = customersExpanded ? filteredCustomers : filteredCustomers.slice(0, 10);

  async function saveCustomer() {
    if (blockIfReadOnly("Read-Only mode: renew to add customers.")) return;
    const nameErr = validateCustomerName(customerName); if (nameErr) { setNotice(nameErr); return; }
    const phoneErr = validateCustomerPhone(customerPhone); if (phoneErr) { setNotice(phoneErr); return; }
    if (!customerName.trim()) { setNotice("Please enter the customer name."); return; }
    const normalizedPhone = normalizeCustomerPhone(customerPhone);
    const normalizedName = customerName.trim();
    const normalizedAddress = customerAddress.trim();
    setBusy(true);
    try {
      const res = await api.createCustomer({ name: normalizedName, phone: normalizedPhone || undefined, address: normalizedAddress || undefined });
      const saved = res.customer;
      const existing = data.customers.find(c => c.id === saved.id);
      const nextCustomers = existing ? data.customers.map(c => c.id === saved.id ? { ...c, ...saved } : c)
        : [{ id: saved.id, name: saved.name, phone: saved.phone || "", address: saved.address || undefined, outstandingDebt: 0, receiptCount: 0, lastPurchase: null } as Customer, ...data.customers];
      const nextData = { ...data, customers: nextCustomers };
      (writeData as any)(nextData, userId, true);
      setData(nextData);
      setCustomerName(""); setCustomerPhone(""); setCustomerAddress("");
      setNotice("Customer saved successfully.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "Could not save customer."); }
    finally { setBusy(false); }
  }

  async function saveSettings(form: HTMLFormElement) {
    if (blockIfReadOnly("Read-Only mode: renew to change business settings.")) return;
    const fd = new FormData(form);
    const currency = CUR.find(c => c[0] === String(fd.get("currency"))) || CUR[0];
    const dateFormat = String(fd.get("dateFormat") || "DD/MM/YYYY");
    const businessName = String(fd.get("businessName") || "").trim() || "Your Business Name";
    const businessPhone = String(fd.get("businessPhone") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const address = String(fd.get("address") || "").trim();
    const cacNumber = String(fd.get("cacNumber") || "").trim();
    const businessCategory = String(fd.get("businessCategory") || "").trim();
    const bankName = String(fd.get("bankName") || "").trim();
    const accountNumber = String(fd.get("accountNumber") || "").trim();
    const accountName = String(fd.get("accountName") || "").trim();
    const showBankDetails = fd.get("showBankDetails") === "on";
    const vatPercentage = Number(fd.get("vatPercentage") || 0);
    const paperSize = String(fd.get("paperSize") || "80mm");
    const footerMessage = String(fd.get("footerMessage") || "").trim();
    const signatureText = String(fd.get("signatureText") || "").trim();
    const logoUrl = String(fd.get("logoUrl") || "").trim();
    setBusy(true);
    try {
      await api.updateSettings({ name: businessName, phone: businessPhone || undefined, email: email || undefined, address: address || undefined, cacNumber: cacNumber || undefined, businessCategory: businessCategory || undefined, defaultCurrency: currency[0], dateFormat, bankName, accountNumber, accountName, showBankDetails, vatPercentage, paperSize, footerMessage, signatureText, logoUrl });
      const next: AppData = { ...data, settings: { businessName, businessPhone, email, address, cacNumber, businessCategory, currency: currency[0], currencySymbol: currency[1], dateFormat, bankName, accountNumber, accountName, showBankDetails, vatPercentage, paperSize, footerMessage, signatureText, logoUrl } as any };
      (writeData as any)(next, userId, true);
      setData(next);
      setLogoPreview(logoUrl);
      setNotice("Business settings saved.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "Settings could not be saved."); }
    finally { setBusy(false); }
  }

  async function addPayment() {
    if (blockIfReadOnly("Read-Only mode: renew to record payments.")) return;
    const receipt = data.receipts.find(r => r.id === paymentReceiptId);
    const amount = Number(paymentAmount);
    if (!receipt || !Number.isFinite(amount) || amount <= 0) { setNotice("Enter a payment amount greater than zero."); return; }
    const current = normaliseReceipt(receipt);
    const remaining = Math.max(0, current.total - current.amountPaid);
    if (amount > remaining) { setNotice("Payment cannot be greater than the outstanding balance."); return; }
    if (current.syncStatus === "PENDING_SYNC") { setNotice("This receipt is saved offline. Reconnect to sync it before adding payments."); return; }
    setBusy(true);
    try {
      await api.addPayment(receipt.id, { amount, method: toBackendMethod(paymentMethod), notes: paymentNote.trim() || undefined });
      const updated = normaliseReceipt({ ...current, payments: [...(current.payments || []), { id: crypto.randomUUID(), amount, method: paymentMethod, paidAt: new Date().toISOString(), note: paymentNote.trim() || undefined }] });
      const nextData = { ...data, receipts: data.receipts.map(r => r.id === receipt.id ? updated : r) };
      (writeData as any)(nextData, userId, true);
      setData(nextData);
      setPaymentReceiptId(null); setPaymentAmount(""); setPaymentMethod("Cash"); setPaymentNote("");
      setNotice("Payment recorded. Receipt balance updated.");
      void syncFromBackend();
    } catch (err) { setNotice(err instanceof Error ? err.message : "Payment could not be confirmed."); }
    finally { setBusy(false); }
  }

  async function handleRenew() {
    if (selectedPlan !== "MONTHLY") { setNotice("Only Individual Monthly is available now. Other plans are coming soon."); return; }
    setCheckoutBusy(true); setNotice("");
    try {
      const res = await api.initCheckout();
      if (res?.reference) setLastReference(res.reference);
      if (res?.checkoutUrl) window.location.href = res.checkoutUrl;
      else if (res?.reference) setNotice(`Checkout reference created: ${res.reference}.`);
      else setNotice("Unable to initialize checkout.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "Unable to start renewal."); }
    finally { setCheckoutBusy(false); }
  }

  async function shareReceipt(r: ReceiptRecord) {
    if (blockIfReadOnly("Read-Only mode: printing and sharing are disabled until renewal.")) return;
    const sym = r.currencySymbol || (r.currency === data.settings.currency ? symbol : (CUR.find(c => c[0] === r.currency)?.[1] || ""));
    setNotice("Preparing receipt for sharing…");
    try { setNotice(await shareReceiptImage(normaliseReceipt(r), sym, (data.settings as any).logoUrl || undefined)); }
    catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") setNotice("Sharing cancelled.");
      else setNotice(error instanceof Error ? error.message : "Unable to share this receipt.");
    }
  }

  const appVersion = "1.0.0";

  function backupStatus(): { days: number | null; last: string } {
    try {
      const last = localStorage.getItem("linko-last-backup-at");
      if (!last) return { days: null, last: "Never" };
      const days = Math.floor((Date.now() - new Date(last).getTime()) / (24 * 60 * 60 * 1000));
      return { days, last: new Date(last).toLocaleDateString("en-GB") };
    } catch { return { days: null, last: "Never" }; }
  }

  function exportBackup() {
    try {
      const payload = { format: "LINKO_RECEIPT_LOCAL_BACKUP", version: 1, exportedAt: new Date().toISOString(), data };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `linko-receipt-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      try { localStorage.setItem("linko-last-backup-at", new Date().toISOString()); } catch {}
      setNotice("Data exported. Store the file somewhere safe.");
    } catch { setNotice("Export failed. Please try again."); }
  }

  async function handleClearData() {
    const pending = getPendingQueueCount();
    if (pending > 0) {
      if (!window.confirm(`${pending} receipt(s) are saved offline and waiting to sync. Clearing local data will lose them permanently. Continue?`)) return;
    } else {
      if (!window.confirm("Clear local cached data on this device? Any unsynced offline data may be lost permanently. You will be signed out and must log in again. Continue?")) return;
    }
    try {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith("linko-") && k !== "linko-receipt-language") localStorage.removeItem(k);
      });
    } catch {}
    clearSession();
    window.location.replace("/login");
  }

  async function handleDeleteAccount() {
    if (!window.confirm("This will permanently delete your account and all business records. This cannot be undone. Continue?")) return;
    const typed = window.prompt("Type DELETE (all caps) to confirm account deletion:");
    if (typed !== "DELETE") { setNotice("Confirmation text did not match. Account not deleted."); return; }
    const password = window.prompt("Enter your account password to confirm:");
    if (!password) { setNotice("Password is required to delete account."); return; }
    try {
      const token = (await import("@/lib/api")).getToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
      const res = await fetch(`${API_URL}/api/auth/account`, { method: "DELETE", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ password, confirm: typed }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      clearSession();
      window.location.replace("/login");
    } catch (e: any) { setNotice(e?.message || "Could not delete account. Contact support."); }
  }

  function openSubscriptionWhatsApp() {
    const msg = "Hello LINKOCONCEPT LTD support, I need help with my LINKO RECEIPT subscription. Please assist.";
    window.open("https://wa.me/2349036518088?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
  }

  const subEnd = subscription?.subscriptionEndDate ? new Date(subscription.subscriptionEndDate).toLocaleDateString("en-GB") : "—";
  const linkoShortId = `LNK-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
  const backup = backupStatus();
  const settingsTabs: [SettingsTab, string][] = [["profile", "Business Profile"], ["branding", "Receipt & Branding"], ["subscription", "Subscription"], ["data", "Data & Support"]];

  return (
    <LanguageText lang={language}>
      <main className="shell">
        <header className="topbar">
          <Link href="/" className="brand">
            <img className="brand-logo" src="/linkoconcept-master-logo.webp" alt="LINKOCONCEPT" onError={e => { e.currentTarget.style.display = "none"; }} />
            <span><b>LINKO</b><small>RECEIPT</small></span>
          </Link>
          <div className="top-actions">
            <span className="auth-user-email">{userEmail}</span>
            <button className="auth-logout" onClick={() => { clearSession(); window.location.replace("/login"); }}>Sign out</button>
            <button className="language-toggle" onClick={toggleLanguage}>{language === "en" ? "English" : "Pidgin"} · Switch language</button>
            <div className="business-head"><Store size={15} /><span>{data.settings.businessName}</span></div>
          </div>
        </header>

        {subscription?.warning && (
          <div className="notice" role="status" style={{ borderLeft: "4px solid #c5a059", background: isReadOnly ? "#fef2f2" : "#fffbeb" }}>
            <span>{subscription.warning}</span>
          </div>
        )}
        {pendingCount > 0 && (
          <div className="notice" role="status" style={{ borderLeft: "4px solid #c5a059", background: "#fffbeb" }}>
            <span>{pendingCount} receipt(s) saved offline — waiting to sync when online.</span>
          </div>
        )}

        <section className="welcome">
          <div>
            <p className="eyebrow">MADE IN NIGERIA · TRUSTED GLOBALLY</p>
            <h1>Good business starts with a clear record.</h1>
            <p className="muted">Create professional receipts and keep your daily sales organized.</p>
          </div>
          <div className="today-chip">
            <span>{t("Today's sales", "Today Market")}</span>
            <strong>{formatTotals(todayTotals)}</strong>
            <small>{todayReceipts.length} receipt(s)</small>
          </div>
        </section>

        <nav className="nav-grid" aria-label="Main navigation">
          <button className={panel === "home" ? "nav-card active" : "nav-card"} onClick={() => { if (blockIfReadOnly("Read-Only mode: renew to create new receipts.")) return; setPanel("home"); }}>
            <ReceiptText /><b>{t("Make Receipt", "Make Receipt")}</b><small>{t("Start a sale", "Start sale")}</small>
          </button>
          <button className={panel === "customers" ? "nav-card active" : "nav-card"} onClick={() => setPanel("customers")}><Users /><b>{t("Customers", "My Customers")}</b><small>{data.customers.length} saved</small></button>
          <button className={panel === "sales" ? "nav-card active" : "nav-card"} onClick={() => setPanel("sales")}><ChartNoAxesCombined /><b>{t("Today Sales", "Today Market")}</b><small>{t("Daily summary", "Daily summary")}</small></button>
          <button className={panel === "settings" ? "nav-card active" : "nav-card"} onClick={() => setPanel("settings")}><Settings /><b>{t("Settings", "Set Am")}</b><small>{t("Business details", "Business details")}</small></button>
        </nav>

        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}

        {panel === "home" && (
          <section className="panel">
            <div className="section-heading">
              <div><p className="eyebrow">NEW TRANSACTION</p><h2>{t("Customer details", "Customer details")}</h2></div>
              <span className="step-tag">STEP 1</span>
            </div>
            <div className="form-grid">
              <label>{t("Customer name", "Customer name")}
                <input list="home-customer-suggestions" value={customerName} maxLength={60} autoComplete="name"
                  onChange={e => {
                    setCustomerName(cleanCustomerName(e.target.value));
                    const c = data.customers.find(x => x.name.toLowerCase() === e.target.value.toLowerCase());
                    setCustomerPhone(c?.phone || ""); setCustomerAddress(c?.address || "");
                  }} placeholder="Enter customer name" />
                <datalist id="home-customer-suggestions">
                  {data.customers.slice(0, 20).map((c, i) => <option key={`hc-${c.id || i}-${i}`} value={c.name}>{c.phone}</option>)}
                </datalist>
              </label>
              <label>Customer phone<input value={customerPhone} maxLength={20} autoComplete="tel" onChange={e => setCustomerPhone(cleanCustomerPhone(e.target.value))} placeholder="080… or +234… / +44…" inputMode="tel" /></label>
              <label>Customer address (Optional)<input value={customerAddress} maxLength={180} onChange={e => setCustomerAddress(e.target.value)} placeholder="Street, area or city (optional)" /></label>
            </div>

            <div className="section-heading compact">
              <div><p className="eyebrow">RECENT ACTIVITY</p><h2>Recent receipts</h2></div>
              <button className="secondary-btn" onClick={() => setPanel("book")}>Open receipt book</button>
            </div>
            <div className="record-list">
              {recentReceipts.map((r, i) => (
                <div className="record" key={`rr-${r.id || i}-${i}`}>
                  <span className="avatar"><ReceiptText /></span>
                  <span className="record-main">
                    <b>{r.customerName || "Walk-in customer"}</b>
                    <small>{r.number} · {new Date(r.date).toLocaleDateString("en-GB")}</small>
                    {r.syncStatus === "PENDING_SYNC" && (<small style={{ color: "#92400e", fontWeight: 700 }}>PENDING SYNC</small>)}
                  </span>
                  <strong>{money(r.total, r.currencySymbol || CUR.find(c => c[0] === r.currency)?.[1] || symbol)}</strong>
                </div>
              ))}
              {recentReceipts.length === 0 && <p className="empty-inline">No receipts yet.</p>}
            </div>

            <div className="section-heading compact"><div><p className="eyebrow">CHOOSE A PORTFOLIO</p><h2>What are you selling?</h2></div></div>
            <div className="portfolio-grid">
              {["Services", "Products", "Other"].map((type) => (
                <Link key={type} href={`/receipt?type=${encodeURIComponent(type)}&customer=${encodeURIComponent(customerName)}&phone=${encodeURIComponent(customerPhone)}&address=${encodeURIComponent(customerAddress)}`} className="portfolio" onClick={(e) => { if (isReadOnly) { e.preventDefault(); setNotice("Read-Only mode: renew to create new receipts."); } }}>
                  <span className="portfolio-icon">{type === "Services" ? "\u2726" : type === "Products" ? "\u25A6" : "\uFF0B"}</span>
                  <b>{type}</b>
                  <small>{type === "Services" ? "Work and professional services" : type === "Products" ? "Goods and physical items" : "Any other transaction"}</small>
                  <ChevronRight />
                </Link>
              ))}
            </div>

            <button className="receipt-book" onClick={() => setPanel("book")}>
              <span className="book-icon"><BookOpen /></span>
              <span><b>Open Receipt Book</b><small>Find, review and share previous receipts</small></span>
              <ChevronRight />
            </button>
          </section>
        )}

        {panel === "customers" && (
          <section className="panel">
            {selectedCustomer ? (
              <>
                <div className="section-heading">
                  <div><p className="eyebrow">CUSTOMER ACCOUNT</p><h2>{selectedCustomer.name}</h2></div>
                  <button className="secondary-btn" onClick={() => setSelectedCustomerId(null)}>â Directory</button>
                </div>
                <div className="customer-profile">
                  <div className="customer-profile-top">
                    <span className="avatar large-avatar">{selectedCustomer.name.slice(0, 1).toUpperCase()}</span>
                    <div><b>{selectedCustomer.name}</b><small>{selectedCustomer.phone || "No phone number saved"}</small>{selectedCustomer.address && <small>{selectedCustomer.address}</small>}</div>
                  </div>
                  <div className="customer-stats">
                    <div><small>Total purchases</small><b>{formatTotals(customerTotal)}</b><span>{customerReceipts.length} receipt(s)</span></div>
                    <div><small>Total payments</small><b>{formatTotals(customerPaid)}</b></div>
                    <div><small>Outstanding</small><b className={customerOutstanding.some(x => x.total > 0) ? "balance-due" : "balance-clear"}>{formatTotals(customerOutstanding)}</b></div>
                  </div>
                </div>
                <div className="section-heading compact"><div><p className="eyebrow">ACCOUNT ACTIVITY</p><h2>Transaction history</h2></div></div>
                <div className="record-list">
                  {customerReceipts.slice().reverse().map((r, i) => (
                    <button className="customer-transaction" key={`ct-${r.id || i}-${i}`} onClick={() => setSelectedReceiptId(r.id)}>
                      <span className="avatar"><ReceiptText /></span>
                      <span className="record-main">
                        <b>{r.number}</b>
                        <small>{new Date(r.date).toLocaleString("en-GB")} · {r.syncStatus === "PENDING_SYNC" ? "PENDING SYNC" : r.paymentStatus}</small>
                        <small>Paid {money(r.amountPaid, symbol)} · Due {money(r.balance || 0, symbol)}</small>
                      </span>
                      <strong>{money(r.total, symbol)}</strong><ChevronRight />
                    </button>
                  ))}
                  {customerReceipts.length === 0 && <div className="empty"><ReceiptText /><b>No transactions yet</b><span>Receipts issued to this customer will appear here.</span></div>}
                </div>
                <button className="primary-btn wide customer-sale-btn" onClick={() => { if (blockIfReadOnly("Read-Only mode: renew to create a new sale.")) return; setCustomerName(selectedCustomer.name); setCustomerPhone(selectedCustomer.phone); setCustomerAddress(selectedCustomer.address || ""); setPanel("home"); setSelectedCustomerId(null); }}>
                  ＋ New sale for this customer
                </button>
              </>
            ) : (
              <>
                <div className="section-heading">
                  <div><p className="eyebrow">CUSTOMER DIRECTORY</p><h2>Customers</h2></div>
                  <span className="step-tag">{data.customers.length} SAVED</span>
                </div>
                {isReadOnly ? (<p className="hint">Read-Only mode: adding customers is disabled until renewal.</p>) : (
                  <div className="inline-form customer-add-form">
                    <input value={customerName} maxLength={60} autoComplete="name" onChange={e => setCustomerName(cleanCustomerName(e.target.value))} placeholder="Customer name" />
                    <input value={customerPhone} maxLength={20} autoComplete="tel" onChange={e => setCustomerPhone(cleanCustomerPhone(e.target.value))} placeholder="080… or +234… / +44…" inputMode="tel" />
                    <input value={customerAddress} maxLength={180} onChange={e => setCustomerAddress(e.target.value)} placeholder="Customer address (Optional)" />
                    <button className="primary-btn" onClick={() => void saveCustomer()} disabled={busy}><Plus size={17} /> {busy ? "Saving…" : "Add"}</button>
                  </div>
                )}
                <div className="search-box"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customers" /></div>
                <div className="record-list">
                  {displayedCustomers.map((c: any, i) => (
                    <button className="record customer-row" key={`cr-${c.id || i}-${i}`} onClick={() => setSelectedCustomerId(c.id)}>
                      <span className="avatar">{c.name.slice(0, 1).toUpperCase()}</span>
                      <span className="record-main">
                        <b>{c.name}</b>
                        <small>{c.phone || "No phone number"}</small>
                        {c.address && <small>{c.address}</small>}
                        {Number(c.outstandingDebt || 0) > 0 && <small style={{ color: "#b91c1c", fontWeight: 700 }}>Owes {money(Number(c.outstandingDebt), symbol)}</small>}
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                  {filteredCustomers.length > 10 && (
                    <button className="secondary-btn wide" onClick={() => setCustomersExpanded(v => !v)} style={{ marginTop: 8 }}>
                      {customersExpanded ? "Show less" : `Show more (${filteredCustomers.length - 10} more)`}
                    </button>
                  )}
                  {data.customers.length === 0 && <div className="empty"><Users /><b>No customers saved yet</b><span>Add a customer above or save one while creating a receipt.</span></div>}
                </div>
              </>
            )}
          </section>
        )}

        {panel === "sales" && (
          <section className="panel">
            <div className="section-heading">
              <div><p className="eyebrow">DAILY PERFORMANCE</p><h2>Today's sales</h2></div>
              <span className="step-tag">{new Date().toLocaleDateString("en-GB")}</span>
            </div>
            <div className="sales-summary"><span>Today's recorded sales</span><strong>{formatTotals(todayTotals)}</strong><small>{todayReceipts.length} receipt(s) issued today</small></div>
            <div className="customer-stats sales-period-stats">
              <div><small>This week</small><b>{formatTotals(weekTotals)}</b><span>{weekReceipts.length} receipt(s)</span></div>
              <div><small>This month</small><b>{formatTotals(monthTotals)}</b><span>{monthReceipts.length} receipt(s)</span></div>
            </div>
            <div className="record-list">
              {todayReceipts.map((r, i) => (
                <div className="record" key={`tr-${r.id || i}-${i}`}>
                  <span className="avatar"><ReceiptText /></span>
                  <span className="record-main">
                    <b>{r.customerName || "Walk-in customer"}</b>
                    <small>{r.number} · {new Date(r.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
                    {r.syncStatus === "PENDING_SYNC" && <small style={{ color: "#92400e", fontWeight: 700 }}>PENDING SYNC</small>}
                  </span>
                  <strong>{money(r.total, r.currencySymbol || CUR.find(c => c[0] === r.currency)?.[1] || symbol)}</strong>
                </div>
              ))}
              {todayReceipts.length === 0 && <div className="empty"><ChartNoAxesCombined /><b>No sales recorded today</b><span>Your saved receipts will appear here.</span></div>}
            </div>
          </section>
        )}

        {panel === "settings" && (
          <section className="panel">
            <div className="section-heading">
              <div><p className="eyebrow">BUSINESS PROFILE</p><h2>Settings</h2></div>
              <span className="step-tag">PREFERENCES</span>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", padding: "6px 0", WebkitOverflowScrolling: "touch", scrollbarWidth: "thin" }}>
              {settingsTabs.map(([key, label]) => (
                <button key={key} type="button" onClick={() => setSettingsTab(key)} style={{ padding: "8px 14px", borderRadius: 999, border: `1px solid ${settingsTab === key ? "#c5a059" : "transparent"}`, background: settingsTab === key ? "#14233d" : "transparent", color: settingsTab === key ? "#f5e6c8" : "#0f172a", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
                  {label}
                </button>
              ))}
            </div>

            {isReadOnly && (<p className="hint">Read-Only mode: business settings cannot be changed until renewal.</p>)}

            <form className="settings-form" onSubmit={e => { e.preventDefault(); void saveSettings(e.currentTarget); }}>
  <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
    <div style={{ display: settingsTab === "profile" ? "block" : "none" }}>
      <label>Business name<input name="businessName" defaultValue={data.settings.businessName} required placeholder="Your registered or trading name" disabled={isReadOnly} /></label>
      <label>Business phone number<input name="businessPhone" defaultValue={data.settings.businessPhone} placeholder="Business contact number" inputMode="tel" /></label>
      <label>Business email (optional)<input name="email" type="email" defaultValue={(data.settings as any).email || ""} placeholder="business@example.com" /></label>
      <label>Business address (optional)<input name="address" defaultValue={(data.settings as any).address || ""} placeholder="Street, city, state" /></label>
      <label>RC Number / CAC (optional)<input name="cacNumber" defaultValue={(data.settings as any).cacNumber || ""} placeholder="e.g. RC 10040021" /></label>
      <label>Business category (optional)
        <select name="businessCategory" defaultValue={(data.settings as any).businessCategory || ""}>
          <option value="">Select category…</option>
          <option value="Retail">Retail</option>
          <option value="Wholesale">Wholesale</option>
          <option value="Food & Restaurant">Food &amp; Restaurant</option>
          <option value="Services">Services</option>
          <option value="Fashion">Fashion</option>
          <option value="Electronics">Electronics</option>
          <option value="Pharmacy / Health">Pharmacy / Health</option>
          <option value="Logistics">Logistics</option>
          <option value="Construction">Construction</option>
          <option value="Other">Other</option>
        </select>
      </label>
      <label>Currency<select name="currency" defaultValue={data.settings.currency} disabled={isReadOnly}>{CUR.map((c, i) => <option value={c[0]} key={`cur-${c[0]}-${i}`}>{c[2]} — {c[0]} ({c[1]})</option>)}</select></label>
      <p className="hint">Currency changes apply to new receipts. Existing saved receipts retain their recorded currency.</p>
      <label>Date format<select name="dateFormat" defaultValue={(data.settings as any).dateFormat || "DD/MM/YYYY"} disabled={isReadOnly}><option value="DD/MM/YYYY">DD/MM/YYYY (Nigeria)</option><option value="MM/DD/YYYY">MM/DD/YYYY (US)</option></select></label>
      <button className="primary-btn wide" type="submit" disabled={busy}><Save size={17} /> {busy ? "Saving…" : "Save profile"}</button>
    </div>

    <div style={{ display: settingsTab === "branding" ? "block" : "none" }}>
      <label>Bank name (optional)<input name="bankName" defaultValue={(data.settings as any).bankName || ""} placeholder="e.g. Zenith Bank" disabled={isReadOnly} /></label>
      <label>Account number (optional)<input name="accountNumber" defaultValue={(data.settings as any).accountNumber || ""} placeholder="0123456789" inputMode="numeric" disabled={isReadOnly} /></label>
      <label>Account name (optional)<input name="accountName" defaultValue={(data.settings as any).accountName || ""} placeholder="Business account name" disabled={isReadOnly} /></label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, flexDirection: "row" }}>
        <input type="checkbox" name="showBankDetails" defaultChecked={Boolean((data.settings as any).showBankDetails)} disabled={isReadOnly} style={{ width: 16, height: 16, accentColor: "#0b1f3a" }} />
        Show bank details on receipts
      </label>
      <label>VAT percentage
        <select name="vatPercentage" defaultValue={Number((data.settings as any).vatPercentage) === 7.5 ? "7.5" : "0"} disabled={isReadOnly}>
          <option value="0">0% (No VAT)</option>
          <option value="7.5">7.5% (Nigeria standard)</option>
        </select>
      </label>
      <label>Paper size<select name="paperSize" defaultValue={(data.settings as any).paperSize || "80mm"} disabled={isReadOnly}><option value="58mm">58mm</option><option value="80mm">80mm</option><option value="A4">A4</option></select></label>
      <label>Footer message (optional)
        <textarea name="footerMessage" id="linko-footer-message" defaultValue={(data.settings as any).footerMessage || ""} placeholder="Leave empty for default: Thank you for your patronage." maxLength={200} rows={3} disabled={isReadOnly} style={{ resize: "vertical", width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e0d5", fontFamily: "inherit", fontSize: 14 }} />
      </label>
      <button type="button" className="secondary-btn" style={{ marginBottom: 12 }} disabled={isReadOnly} onClick={() => { const el = document.getElementById("linko-footer-message") as HTMLTextAreaElement | null; if (el) el.value = ""; }}>
        Reset footer to default
      </button>
      <label>Signature text (optional)<input name="signatureText" defaultValue={(data.settings as any).signatureText || ""} placeholder="e.g. Authorized signature" disabled={isReadOnly} /></label>
      <label>Business logo URL (optional)
        <input name="logoUrl" defaultValue={(data.settings as any).logoUrl || ""} placeholder="https://.../shop-logo.png" disabled={isReadOnly} onChange={e => setLogoPreview(e.target.value)} />
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "8px 0 12px" }}>
        {logoPreview ? (
          <img src={logoPreview} alt="Business logo preview" style={{ width: 64, height: 64, objectFit: "contain", border: "1px solid #e5e0d5", borderRadius: 10, background: "#fff" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: "50%", border: "2px solid #c5a059", background: "#14233d", color: "#f5e6c8", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 24 }}>
            {(data.settings.businessName || "B").trim().charAt(0).toUpperCase()}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="secondary-btn" disabled={isReadOnly} onClick={() => logoFileRef.current?.click()}>Upload / Change logo</button>
          <button type="button" className="secondary-btn" disabled={isReadOnly} onClick={() => { const input = document.querySelector('input[name="logoUrl"]') as HTMLInputElement | null; if (input) input.value = ""; setLogoPreview(""); }}>Remove logo</button>
          <input ref={logoFileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={isReadOnly} style={{ display: "none" }} onChange={e => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const dataUrl = String(reader.result || ""); const input = document.querySelector('input[name="logoUrl"]') as HTMLInputElement | null; if (input) input.value = dataUrl; setLogoPreview(dataUrl); }; reader.readAsDataURL(file); }} />
        </div>
      </div>
      <p className="hint">Logo must be an image (PNG, JPG, WebP, SVG). Leave empty to show business initial in gold circle. PDF not supported.</p>
      <button className="primary-btn wide" type="submit" disabled={busy || isReadOnly}><Save size={17} /> {busy ? "Saving…" : "Save branding"}</button>
    </div>
  </fieldset>
</form>

{settingsTab === "subscription" && (
  <>
    <section className="linko-subscription-card" aria-labelledby="linko-subscription-title">
      <div className="linko-subscription-heading">
        <div><p className="eyebrow">ACCOUNT & MEMBERSHIP</p><h3 id="linko-subscription-title">Subscription &amp; Payments</h3></div>
        <span className={`linko-status-pill ${subStatus.toLowerCase()}`}>{subStatus.replace("_", " ")}</span>
      </div>
                  <div className="linko-id-panel">
                    <span className="linko-id-label">LINKO ID</span>
                    <strong className="linko-id-value">{linkoShortId}</strong>
                    <small>Permanent short customer ID. Status: {subStatus}{liveCountdown ? ` · ${liveCountdown}` : ""}{subscription?.subscriptionEndDate ? ` · Ends ${subEnd}` : ""}</small>
                  </div>
                  <div className="linko-plan-grid">
                    <div><span>Trial entitlement</span><b>7 days free (once)</b></div>
                    <div><span>Renewal reminders</span><b>3 days before expiry</b></div>
                    <div><span>Grace period</span><b>3 days after expiry</b></div>
                  </div>
                  {subscription?.warning && <p className="linko-subscription-note" style={{ fontWeight: 600 }}>{subscription.warning}</p>}
                  <p className="linko-subscription-note">Payments are verified by Flutterwave before activation. {isReadOnly ? "Account is in Read-Only mode (view only)." : "Account write access is active."}</p>
                  <div className="linko-payment-options">
                    <h4>Choose renewal plan</h4>
                    <label style={{ display: "block", marginBottom: 12 }}>
                      Plan
                      <select value={selectedPlan} onChange={e => setSelectedPlan(e.target.value as PlanCode)} style={{ display: "block", width: "100%", padding: "8px 10px", marginTop: 6, borderRadius: 8, border: "1px solid #c5a059", background: "#fff", color: "#0f172a" }}>
                        <option value="MONTHLY">Individual Monthly {"\u2014"} {"\u20A6"}{monthlyPrice.toLocaleString()} (Available)</option>
                        <option value="SIX_MONTH" disabled>6-Month — Coming soon</option>
                        <option value="ONE_YEAR" disabled>1-Year — Coming soon</option>
                      </select>
                    </label>
                    <div className="linko-payment-option"><span className="payment-option-icon">↗</span><div><b>Secure online checkout</b><small>Card, transfer and USSD via Flutterwave</small></div><span className="linko-option-state">Connected</span></div>
                    <div className="linko-payment-option"><span className="payment-option-icon">✓</span><div><b>Payment history</b><small>{lastReference ? `Last ref: ${lastReference}` : "Transaction references recorded by backend"}</small></div><span className="linko-option-state">Synced</span></div>
                  </div>
                  <button className="primary-btn wide" type="button" onClick={() => void handleRenew()} disabled={checkoutBusy || selectedPlan !== "MONTHLY"}>
                    {checkoutBusy ? "Opening secure checkout…" : `Renew subscription \u00B7 \u20A6${monthlyPrice.toLocaleString()}`}
                  </button>
                  <button type="button" className="secondary-btn wide" style={{ marginTop: 10 }} onClick={openSubscriptionWhatsApp}>
                    <MessageCircle size={16} /> WhatsApp support for subscription
                  </button>
                </section>

                {myPayments.length > 0 && (
                  <details style={{ marginTop: 16 }}>
                    <summary style={{ cursor: "pointer", fontWeight: 700, padding: "10px 0", fontSize: 14, listStyle: "none" }}>
                      ▸ Payment history ({myPayments.length}) — tap to expand
                    </summary>
                    <div style={{ marginTop: 8, marginBottom: 8 }}>
                      <input type="text" value={paymentSearch} onChange={e => setPaymentSearch(e.target.value)} placeholder="Search reference, status, amount, plan..." style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e0d5", fontSize: 14 }} />
                    </div>
                    <div className="record-list" style={{ marginTop: 8 }}>
                      {myPayments.filter((p: any) => { const q = paymentSearch.toLowerCase().trim(); if (!q) return true; return String(p.reference||"").toLowerCase().includes(q) || String(p.status||"").toLowerCase().includes(q) || String(p.amountNgn||"").includes(q) || String(p.plan||"").toLowerCase().includes(q); }).map((p: any) => (
                        <div className="record" key={p.id}>
                          <span className="avatar"><ReceiptText /></span>
                          <span className="record-main">
                            <b>₦{Number(p.amountNgn).toLocaleString()} · {p.plan}</b>
                            <small>Ref: {p.reference}</small>
                            <small style={{ fontWeight: 700, color: p.status === "SUCCESSFUL" ? "#14532d" : p.status === "FAILED" ? "#991b1b" : "#92400e" }}>
                              {p.status}
                            </small>
                          </span>
                          {p.status === "PENDING" && (
                            <button className="secondary-btn" onClick={() => { window.location.href = `/settings/subscription?tx_ref=${encodeURIComponent(p.reference)}`; }}>Verify</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </>
            )}

            {settingsTab === "data" && (
              <>
                <div className="backup-controls" style={{ marginTop: 16 }}>
                  <h3>Data &amp; Support</h3>
                  <div style={{ display: "grid", gap: 10 }}>
                    <div style={{ fontSize: 13 }}>
                      <b>Notifications:</b>{" "}
                      <input type="checkbox" style={{ width: 16, height: 16, flexShrink: 0, accentColor: "#0b1f3a" }} defaultChecked={(typeof window !== "undefined" && localStorage.getItem("linko-notifications") !== "0")} onChange={e => { try { localStorage.setItem("linko-notifications", e.target.checked ? "1" : "0"); } catch {} }} />{" "}
                      Enable renewal &amp; offline notifications
                    </div>
                    <div style={{ fontSize: 13, padding: "8px 10px", borderRadius: 8, background: "#f8f6f0", border: "1px solid #e5e0d5" }}>
                      <b>Last export:</b> {backup.last}
                      {backup.days !== null && backup.days >= 7 && (<div style={{ color: "#92400e", fontWeight: 700, marginTop: 4 }}>⚠ Last export was {backup.days} days ago — export your data now.</div>)}
                      <button className="secondary-btn" type="button" style={{ marginTop: 8 }} onClick={exportBackup}><Save size={16} /> Export my data</button>
                      <p style={{ fontSize: 11, color: "#6b7280", marginTop: 6, marginBottom: 0 }}>Downloads a JSON file of your settings, customers and receipts. Store it safely.</p>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="secondary-btn" type="button" onClick={() => setClearOpen(true)}>Clear local data</button>
                      <button className="secondary-btn" type="button" onClick={openSubscriptionWhatsApp}>Help / WhatsApp us</button>
                    </div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>
                      <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ marginRight: 12, textDecoration: "underline" }}>Terms of Service</a>
                      <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ marginRight: 12, textDecoration: "underline" }}>Privacy Policy</a>
                      <a href="/about" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>About LINKO RECEIPT</a>
                    </div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>LINKO RECEIPT v{appVersion} · © {new Date().getFullYear()} LINKOCONCEPT LTD</div>
                    <button className="secondary-btn" type="button" style={{ color: "#991b1b", borderColor: "#fca5a5" }} onClick={() => setDeleteOpen(true)}>Delete account</button>
                  </div>
                </div>
                <div className="settings-language" style={{ marginTop: 16 }}>
                  <b>Interface language</b>
                  <button className="language-toggle" onClick={toggleLanguage}>{language === "en" ? "English" : "Pidgin"} · Switch language</button>
                  <small>Changes apply immediately and remain saved on this device.</small>
                </div>
                <div className="security-note">
                  <span>🔒</span>
                  <div><b>Your business records matter.</b><small>Records are synced with the cloud backend when online and cached locally on this device for offline continuity.</small></div>
                </div>
              </>
            )}
          </section>
        )}

        {panel === "book" && (
          <section className="panel">
            <div className="section-heading">
              <div><p className="eyebrow">TRANSACTION ARCHIVE</p><h2>Receipt Book</h2></div>
              <span className="step-tag">{data.receipts.length} TOTAL</span>
            </div>
            <div className="search-box"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search receipt number or customer" /></div>
            <div className="record-list">
              {data.receipts
                .filter(r => (r.number + " " + r.customerName).toLowerCase().includes(search.toLowerCase()))
                .slice().reverse()
                .map((raw, i) => {
                  const r = normaliseReceipt(raw);
                  const sym = r.currencySymbol || (r.currency === "NGN" ? "₦" : CUR.find(c => c[0] === r.currency)?.[1] || symbol);
                  const isPending = r.syncStatus === "PENDING_SYNC";
                  return (
                    <div className="receipt-record" key={`bk-${r.id || i}-${i}`}>
                      <div className="record">
                        <span className="avatar"><ReceiptText /></span>
                        <span className="record-main">
                          <b>{r.customerName || "Walk-in customer"}</b>
                          <small>{r.number} · {new Date(r.date).toLocaleDateString("en-GB")}</small>
                          <span className={`payment-stamp ${(r.paymentStatus || "UNPAID").toLowerCase()}`}>{r.paymentStatus}</span>
                          {isPending && (<span style={{ display: "inline-block", marginLeft: 8, padding: "2px 8px", borderRadius: 999, background: "#fef3c7", color: "#92400e", fontSize: 10, fontWeight: 800 }}>PENDING SYNC</span>)}
                        </span>
                        <strong>{money(r.total, sym)}</strong>
                        {!isReadOnly && !isPending && <button className="icon-btn" onClick={() => void shareReceipt(r)} title="Share on WhatsApp"><MessageCircle /></button>}
                      </div>
                      <div className="receipt-record-footer">
                        <span>Paid {money(r.amountPaid, sym)} · Balance {money(r.balance || 0, sym)}</span>
                        {(r.balance || 0) > 0 && !isReadOnly && !isPending && (
                          <button className="add-payment-btn" onClick={() => { setPaymentReceiptId(r.id); setPaymentAmount(""); }}>＋ Add payment</button>
                        )}
                      </div>
                      {(r.payments || []).length > 0 && (
                        <details className="payment-history">
                          <summary className={`payment-history-toggle ${(r.paymentStatus || "UNPAID").toLowerCase()}`}>Payment history · {r.paymentStatus} ({r.payments?.length || 0})</summary>
                          {r.payments?.map((p, pi) => (
                            <div className="payment-history-row" key={`ph-${p.id || pi}-${pi}`}>
                              <span><em className={`payment-kind ${paymentLabel(r.payments || [], pi, r.total).toLowerCase().replaceAll(" ", "-")}`}>{paymentLabel(r.payments || [], pi, r.total)}</em>{new Date(p.paidAt).toLocaleDateString("en-GB")} · {p.method}{p.note ? ` · ${p.note}` : ""}</span>
                              <b>{money(p.amount, sym)}</b>
                            </div>
                          ))}
                        </details>
                      )}
                    </div>
                  );
                })}
              {data.receipts.length === 0 && <div className="empty"><BookOpen /><b>Your receipt book is empty</b><span>Receipts you save will be kept here.</span></div>}
            </div>
            <button className="secondary-btn wide" onClick={() => setPanel("home")}>Back to homepage</button>
          </section>
        )}

        {selectedReceiptId && (
          <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedReceiptId(null); }}>
            <section className="modal-card transaction-detail-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title">
              <button className="modal-close" onClick={() => setSelectedReceiptId(null)} aria-label="Close"><X /></button>
              {(() => {
                const raw = data.receipts.find(x => x.id === selectedReceiptId);
                if (!raw) return null;
                const r = normaliseReceipt(raw);
                const sym = r.currencySymbol || symbol;
                const isPending = r.syncStatus === "PENDING_SYNC";
                return (
                  <>
                    <p className="eyebrow transaction-print-eyebrow">OFFICIAL RECEIPT · TRANSACTION DETAILS</p>
                    {isPending && (<div style={{ margin: "0 0 10px", padding: "6px 10px", borderRadius: 8, background: "#fef3c7", color: "#92400e", fontSize: 12, fontWeight: 700 }}>PENDING SYNC — will sync to cloud when online</div>)}
                    <h2 className="transaction-business-name">{r.businessName}</h2>
                    <p className="transaction-business-phone">{r.businessPhone}</p>
                    <h2 id="transaction-detail-title">{r.number}</h2>
                    <small className="transaction-date">{new Date(r.date).toLocaleString("en-GB")}</small>
                    <div className="transaction-customer-print">
                      <b>Customer details</b>
                      <div className="transaction-customer-field"><span className="transaction-customer-label">Name</span><strong>{r.customerName || "Walk-in customer"}</strong></div>
                      {r.customerPhone && (<div className="transaction-customer-field"><span className="transaction-customer-label">Phone</span><strong>{r.customerPhone}</strong></div>)}
                    </div>
                    {!isReadOnly && !isPending && (
                      <div className="transaction-detail-actions">
                        <button className="secondary-btn transaction-print-action" onClick={() => window.print()}><Printer size={16} /> Print this receipt</button>
                        <button className="secondary-btn transaction-detail-whatsapp" onClick={() => void shareReceipt(r)}><MessageCircle size={16} /> Share receipt via WhatsApp</button>
                      </div>
                    )}
                    <div className="transaction-items">
                      {r.lines.map((line, li) => (
                        <div className="transaction-line" key={`tl-${line.id || li}-${li}`}>
                          <span className="transaction-description">{line.description}</span>
                          <span className="transaction-qty">Qty: {line.quantity}</span>
                          <span className="transaction-unit">Unit: {money(line.unitPrice, sym)}</span>
                          <b className="transaction-line-total">Line total: {money(line.quantity * line.unitPrice, sym)}</b>
                        </div>
                      ))}
                    </div>
                    <div className="transaction-totals">
                      <div><span>Subtotal</span><b>{money(r.total - (Number((r as any).tax || 0)) + (r.discount || 0), sym)}</b></div>
                      <div><span>Discount</span><b>{money(r.discount || 0, sym)}</b></div>
                      {Number((r as any).tax || 0) > 0 && (<div><span>VAT</span><b>{money(Number((r as any).tax), sym)}</b></div>)}
                      <div><span>Total</span><b>{money(r.total, sym)}</b></div>
                      <div><span>Paid</span><b>{money(r.amountPaid, sym)}</b></div>
                      <div><span>Outstanding</span><b>{money(r.balance || 0, sym)}</b></div>
                      <div><span>Status</span><b className={`payment-stamp ${(r.paymentStatus || "UNPAID").toLowerCase()}`}>{r.paymentStatus}</b></div>
                    </div>
                    <h3>Payment history</h3>
                    {(r.payments || []).length ? r.payments!.map((pay, pi) => (
                      <div className="payment-history-row" key={`dp-${pay.id || pi}-${pi}`}>
                        <span><em className={`payment-kind ${paymentLabel(r.payments || [], pi, r.total).toLowerCase().replaceAll(" ", "-")}`}>{paymentLabel(r.payments || [], pi, r.total)}</em>{new Date(pay.paidAt).toLocaleString("en-GB")} · {pay.method}{pay.note ? ` · ${pay.note}` : ""}</span>
                        <b>{money(pay.amount, sym)}</b>
                      </div>
                    )) : <p className="empty-inline">No payments recorded yet.</p>}
                    {(r.balance || 0) > 0 && !isReadOnly && !isPending && (
                      <button className="primary-btn wide" onClick={() => { setSelectedReceiptId(null); setPaymentReceiptId(r.id); setPaymentAmount(""); }}>＋ Add payment</button>
                    )}
                  </>
                );
              })()}
            </section>
          </div>
        )}

        {paymentReceiptId && (
          <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setPaymentReceiptId(null); }}>
            <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
              <button className="modal-close" onClick={() => setPaymentReceiptId(null)} aria-label="Close"><X /></button>
              <p className="eyebrow">RECEIVE CUSTOMER PAYMENT</p>
              <h2 id="payment-modal-title">Add payment</h2>
              {(() => {
                const r = data.receipts.find(x => x.id === paymentReceiptId);
                if (!r) return null;
                const n = normaliseReceipt(r);
                const sym = r.currencySymbol || data.settings.currencySymbol;
                return (
                  <>
                    <div className="modal-balance"><span>Outstanding balance</span><b>{money(n.balance || 0, sym)}</b></div>
                    <label>Amount received<input autoFocus type="number" min="0.01" max={n.balance} step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} placeholder="Enter amount" /></label>
                    <label>Payment method<select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}><option>Cash</option><option>Bank Transfer</option><option>Card</option><option>POS</option><option>Pay Later (Credit)</option></select></label>
                    <label>Note <span className="optional-label">Optional</span><input value={paymentNote} onChange={e => setPaymentNote(e.target.value)} placeholder="e.g. Transfer reference" /></label>
                    <div className="modal-actions">
                      <button className="secondary-btn" onClick={() => setPaymentReceiptId(null)}>Cancel</button>
                      <button className="primary-btn" onClick={() => void addPayment()} disabled={busy}><Save size={16} /> {busy ? "Saving…" : "Save payment"}</button>
                    </div>
                  </>
                );
              })()}
            </section>
          </div>
        )}

        {showLanguageSetup && (
          <div className="modal-backdrop language-setup-backdrop">
            <section className="modal-card language-setup" role="dialog" aria-modal="true" aria-labelledby="language-setup-title">
              <p className="eyebrow">WELCOME TO LINKO RECEIPT</p>
              <h2 id="language-setup-title">Choose your interface language</h2>
              <p>Select the language you want to use. You can change it anytime.</p>
              <div className="language-choice">
                <button className="primary-btn" onClick={() => { setLanguage("en"); setShowLanguageSetup(false); try { localStorage.setItem("linko-receipt-language", "en"); } catch {} }}>English</button>
                <button className="primary-btn" onClick={() => { setLanguage("pidgin"); setShowLanguageSetup(false); try { localStorage.setItem("linko-receipt-language", "pidgin"); } catch {} }}>Pidgin</button>
              </div>
            </section>
          </div>
        )}

        <ClearLocalModal
          open={clearOpen}
          onClose={() => setClearOpen(false)}
          onConfirm={() => {
            try {
              if (typeof window !== 'undefined') {
                localStorage.removeItem('linko_access_token');
                localStorage.removeItem('linko_refresh_token');
                localStorage.removeItem('linko_user');
                localStorage.removeItem('linko_last_activity');
              }
              clearSession();
            } catch {}
            setClearOpen(false);
            if (typeof window !== 'undefined') {
              window.location.replace('/login');
            }
          }}
        />

        <DeleteAccountModal
          open={deleteOpen}
          busy={deleting}
          onClose={() => setDeleteOpen(false)}
          onSubmit={async ({ confirm, password }) => {
            setDeleting(true);
            try {
              const token = typeof window !== 'undefined'
                ? localStorage.getItem('linko_access_token')
                : null;

              const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
              const res = await fetch(`${apiUrl}/api/auth/account`, {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                  ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ confirm, password }),
              });

              const data = await res.json().catch(() => ({}));

              if (!res.ok) {
                throw new Error(data?.error || 'Failed to delete account');
              }

              if (typeof window !== 'undefined') {
                localStorage.removeItem('linko_access_token');
                localStorage.removeItem('linko_refresh_token');
                localStorage.removeItem('linko_user');
                localStorage.removeItem('linko_last_activity');
                clearSession();
                window.location.replace('/login');
              }
            } catch (e: any) {
              alert(e?.message || 'Failed to delete account');
            } finally {
              setDeleting(false);
            }
          }}
        />

        <footer className="footer">
          {panel === "home" ? (
            <div className="home-advert-banner" style={{ background: "#14233d", color: "#f5e6c8", border: "1px solid #c5a059", borderRadius: 16, padding: "18px 20px", marginBottom: 14, textAlign: "center" }}>
              <p style={{ margin: 0, fontWeight: 700, letterSpacing: 0.4 }}>LINKO RECEIPT — Built with intention.</p>
              <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.92 }}>Simple to use, powerful technology behind. Clear records. Better business.</p>
            </div>
          ) : (!isReadOnly && panel !== "settings") ? (
            <div className="footer-actions">
              <button onClick={() => window.print()}><Printer /> Print page</button>
              <button className="home-whatsapp-btn" onClick={() => window.open("https://wa.me/?text=" + encodeURIComponent("Discover LINKO - RECEIPT. Made in Nigeria but Trusted Globally."), "_blank", "noopener,noreferrer")}><MessageCircle /> WhatsApp</button>
            </div>
          ) : null}
          <p><b>LINKO - RECEIPT</b> · Made in Nigeria but Trusted Globally</p>
          <small>© {new Date().getFullYear()} LINKOCONCEPT LTD. All rights reserved.</small>
        </footer>
      </main>
    </LanguageText>
  );
}