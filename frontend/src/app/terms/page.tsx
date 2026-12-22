"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. Introduction",
    body: [
      "Welcome to LINKO RECEIPT, a digital receipt and business record management platform developed and operated by LINKOCONCEPT LTD.",
      "These Terms of Service explain the conditions governing access to and use of LINKO RECEIPT.",
      "By registering, accessing or using the platform, you agree to these Terms.",
    ],
  },
  {
    heading: "2. About the Service",
    body: [
      "LINKO RECEIPT provides digital tools designed to help businesses create receipts, manage customers and maintain business transaction records.",
      "The service may include: digital receipt creation and management; customer record management; sales and transaction records; receipt viewing and printing (subject to subscription status); and additional features made available under the applicable subscription plan.",
      "Features may vary according to the plan and version available to the user.",
    ],
  },
  {
    heading: "3. Account Registration and Responsibility",
    body: [
      "Users are responsible for: providing accurate registration information; keeping login credentials secure; maintaining control over their registered account; ensuring that staff or authorised users access the platform only with appropriate permission; and reporting suspected unauthorised access or account compromise.",
      "Users remain responsible for activities carried out through their accounts, subject to applicable law.",
    ],
  },
  {
    heading: "4. Subscription and Pricing",
    body: [
      "The LINKO RECEIPT V1 monthly subscription price is: â‚¦1,670 per month.",
      "Subscription payments are made manually through the available Flutterwave payment channel.",
      "A subscription must be successfully verified before the corresponding paid access is activated or renewed.",
      "LINKOCONCEPT LTD may introduce additional plans, features or pricing in the future. Any applicable changes will be communicated before they take effect for affected users.",
    ],
  },
  {
    heading: "5. Free Trial",
    body: [
      "Eligible new users may receive a seven-day free trial, subject to the applicable eligibility rules.",
      "Trial access and its duration may be subject to account verification and abuse-prevention controls.",
    ],
  },
  {
    heading: "6. Subscription Expiry and Three-Day Grace Period",
    body: [
      "When a subscription reaches its expiry date, the account receives a three-day grace period with normal access.",
      "During the grace period, the user may continue using the available subscribed features.",
      "If renewal is not completed before the grace period ends, the account automatically enters View Only status.",
    ],
  },
  {
    heading: "7. View Only Access",
    body: [
      "After the three-day grace period expires, the user may view existing records, access the renewal process, and contact customer support.",
      "The user may not create new receipts, edit existing records, delete records, print receipts, export records, or change account settings.",
      "Normal access can be restored after the applicable subscription renewal has been successfully verified.",
    ],
  },
  {
    heading: "8. Manual Renewal and Payment",
    body: [
      "V1 uses manual subscription renewal.",
      "Users are responsible for initiating their renewal payment through Flutterwave.",
      "LINKO RECEIPT does not automatically debit a userâ€™s card or bank account for subscription renewal under V1.",
      "A payment screenshot, transfer notification or browser redirect alone does not establish successful payment. Subscription activation or renewal depends on payment verification by the platform.",
      "Where a payment is unsuccessful, pending or cannot be verified, the subscription will not be treated as successfully renewed until the issue is resolved.",
    ],
  },
  {
    heading: "9. Receipt and Business Record Accuracy",
    body: [
      "Users are responsible for ensuring that information entered into receipts and business records is accurate.",
      "LINKO RECEIPT provides record-management tools. It does not independently guarantee the accuracy, legality or completeness of information supplied by users.",
      "Users should review transaction details before issuing receipts.",
    ],
  },
  {
    heading: "10. Acceptable Use",
    body: [
      "Users must not use the platform for unlawful activities, attempt unauthorised access to another account or business, interfere with platform security or operations, or upload malicious content.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f8f6f0", padding: "24px 16px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto", background: "#fff", borderRadius: 16, padding: 28, border: "1px solid #e5e0d5", boxShadow: "0 8px 24px rgba(11,31,58,0.06)" }}>
        <button type="button" onClick={() => { if (typeof window !== "undefined") { if (window.history.length > 1) window.history.back(); else window.location.href = "/?panel=settings&tab=data"; } }} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#0b1f3a", textDecoration: "none", marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#c5a059", fontWeight: 700 }}>LINKO RECEIPT</p>
        <h1 style={{ color: "#0b1f3a", margin: "8px 0 4px", fontSize: 28 }}>Terms of Service</h1>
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

