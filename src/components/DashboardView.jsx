import React, { useMemo } from 'react';
import {
  ArrowRight,
  Baby,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Home,
  MessageCircle,
  Plus,
  Printer,
  ShieldAlert,
  Store,
  Users,
} from 'lucide-react';
import { getAgeYears } from '../utils/helpers';
import { getT } from '../utils/i18n';

export default function DashboardView({
  config,
  houses,
  members,
  role,
  onQuickFilter,
  onOpenAddHouse,
  onOpenAddMember,
  onOpenWhatsAppWithPreset,
}) {
  const t = getT(config.language);
  const stats = useMemo(() => {
    let male = 0;
    let female = 0;
    let other = 0;
    let age0to5 = 0;
    let age6to12 = 0;
    let age13to20 = 0;
    let age21to35 = 0;
    let age36to59 = 0;
    let age60plus = 0;
    let voters18plus = 0;
    let aadhaarLinked = 0;
    let aadhaarPhotoCount = 0;
    let missingAadhaar = 0;

    const eduMap = {};
    const occMap = {};

    members.forEach((m) => {
      if (m.gender === 'Male') male += 1;
      else if (m.gender === 'Female') female += 1;
      else other += 1;

      const age = getAgeYears(m.dob);
      if (age !== null) {
        if (age <= 5) age0to5 += 1;
        else if (age <= 12) age6to12 += 1;
        else if (age <= 20) age13to20 += 1;
        else if (age <= 35) age21to35 += 1;
        else if (age <= 59) age36to59 += 1;
        else age60plus += 1;

        if (age >= 18) voters18plus += 1;
      }

      if (m.aadhaarNumber && m.aadhaarNumber.trim().length >= 4) aadhaarLinked += 1;
      else missingAadhaar += 1;

      if (m.hasAadhaarImage) aadhaarPhotoCount += 1;

      if (m.education) eduMap[m.education] = (eduMap[m.education] || 0) + 1;
      if (m.occupation) occMap[m.occupation] = (occMap[m.occupation] || 0) + 1;
    });

    const rationCounts = {
      BPL: houses.filter((h) => h.rationCardType === 'BPL').length,
      'Antyodaya (AAY)': houses.filter((h) => h.rationCardType === 'Antyodaya (AAY)').length,
      APL: houses.filter((h) => h.rationCardType === 'APL').length,
      None: houses.filter((h) => !h.rationCardType || h.rationCardType === 'None').length,
    };

    const topOccupations = Object.entries(occMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalHouses: houses.length,
      totalMembers: members.length,
      male,
      female,
      other,
      age0to5,
      age6to12,
      age13to20,
      age21to35,
      age36to59,
      age60plus,
      voters18plus,
      aadhaarLinked,
      aadhaarPhotoCount,
      missingAadhaar,
      aadhaarPct: members.length ? Math.round((aadhaarLinked / members.length) * 100) : 0,
      rationCounts,
      bplAndAay: rationCounts.BPL + rationCounts['Antyodaya (AAY)'],
      topOccupations,
      eduMap,
    };
  }, [houses, members]);

  const ageBars = [
    { label: '0–5 yrs (Infants)', count: stats.age0to5, preset: 'age_0_5', color: 'bg-rose-500' },
    { label: '6–12 yrs (School)', count: stats.age6to12, preset: 'age_6_12', color: 'bg-sky-500' },
    { label: '13–20 yrs (Youth)', count: stats.age13to20, preset: 'age_13_20', color: 'bg-emerald-600' },
    { label: '21–35 yrs (Adults)', count: stats.age21to35, preset: 'age_21_35', color: 'bg-indigo-500' },
    { label: '36–59 yrs (Middle)', count: stats.age36to59, preset: 'age_36_59', color: 'bg-amber-500' },
    { label: '60+ yrs (Seniors)', count: stats.age60plus, preset: 'age_60_plus', color: 'bg-purple-500' },
  ];

  const maxAgeCount = Math.max(1, ...ageBars.map((b) => b.count));

  const roleBanner = {
    panchayat: {
      title: `${config.gramPanchayat} — Digital Register`,
      subtitle: 'Ek click me age-group reports, house records, print registers aur bulk WhatsApp suchna.',
      accent: 'from-emerald-700 to-teal-700',
    },
    asha: {
      title: `ASHA Worker View — ${config.ashaWorkerName || 'Health Register'}`,
      subtitle: 'Auto-calculated DOB se 0–5 bachhe, 13–20 kishor/yuvati, aur 60+ buzurg turant dekhein.',
      accent: 'from-rose-700 to-pink-700',
    },
    ration: {
      title: `Ration Centre View — ${config.rationDealerName || 'PDS Register'}`,
      subtitle: 'APL, BPL, aur Antyodaya parivaron ki total sadasya sankhya aur Aadhaar status ek jagah.',
      accent: 'from-amber-600 to-orange-700',
    },
  }[role] || {
    title: `${config.gramPanchayat}`,
    subtitle: 'Digital Village Register',
    accent: 'from-emerald-700 to-teal-700',
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Hero Banner */}
      <div className={`rounded-2xl bg-gradient-to-r ${roleBanner.accent} p-4 text-white shadow-sm sm:p-5`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
              {config.district}, {config.state} • {config.block}
            </p>
            <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
              {roleBanner.title}
            </h2>
            <p className="max-w-2xl text-xs text-white/90 sm:text-sm">
              {roleBanner.subtitle}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <button
              onClick={onOpenAddHouse}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 shadow-xs transition active:scale-95 hover:bg-stone-100 sm:text-sm cursor-pointer"
            >
              <Plus className="h-4 w-4 text-emerald-700" />
              {t('addHouse')}
            </button>
            <button
              onClick={onOpenAddMember}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/30 backdrop-blur transition active:scale-95 hover:bg-white/25 sm:text-sm cursor-pointer"
            >
              <Users className="h-4 w-4" />
              {t('addVillager')}
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <button
          onClick={() => onQuickFilter('all')}
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 text-left shadow-2xs transition active:scale-[0.98] hover:border-emerald-300 hover:shadow-sm sm:p-4 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Home className="h-4.5 w-4.5" />
            </span>
            <ArrowRight className="h-4 w-4 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">{stats.totalHouses}</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 sm:text-sm">{t('dashHouses')}</p>
          <p className="text-[11px] text-slate-400">
            Avg {stats.totalHouses ? (stats.totalMembers / stats.totalHouses).toFixed(1) : 0}/house
          </p>
        </button>

        <button
          onClick={() => onQuickFilter('all')}
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 text-left shadow-2xs transition active:scale-[0.98] hover:border-indigo-300 hover:shadow-sm sm:p-4 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Users className="h-4.5 w-4.5" />
            </span>
            <ArrowRight className="h-4 w-4 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">{stats.totalMembers}</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 sm:text-sm">{t('dashPopulation')}</p>
          <p className="text-[11px] text-slate-400">
            {stats.male} M • {stats.female} F{stats.other > 0 ? ` • ${stats.other} O` : ''}
          </p>
        </button>

        <button
          onClick={() => onQuickFilter('age_13_20')}
          className="group rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-3.5 text-left shadow-2xs transition active:scale-[0.98] hover:border-emerald-400 hover:shadow-sm sm:p-4 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
              1-Click
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-emerald-900 sm:text-3xl">{stats.age13to20}</p>
          <p className="mt-0.5 text-xs font-bold text-emerald-800 sm:text-sm">{t('dashAge1320')}</p>
          <p className="text-[11px] text-emerald-700/80">
            Auto from DOB
          </p>
        </button>

        <button
          onClick={() => onQuickFilter('missing_aadhaar')}
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 text-left shadow-2xs transition active:scale-[0.98] hover:border-amber-300 hover:shadow-sm sm:p-4 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <FileCheck2 className="h-4.5 w-4.5" />
            </span>
            <span className="text-xs font-bold text-slate-700">{stats.aadhaarPct}%</span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">{stats.aadhaarLinked}</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 sm:text-sm">{t('dashAadhaar')}</p>
          <p className="text-[11px] text-amber-700">
            {stats.missingAadhaar} pending • {stats.aadhaarPhotoCount} photo
          </p>
        </button>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        {/* Age Group Distribution (Clickable!) */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs lg:col-span-2">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                {t('dashAgeTitle')}
              </h3>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                {t('dashAgeSub')}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              Voters: {stats.voters18plus}
            </span>
          </div>

          <div className="space-y-2.5">
            {ageBars.map((bar) => {
              const pct = Math.round((bar.count / maxAgeCount) * 100);
              const share = stats.totalMembers ? Math.round((bar.count / stats.totalMembers) * 100) : 0;
              return (
                <button
                  key={bar.preset}
                  onClick={() => onQuickFilter(bar.preset)}
                  className="group block w-full text-left active:scale-[0.99] transition cursor-pointer"
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 group-hover:text-emerald-700">
                      {bar.label}
                    </span>
                    <span className="font-bold text-slate-900">
                      {bar.count} <span className="font-normal text-slate-400">({share}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full ${bar.color} transition-all duration-500 group-hover:opacity-85`}
                      style={{ width: `${Math.max(bar.count > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Official Actions */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs flex flex-col">
          <h3 className="text-sm font-bold text-slate-900 sm:text-base">{t('dashQuickReports')}</h3>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            {t('dashQuickSub')}
          </p>

          <div className="mt-3 space-y-2 flex-1">
            <button
              onClick={() => onQuickFilter('age_13_20')}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40 cursor-pointer"
            >
              <GraduationCap className="h-5 w-5 text-emerald-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">13–20 yrs Youth List</p>
                <p className="text-xs text-slate-500">{stats.age13to20} villagers ready to print</p>
              </div>
              <Printer className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onQuickFilter('age_0_5')}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-rose-300 hover:bg-rose-50/40 cursor-pointer"
            >
              <Baby className="h-5 w-5 text-rose-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">ASHA Infants (0–5 yrs)</p>
                <p className="text-xs text-slate-500">{stats.age0to5} children for vaccination</p>
              </div>
              <HeartPulse className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onQuickFilter('bpl_aay')}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50/40 cursor-pointer"
            >
              <Store className="h-5 w-5 text-amber-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">BPL / Antyodaya Ration</p>
                <p className="text-xs text-slate-500">{stats.bplAndAay} priority families</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onQuickFilter('missing_aadhaar')}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-orange-300 hover:bg-orange-50/40 cursor-pointer"
            >
              <ShieldAlert className="h-5 w-5 text-orange-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">Pending Aadhaar List</p>
                <p className="text-xs text-slate-500">{stats.missingAadhaar} villagers missing number</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>

          <button
            onClick={() => onOpenWhatsAppWithPreset('age_13_20')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            {t('dashBulkWa')}
          </button>
        </div>
      </div>

      {/* Bottom Summary Cards: Ration + Top Occupations */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3 sm:text-base">{t('dashRationTitle')}</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'BPL', count: stats.rationCounts.BPL, cls: 'bg-amber-50 border-amber-200 text-amber-800' },
              { label: 'Antyodaya (AAY)', count: stats.rationCounts['Antyodaya (AAY)'], cls: 'bg-rose-50 border-rose-200 text-rose-800' },
              { label: 'APL', count: stats.rationCounts.APL, cls: 'bg-sky-50 border-sky-200 text-sky-800' },
              { label: 'None / Pending', count: stats.rationCounts.None, cls: 'bg-stone-50 border-stone-200 text-slate-700' },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl border p-3 ${item.cls}`}>
                <p className="text-xl font-extrabold sm:text-2xl">{item.count}</p>
                <p className="text-[11px] font-semibold mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3 sm:text-base">{t('dashOccTitle')}</h3>
          <div className="space-y-2">
            {stats.topOccupations.length === 0 ? (
              <p className="text-sm text-slate-500">No occupation data yet.</p>
            ) : (
              stats.topOccupations.map(([occ, count]) => (
                <div key={occ} className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2">
                  <span className="text-sm font-medium text-slate-700">{occ}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-900 border border-stone-200">
                    {count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
