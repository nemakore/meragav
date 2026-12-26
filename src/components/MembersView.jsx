import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Edit2,
  Filter,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  Search,
  Square,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  EDUCATION_LEVELS,
  exportMembersToCSV,
  formatAgeLabel,
  formatDOB,
  getAgeYears,
  maskAadhaar,
  OCCUPATIONS,
  RATION_CARD_TYPES,
} from '../utils/helpers';
import { getT } from '../utils/i18n';
import { useDebounce } from '../utils/useDebounce';
import PrintOptionsModal, { getPrintCellValue, PRINT_COLUMNS } from './PrintOptionsModal';

const QUICK_PRESETS = [
  { id: 'all', label: 'All Villagers' },
  { id: 'age_13_20', label: '13–20 yrs', highlight: true },
  { id: 'age_0_5', label: '0–5 Infants' },
  { id: 'age_6_12', label: '6–12 School' },
  { id: 'age_18_35', label: '18–35 Youth' },
  { id: 'age_60_plus', label: '60+ Seniors' },
  { id: 'voters_18', label: 'Voters 18+' },
  { id: 'bpl_aay', label: 'BPL / AAY' },
  { id: 'missing_aadhaar', label: 'Missing Aadhaar' },
];

export default function MembersView({
  config,
  houses,
  members,
  role,
  activePreset,
  setActivePreset,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onViewAadhaar,
  onSendSelectedToWhatsApp,
}) {
  const t = getT(config.language);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');
  const [rationFilter, setRationFilter] = useState('All');
  const [occupationFilter, setOccupationFilter] = useState('All');
  const [educationFilter, setEducationFilter] = useState('All');
  const [aadhaarPhotoFilter, setAadhaarPhotoFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [showPrintAadhaar, setShowPrintAadhaar] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printColumns, setPrintColumns] = useState(() =>
    PRINT_COLUMNS.filter((c) => c.defaultOn).map((c) => c.id)
  );
  const [printBlankColumns, setPrintBlankColumns] = useState([]);
  const [printOrientation, setPrintOrientation] = useState('landscape');
  const [printHeaderConfig, setPrintHeaderConfig] = useState({
    title: { enabled: true, text: '' },
    location: { enabled: true, text: '' },
    reportTitle: { enabled: true, text: '' },
    meta: { enabled: true, text: '' },
  });
  const [printSignatureConfig, setPrintSignatureConfig] = useState({
    asha: { enabled: true, title: '', name: '' },
    ration: { enabled: true, title: '', name: '' },
    sarpanch: { enabled: true, title: '', name: '' },
  });

  const houseMap = useMemo(() => {
    const map = {};
    houses.forEach((h) => {
      map[h.id] = h;
    });
    return map;
  }, [houses]);

  const villageOptions = useMemo(() => {
    const set = new Set();
    houses.forEach((h) => {
      if (h.ward && h.ward.trim()) set.add(h.ward.trim());
    });
    return Array.from(set).sort();
  }, [houses]);

  const enrichedMembers = useMemo(() => {
    return members.map((m) => {
      const house = houseMap[m.houseId] || {};
      const age = getAgeYears(m.dob);
      return {
        ...m,
        houseNo: house.houseNo || '—',
        ward: house.ward || '—',
        rationCardType: house.rationCardType || 'None',
        rationCardNo: house.rationCardNo || '',
        houseObj: house,
        age,
      };
    });
  }, [members, houseMap]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return enrichedMembers
      .filter((m) => {
        // Quick preset
        if (activePreset === 'age_13_20' && (m.age === null || m.age < 13 || m.age > 20)) return false;
        if (activePreset === 'age_0_5' && (m.age === null || m.age < 0 || m.age > 5)) return false;
        if (activePreset === 'age_6_12' && (m.age === null || m.age < 6 || m.age > 12)) return false;
        if (activePreset === 'age_18_35' && (m.age === null || m.age < 18 || m.age > 35)) return false;
        if (activePreset === 'age_21_35' && (m.age === null || m.age < 21 || m.age > 35)) return false;
        if (activePreset === 'age_36_59' && (m.age === null || m.age < 36 || m.age > 59)) return false;
        if (activePreset === 'age_60_plus' && (m.age === null || m.age < 60)) return false;
        if (activePreset === 'voters_18' && (m.age === null || m.age < 18)) return false;
        if (activePreset === 'bpl_aay' && m.rationCardType !== 'BPL' && m.rationCardType !== 'Antyodaya (AAY)') return false;
        if (activePreset === 'missing_aadhaar' && m.aadhaarNumber && m.aadhaarNumber.trim().length >= 4) return false;

        // Custom age range
        if (minAge !== '' && (m.age === null || m.age < Number(minAge))) return false;
        if (maxAge !== '' && (m.age === null || m.age > Number(maxAge))) return false;

        if (genderFilter !== 'All' && m.gender !== genderFilter) return false;
        if (wardFilter !== 'All' && m.ward !== wardFilter) return false;
        if (rationFilter !== 'All' && m.rationCardType !== rationFilter) return false;
        if (occupationFilter !== 'All' && m.occupation !== occupationFilter) return false;
        if (educationFilter !== 'All' && m.education !== educationFilter) return false;
        if (aadhaarPhotoFilter === 'yes' && !m.hasAadhaarImage) return false;
        if (aadhaarPhotoFilter === 'no' && m.hasAadhaarImage) return false;

        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.houseNo.toLowerCase().includes(q) ||
          (m.mobile || '').includes(q) ||
          (m.email || '').toLowerCase().includes(q) ||
          (m.occupation || '').toLowerCase().includes(q) ||
          (m.education || '').toLowerCase().includes(q) ||
          (m.aadhaarNumber || '').includes(q)
        );
      })
      .sort((a, b) => a.houseNo.localeCompare(b.houseNo, undefined, { numeric: true }));
  }, [
    enrichedMembers,
    activePreset,
    minAge,
    maxAge,
    genderFilter,
    wardFilter,
    rationFilter,
    occupationFilter,
    educationFilter,
    aadhaarPhotoFilter,
    debouncedSearch,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const rowsForExport = selectedIds.size > 0
    ? filtered.filter((m) => selectedIds.has(m.id))
    : filtered;

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((m) => selectedIds.has(m.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((m) => m.id)));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetAllFilters = () => {
    setActivePreset('all');
    setSearch('');
    setMinAge('');
    setMaxAge('');
    setGenderFilter('All');
    setWardFilter('All');
    setRationFilter('All');
    setOccupationFilter('All');
    setEducationFilter('All');
    setAadhaarPhotoFilter('All');
    setSelectedIds(new Set());
  };

  const handlePrint = () => {
    setPrintModalOpen(true);
  };

  const handleConfirmPrint = () => {
    setPrintModalOpen(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const activePrintCols = useMemo(
    () => PRINT_COLUMNS.filter((c) => printColumns.includes(c.id)),
    [printColumns]
  );

  const handleExportCSV = () => {
    const label = activePreset === 'all' ? 'all-villagers' : activePreset;
    exportMembersToCSV(
      rowsForExport,
      `${config.villageName.toLowerCase()}-${label}-${new Date().toISOString().slice(0, 10)}.csv`,
      { includeAadhaar: true, maskAadhaarNumbers: !showPrintAadhaar }
    );
  };

  const computedPrintTitle =
    reportTitle.trim() ||
    (() => {
      const found = QUICK_PRESETS.find((p) => p.id === activePreset);
      if (found && found.id !== 'all') return `${found.label} — Official Village Register`;
      if (minAge !== '' || maxAge !== '') return `Age ${minAge || '0'}–${maxAge || '120'} yrs — Official List`;
      return 'Complete Village Family Register';
    })();

  const defaultPrintHeader = {
    title: `${config.gramPanchayat} — ${config.villageName}`,
    location: `Block: ${config.block} | District: ${config.district}, ${config.state}`,
    reportTitle: computedPrintTitle,
    meta: `Date: ${new Date().toLocaleDateString('en-IN')} | Total Records: ${rowsForExport.length}`,
  };

  const resolvedPrintHeader = {
    title: printHeaderConfig.title.text.trim() || defaultPrintHeader.title,
    location: printHeaderConfig.location.text.trim() || defaultPrintHeader.location,
    reportTitle: printHeaderConfig.reportTitle.text.trim() || defaultPrintHeader.reportTitle,
    meta: printHeaderConfig.meta.text.trim() || defaultPrintHeader.meta,
  };

  const hasAnyPrintHeader =
    printHeaderConfig.title.enabled ||
    printHeaderConfig.location.enabled ||
    printHeaderConfig.reportTitle.enabled ||
    printHeaderConfig.meta.enabled;

  const defaultPrintSignatures = {
    asha: { title: 'ASHA Worker', name: config.ashaWorkerName || '' },
    ration: { title: 'Ration Centre Dealer', name: config.rationDealerName || '' },
    sarpanch: { title: 'Sarpanch / Secretary', name: config.sarpanchName || '' },
  };

  const activePrintSignatures = ['asha', 'ration', 'sarpanch']
    .filter((key) => printSignatureConfig[key].enabled)
    .map((key) => ({
      key,
      title: printSignatureConfig[key].title.trim() || defaultPrintSignatures[key].title,
      name: printSignatureConfig[key].name.trim() || defaultPrintSignatures[key].name,
    }));

  const hasCustomFilter =
    minAge !== '' ||
    maxAge !== '' ||
    genderFilter !== 'All' ||
    wardFilter !== 'All' ||
    rationFilter !== 'All' ||
    occupationFilter !== 'All' ||
    educationFilter !== 'All' ||
    aadhaarPhotoFilter !== 'All';

  return (
    <div className="space-y-3">
      {/* Screen-Only Controls */}
      <div className="no-print space-y-2.5 sm:space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              {t('membersTitle')}
            </h2>
            <p className="text-xs text-slate-500">
              Showing <strong className="text-slate-900">{filtered.length}</strong> of {members.length} villagers
              {selectedIds.size > 0 && (
                <span className="ml-2 font-semibold text-emerald-700">
                  • {selectedIds.size} selected
                </span>
              )}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              onClick={handleExportCSV}
              disabled={rowsForExport.length === 0}
              className="flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-700 shadow-2xs transition active:scale-95 hover:bg-stone-50 disabled:opacity-50 sm:px-3.5 sm:text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{t('exportCsv')}</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={rowsForExport.length === 0}
              className="flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-700 shadow-2xs transition active:scale-95 hover:bg-stone-50 disabled:opacity-50 sm:px-3.5 sm:text-xs cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span className="truncate">{t('printRegister')}</span>
            </button>
            <button
              onClick={onAddMember}
              className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white shadow-2xs transition active:scale-95 hover:bg-emerald-700 sm:px-3.5 sm:text-xs cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('addVillager')}</span>
            </button>
          </div>
        </div>

        {/* One-Click Smart Filter Chips (Horizontal swipe on mobile, wrap on desktop) */}
        <div className="no-scrollbar -mx-3.5 flex items-center gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {QUICK_PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => {
                  setActivePreset(preset.id);
                  setSelectedIds(new Set());
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 cursor-pointer border ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                    : preset.highlight
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Search & Advanced Filters */}
        <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-2xs space-y-2.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, house, mobile..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAdvanced((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  showAdvanced || hasCustomFilter
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                Filters{hasCustomFilter ? ' (Active)' : ''}
              </button>
              {(hasCustomFilter || activePreset !== 'all' || search) && (
                <button
                  onClick={resetAllFilters}
                  className="flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {showAdvanced && (
            <div className="grid grid-cols-2 gap-3 border-t border-stone-100 pt-3 sm:grid-cols-3 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Min Age (yrs)</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={minAge}
                  onChange={(e) => {
                    setMinAge(e.target.value);
                    setActivePreset('all');
                  }}
                  placeholder="e.g. 13"
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Max Age (yrs)</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={maxAge}
                  onChange={(e) => {
                    setMaxAge(e.target.value);
                    setActivePreset('all');
                  }}
                  placeholder="e.g. 20"
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Gender</label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">All</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Village Name</label>
                <select
                  value={wardFilter}
                  onChange={(e) => setWardFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">All Villages</option>
                  {villageOptions.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Ration Card</label>
                <select
                  value={rationFilter}
                  onChange={(e) => setRationFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">All Cards</option>
                  {RATION_CARD_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Occupation</label>
                <select
                  value={occupationFilter}
                  onChange={(e) => setOccupationFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">All Occupations</option>
                  {OCCUPATIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Education</label>
                <select
                  value={educationFilter}
                  onChange={(e) => setEducationFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">All Levels</option>
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">Aadhaar Photo</label>
                <select
                  value={aadhaarPhotoFilter}
                  onChange={(e) => setAadhaarPhotoFilter(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="All">Any</option>
                  <option value="yes">Photo Uploaded</option>
                  <option value="no">Photo Pending</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-3 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-2.5">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <label className="text-[11px] font-semibold text-slate-500 shrink-0">Print Heading:</label>
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="e.g. Scholarship List (13–20 yrs)"
                    className="w-full max-w-xs rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrintAadhaar}
                    onChange={(e) => setShowPrintAadhaar(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Show full Aadhaar in Print & CSV
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-900 px-4 py-3 text-white shadow-md">
            <p className="text-sm font-semibold">
              {selectedIds.size} villager{selectedIds.size === 1 ? '' : 's'} selected
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onSendSelectedToWhatsApp(Array.from(selectedIds))}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-400 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Send WhatsApp Suchna
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Selected
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                onClick={() => setSelectedIds(new Set())}
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Clear selection"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Native Mobile Card List View (< md) */}
      <div className="no-print space-y-2.5 md:hidden">
        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 text-slate-700 cursor-pointer"
            >
              {allFilteredSelected ? (
                <CheckSquare className="h-4 w-4 text-emerald-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              Select All ({filtered.length})
            </button>
            {selectedIds.size > 0 && (
              <span className="text-emerald-700">{selectedIds.size} selected</span>
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-slate-500">
            No villagers match your current filters.
          </div>
        ) : (
          paginatedRows.map((m) => {
            const isSelected = selectedIds.has(m.id);
            const waUrl = m.mobile
              ? buildWhatsAppUrl(
                  m.mobile,
                  `Namaste ${m.name} ji (${m.houseNo}), ${config.villageName} se suchna:`
                )
              : null;

            return (
              <div
                key={m.id}
                className={`rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
                  isSelected ? 'border-emerald-400 bg-emerald-50/40' : 'border-stone-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    onClick={() => toggleOne(m.id)}
                    className="mt-0.5 shrink-0 text-slate-400 cursor-pointer"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4.5 w-4.5 text-emerald-600" />
                    ) : (
                      <Square className="h-4.5 w-4.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{m.name}</h3>
                        <p className="text-[11px] text-slate-500">
                          {m.relation} • {m.gender}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        {formatAgeLabel(m.dob)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-slate-700">
                        {m.houseNo}
                      </span>
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-slate-600">
                        {m.ward}
                      </span>
                      <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                        {m.rationCardType}
                      </span>
                      {!m.aadhaarNumber && (
                        <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                          Aadhaar Pending
                        </span>
                      )}
                    </div>

                    {(m.education || m.occupation) && (
                      <p className="mt-1.5 text-[11px] text-slate-500 truncate">
                        {[m.education, m.occupation].filter(Boolean).join(' • ')}
                      </p>
                    )}

                    {m.healthNote && (
                      <p className="mt-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700">
                        {m.healthNote}
                      </p>
                    )}

                    {/* Quick 1-Tap Action Bar */}
                    <div className="mt-2.5 flex items-center justify-between border-t border-stone-100 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        {m.mobile && (
                          <a
                            href={`tel:${m.mobile}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 border border-sky-200 active:scale-95"
                            title="Call"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 active:scale-95"
                            title="WhatsApp"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {m.hasAadhaarImage && (
                          <button
                            onClick={() => onViewAadhaar(m, m.houseObj)}
                            className="flex h-8 items-center gap-1 rounded-lg bg-stone-50 px-2 text-[11px] font-semibold text-slate-700 border border-stone-200 active:scale-95 cursor-pointer"
                          >
                            <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                            Aadhaar
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onEditMember(m)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-slate-600 active:scale-95 cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteMember(m.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-rose-500 active:scale-95 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Data Table (>= md) */}
      <div className="no-print hidden overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
            <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-10 px-3 py-3 text-center">
                  <button
                    onClick={toggleSelectAll}
                    className="text-slate-500 hover:text-emerald-700 cursor-pointer"
                    title="Select all filtered"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3">House / Village</th>
                <th className="px-3 py-3">Name & Relation</th>
                <th className="px-3 py-3">Gender</th>
                <th className="px-3 py-3">DOB & Age (Auto)</th>
                {role !== 'ration' && <th className="px-3 py-3">Education</th>}
                {role === 'ration' ? (
                  <th className="px-3 py-3">Ration Card</th>
                ) : (
                  <th className="px-3 py-3">Occupation</th>
                )}
                <th className="px-3 py-3">Mobile</th>
                <th className="px-3 py-3">Aadhaar</th>
                {role === 'asha' && <th className="px-3 py-3">Health Note</th>}
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-slate-500">
                    No villagers match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((m) => {
                  const isSelected = selectedIds.has(m.id);
                  return (
                    <tr
                      key={m.id}
                      className={`transition ${isSelected ? 'bg-emerald-50/50' : 'hover:bg-stone-50'}`}
                    >
                      <td className="px-3 py-2.5 text-center">
                        <button
                          onClick={() => toggleOne(m.id)}
                          className="text-slate-400 hover:text-emerald-700 cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-bold text-slate-900">{m.houseNo}</p>
                        <p className="text-[11px] text-slate-500">{m.ward}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="text-[11px] text-slate-500">{m.relation}</p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{m.gender}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
                          {formatAgeLabel(m.dob)}
                        </span>
                        <p className="mt-0.5 text-[10px] text-slate-400">{formatDOB(m.dob)}</p>
                      </td>
                      {role !== 'ration' && (
                        <td className="px-3 py-2.5 text-slate-700">{m.education || '—'}</td>
                      )}
                      {role === 'ration' ? (
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                            {m.rationCardType}
                          </span>
                          {m.rationCardNo && (
                            <p className="mt-0.5 font-mono text-[10px] text-slate-400">{m.rationCardNo}</p>
                          )}
                        </td>
                      ) : (
                        <td className="px-3 py-2.5 text-slate-700">{m.occupation || '—'}</td>
                      )}
                      <td className="px-3 py-2.5 text-slate-700">
                        <p>{m.mobile || '—'}</p>
                        {m.email && (
                          <p title={m.email} className="text-[10px] text-slate-400 truncate max-w-[180px]">
                            {m.email}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-[11px] ${
                              m.aadhaarNumber ? 'text-slate-700' : 'text-amber-600 font-semibold'
                            }`}
                          >
                            {m.aadhaarNumber ? maskAadhaar(m.aadhaarNumber) : 'Pending'}
                          </span>
                          {m.hasAadhaarImage && (
                            <button
                              onClick={() => onViewAadhaar(m, m.houseObj)}
                              title="View Aadhaar Image"
                              className="rounded bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <ImageIcon className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      {role === 'asha' && (
                        <td className="px-3 py-2.5 text-rose-700 text-[11px] max-w-[160px]">
                          {m.healthNote || '—'}
                        </td>
                      )}
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onEditMember(m)}
                            title="Edit villager"
                            className="rounded p-1 text-slate-500 hover:bg-stone-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteMember(m.id)}
                            title="Delete villager"
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar (keeps large villages lightning fast) */}
      {filtered.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 shadow-2xs">
          <div className="flex items-center gap-2">
            <span>
              Page <strong className="text-slate-900">{safePage}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong> ({filtered.length} records)
            </span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold outline-none focus:border-emerald-500"
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* Quick Action Bar at bottom when filtered has results */}
      {filtered.length > 0 && selectedIds.size === 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Want to message all <strong>{filtered.length}</strong> filtered villagers at once?
          </span>
          <button
            onClick={() => onSendSelectedToWhatsApp(filtered.map((m) => m.id))}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white transition hover:bg-emerald-700 cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Send WhatsApp Suchna to Filtered List
          </button>
        </div>
      )}

      {/* Dynamic Print Page Orientation (margin: 0 removes browser date/title header & footer) */}
      <style>{`@media print { @page { size: A4 ${printOrientation}; margin: 0; } }`}</style>

      {/* Print Column Selection Modal */}
      <PrintOptionsModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        selectedColumns={printColumns}
        setSelectedColumns={setPrintColumns}
        blankColumns={printBlankColumns}
        setBlankColumns={setPrintBlankColumns}
        headerConfig={printHeaderConfig}
        setHeaderConfig={setPrintHeaderConfig}
        defaultHeader={defaultPrintHeader}
        orientation={printOrientation}
        setOrientation={setPrintOrientation}
        showFullAadhaar={showPrintAadhaar}
        setShowFullAadhaar={setShowPrintAadhaar}
        signatureConfig={printSignatureConfig}
        setSignatureConfig={setPrintSignatureConfig}
        defaultSignatures={defaultPrintSignatures}
        rows={rowsForExport}
        onConfirmPrint={handleConfirmPrint}
      />

      {/* Official Print-Only Layout */}
      <div className="print-only">
        {hasAnyPrintHeader && (
          <div style={{ textAlign: 'center', marginBottom: '12px', borderBottom: '2px solid #0f172a', paddingBottom: '8px' }}>
            {printHeaderConfig.title.enabled && (
              <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>
                {resolvedPrintHeader.title}
              </h1>
            )}
            {printHeaderConfig.location.enabled && (
              <p style={{ fontSize: '11px', margin: '2px 0' }}>
                {resolvedPrintHeader.location}
              </p>
            )}
            {printHeaderConfig.reportTitle.enabled && (
              <h2 style={{ fontSize: '14px', fontWeight: 700, margin: '6px 0 2px' }}>
                {resolvedPrintHeader.reportTitle}
              </h2>
            )}
            {printHeaderConfig.meta.enabled && (
              <p style={{ fontSize: '10px', margin: 0 }}>
                {resolvedPrintHeader.meta}
              </p>
            )}
          </div>
        )}

        <table className="print-table">
          <thead>
            <tr>
              {activePrintCols.map((col) => (
                <th key={col.id}>{col.label}</th>
              ))}
              {printBlankColumns.map((col) => (
                <th key={col.id} style={{ minWidth: '95px' }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowsForExport.map((m, idx) => (
              <tr key={m.id}>
                {activePrintCols.map((col) => (
                  <td
                    key={col.id}
                    style={printBlankColumns.length > 0 ? { paddingTop: '9px', paddingBottom: '9px' } : undefined}
                  >
                    {getPrintCellValue(col.id, m, idx, showPrintAadhaar)}
                  </td>
                ))}
                {printBlankColumns.map((col) => (
                  <td
                    key={col.id}
                    style={{ minWidth: '95px', paddingTop: '9px', paddingBottom: '9px' }}
                  >
                    &nbsp;
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {activePrintSignatures.length > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent:
                activePrintSignatures.length === 1 ? 'flex-end' : 'space-between',
              marginTop: '36px',
              fontSize: '11px',
              gap: '24px',
            }}
          >
            {activePrintSignatures.map((sig) => (
              <div key={sig.key} style={{ textAlign: 'center' }}>
                <p>__________________________</p>
                <p style={{ fontWeight: 700 }}>{sig.title}</p>
                {sig.name && <p>{sig.name}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
