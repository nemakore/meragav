import React from 'react';
import {
  Cloud,
  CloudOff,
  FolderKanban,
  Home,
  LayoutDashboard,
  MessageCircle,
  Settings,
  ShieldCheck,
  Stethoscope,
  Store,
  Users,
  Landmark,
} from 'lucide-react';
import { getT } from '../utils/i18n';

export default function Navbar({
  activeTab,
  setActiveTab,
  role,
  setRole,
  villageName,
  whatsappCount,
  lang,
  cloudStatus = 'offline',
}) {
  const t = getT(lang);

  const ROLES = [
    {
      id: 'panchayat',
      label: t('rolePanchayat'),
      short: t('rolePanchayatShort'),
      icon: Landmark,
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      id: 'asha',
      label: t('roleAsha'),
      short: t('roleAshaShort'),
      icon: Stethoscope,
      color: 'text-rose-700 bg-rose-50 border-rose-200',
    },
    {
      id: 'ration',
      label: t('roleRation'),
      short: t('roleRationShort'),
      icon: Store,
      color: 'text-amber-700 bg-amber-50 border-amber-200',
    },
  ];

  const NAV_ITEMS = [
    { id: 'dashboard', label: t('navDashboard'), short: 'Home', icon: LayoutDashboard },
    { id: 'houses', label: t('navHouses'), short: t('navHousesShort'), icon: Home },
    { id: 'members', label: t('navMembers'), short: t('navMembersShort'), icon: Users },
    { id: 'workspace', label: t('navWorkspace'), short: t('navWorkspaceShort'), icon: FolderKanban },
    { id: 'whatsapp', label: t('navWhatsapp'), short: t('navWhatsappShort'), icon: MessageCircle },
    { id: 'settings', label: t('navSettings'), short: t('navSettingsShort'), icon: Settings },
  ];

  // 5 primary tabs for native mobile bottom bar (Settings lives cleanly in top bar)
  const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter((item) => item.id !== 'settings');

  const currentRole = ROLES.find((r) => r.id === role) || ROLES[0];
  const CurrentRoleIcon = currentRole.icon;

  const cycleRole = () => {
    const idx = ROLES.findIndex((r) => r.id === role);
    const next = ROLES[(idx + 1) % ROLES.length];
    setRole(next.id);
  };

  return (
    <>
      {/* Top App Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between gap-3 md:h-16">
            {/* Brand */}
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-200 md:h-10 md:w-10">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base font-extrabold tracking-tight text-slate-900 md:text-lg">
                    MeraGav
                  </h1>
                  <span className="truncate max-w-[100px] sm:max-w-none rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 md:text-[11px]">
                    {villageName}
                  </span>
                  <span
                    title={
                      cloudStatus === 'online'
                        ? 'Synced live with Firebase Cloud'
                        : cloudStatus === 'connecting'
                        ? 'Connecting to Firebase Cloud...'
                        : 'Offline / Local Mode'
                    }
                    className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      cloudStatus === 'online'
                        ? 'border-sky-200 bg-sky-50 text-sky-700'
                        : 'border-stone-200 bg-stone-50 text-slate-500'
                    }`}
                  >
                    {cloudStatus === 'online' ? (
                      <>
                        <Cloud className="h-3 w-3" />
                        Live
                      </>
                    ) : (
                      <>
                        <CloudOff className="h-3 w-3" />
                        Local
                      </>
                    )}
                  </span>
                </div>
                <p className="hidden text-xs text-slate-500 sm:block">
                  {t('brandSub')}
                </p>
              </div>
            </button>

            {/* Mobile Right Controls: Role Cycle Chip + Settings Gear */}
            <div className="flex items-center gap-1.5 md:hidden">
              <button
                onClick={cycleRole}
                title="Tap to switch role"
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-bold active:scale-95 transition cursor-pointer ${currentRole.color}`}
              >
                <CurrentRoleIcon className="h-3.5 w-3.5" />
                <span>{currentRole.short}</span>
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                aria-label="Settings"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 cursor-pointer ${
                  activeTab === 'settings'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-stone-200 bg-stone-50 text-slate-600'
                }`}
              >
                <Settings className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Desktop Role Switcher */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-100 p-1 md:flex">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setRole(r.id)}
                    title={`Switch to ${r.label} view`}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? currentRole.color.split(' ')[0] : 'text-slate-400'}`} />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="-mb-px hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`group flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span>{item.label}</span>
                  {item.id === 'whatsapp' && whatsappCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {whatsappCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Native Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-lg md:hidden pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-5">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="relative flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition active:scale-95 cursor-pointer"
              >
                <span
                  className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
                  {item.id === 'whatsapp' && whatsappCount > 0 && (
                    <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white leading-none">
                      {whatsappCount}
                    </span>
                  )}
                </span>
                <span
                  className={`truncate max-w-full px-0.5 leading-none ${
                    active ? 'text-emerald-700 font-bold' : 'text-slate-500'
                  }`}
                >
                  {item.short}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
