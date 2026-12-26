// PWA Registration + Install Prompt Helper (works on Vite/Hosting AND gracefully on Blogger)

const INLINE_ICON_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#059669"/><path d="M256 116l-104 42v98c0 74 44 138 104 162 60-24 104-88 104-162v-98L256 116zm-18 194l-52-52 22-22 30 30 68-68 22 22-90 90z" fill="#ffffff"/></svg>`
);

export function ensureInlineManifestForBlogger() {
  if (typeof document === 'undefined') return;
  const hasManifest = document.querySelector('link[rel="manifest"]');
  if (hasManifest) return;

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

  // Also set crisp apple-touch-icon for iPhone/iPad
  if (!document.querySelector('link[rel="apple-touch-icon"]')) {
    const appleIcon = document.createElement('link');
    appleIcon.rel = 'apple-touch-icon';
    appleIcon.href = `data:image/svg+xml,${INLINE_ICON_SVG}`;
    document.head.appendChild(appleIcon);
  }
}

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  // Skip root SW registration on Blogger blogspot.com where custom /sw.js cannot be hosted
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
