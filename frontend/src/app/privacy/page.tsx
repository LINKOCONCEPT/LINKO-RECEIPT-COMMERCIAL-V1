"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. Introduction",
    body: [
      "LINKOCONCEPT LTD respects the privacy of individuals and businesses using LINKO RECEIPT.",
      "This Privacy Policy explains the categories of information the platform may process, why that information is used and how users can contact us about privacy matters.",
    ],
  },
  {
    heading: "2. Information We May Collect",
    body: [
      "Account information: business name; account ownerâ€™s name; phone number and email address, where supplied; login and account information.",
      "Business and transaction information: customer names and contact details entered by the user; receipt details; items, quantities, prices and transaction totals; payment method and payment status; business settings and records created through the platform.",
      "Technical information: device and browser information; session and security information; technical logs needed to operate, protect and troubleshoot the service.",
      "Payment information: subscription payment information may be processed through Flutterwave. Payment-card or bank credentials are handled according to the payment providerâ€™s processes and are not represented as being stored directly by LINKO RECEIPT.",
    ],
  },
  {
    heading: "3. How We Use Information",
    body: [
      "Information may be used to: create and manage user accounts; provide receipt and business record services; maintain subscription status; verify subscription payments; provide customer support; protect accounts and platform security; detect misuse, fraud and unauthorised access; maintain, troubleshoot and improve the service; and meet applicable legal obligations.",
    ],
  },
  {
    heading: "4. Payment Processing",
    body: [
      "Flutterwave is the payment provider for LINKO RECEIPT V1 subscription payments.",
      "Subscription renewal is manual under V1. Automatic subscription debit is not enabled as the V1 renewal method.",
      "Payment verification is required before a subscription is activated or renewed.",
      "Users should review Flutterwaveâ€™s applicable privacy information when making payments through its services.",
    ],
  },
  {
    heading: "5. Hosting and Technology Providers",
    body: [
      "LINKO RECEIPT uses trusted technology and infrastructure providers to support website hosting, application services, data storage, communications, security and payment processing.",
      "Our website is hosted through Vercel. Subscription payments are processed through Flutterwave.",
      "Service providers are engaged only where necessary to operate, protect and improve LINKO RECEIPT. Their processing of information is subject to their applicable terms, privacy commitments and security practices.",
      "LINKOCONCEPT LTD remains committed to selecting dependable providers and protecting the information entrusted to our platform.",
    ],
  },
  {
    heading: "6. Data Access and Security",
    body: [
      "LINKOCONCEPT LTD aims to protect information through appropriate technical and organisational safeguards. These may include: account authentication and access controls; role-based permissions where available; security monitoring and technical logs; protection of payment verification processes; and measures intended to prevent unauthorised access, alteration or disclosure.",
      "No online system can be guaranteed to be completely secure. Users should protect their login credentials and report suspected account compromise promptly.",
    ],
  },
  {
    heading: "7. Data Sharing",
    body: [
      "Information may be shared with service providers where necessary to operate LINKO RECEIPT, process payments, provide support, maintain security or meet legal obligations.",
      "Information will not be represented as being shared with advertisers for advertising purposes.",
      "Where third-party services process information on behalf of LINKOCONCEPT LTD, their applicable terms and privacy practices may also apply.",
    ],
  },
  {
    heading: "8. Data Retention and Deletion",
    body: [
      "Information associated with an active account is retained while the account remains active and for as long as reasonably necessary to provide our services, maintain business and subscription records, protect platform security, resolve disputes and meet applicable legal obligations.",
      "Users may request account closure or deletion of eligible information through our official support channels. LINKOCONCEPT LTD may verify the identity and authority of the requester before acting on the request.",
      "Where information is no longer required, it will be deleted or anonymised in accordance with our data-management procedures. Certain payment, transaction, security or legal records may be retained where retention is required or permitted by applicable law.",
      "We handle retention and deletion responsibly, with respect for user privacy, business-record integrity and our legal obligations.",
    ],
  },
  {
    heading: "9. User Responsibilities",
    body: [
      "Users are responsible for protecting their login credentials, controlling access to their accounts and ensuring that information entered into LINKO RECEIPT is accurate and lawfully provided.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f8f6f0", padding: "24px 16px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto", background: "#fff", borderRadius: 16, padding: 28, border: "1px solid #e5e0d5", boxShadow: "0 8px 24px rgba(11,31,58,0.06)" }}>
        <button type="button" onClick={() => { if (typeof window !== "undefined") { if (window.history.length > 1) window.history.back(); else window.location.href = "/?panel=settings&tab=data"; } }} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#0b1f3a", textDecoration: "none", marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#c5a059", fontWeight: 700 }}>LINKO RECEIPT</p>
        <h1 style={{ color: "#0b1f3a", margin: "8px 0 4px", fontSize: 28 }}>Privacy Policy</h1>
        <p style={{ color: "#6b7280", fontSize: 13, margin: "0 0 4px" }}>
          Published by: LINKOCONCEPT LTD Â· RC Number: 10040021
        </p>
        <p style={{ color: "#6b7280", fontSize: 13, margin: "0 0 20px" }}>
          Version 1.0 Â· Date: 21 December 2026
        </p>
        <hr style={{ border: "none", borderTop: "1px solid #e5e0d5", margin: "16px 0 20px" }} />
        {SECTIONS.map((s) => (
          <section key={s.heading} style={{ marginBottom: 20 }}>
            <h2 style={{ color: "#0b1f3a", fontSize: 17, margin: "0 0 8px" }}>{s.heading}</h2>
            {s.body.map((p, i) => (
              <p key={i} style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 8px" }}>{p}</p>
            ))}
          </section>
        ))}
        <hr style={{ border: "none", borderTop: "1px solid #e5e0d5", margin: "24px 0 16px" }} />
        <p style={{ color: "#6b7280", fontSize: 12, textAlign: "center" }}>
          LINKOCONCEPT LTD â€” Built with intention, structured with discipline, and designed to last.
        </p>
      </div>
    </main>
  );
}

