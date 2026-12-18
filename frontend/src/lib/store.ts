import type { AppData, ReceiptRecord, Customer } from "./types";
import { api, getToken } from "./api";

export const STORAGE_KEY = "linko-receipt-v1";

export const DEFAULT_DATA: AppData = {
  settings: {
    businessName: "Your Business Name",
    businessPhone: "",
    currency: "NGN",
    currencySymbol: "₦",
    dateFormat: "DD/MM/YYYY"
  },
  customers: [],
  receipts: []
};

export function normaliseReceipt(r: ReceiptRecord): ReceiptRecord {
  const safeId = r.id || `rec-${r.number || Date.now()}`;
  const total = Number(r.total) || 0;

  const rawPayments = r.payments?.length
    ? r.payments
    : (Number(r.amountPaid) > 0
        ? [{
            id: `legacy-${safeId}`,
            amount: Number(r.amountPaid),
            method: r.paymentMethod || "Cash" as const,
            paidAt: r.date
          }]
        : []);

  const payments = rawPayments.map((p, idx) => ({
    ...p,
    id: p.id || `pay-${safeId}-${idx}`
  }));

  const amountPaid = payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0);
  const balance = Math.max(0, total - amountPaid);

  const lines = (r.lines || []).map((line, idx) => ({
    ...line,
    id: line.id || `line-${safeId}-${idx}`
  }));

  return {
    ...r,
    id: safeId,
    lines,
    payments,
    amountPaid,
    balance,
    paymentStatus: balance <= 0 ? "PAID" : amountPaid <= 0 ? "UNPAID" : "PARTIAL"
  };
}

export function storageKey(userId?: string) {
  return userId ? `${STORAGE_KEY}:user:${userId}` : STORAGE_KEY;
}

export function readData(userId?: string): AppData {
  if (typeof window === "undefined") return DEFAULT_DATA;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as AppData;

    const customers: Customer[] = (parsed.customers || []).map((c, idx) => ({
      ...c,
      id: c.id || `cust-${idx}-${Date.now()}`
    }));

    return {
      ...DEFAULT_DATA,
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...parsed.settings },
      customers,
      receipts: (parsed.receipts || []).map(normaliseReceipt)
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export function toBackendMethod(m: string) {
  switch (m) {
    case "Cash": return "CASH";
    case "Bank Transfer": return "BANK_TRANSFER";
    case "Card": return "CARD";
    case "POS": return "POS";
    case "Pay Later (Credit)": return "PAY_LATER";
    default: return "CASH";
  }
}

async function syncDiff(prev: AppData, next: AppData) {
  if (!getToken()) return;

  if (JSON.stringify(prev.settings) !== JSON.stringify(next.settings)) {
    try {
      await api.updateSettings({
        name: next.settings.businessName,
        phone: next.settings.businessPhone,
        defaultCurrency: next.settings.currency,
        dateFormat: next.settings.dateFormat
      });
    } catch {}
  }

  const prevCustomerIds = new Set(prev.customers.map(c => c.id));
  for (const c of next.customers) {
    if (!prevCustomerIds.has(c.id)) {
      try {
        await api.createCustomer({ name: c.name, phone: c.phone, address: c.address });
      } catch {}
    }
  }

  for (const r of next.receipts) {
    const old = prev.receipts.find(x => x.id === r.id);
    const oldPayments = new Set((old?.payments || []).map(p => p.id));
    const newPayments = (r.payments || []).filter(
      p => !oldPayments.has(p.id) && !p.id.startsWith("legacy-") && !p.id.startsWith("pay-")
    );
    for (const p of newPayments) {
      try {
        await api.addPayment(r.id, {
          amount: Number(p.amount),
          method: toBackendMethod(p.method),
          notes: p.note
        });
      } catch {}
    }
  }
}

export function writeData(data: AppData, userId?: string, skipSync = false): boolean {
  if (typeof window === "undefined") return false;
  try {
    const prev = readData(userId);
    window.localStorage.setItem(storageKey(userId), JSON.stringify(data));
    if (!skipSync) void syncDiff(prev, data);
    return true;
  } catch {
    return false;
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function money(value: number, symbol: string) {
  return `${symbol}${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}