import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { isRunningAsInstalledPWA } from '../utils/pwa';

const DISMISS_KEY = 'meragav_install_popup_dismissed_at';
const DISMISS_HOURS = 24;
const PWA_URL = 'https://nemakore.github.io/meragav/';

export default function InstallAppBanner() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const isBlogger =
    typeof window !== 'undefined' && window.location.hostname.endsWith('blogspot.com');

  useEffect(() => {
    if (isRunningAsInstalledPWA()) return;

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_HOURS * 60 * 60 * 1000) {
      return;
    }

    // On Blogger, show the clean "Install Full PWA App" popup after a short delay
    if (isBlogger) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }

    // On GitHub Pages / Hosting, listen for the browser's native install prompt
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [isBlogger]);

  const handleDismiss = () => {
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  };

  const handleAction = async () => {
    if (isBlogger) {
      window.open(PWA_URL, '_blank', 'noopener,noreferrer');
      setVisible(false);
      return;
    }
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="no-print fixed bottom-20 left-3 right-3 z-50 mx-auto max-w-md md:bottom-5 md:left-auto md:right-5">
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white/95 p-3 shadow-xl shadow-slate-900/15 backdrop-blur-md">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-slate-900">Install MeraGav App</p>
          <p className="text-[11px] text-slate-500 leading-tight">
            {isBlogger
              ? 'Open full offline PWA & install on your phone!'
              : 'Add to home screen for fast, offline access'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Install
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close install popup"
          className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
