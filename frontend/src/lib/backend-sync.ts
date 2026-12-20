import { api, getToken } from '@/lib/api';
import type { AppData, Customer, ReceiptRecord, PaymentMethod, AppSettings } from '@/lib/types';
import { DEFAULT_DATA, normaliseReceipt } from '@/lib/store';

const SYMBOLS: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: '₵', ZAR: 'R',
  KES: 'KSh', CAD: 'C$', AUD: 'A$', AED: 'د.إ', INR: '₹',
  JPY: '¥', CNY: '¥', SAR: '﷼', XOF: 'CFA', XAF: 'FCFA'
};

function mapBackendMethod(m: string): PaymentMethod {
  switch (m) {
    case 'CASH': return 'Cash';
    case 'BANK_TRANSFER': return 'Bank Transfer';
    case 'CARD': return 'Card';
    case 'POS': return 'POS';
    case 'PAY_LATER': return 'Pay Later (Credit)';
    default: return 'Cash';
  }
}

export function normalizePhoneDisplay(phone?: string | null): string {
  if (!phone) return '';
  let p = String(phone).trim().replace(/[^0-9+]/g, '');
  if (p.startsWith('+234')) p = '0' + p.slice(4);
  else if (p.startsWith('234') && p.length === 13) p = '0' + p.slice(3);
  return p;
}

export async function loadBackendData(): Promise<AppData | null> {
  const token = getToken();
  if (!token) return null;

  try {
    const [settingsRes, customersRes, receiptsRes] = await Promise.all([
      api.getSettings(),
      api.searchCustomers(''),
      api.listReceipts('')
    ]);

    const b = settingsRes.settings;
    const symbol = SYMBOLS[b.defaultCurrency || 'NGN'] || '₦';

    const settings: AppSettings = {
      businessName: b.name || 'Your Business Name',
      businessPhone: b.phone || '',
      email: b.email || '',
      address: b.address || '',
      cacNumber: b.cacNumber || '',
      businessCategory: b.businessCategory || '',
      currency: b.defaultCurrency || 'NGN',
      currencySymbol: symbol,
      dateFormat: b.dateFormat || 'DD/MM/YYYY',
      bankName: b.bankName || '',
      accountNumber: b.accountNumber || '',
      accountName: b.accountName || '',
      showBankDetails: Boolean(b.showBankDetails),
      vatPercentage: Number(b.vatPercentage || 0),
      paperSize: b.paperSize || '80mm',
      footerMessage: b.footerMessage || '',
      signatureText: b.signatureText || '',
      logoUrl: b.logoUrl || ''
    };

    const customers: Customer[] = (customersRes.customers || []).map((c: any, idx: number) => ({
      id: c.id || `cust-${idx}`,
      name: c.name || 'Unnamed customer',
      phone: normalizePhoneDisplay(c.phone),
      address: c.address || undefined,
      lastPurchase: c.lastPurchase || null,
      outstandingDebt: Number(c.outstandingDebt || 0),
      receiptCount: Number(c.receiptCount || 0)
    }));

    const receipts: ReceiptRecord[] = (receiptsRes.receipts || []).map((r: any) => {
      const rec: ReceiptRecord = {
        id: r.id,
        number: r.receiptNumber,
        date: r.createdAt,
        businessName: settings.businessName,
        businessPhone: settings.businessPhone,
        customerName: r.customer?.name || 'Walk-in customer',
        customerPhone: normalizePhoneDisplay(r.customer?.phone || ''),
        customerId: r.customerId || undefined,
        customerAddress: r.customer?.address || undefined,
        currency: r.currency || settings.currency,
        currencySymbol: SYMBOLS[r.currency] || symbol,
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
        payments: (r.transactions || []).map((t: any, idx: number) => ({
          id: t.id || `pay-${idx}`,
          amount: Number(t.amount),
          method: mapBackendMethod(t.method),
          paidAt: t.createdAt
        })),
        dueDate: r.balanceDueDate || undefined,
        paymentMethod: r.transactions?.[0] ? mapBackendMethod(r.transactions[0].method) : undefined
      };
      return normaliseReceipt(rec);
    });

    return { settings, customers, receipts };
  } catch (err: any) {
    if (err?.isAuthError) return null;
    console.error('Backend hydration failed:', err);
    return null;
  }
}