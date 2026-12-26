// Global PWA Registration + Real Install Prompt Manager
// Captures `beforeinstallprompt` immediately at app boot so Settings / Banner never miss it!

let globalDeferredPrompt = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb(globalDeferredPrompt);
    } catch {
      // ignore
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    globalDeferredPrompt = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    notifyListeners();
  });
}

export function getDeferredInstallPrompt() {
  return globalDeferredPrompt;
}

export function subscribeToInstallPrompt(cb) {
  listeners.add(cb);
  cb(globalDeferredPrompt);
  return () => listeners.delete(cb);
}

export async function triggerNativeInstallPrompt() {
  if (!globalDeferredPrompt) return { outcome: 'unavailable' };
  globalDeferredPrompt.prompt();
  const result = await globalDeferredPrompt.userChoice;
  globalDeferredPrompt = null;
  notifyListeners();
  return result;
}

const INLINE_ICON_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#059669"/><path d="M256 116l-104 42v98c0 74 44 138 104 162 60-24 104-88 104-162v-98L256 116zm-18 194l-52-52 22-22 30 30 68-68 22 22-90 90z" fill="#ffffff"/></svg>`
);

export function ensureInlineManifestForBlogger() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[rel="manifest"]')) return;

  const manifestObj = {
    name: 'MeraGav — Digital Village Register',
    short_name: 'MeraGav',
    description: 'House-wise village database for Gram Panchayat, ASHA workers, and Ration Centres.',
    start_url: window.location.origin + '/',
    display: 'standalone',
    background_color: '#fafaf9',
    theme_color: '#059669',
    icons: [
      {
        src: `data:image/svg+xml,${INLINE_ICON_SVG}`,
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  };

  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
  document.head.appendChild(link);
}

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  if (window.location.hostname.endsWith('blogspot.com')) {
    ensureInlineManifestForBlogger();
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Fail silently if served from a path without sw.js
    });
  });
}

export function isRunningAsInstalledPWA() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}
