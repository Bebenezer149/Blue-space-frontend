import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const handleInstallAvailable = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const handleInstalled = () => setInstallEvent(null);

    window.addEventListener("beforeinstallprompt", handleInstallAvailable);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallAvailable);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function installApp() {
    if (!installEvent || installing) return;
    setInstalling(true);
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
      setInstallEvent(null);
    } catch (error) {
      console.error("Could not start Blue Space installation.", error);
    } finally {
      setInstalling(false);
    }
  }

  if (!installEvent || dismissed) return null;

  return (
    <aside className="fixed bottom-4 right-4 z-[70] flex max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl" aria-label="Install Blue Space">
      <img src="/icons/bluespace-192.png" alt="" className="h-11 w-11 rounded-xl border border-slate-100 object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900">Install Blue Space</p>
        <p className="text-xs text-slate-500">Add the app to your home screen.</p>
      </div>
      <button
        type="button"
        onClick={installApp}
        disabled={installing}
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        <Download size={14} /> {installing ? "Opening…" : "Install"}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install prompt"
        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
      >
        <X size={15} />
      </button>
    </aside>
  );
}

export default InstallAppPrompt;
