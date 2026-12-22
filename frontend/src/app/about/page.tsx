"use client";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Mail, Globe } from "lucide-react";

export default function AboutPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f8f6f0", padding: "24px 16px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto", background: "#fff", borderRadius: 16, padding: 28, border: "1px solid #e5e0d5", boxShadow: "0 8px 24px rgba(11,31,58,0.06)" }}>
        <button type="button" onClick={() => { if (typeof window !== "undefined") { if (window.history.length > 1) window.history.back(); else window.location.href = "/?panel=settings&tab=data"; } }} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#0b1f3a", textDecoration: "none", marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back
        </button>

        <p style={{ margin: 0, fontSize: 12, letterSpacing: 1, color: "#c5a059", fontWeight: 700 }}>ABOUT LINKO RECEIPT</p>
        <h1 style={{ color: "#0b1f3a", margin: "8px 0 4px", fontSize: 28 }}>LINKO RECEIPT</h1>
        <p style={{ color: "#6b7280", fontSize: 13, margin: "0 0 4px" }}>
          A product of LINKOCONCEPT LTD · RC: 10040021
        </p>
        <p style={{ color: "#c5a059", fontSize: 14, fontWeight: 700, margin: "0 0 20px" }}>
          Powerful Technology. Simple Appearance.
        </p>

        <section style={{ marginBottom: 22 }}>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            LINKO RECEIPT is a digital receipt and business record management platform developed by LINKOCONCEPT LTD.
          </p>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            It is designed to help businesses create professional receipts, manage customer information and maintain organised transaction records through a simple digital experience.
          </p>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            Our objective is to make everyday business record management more accessible, structured and dependable.
          </p>
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ color: "#0b1f3a", fontSize: 17, margin: "0 0 8px" }}>What LINKO RECEIPT Offers</h2>
          <ul style={{ color: "#374151", fontSize: 14, lineHeight: 1.8, paddingLeft: 20, margin: "0 0 8px" }}>
            <li>Digital receipt creation</li>
            <li>Customer record management</li>
            <li>Sales and transaction records</li>
            <li>Receipt history and record viewing</li>
            <li>Subscription-based access</li>
            <li>Business tools designed to support organised operations</li>
          </ul>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>
            Available features depend on the userâ€™s subscription and the version of the platform.
          </p>
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ color: "#0b1f3a", fontSize: 17, margin: "0 0 8px" }}>Our Approach</h2>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            At LINKOCONCEPT LTD, we believe technology should be powerful in capability and simple in appearance.
          </p>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            We build with attention to functionality, security, data integrity, usability and long-term reliability.
          </p>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: "0 0 10px" }}>
            LINKO RECEIPT is being developed with a clear commitment: to deliver a dependable business tool that can grow alongside the needs of its users.
          </p>
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ color: "#0b1f3a", fontSize: 17, margin: "0 0 8px" }}>Company Information</h2>
          <div style={{ color: "#374151", fontSize: 14, lineHeight: 1.8 }}>
            <div><b>Company:</b> LINKOCONCEPT LTD</div>
            <div><b>Registration Number:</b> RC 10040021</div>
            <div><b>Registered Office:</b> No. 19 Onukogu Street, Ikenegbu Layout, Owerri Municipal, Imo State, Nigeria</div>
          </div>
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            <a href="https://wa.me/2349036518088" target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#0b1f3a", textDecoration: "none", fontSize: 14 }}>
              <MessageCircle size={16} /> WhatsApp: +2349036518088
            </a>
            <a href="mailto:linkoconcept@gmail.com" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#0b1f3a", textDecoration: "none", fontSize: 14 }}>
              <Mail size={16} /> Email: linkoconcept@gmail.com
            </a>
            <a href="https://linkoconcept-foundation-001.vercel.app/contact" target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#0b1f3a", textDecoration: "none", fontSize: 14 }}>
              <Globe size={16} /> Website: linkoconcept-foundation-001.vercel.app/contact
            </a>
          </div>
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ color: "#0b1f3a", fontSize: 17, margin: "0 0 8px" }}>Our Commitment</h2>
          <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.65, margin: 0 }}>
            We are committed to improving LINKO RECEIPT through careful development, responsible service management and continuous product improvement.
          </p>
        </section>

        <hr style={{ border: "none", borderTop: "1px solid #e5e0d5", margin: "24px 0 16px" }} />
        <p style={{ color: "#0b1f3a", fontSize: 13, fontWeight: 700, textAlign: "center", margin: "0 0 4px" }}>
          LINKO RECEIPT â€” Built to last.
        </p>
        <p style={{ color: "#6b7280", fontSize: 12, textAlign: "center", margin: 0 }}>
          LINKOCONCEPT LTD â€” Built with intention, structured with discipline, and designed to last.
        </p>
      </div>
    </main>
  );
}


