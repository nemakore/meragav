import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit2,
  Home,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl, formatAgeLabel, maskAadhaar, RATION_CARD_TYPES } from '../utils/helpers';
import { getT } from '../utils/i18n';
import { useDebounce } from '../utils/useDebounce';

const RATION_BADGES = {
  BPL: 'bg-amber-50 text-amber-800 border-amber-200',
  'Antyodaya (AAY)': 'bg-rose-50 text-rose-800 border-rose-200',
  APL: 'bg-sky-50 text-sky-800 border-sky-200',
  None: 'bg-stone-100 text-slate-600 border-stone-200',
};

export default function HousesView({
  houses,
  members,
  villageName,
  onAddHouse,
  onEditHouse,
  onDeleteHouse,
  onAddMemberToHouse,
  onEditMember,
  onDeleteMember,
  onViewAadhaar,
  lang,
}) {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [wardFilter, setWardFilter] = useState('All');
  const [rationFilter, setRationFilter] = useState('All');
  const [expandedHouseId, setExpandedHouseId] = useState(houses[0]?.id || null);

  const villageOptions = useMemo(() => {
    const set = new Set();
    houses.forEach((h) => {
      if (h.ward && h.ward.trim()) set.add(h.ward.trim());
    });
    return Array.from(set).sort();
  }, [houses]);

  const enrichedHouses = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return houses
      .map((house) => {
        const family = members.filter((m) => m.houseId === house.id);
        const head =
          family.find((m) => m.relation === 'Head (Mukhiya)') || family[0] || null;
        const aadhaarCount = family.filter((m) => m.aadhaarNumber?.trim()).length;
        return { house, family, head, aadhaarCount };
      })
      .filter(({ house, family, head }) => {
        if (wardFilter !== 'All' && house.ward !== wardFilter) return false;
        if (rationFilter !== 'All' && (house.rationCardType || 'None') !== rationFilter) return false;
        if (!q) return true;
        return (
          house.houseNo.toLowerCase().includes(q) ||
          (house.mohalla || '').toLowerCase().includes(q) ||
          (house.rationCardNo || '').toLowerCase().includes(q) ||
          (head?.name || '').toLowerCase().includes(q) ||
          family.some(
            (m) =>
              m.name.toLowerCase().includes(q) ||
              (m.mobile || '').includes(q)
          )
        );
      })
      .sort((a, b) => a.house.houseNo.localeCompare(b.house.houseNo, undefined, { numeric: true }));
  }, [houses, members, debouncedSearch, wardFilter, rationFilter]);

  return (
    <div className="space-y-3">
      {/* Header & Actions */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{t('housesTitle')}</h2>
          <p className="text-xs text-slate-500">
            {enrichedHouses.length}/{houses.length} houses
          </p>
        </div>
        <button
          onClick={onAddHouse}
          className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700 sm:w-auto sm:text-sm cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {t('addNewHouse')}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-2xs sm:grid-cols-12 sm:gap-3">
        <div className="relative col-span-2 sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search house, name, mobile..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
          />
        </div>
        <div className="col-span-1 sm:col-span-3">
          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
          >
            <option value="All">{t('allVillages')}</option>
            {villageOptions.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>
        <div className="col-span-1 sm:col-span-3">
          <select
            value={rationFilter}
            onChange={(e) => setRationFilter(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
          >
            <option value="All">{t('allRationCards')}</option>
            {RATION_CARD_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Houses List */}
      {enrichedHouses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <Home className="mx-auto h-10 w-10 text-stone-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">No houses found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search filter or add a new house to the village register.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {enrichedHouses.map(({ house, family, head, aadhaarCount }) => {
            const isExpanded = expandedHouseId === house.id;
            const waUrl = head?.mobile
              ? buildWhatsAppUrl(
                  head.mobile,
                  `Namaste ${head.name} ji (House ${house.houseNo}), ${villageName} Gram Panchayat se suchna:`
                )
              : null;

            return (
              <div
                key={house.id}
                className={`overflow-hidden rounded-2xl border bg-white transition ${
                  isExpanded ? 'border-emerald-300 shadow-sm' : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                {/* House Card Summary Row */}
                <div
                  onClick={() => setExpandedHouseId(isExpanded ? null : house.id)}
                  className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                      <span className="text-[10px] font-semibold uppercase leading-none text-emerald-600">
                        House
                      </span>
                      <span className="text-sm font-extrabold leading-tight mt-0.5">
                        {house.houseNo}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {head ? head.name : 'No Head Added Yet'}
                        </h3>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {house.ward}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            RATION_BADGES[house.rationCardType || 'None']
                          }`}
                        >
                          {house.rationCardType || 'None'}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {family.length} Member{family.length === 1 ? '' : 's'}
                        </span>
                        {head?.mobile && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {head.mobile}
                          </span>
                        )}
                        <span className="text-slate-500">
                          Aadhaar: <strong className="text-slate-700">{aadhaarCount}/{family.length}</strong>
                        </span>
                        {house.mohalla && <span>{house.mohalla}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div
                    className="flex items-center gap-1.5 self-end sm:self-center shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="WhatsApp Mukhiya"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      onClick={() => onAddMemberToHouse(house.id)}
                      title="Add family member"
                      className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">Add Member</span>
                    </button>
                    <button
                      onClick={() => onEditHouse(house)}
                      title="Edit house details"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-slate-500 transition hover:bg-stone-100 hover:text-slate-900 cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteHouse(house.id)}
                      title="Delete house and members"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setExpandedHouseId(isExpanded ? null : house.id)}
                      aria-label={isExpanded ? 'Collapse house members' : 'Expand house members'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Family Table */}
                {isExpanded && (
                  <div className="border-t border-stone-200 bg-stone-50/70 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {house.rationCardNo && (
                          <span>
                            Ration Card No: <strong className="text-slate-900">{house.rationCardNo}</strong>
                          </span>
                        )}
                        {house.address && (
                          <span>
                            Address: <strong className="text-slate-900">{house.address}</strong>
                          </span>
                        )}
                        {house.notes && (
                          <span className="text-emerald-700 font-medium">Note: {house.notes}</span>
                        )}
                      </div>
                    </div>

                    {family.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-slate-500">
                        No members added to this house yet.{' '}
                        <button
                          onClick={() => onAddMemberToHouse(house.id)}
                          className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Add first member
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="mb-1.5 text-right text-[10px] font-semibold text-slate-400 sm:hidden">
                          Swipe table → for more details
                        </p>
                        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                          <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                            <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                              <tr>
                                <th className="px-3 py-2.5">Name & Relation</th>
                                <th className="px-3 py-2.5">Gender</th>
                                <th className="px-3 py-2.5 whitespace-nowrap">Age (Auto)</th>
                              <th className="px-3 py-2.5">Education</th>
                              <th className="px-3 py-2.5">Occupation</th>
                              <th className="px-3 py-2.5">Mobile</th>
                              <th className="px-3 py-2.5">Aadhaar</th>
                              <th className="px-3 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {family.map((m) => (
                              <tr key={m.id} className="hover:bg-stone-50/80">
                                <td className="px-3 py-2.5">
                                  <p className="font-semibold text-slate-900">{m.name}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {m.relation}
                                    {m.healthNote ? ` • ${m.healthNote}` : ''}
                                  </p>
                                </td>
                                <td className="px-3 py-2.5 text-slate-700">{m.gender}</td>
                                <td className="px-3 py-2.5 whitespace-nowrap">
                                  <span className="inline-block whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                                    {formatAgeLabel(m.dob)}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-slate-700">{m.education || '—'}</td>
                                <td className="px-3 py-2.5 text-slate-700">{m.occupation || '—'}</td>
                                <td className="px-3 py-2.5 text-slate-700">{m.mobile || '—'}</td>
                                <td className="px-3 py-2.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[11px] text-slate-600">
                                      {maskAadhaar(m.aadhaarNumber)}
                                    </span>
                                    {m.hasAadhaarImage && (
                                      <button
                                        onClick={() => onViewAadhaar(m, house)}
                                        title="View Aadhaar Image"
                                        className="rounded bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                      >
                                        <ImageIcon className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      onClick={() => onEditMember(m)}
                                      className="rounded p-1 text-slate-500 hover:bg-stone-100 hover:text-slate-900 cursor-pointer"
                                      title="Edit member"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      onClick={() => onDeleteMember(m.id)}
                                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                      title="Delete member"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
