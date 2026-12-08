export type PaymentIntentRequest = { reference: string; amountMinor: string; currency: string; returnUrl: string };
export type ProviderPaymentResult = { providerReference: string; status: "pending" | "succeeded" | "failed"; amountMinor: string; currency: string };
/** Provider adapters must verify payment server-to-server and validate webhook signatures. */
export interface PaymentProviderAdapter {
  createIntent(input: PaymentIntentRequest): Promise<{ checkoutUrl: string; providerReference: string }>;
  verify(reference: string): Promise<ProviderPaymentResult>;
  verifyWebhookSignature(rawBody: Buffer, signature: string): Promise<boolean>;
}
