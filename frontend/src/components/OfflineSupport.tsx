"use client";
import { useEffect, useState } from "react";
import { Cloud, CloudOff, Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function OfflineSupport() {
  const [online, setOnline] = useState(true);
  const [serviceWorkerReady, setServiceWorkerReady] = useState(false);
  const [shellReady, setShellReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const updateConnection = () => setOnline(navigator.onLine);
    const updateInstalled = () => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
      setInstalled(standalone || iosStandalone);
    };
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
      setDismissed(true);
    };

    updateConnection();
    updateInstalled();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const displayMode = window.matchMedia("(display-mode: standalone)");
    displayMode.addEventListener?.("change", updateInstalled);

    let hasReloadedForController = false;
    const onControllerChange = () => {
      // Reload once after a new worker takes control to ensure the installed
      // client is using the newly deployed app shell/routes.
      if (!hasReloadedForController) {
        hasReloadedForController = true;
        window.location.reload();
      }
    };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(async (registration) => {
        // Explicitly check for a newer worker so installed PWAs do not silently
        // remain on an older cached release after a deployment.
        try { await registration.update(); } catch { /* network may be unavailable */ }
        const activeRegistration = await navigator.serviceWorker.ready;
        setServiceWorkerReady(Boolean(activeRegistration.active));
        // Only public assets are cached in this release. Authenticated pages and
        // workspace data must never be considered offline-ready.
        try {
          const cache = await caches.open("linko-receipt-public-assets-v11");
          const required = ["/offline.html", "/manifest.webmanifest", "/linkoconcept-master-logo.webp", "/linko-icon-192.png", "/linko-icon-512.png"];
          const checks = await Promise.all(required.map(path => cache.match(path)));
          setShellReady(checks.every(Boolean));
        } catch { setShellReady(false); }
      }).catch(() => { setServiceWorkerReady(false); setShellReady(false); });
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    }

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      displayMode.removeEventListener?.("change", updateInstalled);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) {
      setShowInstallHelp(true);
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") setDismissed(true);
      setInstallPrompt(null);
    } catch {
      setShowInstallHelp(true);
    }
  }

  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  return <>
    <div className={`connection-status ${online ? "is-online" : "is-offline"}`} role="status" aria-live="polite">
      {online ? <Cloud size={14}/> : <CloudOff size={14}/>}
      <span>{online ? (shellReady ? "Online · Offline shell cached" : "Online · Offline shell preparing") : (shellReady ? "Offline · Cached shell available" : "Offline · Shell cache not verified")}</span>
      {(!serviceWorkerReady || !shellReady) && <span className="connection-hint"> · Offline availability is not fully verified</span>}
    </div>
    {!installed && !dismissed && <aside className="install-app-banner" aria-label="Install LINKO RECEIPT">
      <div className="install-app-copy"><b>Install LINKO RECEIPT</b><span>Keep the app on your device for quicker access and its offline-ready experience.</span></div>
      <button type="button" className="install-app-button" onClick={installApp}><Download size={16}/> Install app</button>
      <button type="button" className="install-dismiss" aria-label="Dismiss install message" onClick={() => setDismissed(true)}><X size={17}/></button>
    </aside>}
    {showInstallHelp && <div className="install-help-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowInstallHelp(false); }}>
      <section className="install-help-card" role="dialog" aria-modal="true" aria-labelledby="install-help-title">
        <button type="button" className="install-help-close" aria-label="Close" onClick={() => setShowInstallHelp(false)}><X size={18}/></button>
        <p className="eyebrow">APP INSTALLATION</p>
        <h2 id="install-help-title">Add LINKO RECEIPT to your device</h2>
        {isIOS ? <p>In Safari, tap the Share icon, then choose <b>Add to Home Screen</b> and confirm.</p> : <p>Open your browser menu (⋮) and choose <b>Install app</b> or <b>Add to Home screen</b>. The exact wording depends on your browser.</p>}
        <button type="button" className="primary-btn wide" onClick={() => setShowInstallHelp(false)}>Continue</button>
      </section>
    </div>}
  </>;
}
