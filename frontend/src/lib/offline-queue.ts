import { api } from "./api";
import { readData, writeData, normaliseReceipt } from "./store";
import type { AppData, OfflineQueueItem, ReceiptRecord } from "./types";

const QUEUE_KEY = "linko-offline-receipt-queue-v1";
let syncInProgress = false;

function readQueue(): OfflineQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
  } catch { return []; }
}

function writeQueue(items: OfflineQueueItem[]) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items)); } catch {}
}

export function getPendingQueueCount(): number { return readQueue().length; }
export function getPendingQueue(): OfflineQueueItem[] { return readQueue(); }

export function enqueueReceipt(item: OfflineQueueItem) {
  const queue = readQueue();
  if (!queue.some((q) => q.idempotencyKey === item.idempotencyKey)) {
    queue.push(item);
    writeQueue(queue);
  }
}

function mapBackendMethod(m: string) {
  switch (m) {
    case "CASH": return "Cash" as const;
    case "BANK_TRANSFER": return "Bank Transfer" as const;
    case "CARD": return "Card" as const;
    case "POS": return "POS" as const;
    case "PAY_LATER": return "Pay Later (Credit)" as const;
    default: return "Cash" as const;
  }
}

export async function syncPendingReceipts(
  userId: string,
  onSynced?: (info: { localReceiptId: string; officialNumber: string }) => void
): Promise<{ synced: number; failed: number }> {
  if (syncInProgress) return { synced: 0, failed: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) return { synced: 0, failed: 0 };
  const initialQueue = readQueue();
  if (initialQueue.length === 0) return { synced: 0, failed: 0 };

  syncInProgress = true;
  let synced = 0, failed = 0;
  const remaining: OfflineQueueItem[] = [];

  try {
    for (const item of initialQueue) {
      try {
        const res = await api.createReceipt({ ...item.payload, idempotencyKey: item.idempotencyKey });
        const r = res.receipt;
        const data: AppData = readData(userId);
        const updatedReceipts: ReceiptRecord[] = data.receipts.map((rec) => {
          if (rec.id !== item.localReceiptId) return rec;
          return normaliseReceipt({
            ...rec,
            id: r.id,
            number: r.receiptNumber,
            date: r.createdAt,
            customerId: r.customerId || rec.customerId,
            customerName: r.customer?.name || rec.customerName,
            customerPhone: r.customer?.phone || rec.customerPhone,
            customerAddress: r.customer?.address || rec.customerAddress,
            currency: r.currency || rec.currency,
            lines: (r.items || []).map((i: any, idx: number) => ({
              id: i.id || `line-${idx}`,
              description: i.description,
              quantity: Number(i.quantity),
              unitPrice: Number(i.unitPrice),
            })),
            discount: Number(r.discount || 0),
            amountPaid: Number(r.amountPaid || 0),
            total: Number(r.total || 0),
            balance: Number(r.balance || 0),
            paymentStatus: r.status,
            payments: (r.transactions || []).map((tx: any, idx: number) => ({
              id: tx.id || `pay-${idx}`,
              amount: Number(tx.amount),
              method: mapBackendMethod(tx.method),
              paidAt: tx.createdAt,
            })),
            dueDate: r.balanceDueDate || rec.dueDate,
            syncStatus: "SYNCED",
            idempotencyKey: item.idempotencyKey,
          });
        });
        writeData({ ...data, receipts: updatedReceipts }, userId, true);
        synced++;
        if (onSynced) onSynced({ localReceiptId: item.localReceiptId, officialNumber: r.receiptNumber });
      } catch {
        failed++;
        remaining.push({ ...item, attempts: item.attempts + 1 });
      }
    }
    writeQueue(remaining);
    return { synced, failed };
  } finally { syncInProgress = false; }
}
