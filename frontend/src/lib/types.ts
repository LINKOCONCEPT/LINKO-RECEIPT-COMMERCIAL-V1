export type PaymentMethod =
  | "Cash"
  | "Bank Transfer"
  | "Card"
  | "POS"
  | "Pay Later (Credit)";

export type LegacyPaymentMethod = PaymentMethod | "Bank transfer" | "Other";

export type PaymentRecord = {
  id: string;
  amount: number;
  method: LegacyPaymentMethod;
  paidAt: string;
  note?: string;
};

export type ReceiptLine = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  address?: string;
  lastPurchase?: string | null;
  outstandingDebt?: number;
  receiptCount?: number;
};

export type ReceiptRecord = {
  id: string;
  number: string;
  date: string;
  businessName: string;
  businessPhone: string;
  customerName: string;
  customerPhone: string;
  customerId?: string;
  customerAddress?: string;
  currency: string;
  currencySymbol?: string;
  lines: ReceiptLine[];
  discount: number;
  amountPaid: number;
  total: number;
  balance?: number;
  paymentStatus?: "PAID" | "PARTIAL" | "UNPAID";
  payments?: PaymentRecord[];
  dueDate?: string;
  paymentMethod?: LegacyPaymentMethod;
  tax?: number;
  syncStatus?: "PENDING_SYNC" | "SYNCED";
  idempotencyKey?: string;
  category?: string;
};

export type AppSettings = {
  businessName: string;
  businessPhone: string;
  email?: string;
  address?: string;
  cacNumber?: string;
  businessCategory?: string;
  currency: string;
  currencySymbol: string;
  dateFormat?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  showBankDetails?: boolean;
  vatPercentage?: number;
  paperSize?: string;
  footerMessage?: string;
  signatureText?: string;
  logoUrl?: string;
};

export type AppData = {
  settings: AppSettings;
  customers: Customer[];
  receipts: ReceiptRecord[];
};

export type PendingReceiptPayload = {
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  category: string;
  currency: string;
  items: { description: string; quantity: number; unitPrice: number }[];
  discount: number;
  discountType: "FLAT";
  amountPaid: number;
  paymentMethod: string;
  balanceDueDate?: string;
};

export type OfflineQueueItem = {
  idempotencyKey: string;
  localReceiptId: string;
  payload: PendingReceiptPayload;
  queuedAt: string;
  attempts: number;
};