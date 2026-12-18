export default function PrivacyPage() {
  return (
    <main style={{ padding: 24, maxWidth: 800, margin: "0 auto", fontFamily: "sans-serif" }}>
      <h1>Privacy Policy</h1>
      <p>We store the business and receipt data you enter to provide the service. We do not sell your data.</p>
      <p>Data is stored on Neon (PostgreSQL) and accessed through our secure API. Passwords are hashed.</p>
    </main>
  );
}