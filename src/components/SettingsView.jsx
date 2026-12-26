import React, { useEffect, useState } from 'react';
import {
  Database,
  Download,
  Globe,
  LogIn,
  LogOut,
  RefreshCw,
  Save,
  Smartphone,
  Trash2,
  User,
  Upload,
} from 'lucide-react';
import { getT, LANGUAGES } from '../utils/i18n';
import {
  isRunningAsInstalledPWA,
  subscribeToInstallPrompt,
  triggerNativeInstallPrompt,
} from '../utils/pwa';
import { Cloud, CloudOff } from 'lucide-react';

export default function SettingsView({
  config,
  houses,
  members,
  currentUser,
  onLogout,
  onOpenLogin,
  cloudSyncEnabled,
  cloudSyncKey,
  cloudStatus,
  cloudError,
  onToggleCloudSync,
  onChangeCloudSyncKey,
  onPushLocalToCloud,
  onSaveConfig,
  onChangeLanguage,
  onRestoreBackup,
  onResetSampleData,
  onClearAllData,
}) {
  const t = getT(config.language);
  const [form, setForm] = useState(config);
  const [syncKeyInput, setSyncKeyInput] = useState(cloudSyncKey || 'rampur-main');
  const [pushing, setPushing] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [installReady, setInstallReady] = useState(false);
  const [installNote, setInstallNote] = useState('');
  const [isInstalled, setIsInstalled] = useState(() => isRunningAsInstalledPWA());

  useEffect(() => {
    const unsub = subscribeToInstallPrompt((prompt) => {
      setInstallReady(Boolean(prompt));
    });
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallReady(false);
      setInstallNote('');
    };
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      unsub();
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallPWA = async () => {
    const result = await triggerNativeInstallPrompt();
    if (result.outcome === 'accepted') {
      setIsInstalled(true);
      setInstallNote('');
    } else if (result.outcome === 'unavailable') {
      setInstallNote('Is browser me native install prompt available nahi hai. Chrome Menu (⋮) → "Install app" ya Safari Share → "Add to Home Screen" use karein.');
    }
  };

  const handlePushCloud = async () => {
    setPushing(true);
    try {
      await onPushLocalToCloud(syncKeyInput);
    } finally {
      setPushing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveConfig({ ...form, language: config.language });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const handleDownloadBackup = () => {
    const payload = {
      app: 'MeraGav',
      version: 1,
      exportedAt: new Date().toISOString(),
      config,
      houses,
      members,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meragav-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUploadBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed.houses) || !Array.isArray(parsed.members)) {
          alert('Invalid backup file format.');
          return;
        }
        onRestoreBackup(parsed);
      } catch {
        alert('Could not read JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGoogleLanguageChange = (langCode) => {
    // Update cookie so Google Translate persists across reloads
    if (langCode === 'en') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
    } else {
      document.cookie = `googtrans=/en/${langCode}; path=/;`;
      document.cookie = `googtrans=/en/${langCode}; path=/; domain=${window.location.hostname};`;
    }

    // Trigger the hidden Google Translate select element immediately if loaded
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = langCode;
      combo.dispatchEvent(new Event('change'));
    }

    onChangeLanguage(langCode);

    // If Google Translate widget isn't ready yet or switching back to English, reload cleanly
    if (langCode === 'en' || !combo) {
      window.location.reload();
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      <div>
        <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">{t('settingsTitle')}</h2>
        <p className="text-xs text-slate-500">
          {t('settingsSub')}
        </p>
      </div>

      {/* Signed-in Account Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 font-bold">
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'User'}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <User className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {currentUser ? currentUser.displayName || 'Signed-in User' : 'Offline / Local Mode'}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {currentUser ? currentUser.email : 'Not signed in — login for secure cloud sync'}
              </p>
            </div>
          </div>

          {currentUser ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              Login / Sign Up
            </button>
          )}
        </div>
      </div>

      {/* Install as Mobile App (PWA) Card */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-2xs space-y-2.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isInstalled ? 'MeraGav App Installed ✓' : 'MeraGav Mobile App'}
              </h3>
              <p className="text-xs text-slate-600">
                {isInstalled
                  ? 'Full-screen installed app active.'
                  : installReady
                  ? 'Ready to install — tap the button!'
                  : 'Install MeraGav on your home screen.'}
              </p>
            </div>
          </div>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallPWA}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Install App
            </button>
          )}
        </div>
        {installNote && (
          <p className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-700">
            {installNote}
          </p>
        )}
      </div>

      {/* Firebase Online Cloud Sync Card */}
      <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                cloudStatus === 'online'
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-stone-100 text-slate-500'
              }`}
            >
              {cloudStatus === 'online' ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5" />}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Firebase Cloud Sync</h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    cloudStatus === 'online'
                      ? 'bg-emerald-100 text-emerald-800'
                      : cloudStatus === 'connecting'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-stone-100 text-slate-600'
                  }`}
                >
                  {cloudStatus === 'online'
                    ? 'Live Connected'
                    : cloudStatus === 'connecting'
                    ? 'Connecting...'
                    : 'Local Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Project: <code className="font-mono text-[11px] text-slate-700">meragav-village-db</code> • Sync across Panchayat, ASHA &amp; Ration phones
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              id="cloud-sync-toggle"
              name="cloudSyncEnabled"
              type="checkbox"
              checked={cloudSyncEnabled}
              onChange={(e) => onToggleCloudSync(e.target.checked)}
              className="rounded border-stone-300 text-sky-600 focus:ring-sky-500"
            />
            Online Sync
          </label>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="cloud-sync-key" className="mb-1 block text-xs font-semibold text-slate-700">
              Village Sync Code (Same code = Same live database)
            </label>
            <input
              id="cloud-sync-key"
              name="cloudSyncKey"
              type="text"
              value={syncKeyInput}
              onChange={(e) => setSyncKeyInput(e.target.value)}
              placeholder="e.g. rampur-main"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => onChangeCloudSyncKey(syncKeyInput)}
            className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            Save Code
          </button>
          <button
            type="button"
            disabled={pushing || !cloudSyncEnabled}
            onClick={handlePushCloud}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            {pushing ? 'Uploading...' : 'Push Local to Cloud'}
          </button>
        </div>

        {cloudError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <strong>Cloud notice:</strong> {cloudError}
          </div>
        )}
      </div>

      {/* Language Selector Card (Instant Switch) */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs space-y-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Globe className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">{t('languageLabel')}</h3>
            <p className="text-xs text-slate-500">{t('languageSub')}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-1">
          {LANGUAGES.map((lang) => {
            const active = (config.language || 'en') === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleGoogleLanguageChange(lang.id)}
                className={`flex flex-col items-center justify-center rounded-xl border-2 px-4 py-3 text-center transition cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                    : 'border-stone-200 bg-stone-50 text-slate-700 hover:border-stone-300 hover:bg-white'
                }`}
              >
                <span className="text-base font-extrabold">{lang.native}</span>
                <span className="text-[11px] font-medium text-slate-500">{lang.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500">
          Powered by Google Translate — translates the entire app (all tables, modals, forms &amp; templates) automatically when online. Offline fallback uses built-in English / हिंदी / मराठी labels.
        </p>
      </div>

      {/* Village Config Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3"
      >
        <h3 className="text-base font-bold text-slate-900">{t('villageDetailsTitle')}</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-villageName" className="mb-1 block text-xs font-semibold text-slate-700">{t('villageName')}</label>
            <input
              id="cfg-villageName"
              name="villageName"
              type="text"
              value={form.villageName}
              onChange={(e) => setForm({ ...form, villageName: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-gramPanchayat" className="mb-1 block text-xs font-semibold text-slate-700">{t('gramPanchayat')}</label>
            <input
              id="cfg-gramPanchayat"
              name="gramPanchayat"
              type="text"
              value={form.gramPanchayat}
              onChange={(e) => setForm({ ...form, gramPanchayat: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-block" className="mb-1 block text-xs font-semibold text-slate-700">{t('block')}</label>
            <input
              id="cfg-block"
              name="block"
              type="text"
              value={form.block}
              onChange={(e) => setForm({ ...form, block: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-district" className="mb-1 block text-xs font-semibold text-slate-700">{t('district')}</label>
            <input
              id="cfg-district"
              name="district"
              type="text"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-state" className="mb-1 block text-xs font-semibold text-slate-700">{t('state')}</label>
            <input
              id="cfg-state"
              name="state"
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-sarpanchName" className="mb-1 block text-xs font-semibold text-slate-700">{t('sarpanchName')}</label>
            <input
              id="cfg-sarpanchName"
              name="sarpanchName"
              type="text"
              value={form.sarpanchName}
              onChange={(e) => setForm({ ...form, sarpanchName: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-ashaWorkerName" className="mb-1 block text-xs font-semibold text-slate-700">{t('ashaWorkerName')}</label>
            <input
              id="cfg-ashaWorkerName"
              name="ashaWorkerName"
              type="text"
              value={form.ashaWorkerName}
              onChange={(e) => setForm({ ...form, ashaWorkerName: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-rationDealerName" className="mb-1 block text-xs font-semibold text-slate-700">{t('rationDealerName')}</label>
            <input
              id="cfg-rationDealerName"
              name="rationDealerName"
              type="text"
              value={form.rationDealerName}
              onChange={(e) => setForm({ ...form, rationDealerName: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {t('saveSettings')}
          </button>
          {savedMsg && (
            <span className="text-xs font-semibold text-emerald-700">{t('savedSuccess')}</span>
          )}
        </div>
      </form>

      {/* Backup & Data Management */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">{t('backupTitle')}</h3>
            <p className="text-xs text-slate-500">
              {houses.length} houses &amp; {members.length} villagers (Local Offline Database)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            onClick={handleDownloadBackup}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {t('downloadBackup')}
          </button>

          <label className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-stone-100 cursor-pointer">
            <Upload className="h-4 w-4" />
            {t('restoreBackup')}
            <input
              type="file"
              accept="application/json"
              onChange={handleUploadBackup}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-stone-100 pt-4">
          <button
            onClick={onClearAllData}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('clearAll')}
          </button>
        </div>
      </div>
    </div>
  );
}
