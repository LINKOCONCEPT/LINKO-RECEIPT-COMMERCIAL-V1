"use client";
import Link from "next/link";
import LanguageText from "./LanguageText";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Plus, Trash2, Printer, MessageCircle, Save, ReceiptText, CheckCircle2, X
} from "lucide-react";
import {
  DEFAULT_DATA, readData, writeData, money, requestPersistentStorage, normaliseReceipt, toBackendMethod
} from "@/lib/store";
import type { AppData, ReceiptLine, ReceiptRecord, Customer } from "@/lib/types";
import {
  cleanCustomerName, cleanCustomerPhone, normalizeCustomerPhone, validateCustomerName, validateCustomerPhone
} from "@/lib/customer-validation";
import { shareReceiptImage } from "@/lib/receipt-sharing";
import { loadBackendData } from "@/lib/backend-sync";
import { api } from "@/lib/api";
import { enqueueReceipt, syncPendingReceipts, getPendingQueueCount } from "@/lib/offline-queue";

const CURRENCIES: [string, string, string][] = [
  ["NGN", "₦", "Nigeria"], ["USD", "$", "United States"], ["GBP", "£", "United Kingdom"],
  ["EUR", "€", "Eurozone"], ["GHS", "₵", "Ghana"], ["KES", "KSh", "Kenya"],
  ["ZAR", "R", "South Africa"], ["CAD", "C$", "Canada"], ["AUD", "A$", "Australia"],
  ["AED", "د.إ", "United Arab Emirates"], ["INR", "₹", "India"], ["JPY", "¥", "Japan"],
  ["CNY", "¥", "China"], ["SAR", "﷼", "Saudi Arabia"], ["XOF", "CFA", "West African CFA"],
  ["XAF", "FCFA", "Central African CFA"]
];

const SYMBOL_MAP: Record<string, string> = Object.fromEntries(
  CURRENCIES.map(([code, sym]) => [code, sym])
);

function cleanNumericInput(value: string, allowDecimal = true): string {
  const allowed = value.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, "");
  const firstDot = allowed.indexOf(".");
  return firstDot < 0 ? allowed : allowed.slice(0, firstDot + 1) + allowed.slice(firstDot + 1).replace(/\./g, "");
}

function mapBackendMethod(m: string): "Cash" | "Bank Transfer" | "Card" | "POS" | "Pay Later (Credit)" {
  switch (m) {
    case "CASH": return "Cash";
    case "BANK_TRANSFER": return "Bank Transfer";
    case "CARD": return "Card";
    case "POS": return "POS";
    case "PAY_LATER": return "Pay Later (Credit)";
    default: return "Cash";
  }
}

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ReceiptApp({ userId }: { userId: string }) {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [ready, setReady] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const customerBoxRef = useRef<HTMLDivElement | null>(null);
  const [category, setCategory] = useState("Products");
  const [receiptCurrency, setReceiptCurrency] = useState("NGN");
  const [lines, setLines] = useState<ReceiptLine[]>([
    { id: "line-1", description: "", quantity: 1, unitPrice: 0 }
  ]);
  const [lineDrafts, setLineDrafts] = useState<Record<string, { quantity: string; unitPrice: string }>>({
    "line-1": { quantity: "1", unitPrice: "" }
  });
  const [discount, setDiscount] = useState("");
  const [amountPaid, setAmountPaid] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Bank Transfer" | "Card" | "POS" | "Pay Later (Credit)">("Cash");
  const [dueDate, setDueDate] = useState("");
  const [saved, setSaved] = useState<ReceiptRecord | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [language, setLanguage] = useState<"en" | "pidgin">("en");
  const [testPrint, setTestPrint] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [draftKey, setDraftKey] = useState<string>(() => newKey());

  useEffect(() => {
    let active = true;
    const local = readData(userId);
    setData(local);
    setReceiptCurrency(local.settings.currency || "NGN");
    setReady(true);
    void requestPersistentStorage();
    setPendingCount(getPendingQueueCount());

    try {
      if (localStorage.getItem("linko-sub-readonly") === "1") setIsReadOnly(true);
      const savedLang = localStorage.getItem("linko-receipt-language");
      if (savedLang === "en" || savedLang === "pidgin") setLanguage(savedLang);
    } catch {}

    const params = new URLSearchParams(window.location.search);
    setCustomerName(params.get("customer") || "");
    setCustomerPhone(params.get("phone") || "");
    setCustomerAddress(params.get("address") || "");
    setCategory(params.get("type") || "Products");

    (async () => {
      try {
        const [remote, subRes] = await Promise.all([
          loadBackendData().catch(() => null),
          api.getSubscriptionStatus().catch(() => null)
        ]);
        if (!active) return;
        if (remote) {
          setData(remote);
          setReceiptCurrency(remote.settings.currency || "NGN");
          writeData(remote, userId, true);
        }
        if (subRes?.subscription) {
          const ro = Boolean(subRes.subscription.readOnly);
          setIsReadOnly(ro);
          try { localStorage.setItem("linko-sub-readonly", ro ? "1" : "0"); } catch {}
        }
      } catch {}
    })();

    return () => { active = false; };
  }, [userId]);

  // Auto-sync pending offline receipts (mount, focus, visibility, online, 20s interval)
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
    const handleClickOutside = (event: MouseEvent) => {
      if (customerBoxRef.current && !customerBoxRef.current.contains(event.target as Node)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const receiptCurrencyInfo = CURRENCIES.find(c => c[0] === receiptCurrency) || CURRENCIES[0];
  const symbol = receiptCurrencyInfo[1];

  const formatDateTime = (value: string) =>
    new Date(value).toLocaleString("en-GB", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true
    });

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("en-GB", {
      day: "2-digit", month: "2-digit", year: "numeric"
    });

  // Computations (subtotal → discount → VAT → total → balance)
  const subtotal = useMemo(
    () => lines.reduce((s, l) => s + Math.max(0, l.quantity) * Math.max(0, l.unitPrice), 0),
    [lines]
  );
  const discountValue = Math.max(0, Number(discount) || 0);
  const vatPct = Number((data.settings as any).vatPercentage || 0);
  const taxable = Math.max(0, subtotal - discountValue);
  const taxValue = Math.round(taxable * vatPct) / 100;
  const total = taxable + taxValue;
  const balance = Math.max(0, total - Math.max(0, amountPaid));

  const t = (english: string, pidgin: string) => language === "pidgin" ? pidgin : english;

  const savedCustomers: Customer[] = useMemo(() => {
    const norm = (p?: string) => (p || "").replace(/[^0-9+]/g, "").replace(/^\+?234/, "0");
    const map = new Map<string, Customer>();
    (data.customers || []).forEach((c, idx) => {
      const clean: Customer = { ...c, id: c.id || `cust-${idx}` };
      const key = `${(clean.name || "").trim().toLowerCase()}|${norm(clean.phone)}`;
      if (!map.has(key)) map.set(key, clean);
    });
    return Array.from(map.values());
  }, [data.customers]);

  const matchedCustomer = useMemo(() => {
    const norm = (p?: string) => (p || "").replace(/[^0-9+]/g, "").replace(/^\+?234/, "0");
    const n = customerName.trim().toLowerCase();
    const p = norm(customerPhone);
    if (!n && !p) return null;
    return savedCustomers.find(c =>
      (n && (c.name || "").trim().toLowerCase() === n) ||
      (p && norm(c.phone) === p)
    ) || null;
  }, [customerName, customerPhone, savedCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    if (!q) return savedCustomers.slice(0, 8);
    return savedCustomers
      .filter(c =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").replace(/\s/g, "").includes(q.replace(/\s/g, ""))
      )
      .slice(0, 10);
  }, [savedCustomers, customerName]);

  const savedItems = useMemo(
    () => Array.from(new Set(data.receipts.flatMap(r => (r.lines || []).map(l => l.description.trim())).filter(Boolean))),
    [data.receipts]
  );

  function toggleLanguage() {
    const next = language === "en" ? "pidgin" : "en";
    setLanguage(next);
    try { localStorage.setItem("linko-receipt-language", next); } catch {}
  }

  function selectCustomer(c: Customer) {
    if (isReadOnly) return;
    setCustomerName(c.name || "");
    setCustomerPhone(c.phone || "");
    setCustomerAddress(c.address || "");
    setShowCustomerDropdown(false);
    setError("");
  }

  function selectWalkIn() {
    if (isReadOnly) return;
    setCustomerName("Walk-in customer");
    setCustomerPhone("");
    setCustomerAddress("");
    setShowCustomerDropdown(false);
    setError("");
  }

  function runTestPrint() {
    if (isReadOnly) {
      setError("Read-Only mode: printing is disabled until subscription is renewed.");
      return;
    }
    setTestPrint(true);
    setTimeout(() => { window.print(); setTestPrint(false); }, 100);
  }

  function updateLine(id: string, field: keyof ReceiptLine, value: string | number) {
    if (isReadOnly) return;
    setLines(old =>
      old.map(l =>
        l.id === id
          ? {
              ...l,
              [field]:
                field === "description"
                  ? String(value)
                  : field === "quantity"
                  ? Math.max(1, Math.floor(Number(value) || 1))
                  : Math.max(0, Number(value) || 0)
            }
          : l
      )
    );
  }

  function addLine() {
    if (isReadOnly) return;
    const id = crypto.randomUUID();
    setLines(old => [...old, { id, description: "", quantity: 1, unitPrice: 0 }]);
    setLineDrafts(old => ({ ...old, [id]: { quantity: "1", unitPrice: "" } }));
  }

  function removeLine(id: string) {
    if (isReadOnly) return;
    if (lines.length <= 1) return;
    setLines(old => old.filter(l => l.id !== id));
  }

  function validateBeforeCommit(): boolean {
    if (isReadOnly) {
      setError("Account is in Read-Only mode. Renew subscription to create receipts.");
      return false;
    }
    if (!data.settings.businessName || data.settings.businessName === "Your Business Name") {
      setError("Please add your business name in Settings before issuing a receipt.");
      return false;
    }
    if (!lines.some(l => l.description.trim() && l.quantity > 0)) {
      setError("Add at least one item or service with a description.");
      return false;
    }
    if (discountValue > subtotal) {
      setError("Discount cannot be greater than the subtotal.");
      return false;
    }
    if (amountPaid > total) {
      setError("Amount paid cannot be greater than the receipt total.");
      return false;
    }
    if (paymentMethod === "Pay Later (Credit)" && amountPaid > 0) {
      setError("Pay Later (Credit) must not record money received. Choose the actual payment method for any amount paid.");
      return false;
    }
    const isWalkIn =
      customerName.trim().toLowerCase() === "walk-in" ||
      customerName.trim().toLowerCase() === "walk-in customer";
    if (!isWalkIn) {
      const nameError = validateCustomerName(customerName);
      if (nameError) { setError(nameError); return false; }
      const phoneError = validateCustomerPhone(customerPhone);
      if (phoneError) { setError(phoneError); return false; }
    }
    setError("");
    return true;
  }

  function previewDraft() {
    if (validateBeforeCommit()) setShowPreview(true);
  }

  async function save() {
    if (!validateBeforeCommit()) return false;
    setSaving(true);

    const normalizedPhone = normalizeCustomerPhone(customerPhone);
    const normalizedName = customerName.trim();
    const cleanLines = lines.filter(l => l.description.trim());
    const idempotencyKey = draftKey;

    const payload = {
      customerName: normalizedName || undefined,
      customerPhone: normalizedPhone || undefined,
      customerAddress: customerAddress.trim() || undefined,
      category: category || "Products",
      currency: receiptCurrency,
      items: cleanLines.map(l => ({
        description: l.description.trim(),
        quantity: Math.max(1, Math.floor(l.quantity)),
        unitPrice: Math.max(0, Number(l.unitPrice))
      })),
      discount: discountValue,
      discountType: "FLAT",
      amountPaid: Math.min(total, Math.max(0, amountPaid)),
      paymentMethod: toBackendMethod(paymentMethod),
      balanceDueDate: dueDate ? new Date(dueDate + "T00:00:00").toISOString() : undefined,
      idempotencyKey
    };

    const createLocalPending = () => {
      const localId = crypto.randomUUID();
      const tempNumber = `PENDING-${Date.now().toString().slice(-6)}`;
      const nowIso = new Date().toISOString();
      const mapped: ReceiptRecord = normaliseReceipt({
        id: localId,
        number: tempNumber,
        date: nowIso,
        businessName: data.settings.businessName,
        businessPhone: data.settings.businessPhone,
        customerName: normalizedName || "Walk-in customer",
        customerPhone: normalizedPhone || "",
        customerId: undefined,
        customerAddress: customerAddress.trim() || undefined,
        currency: receiptCurrency,
        currencySymbol: SYMBOL_MAP[receiptCurrency] || symbol,
        lines: cleanLines.map((l, idx) => ({
          id: l.id || `line-${idx}`,
          description: l.description.trim(),
          quantity: Math.max(1, Math.floor(l.quantity)),
          unitPrice: Math.max(0, Number(l.unitPrice))
        })),
        discount: discountValue,
        tax: taxValue,
        amountPaid: Math.min(total, Math.max(0, amountPaid)),
        total,
        balance,
        paymentStatus: amountPaid >= total ? "PAID" : amountPaid > 0 ? "PARTIAL" : "UNPAID",
        payments: amountPaid > 0
          ? [{ id: crypto.randomUUID(), amount: Math.min(total, Math.max(0, amountPaid)), method: paymentMethod, paidAt: nowIso }]
          : [],
        dueDate: dueDate || undefined,
        paymentMethod,
        syncStatus: "PENDING_SYNC",
        idempotencyKey,
        category
      });

      const isWalkIn = normalizedName.toLowerCase() === "walk-in" || normalizedName.toLowerCase() === "walk-in customer";
      let nextCustomers = data.customers;
      if (normalizedName && !isWalkIn) {
        const existing = data.customers.find(
          c => c.name.trim().toLowerCase() === normalizedName.toLowerCase() &&
               normalizeCustomerPhone(c.phone || "") === normalizedPhone
        );
        if (!existing) {
          nextCustomers = [
            {
              id: crypto.randomUUID(),
              name: normalizedName,
              phone: normalizedPhone,
              address: customerAddress.trim() || undefined,
              lastPurchase: nowIso,
              outstandingDebt: balance,
              receiptCount: 1
            },
            ...data.customers
          ];
        }
      }

      const nextData: AppData = {
        ...data,
        receipts: [...data.receipts, mapped],
        customers: nextCustomers
      };
      (writeData as any)(nextData, userId, true);
      setData(nextData);

      enqueueReceipt({
        idempotencyKey,
        localReceiptId: localId,
        payload: {
          customerName: normalizedName || undefined,
          customerPhone: normalizedPhone || undefined,
          customerAddress: customerAddress.trim() || undefined,
          category: category || "Products",
          currency: receiptCurrency,
          items: cleanLines.map(l => ({
            description: l.description.trim(),
            quantity: Math.max(1, Math.floor(l.quantity)),
            unitPrice: Math.max(0, Number(l.unitPrice))
          })),
          discount: discountValue,
          discountType: "FLAT",
          amountPaid: Math.min(total, Math.max(0, amountPaid)),
          paymentMethod: toBackendMethod(paymentMethod),
          balanceDueDate: dueDate ? new Date(dueDate + "T00:00:00").toISOString() : undefined
        },
        queuedAt: nowIso,
        attempts: 0
      });

      setPendingCount(getPendingQueueCount());
      setSaved(mapped);
      setShowPreview(false);
      setError("");
      return true;
    };

    const mergePending = (remote: AppData): AppData => {
      const local = readData(userId);
      const pending = local.receipts.filter(r => r.syncStatus === "PENDING_SYNC");
      if (pending.length === 0) return remote;
      const ids = new Set(remote.receipts.map(r => r.id));
      return { ...remote, receipts: [...remote.receipts, ...pending.filter(p => !ids.has(p.id))] };
    };

    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return createLocalPending();
      }

      const res = await api.createReceipt(payload);
      const r = res.receipt;

      const mapped: ReceiptRecord = normaliseReceipt({
        id: r.id,
        number: r.receiptNumber,
        date: r.createdAt,
        businessName: data.settings.businessName,
        businessPhone: data.settings.businessPhone,
        customerName: r.customer?.name || normalizedName || "Walk-in customer",
        customerPhone: r.customer?.phone || normalizedPhone || "",
        customerId: r.customerId || undefined,
        customerAddress: r.customer?.address || customerAddress.trim() || undefined,
        currency: r.currency || receiptCurrency,
        currencySymbol: SYMBOL_MAP[r.currency || receiptCurrency] || symbol,
        lines: (r.items || []).map((i: any, idx: number) => ({
          id: i.id || `line-${idx}`,
          description: i.description,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice)
        })),
        discount: Number(r.discount || 0),
        tax: Number(r.tax || 0),
        amountPaid: Number(r.amountPaid || 0),
        total: Number(r.total || 0),
        balance: Number(r.balance || 0),
        paymentStatus: r.status,
        payments: (r.transactions || []).map((tx: any, idx: number) => ({
          id: tx.id || `pay-${idx}`,
          amount: Number(tx.amount),
          method: mapBackendMethod(tx.method),
          paidAt: tx.createdAt
        })),
        dueDate: r.balanceDueDate || undefined,
        paymentMethod,
        syncStatus: "SYNCED",
        idempotencyKey,
        category
      });

      const refreshed = await loadBackendData().catch(() => null);
      if (refreshed) {
        const merged = mergePending(refreshed);
        writeData(merged, userId, true);
        setData(merged);
      } else {
        const next = {
          ...data,
          receipts: [...data.receipts.filter(x => x.id !== mapped.id), mapped],
          customers: mapped.customerId && !data.customers.some(c => c.id === mapped.customerId)
            ? [{ id: mapped.customerId, name: mapped.customerName, phone: mapped.customerPhone, address: mapped.customerAddress }, ...data.customers]
            : data.customers
        };
        writeData(next, userId, true);
        setData(next);
      }

      setSaved(mapped);
      setShowPreview(false);
      setError("");
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      const isNetwork = /failed to fetch|network|reach database|timed out|timeout|offline/i.test(msg);
      if (isNetwork) {
        return createLocalPending();
      }
      setError(msg || "Unable to save receipt.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    if (isReadOnly) {
      setShareNotice("Read-Only mode: sharing is disabled until subscription is renewed.");
      return;
    }
    const r = saved;
    if (!r || shareBusy) return;
    setShareBusy(true);
    setShareNotice("");
    try {
      setShareNotice(await shareReceiptImage(normaliseReceipt(r), r.currencySymbol || symbol, (data.settings as any).logoUrl || undefined));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setShareNotice("Sharing cancelled. Your saved receipt is unchanged.");
      } else {
        setShareNotice(
          error instanceof Error
            ? error.message
            : "Unable to share the receipt on this device. You can still print it."
        );
      }
    } finally {
      setShareBusy(false);
    }
  }

  function resetForNewReceipt() {
    if (isReadOnly) return;
    setDraftKey(newKey());
    setSaved(null);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
    const newLineId = crypto.randomUUID();
    setLines([{ id: newLineId, description: "", quantity: 1, unitPrice: 0 }]);
    setLineDrafts({ [newLineId]: { quantity: "1", unitPrice: "" } });
    setDiscount("");
    setAmountPaid(0);
    setPaymentMethod("Cash");
    setReceiptCurrency(data.settings.currency || "NGN");
    setDueDate("");
    setError("");
    setShowPreview(false);
  }

  return (
    <LanguageText lang={language}>
      <main className="shell receipt-shell">
        <header className="topbar">
          <Link href="/" className="brand">
            <img
              className="brand-logo"
              src="/linkoconcept-master-logo.webp"
              alt="LINKOCONCEPT master logo"
              onError={e => { e.currentTarget.style.display = "none"; }}
            />
            <span><b>LINKO</b><small>RECEIPT</small></span>
          </Link>
          <div className="top-actions">
            <button
              className="language-toggle"
              onClick={toggleLanguage}
              aria-label="Switch interface language"
            >
              {language === "en" ? "English" : "Pidgin"} · Switch language
            </button>
            <Link href="/" className="back-link">
              <ArrowLeft size={17} /> {t("Homepage", "Home")}
            </Link>
          </div>
        </header>

        <section className="receipt-page">
          {isReadOnly && (
            <div
              className="notice"
              role="status"
              style={{
                borderLeft: "4px solid #c5a059",
                background: "#fef2f2",
                marginBottom: 12,
                fontWeight: 600
              }}
            >
              <span>
                Account is in Read-Only mode. Renew subscription to create, edit, print or share receipts.
              </span>
            </div>
          )}

          {pendingCount > 0 && !saved && (
            <div
              className="notice"
              role="status"
              style={{ borderLeft: "4px solid #c5a059", background: "#fffbeb", marginBottom: 12 }}
            >
              <span>{pendingCount} receipt(s) saved offline and waiting to sync.</span>
            </div>
          )}

          <div className="section-heading">
            <div>
              <p className="eyebrow">NEW TRANSACTION</p>
              <h1>Create receipt</h1>
            </div>
            <span className="step-tag">RECEIPT</span>
          </div>

          {saved ? (
            <div className="saved-state">
              {saved.syncStatus === "PENDING_SYNC" ? (
                <>
                  <CheckCircle2 size={34} />
                  <h2>Receipt saved offline</h2>
                  <p>Will sync automatically when online. Reference: <b>{saved.number}</b></p>
                </>
              ) : (
                <>
                  <CheckCircle2 size={34} />
                  <h2>Receipt saved successfully</h2>
                  <p>Your receipt number is <b>{saved.number}</b>.</p>
                </>
              )}

              <div className="receipt-paper">
                {saved.syncStatus === "PENDING_SYNC" && (
                  <div style={{ margin: "0 0 10px", padding: "6px 10px", borderRadius: 8, background: "#fef3c7", color: "#92400e", fontSize: 12, fontWeight: 700 }}>
                    PENDING SYNC — official receipt number will be assigned when online
                  </div>
                )}

                <div className="receipt-business">
  {(data.settings as any).logoUrl ? (
    <img
      className="receipt-brand-logo"
      src={(data.settings as any).logoUrl}
      alt={saved.businessName}
      onError={e => { e.currentTarget.style.display = "none"; }}
    />
  ) : (
    <div
      style={{
        width: 64, height: 64, borderRadius: "50%",
        margin: "0 auto 8px",
        background: "#14233d", color: "#f5e6c8",
        display: "grid", placeItems: "center",
        fontSize: 28, fontWeight: 800,
        border: "2px solid #c5a059"
      }}
    >
      {(saved.businessName || "B").trim().charAt(0).toUpperCase()}
    </div>
  )}
  <h2>{saved.businessName}</h2>
  <p>{saved.businessPhone}</p>
  <span>OFFICIAL RECEIPT</span>
</div>
                <div className="receipt-meta">
                  <span>Receipt no. <b>{saved.number}</b></span>
                  <span>{formatDateTime(saved.date)}</span>
                </div>
                <div className="receipt-customer">
                  <b>Customer</b>
                  <span>{saved.customerName || "Walk-in customer"}</span>
                  {saved.customerPhone && <span>{saved.customerPhone}</span>}
                  {saved.customerAddress && <span>{saved.customerAddress}</span>}
                </div>
                <table className="receipt-table">
                  <thead>
                    <tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr>
                  </thead>
                  <tbody>
                    {(saved.lines || []).map((l, idx) => (
                      <tr key={`saved-line-${l.id || idx}-${idx}`}>
                        <td>{l.description}</td>
                        <td>{l.quantity}</td>
                        <td>{money(l.unitPrice, symbol)}</td>
                        <td>{money(l.quantity * l.unitPrice, symbol)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="receipt-totals">
                  <div><span>Subtotal</span><b>{money(saved.total - (Number((saved as any).tax || 0)) + saved.discount, symbol)}</b></div>
                  <div><span>Discount</span><b>{money(saved.discount, symbol)}</b></div>
                  {Number((saved as any).tax || 0) > 0 && (
                    <div><span>VAT</span><b>{money(Number((saved as any).tax), symbol)}</b></div>
                  )}
                  <div className="grand-total"><span>Total</span><b>{money(saved.total, symbol)}</b></div>
                  <div>
                    <span>
                      {saved.amountPaid > 0
                        ? `Amount paid${saved.payments?.[0]?.method ? ` via ${saved.payments[0].method}` : ""}`
                        : `Payment method: ${saved.paymentMethod || "Unpaid"}`}
                    </span>
                    <b>{money(saved.amountPaid, symbol)}</b>
                  </div>
                  <div><span>Balance due</span><b>{money(Math.max(0, saved.total - saved.amountPaid), symbol)}</b></div>
                  <div>
                    <span>Payment status</span>
                    <b className={`payment-stamp ${(saved.paymentStatus || "UNPAID").toLowerCase()}`}>
                      {saved.paymentStatus || (saved.amountPaid >= saved.total ? "PAID" : saved.amountPaid > 0 ? "PARTIAL" : "UNPAID")}
                    </b>
                  </div>
                  {saved.dueDate && (
                    <div><span>Balance due date</span><b>{formatDate(saved.dueDate)}</b></div>
                  )}
                </div>

                {Boolean((data.settings as any).showBankDetails) && (
                  <div style={{ borderTop: "1px dashed #c5a059", marginTop: 12, paddingTop: 10, fontSize: 12 }}>
                    <b>Payment details</b>
                    {(data.settings as any).bankName && <div>Bank: {(data.settings as any).bankName}</div>}
                    {(data.settings as any).accountNumber && <div>Account: {(data.settings as any).accountNumber}</div>}
                    {(data.settings as any).accountName && <div>Name: {(data.settings as any).accountName}</div>}
                  </div>
                )}

                {(data.settings as any).signatureText && (
                  <div style={{ borderTop: "1px dashed #c5a059", marginTop: 12, paddingTop: 10, fontSize: 12 }}>
                    <b>Signature</b>
                    <div>{(data.settings as any).signatureText}</div>
                  </div>
                )}

                <p className="receipt-thanks">
  {(data.settings as any).footerMessage || "Thank you for your patronage."}
</p>
<p style={{ marginTop: 8, fontSize: 10, color: "#9ca3af", textAlign: "center", letterSpacing: 0.4 }}>
  Powered by LINKO — LINKOCONCEPT LTD
</p>
              </div>

              <div className="receipt-actions">
                {!isReadOnly && (
                  <>
                    <button className="primary-btn" onClick={() => window.print()}>
                      <Printer size={17} /> Print receipt
                    </button>
                    <button className="whatsapp-btn" onClick={share} disabled={shareBusy}>
                      <MessageCircle size={17} /> {shareBusy ? "Preparing receipt…" : "Share receipt on WhatsApp"}
                    </button>
                  </>
                )}
                {shareNotice && (
                  <p className="share-notice" role="status" aria-live="polite">{shareNotice}</p>
                )}
                {!isReadOnly && (
                  <button className="secondary-btn" onClick={resetForNewReceipt}>
                    <Plus size={17} /> New receipt
                  </button>
                )}
              </div>
              <Link href="/" className="back-home">← Back to homepage</Link>
            </div>
          ) : (
            <>
              <fieldset
                disabled={isReadOnly}
                style={{ border: "none", padding: 0, margin: 0, opacity: isReadOnly ? 0.85 : 1 }}
              >
                <div
                  className="receipt-intro-card"
                  style={{ background: "#14233d", color: "#f5e6c8", borderRadius: 16, padding: "20px", marginBottom: 16 }}
                >
                  <div style={{ display: "inline-flex", padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.08)", marginBottom: 10 }}>
                    <ReceiptText size={22} />
                  </div>
                  <h2 style={{ margin: "0 0 8px" }}>Clear records. Better business.</h2>
                  <p style={{ margin: "0 0 14px", opacity: 0.9, fontSize: 14 }}>
                    Check the item descriptions, quantities and amounts before saving. A saved receipt is added to your Receipt Book.
                  </p>
                  <label style={{ display: "block", fontSize: 12, marginBottom: 6 }}>
                    Receipt currency
                    <select
                      value={receiptCurrency}
                      onChange={e => setReceiptCurrency(e.target.value)}
                      disabled={isReadOnly}
                      style={{ display: "block", marginTop: 6, padding: "8px 10px", borderRadius: 8, border: "1px solid #c5a059", background: "#0e1a2f", color: "#f5e6c8", width: "100%" }}
                    >
                      {CURRENCIES.map((c, idx) => (
                        <option key={`curr-${c[0]}-${idx}`} value={c[0]}>
                          {c[2]} — {c[0]} ({c[1]})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="section-heading compact">
                  <div><p className="eyebrow">BUSINESS DETAILS</p><h2>{data.settings.businessName}</h2></div>
                  <span className="step-tag">{data.settings.currency}</span>
                </div>
                <p className="muted" style={{ marginTop: -6 }}>
                  {data.settings.businessPhone || "Add phone in Settings"}
                </p>

                <div className="form-grid" style={{ marginTop: 16 }}>
                  <div ref={customerBoxRef} style={{ position: "relative" }}>
                    <label>
                      Customer name
                      <input
                        value={customerName}
                        maxLength={60}
                        autoComplete="off"
                        disabled={isReadOnly}
                        onFocus={() => setShowCustomerDropdown(true)}
                        onChange={e => {
                          setCustomerName(cleanCustomerName(e.target.value));
                          setShowCustomerDropdown(true);
                        }}
                        placeholder="Enter customer name or Walk-in"
                      />
                    </label>

                    {showCustomerDropdown && !isReadOnly && (
                      <div
                        style={{
                          position: "absolute", top: "100%", left: 0, right: 0, zIndex: 40,
                          background: "#0b1f3a", color: "#f5e6c8", border: "1px solid #c5a059",
                          borderRadius: 12, marginTop: 6, maxHeight: 280, overflowY: "auto",
                          boxShadow: "0 10px 25px rgba(0,0,0,0.25)"
                        }}
                      >
                        <button
                          type="button"
                          onClick={selectWalkIn}
                          style={{
                            width: "100%", textAlign: "left", padding: "10px 12px",
                            background: "rgba(197,160,89,0.18)", color: "#f5e6c8", border: "none",
                            borderBottom: "1px solid rgba(197,160,89,0.35)", cursor: "pointer", fontWeight: 600
                          }}
                        >
                          Walk-in — Skip (No saved customer)
                        </button>

                        {filteredCustomers.length === 0 && (
                          <div style={{ padding: "12px", fontSize: 13, opacity: 0.8 }}>
                            No saved customer found. Keep typing to save as new customer.
                          </div>
                        )}

                        {filteredCustomers.map((c, idx) => (
                          <button
                            key={`cust-row-${c.id || idx}-${idx}`}
                            type="button"
                            onClick={() => selectCustomer(c)}
                            style={{
                              width: "100%", textAlign: "left", padding: "10px 12px",
                              background: "transparent", color: "#f5e6c8", border: "none",
                              borderBottom: "1px solid rgba(255,255,255,0.08)", cursor: "pointer"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                              <b>{c.name}</b>
                              <span>{c.phone || "No phone"}</span>
                            </div>
                            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
                              {c.address ? c.address : "No address saved (optional)"}
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 4 }}>
                              <span>
                                Last purchase: {c.lastPurchase ? new Date(c.lastPurchase).toLocaleDateString("en-GB") : "None"}
                              </span>
                              <span style={{ color: Number(c.outstandingDebt || 0) > 0 ? "#f87171" : "#86efac", fontWeight: 700 }}>
                                {Number(c.outstandingDebt || 0) > 0
                                  ? `Owes ${money(Number(c.outstandingDebt), symbol)}`
                                  : "No debt"}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <label>
                    Customer phone
                    <input
                      value={customerPhone}
                      maxLength={20}
                      inputMode="tel"
                      disabled={isReadOnly}
                      onChange={e => setCustomerPhone(cleanCustomerPhone(e.target.value))}
                      placeholder="080… or +234… / +44…"
                    />
                  </label>
                  <label>
                    Customer address (Optional)
                    <input
                      value={customerAddress}
                      maxLength={180}
                      disabled={isReadOnly}
                      onChange={e => setCustomerAddress(e.target.value)}
                      placeholder="Street, area or city (optional)"
                    />
                  </label>
                </div>

                {matchedCustomer && (
                  <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 12, border: "1px solid #c5a059", background: "#14233d", color: "#f5e6c8", fontSize: 13 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <b>{matchedCustomer.name}</b>
                      <span>{matchedCustomer.phone || "No phone"}</span>
                    </div>
                    <div style={{ marginTop: 6, opacity: 0.9 }}>
                      Address: {matchedCustomer.address || "No address saved (optional)"}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                      <span>
                        Last purchase: {matchedCustomer.lastPurchase ? new Date(matchedCustomer.lastPurchase).toLocaleDateString("en-GB") : "None"}
                      </span>
                      <b style={{ color: Number(matchedCustomer.outstandingDebt || 0) > 0 ? "#f87171" : "#86efac" }}>
                        {Number(matchedCustomer.outstandingDebt || 0) > 0
                          ? `Owes ${money(Number(matchedCustomer.outstandingDebt), symbol)}`
                          : "No debt"}
                      </b>
                    </div>
                  </div>
                )}

                <div className="section-heading compact" style={{ marginTop: 20 }}>
                  <div><p className="eyebrow">ITEMS OR SERVICES</p><h2>{lines.length} line(s)</h2></div>
                </div>

                {lines.map((line, idx) => (
                  <div
                    key={`line-card-${line.id || idx}-${idx}`}
                    className="line-card"
                    style={{ border: "1px solid #e5e0d5", borderRadius: 12, padding: 12, marginBottom: 10, background: "#fff" }}
                  >
                    <div className="form-grid">
                      <label>
                        Description
                        <input
                          list="receipt-item-suggestions"
                          value={line.description}
                          disabled={isReadOnly}
                          onChange={e => updateLine(line.id, "description", e.target.value)}
                          placeholder="What was sold?"
                        />
                      </label>
                      <label>
                        Quantity
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={isReadOnly}
                          value={lineDrafts[line.id]?.quantity ?? String(line.quantity)}
                          onChange={e => {
                            const q = cleanNumericInput(e.target.value, false);
                            setLineDrafts(old => ({ ...old, [line.id]: { ...old[line.id], quantity: q, unitPrice: old[line.id]?.unitPrice ?? String(line.unitPrice) } }));
                            updateLine(line.id, "quantity", Number(q) || 1);
                          }}
                          placeholder="1"
                        />
                      </label>
                      <label>
                        Unit price
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={isReadOnly}
                          value={lineDrafts[line.id]?.unitPrice ?? (line.unitPrice ? String(line.unitPrice) : "")}
                          onChange={e => {
                            const u = cleanNumericInput(e.target.value, true);
                            setLineDrafts(old => ({ ...old, [line.id]: { ...old[line.id], quantity: old[line.id]?.quantity ?? String(line.quantity), unitPrice: u } }));
                            updateLine(line.id, "unitPrice", Number(u) || 0);
                          }}
                          placeholder="0.00"
                        />
                      </label>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                      <span className="line-total" style={{ background: "#fbf7ee", color: "#8a6a1f", padding: "4px 10px", borderRadius: 8, fontWeight: 600 }}>
                        Line total: {money(line.quantity * line.unitPrice, symbol)}
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeLine(line.id)}
                        disabled={isReadOnly || lines.length <= 1}
                        title="Remove line"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                <datalist id="receipt-item-suggestions">
                  {savedItems.map((item, idx) => (
                    <option key={`saved-item-${idx}-${item}`} value={item} />
                  ))}
                </datalist>

                <button
                  type="button"
                  className="secondary-btn wide"
                  onClick={addLine}
                  disabled={isReadOnly}
                  style={{ marginBottom: 16 }}
                >
                  <Plus size={16} /> Add another line
                </button>

                <section
                  className="payment-summary"
                  style={{ border: "1px solid #e5e0d5", borderRadius: 14, padding: 16, background: "#fff" }}
                >
                  <h3 style={{ marginTop: 0 }}>Payment summary</h3>
                  <div className="form-grid">
                    <label>
                      Discount
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={isReadOnly}
                        value={discount}
                        onChange={e => setDiscount(cleanNumericInput(e.target.value, true))}
                        placeholder="0"
                      />
                    </label>
                    <label>
                      Amount paid
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={isReadOnly}
                        value={amountPaid ? String(amountPaid) : ""}
                        onChange={e => setAmountPaid(Math.max(0, Number(cleanNumericInput(e.target.value, true)) || 0))}
                        placeholder="0.00"
                      />
                    </label>
                    <label>
                      Payment method
                      <select
                        value={paymentMethod}
                        disabled={isReadOnly}
                        onChange={e => setPaymentMethod(e.target.value as any)}
                      >
                        <option>Cash</option>
                        <option>Bank Transfer</option>
                        <option>Card</option>
                        <option>POS</option>
                        <option>Pay Later (Credit)</option>
                      </select>
                    </label>
                    <label>
                      Balance due date (Optional)
                      <input type="date" disabled={isReadOnly} value={dueDate} onChange={e => setDueDate(e.target.value)} />
                    </label>
                  </div>

                  <div className="receipt-totals" style={{ marginTop: 14 }}>
                    <div><span>Subtotal</span><b>{money(subtotal, symbol)}</b></div>
                    <div><span>Discount</span><b>{money(discountValue, symbol)}</b></div>
                    {vatPct > 0 && (
                      <div><span>VAT ({vatPct}%)</span><b>{money(taxValue, symbol)}</b></div>
                    )}
                    <div className="grand-total" style={{ color: "#8a6a1f", fontSize: 18, fontWeight: 700 }}>
                      <span>Total due</span>
                      <b>{money(total, symbol)}</b>
                    </div>
                    <div><span>Balance</span><b>{money(balance, symbol)}</b></div>
                  </div>
                </section>

                {error && (
                  <p className="auth-error" role="alert" style={{ marginTop: 12 }}>{error}</p>
                )}

                <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
                  <button
                    className="primary-btn wide"
                    type="button"
                    onClick={previewDraft}
                    disabled={isReadOnly}
                    style={{ background: "#0f7a4d", color: "#fff", opacity: isReadOnly ? 0.6 : 1 }}
                  >
                    <Save size={17} /> Preview receipt
                  </button>
                  <button
                    className="secondary-btn wide"
                    type="button"
                    onClick={runTestPrint}
                    disabled={isReadOnly}
                  >
                    <Printer size={17} /> {testPrint ? "Printing…" : "Test Print"}
                  </button>
                  <Link href="/" className="back-home">← Return to homepage</Link>
                </div>
              </fieldset>
            </>
          )}
        </section>

        {showPreview && !saved && (
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={e => { if (e.target === e.currentTarget) setShowPreview(false); }}
          >
            <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="preview-modal-title">
              <button className="modal-close" onClick={() => setShowPreview(false)} aria-label="Close"><X /></button>
              <p className="eyebrow">RECEIPT PREVIEW</p>
              <h2 id="preview-modal-title">{data.settings.businessName}</h2>
              <p>{formatDateTime(new Date().toISOString())}</p>

              <div style={{ margin: "12px 0" }}>
                <b>Customer:</b> {customerName || "Walk-in customer"}{" "}
                {customerPhone ? `· ${customerPhone}` : ""}
                {customerAddress ? ` · ${customerAddress}` : ""}
              </div>

              {lines.filter(l => l.description.trim()).map((l, idx) => (
                <div
                  key={`preview-line-${l.id || idx}-${idx}`}
                  style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}
                >
                  <span>{l.description} × {l.quantity}</span>
                  <b>{money(l.quantity * l.unitPrice, symbol)}</b>
                </div>
              ))}

              <div className="receipt-totals" style={{ marginTop: 10 }}>
                <div><span>Subtotal</span><b>{money(subtotal, symbol)}</b></div>
                <div><span>Discount</span><b>{money(discountValue, symbol)}</b></div>
                {vatPct > 0 && (
                  <div><span>VAT ({vatPct}%)</span><b>{money(taxValue, symbol)}</b></div>
                )}
                <div className="grand-total"><span>Total</span><b>{money(total, symbol)}</b></div>
                <div>
                  <span>Amount paid {amountPaid > 0 ? `via ${paymentMethod}` : `(${paymentMethod})`}</span>
                  <b>{money(amountPaid, symbol)}</b>
                </div>
                <div><span>Balance</span><b>{money(balance, symbol)}</b></div>
              </div>

              {error && <p className="auth-error" role="alert">{error}</p>}

              <div className="modal-actions" style={{ marginTop: 16 }}>
                <button className="secondary-btn" onClick={() => setShowPreview(false)}>Back</button>
                <button className="primary-btn" onClick={() => void save()} disabled={saving || isReadOnly}>
                  <Save size={16} /> {saving ? "Saving…" : (typeof navigator !== "undefined" && !navigator.onLine ? "Save offline receipt" : "Save final receipt")}
                </button>
              </div>
            </section>
          </div>
        )}

        <footer className="footer">
          <p><b>LINKO - RECEIPT</b> · Made in Nigeria but Trusted Globally</p>
          <small>© {new Date().getFullYear()} LINKOCONCEPT LTD. All rights reserved.</small>
        </footer>
      </main>
    </LanguageText>
  );
}