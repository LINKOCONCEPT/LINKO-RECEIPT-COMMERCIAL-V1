"use client";

import { useMemo, useState } from "react";

type IconName = "grid" | "box" | "users" | "shopping" | "wallet" | "chart" | "settings" | "search" | "bell" | "plus" | "arrow" | "clock" | "menu" | "close" | "shield" | "briefcase" | "file";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    shopping: <><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 15h2"/></>,
    chart: <><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1) scale(1.08)"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    shield: <><path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

const navItems: { label: string; icon: IconName; section: string }[] = [
  { label: "Overview", icon: "grid", section: "Workspace" },
  { label: "Products", icon: "box", section: "Workspace" },
  { label: "Inventory", icon: "box", section: "Workspace" },
  { label: "Customers", icon: "users", section: "Workspace" },
  { label: "Orders", icon: "shopping", section: "Workspace" },
  { label: "Payments", icon: "wallet", section: "Finance" },
  { label: "Finance", icon: "chart", section: "Finance" },
  { label: "Reports", icon: "chart", section: "Finance" },
  { label: "Staff & Payroll", icon: "briefcase", section: "People" },
  { label: "Company Profile", icon: "file", section: "Administration" },
  { label: "Integrations", icon: "box", section: "Administration" },
  { label: "Audit & Security", icon: "shield", section: "Administration" },
];

const orders: { id: string; customer: string; item: string; date: string; amount: string; status: string; tone: string }[] = [];

export default function HomePage() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const filteredOrders = useMemo(() => orders.filter((order) => `${order.id} ${order.customer} ${order.item} ${order.status}`.toLowerCase().includes(query.toLowerCase())), [query]);

  const choose = (label: string) => { setActive(label); setMenuOpen(false); setNotice(label === "Overview" ? "" : `${label}: module workspace selected. Live records remain disabled until the authenticated API and database are configured.`); };

  return (
    <main className="cms-shell">
      {menuOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <img className="brand-logo" src="/linkoconcept-master-logo.webp" alt="LINKOCONCEPT LTD master logo"/>
          <div><div className="brand-name">LINKOCONCEPT LTD</div><div className="brand-product">CORPORATE MANAGEMENT SYSTEM</div></div>
          <button className="icon-button sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><Icon name="close" /></button>
        </div>
        <div className="workspace-switcher"><div className="workspace-avatar">LC</div><div className="workspace-copy"><strong>LINKOCONCEPT LTD</strong><span>Business workspace</span></div><span className="switch-chevron">⌄</span></div>
        <nav className="side-nav" aria-label="Main navigation">
          <div className="nav-section-label">WORKSPACE</div>
          {navItems.filter((item) => item.section === "Workspace").map((item) => <button key={item.label} className={`nav-link ${active === item.label ? "active" : ""}`} onClick={() => choose(item.label)}><Icon name={item.icon} /><span>{item.label}</span>{item.label === "Orders" && <span className="nav-count">4</span>}</button>)}
          {(["Finance", "People", "Administration"] as const).map((section) => <div key={section}><div className="nav-section-label nav-gap">{section.toUpperCase()}</div>{navItems.filter((item) => item.section === section).map((item) => <button key={item.label} className={`nav-link ${active === item.label ? "active" : ""}`} onClick={() => choose(item.label)}><Icon name={item.icon} /><span>{item.label}</span></button>)}</div>)}
        </nav>
        <div className="sidebar-bottom">
          <button className={`nav-link ${active === "Settings" ? "active" : ""}`} onClick={() => choose("Settings")}><Icon name="settings"/><span>Settings</span></button>
          <div className="sidebar-help"><div className="help-icon">?</div><div><strong>Need a hand?</strong><span>View setup guidance</span></div><Icon name="arrow" size={15}/></div>
          <div className="user-profile"><div className="user-avatar">AD</div><div className="user-copy"><strong>Workspace Admin</strong><span>Administrator</span></div><span className="profile-menu">•••</span></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu"/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div></div>
          <div className="topbar-actions"><div className="environment-pill"><span/> CONTROLLED RELEASE · API NOT CONNECTED</div><button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice("You are all caught up. Notifications will appear here when the backend is connected.")}><Icon name="bell"/><i/></button><div className="topbar-avatar">AD</div></div>
        </header>

        <div className="page-content">
          <div className="welcome-row"><div><div className="eyebrow">LINKOCONCEPT LTD · RC 10040021</div><h1>{active === "Overview" ? "Good morning, Admin" : `${active} overview`}</h1><p className="welcome-subtitle">Here’s what’s happening across your business today.</p></div><button className="primary-button" onClick={() => setNotice("Create action is a preview. It will become available when the relevant module and permissions are connected.")}><Icon name="plus" size={17}/> Create new</button></div>
          {notice && <div className="notice-banner" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notice"><Icon name="close" size={16}/></button></div>}

          <div className="section-heading"><div><h2>Business snapshot</h2><p>Live financial figures will appear after secure API and database activation</p></div><button className="period-select" onClick={() => setNotice("Date filters will be enabled with the reporting backend.")}>Last 30 days <span>⌄</span></button></div>
          <div className="metric-grid">
            <article className="metric-card"><div className="metric-top"><span className="metric-label">Total revenue</span><span className="metric-icon gold"><Icon name="wallet"/></span></div><div className="metric-value">—</div><div className="metric-foot"><span className="trend neutral">Awaiting connection</span></div><div className="metric-spark spark-one"><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
            <article className="metric-card"><div className="metric-top"><span className="metric-label">Orders received</span><span className="metric-icon violet"><Icon name="shopping"/></span></div><div className="metric-value">—</div><div className="metric-foot"><span className="trend neutral">Awaiting connection</span></div><div className="metric-spark spark-two"><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
            <article className="metric-card"><div className="metric-top"><span className="metric-label">Active customers</span><span className="metric-icon blue"><Icon name="users"/></span></div><div className="metric-value">—</div><div className="metric-foot"><span className="trend neutral">Awaiting connection</span></div><div className="metric-spark spark-three"><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
            <article className="metric-card"><div className="metric-top"><span className="metric-label">Pending payments</span><span className="metric-icon rose"><Icon name="clock"/></span></div><div className="metric-value">—</div><div className="metric-foot"><span className="trend neutral">Awaiting connection</span></div><div className="metric-spark spark-four"><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
          </div>

          <div className="insights-grid">
            <article className="panel revenue-panel"><div className="panel-heading"><div><h3>Revenue performance</h3><p>Verified ledger reporting · awaiting data connection</p></div><button className="more-button" aria-label="Revenue options" onClick={() => setNotice("Revenue report options will be available with the reporting module.")}>•••</button></div><div className="revenue-summary"><strong>—</strong><span className="summary-caption">Live revenue unavailable until API connection</span></div><div className="chart-empty">No revenue series is connected. This chart will populate from verified ledger entries after backend activation.</div></article>
            <article className="panel activity-panel"><div className="panel-heading"><div><h3>Quick overview</h3><p>Operational indicators</p></div><button className="more-button" aria-label="Overview options" onClick={() => setNotice("Operational indicators are unavailable until connected to live modules.")}>•••</button></div><div className="overview-list"><div className="overview-item"><div className="overview-symbol stock"><Icon name="box"/></div><div className="overview-copy"><strong>Inventory status</strong><span>Items requiring attention</span></div><div className="overview-number"><strong>—</strong><span className="status-text neutral-status">Not connected</span></div></div><div className="overview-item"><div className="overview-symbol orders"><Icon name="shopping"/></div><div className="overview-copy"><strong>Orders to process</strong><span>Awaiting fulfilment</span></div><div className="overview-number"><strong>—</strong><span className="status-text neutral-status">Not connected</span></div></div><div className="overview-item"><div className="overview-symbol refund"><Icon name="wallet"/></div><div className="overview-copy"><strong>Refund requests</strong><span>Pending review</span></div><div className="overview-number"><strong>—</strong><span className="status-text neutral-status">Not connected</span></div></div><div className="overview-item"><div className="overview-symbol settle"><Icon name="chart"/></div><div className="overview-copy"><strong>Settlements</strong><span>Awaiting reconciliation</span></div><div className="overview-number"><strong>—</strong><span className="status-text neutral-status">Not connected</span></div></div></div></article>
          </div>

          <article className="panel orders-panel"><div className="panel-heading orders-heading"><div><h3>Recent orders</h3><p>Preview layout only · no live order records</p></div><div className="order-tools"><label className="search-field"><Icon name="search" size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search orders" aria-label="Search orders"/></label><button className="text-button" onClick={() => choose("Orders")}>View all <Icon name="arrow" size={15}/></button></div></div><div className="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th><th/></tr></thead><tbody>{filteredOrders.map((order) => <tr key={order.id}><td className="order-id">{order.id}</td><td><div className="customer-cell"><span className="customer-avatar">{order.customer.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span><span><strong>{order.customer}</strong><small>{order.item}</small></span></div></td><td className="date-cell">{order.date}</td><td className="amount-cell">{order.amount}</td><td><span className={`status-badge ${order.tone}`}>{order.status}</span></td><td><button className="row-more" aria-label={`More options for ${order.id}`} onClick={() => setNotice(`${order.id} is not a live record. The authenticated order module is not connected.`)}>•••</button></td></tr>)}{filteredOrders.length === 0 && <tr><td colSpan={6} className="empty-state">No live order records are connected yet.</td></tr>}</tbody></table></div><div className="table-footer"><span>Live order records: {filteredOrders.length}</span><button onClick={() => setQuery("")}>Clear search</button></div></article>
          <footer className="page-footer"><span>© 2026 LINKOCONCEPT LTD. All rights reserved.</span><span><i/> Secure workspace shell <b>·</b> Commercial build in progress</span></footer>
        </div>
      </section>
    </main>
  );
}
