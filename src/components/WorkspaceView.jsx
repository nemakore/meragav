import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Download,
  Edit2,
  FileSpreadsheet,
  MessageCircle,
  PenLine,
  Pin,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { exportMembersToCSV, generateId } from '../utils/helpers';
import { getT } from '../utils/i18n';
import {
  getDefaultTemplates,
  getMembersForTemplate,
  loadWorkspaceTemplates,
  saveWorkspaceTemplates,
  TEMPLATE_CATEGORIES,
} from '../utils/workspaceTemplates';
import PrintOptionsModal, { getPrintCellValue, PRINT_COLUMNS } from './PrintOptionsModal';
import TemplateModal from './TemplateModal';

export default function WorkspaceView({
  config,
  houses,
  members,
  onSendSelectedToWhatsApp,
}) {
  const t = getT(config.language);
  const [templates, setTemplates] = useState(() => loadWorkspaceTemplates());
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeTemplateId, setActiveTemplateId] = useState(null);

  // Template Modal state
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  // Pin Member Picker inside active template
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [pinSearch, setPinSearch] = useState('');

  // Print Modal state (preloaded from active template)
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printColumns, setPrintColumns] = useState([]);
  const [printBlankColumns, setPrintBlankColumns] = useState([]);
  const [printOrientation, setPrintOrientation] = useState('landscape');
  const [showFullAadhaar, setShowFullAadhaar] = useState(false);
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

  useEffect(() => {
    saveWorkspaceTemplates(templates);
  }, [templates]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) || null,
    [templates, activeTemplateId]
  );

  const visibleTemplates = useMemo(() => {
    if (categoryFilter === 'all') return templates;
    return templates.filter((t) => t.category === categoryFilter);
  }, [templates, categoryFilter]);

  const activeRows = useMemo(() => {
    if (!activeTemplate) return [];
    return getMembersForTemplate(activeTemplate, houses, members);
  }, [activeTemplate, houses, members]);

  const activeRowIds = useMemo(
    () => new Set(activeRows.map((m) => m.id)),
    [activeRows]
  );

  const houseMap = useMemo(() => {
    const map = {};
    houses.forEach((h) => {
      map[h.id] = h;
    });
    return map;
  }, [houses]);

  const pinCandidates = useMemo(() => {
    const q = pinSearch.trim().toLowerCase();
    return members
      .map((m) => ({ ...m, houseNo: houseMap[m.houseId]?.houseNo || '—' }))
      .filter((m) => {
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.houseNo.toLowerCase().includes(q) ||
          (m.mobile || '').includes(q) ||
          (m.healthNote || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [members, houseMap, pinSearch]);

  const preparePrintForTemplate = (tpl) => {
    setPrintColumns(tpl.columns || ['sno', 'houseNo', 'name', 'relation', 'gender', 'age', 'mobile']);
    setPrintBlankColumns(tpl.blankColumns || []);
    setPrintOrientation(tpl.orientation || 'landscape');
    setShowFullAadhaar(false);
    setPrintHeaderConfig({
      title: { enabled: true, text: '' },
      location: { enabled: true, text: '' },
      reportTitle: { enabled: true, text: tpl.reportTitle || tpl.name },
      meta: { enabled: true, text: '' },
    });
    const sigs = tpl.signatures || { asha: true, ration: false, sarpanch: true };
    setPrintSignatureConfig({
      asha: { enabled: Boolean(sigs.asha), title: '', name: '' },
      ration: { enabled: Boolean(sigs.ration), title: '', name: '' },
      sarpanch: { enabled: Boolean(sigs.sarpanch), title: '', name: '' },
    });
    setPrintModalOpen(true);
  };

  const handleConfirmPrint = () => {
    setPrintModalOpen(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const handleSaveTemplate = (tplData) => {
    if (editingTemplate) {
      setTemplates((prev) =>
        prev.map((t) => (t.id === editingTemplate.id ? { ...tplData, id: t.id } : t))
      );
    } else {
      const created = { ...tplData, id: generateId('tpl') };
      setTemplates((prev) => [created, ...prev]);
      setActiveTemplateId(created.id);
    }
    setTemplateModalOpen(false);
    setEditingTemplate(null);
  };

  const handleDuplicate = (tpl, e) => {
    e?.stopPropagation();
    const copy = {
      ...tpl,
      id: generateId('tpl'),
      name: `${tpl.name} (Copy)`,
      pinnedMemberIds: [...(tpl.pinnedMemberIds || [])],
      excludedMemberIds: [...(tpl.excludedMemberIds || [])],
    };
    setTemplates((prev) => [copy, ...prev]);
  };

  const handleDeleteTemplate = (tplId, e) => {
    e?.stopPropagation();
    const tpl = templates.find((t) => t.id === tplId);
    if (!window.confirm(`Delete template "${tpl?.name || ''}"?`)) return;
    setTemplates((prev) => prev.filter((t) => t.id !== tplId));
    if (activeTemplateId === tplId) setActiveTemplateId(null);
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Restore default ASHA / Panchayat / Ration templates? Custom templates will be replaced.')) return;
    setTemplates(getDefaultTemplates());
    setActiveTemplateId(null);
  };

  const handleTogglePinMember = (memberId) => {
    if (!activeTemplate) return;
    setTemplates((prev) =>
      prev.map((t) => {
        if (t.id !== activeTemplate.id) return t;
        const pinned = new Set(t.pinnedMemberIds || []);
        const excluded = new Set(t.excludedMemberIds || []);
        if (activeRowIds.has(memberId)) {
          pinned.delete(memberId);
          excluded.add(memberId);
        } else {
          excluded.delete(memberId);
          pinned.add(memberId);
        }
        return {
          ...t,
          pinnedMemberIds: Array.from(pinned),
          excludedMemberIds: Array.from(excluded),
        };
      })
    );
  };

  const getCategoryMeta = (catId) =>
    TEMPLATE_CATEGORIES.find((c) => c.id === catId) || TEMPLATE_CATEGORIES[3];

  const activePrintCols = useMemo(
    () => PRINT_COLUMNS.filter((c) => printColumns.includes(c.id)),
    [printColumns]
  );

  const defaultPrintHeader = {
    title: `${config.gramPanchayat} — ${config.villageName}`,
    location: `Block: ${config.block} | District: ${config.district}, ${config.state}`,
    reportTitle: activeTemplate?.reportTitle || activeTemplate?.name || 'Village Document',
    meta: `Date: ${new Date().toLocaleDateString('en-IN')} | Total Records: ${activeRows.length}`,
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

  // View 1: Opened Template Sheet
  if (activeTemplate) {
    const cat = getCategoryMeta(activeTemplate.category);
    const previewCols = PRINT_COLUMNS.filter((c) => (activeTemplate.columns || []).includes(c.id));

    return (
      <div className="space-y-4">
        {/* Screen-only Header & Actions */}
        <div className="no-print space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <button
                onClick={() => {
                  setActiveTemplateId(null);
                  setShowPinPicker(false);
                }}
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-600 transition hover:bg-stone-100 cursor-pointer"
                title="Back to Workspace"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">{activeTemplate.name}</h2>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.badge}`}>
                    {cat.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeTemplate.description || 'Reusable monthly document template'} •{' '}
                  <strong className="text-slate-800">{activeRows.length} villager{activeRows.length === 1 ? '' : 's'}</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                onClick={() => setShowPinPicker((v) => !v)}
                className={`col-span-2 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:col-span-1 cursor-pointer ${
                  showPinPicker
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" />
                <span>Add / Remove Villager</span>
              </button>
              <button
                onClick={() => {
                  setEditingTemplate(activeTemplate);
                  setTemplateModalOpen(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5 shrink-0" />
                <span>Edit</span>
              </button>
              <button
                disabled={activeRows.length === 0}
                onClick={() => onSendSelectedToWhatsApp(activeRows.map((m) => m.id))}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <span>WhatsApp</span>
              </button>
              <button
                disabled={activeRows.length === 0}
                onClick={() =>
                  exportMembersToCSV(
                    activeRows,
                    `${activeTemplate.id}-${new Date().toISOString().slice(0, 10)}.csv`,
                    { includeAadhaar: true, maskAadhaarNumbers: true }
                  )
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>CSV</span>
              </button>
              <button
                disabled={activeRows.length === 0}
                onClick={() => preparePrintForTemplate(activeTemplate)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>Print PDF</span>
              </button>
            </div>
          </div>

          {/* Manual Pin / Unpin Member Drawer */}
          {showPinPicker && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <Pin className="h-3.5 w-3.5 text-emerald-700" />
                  Manually Add / Exclude Villagers for this Monthly Document
                </p>
                <button
                  onClick={() => setShowPinPicker(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={pinSearch}
                  onChange={(e) => setPinSearch(e.target.value)}
                  placeholder="Search villager by name, house no, mobile, health note..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div className="max-h-56 overflow-y-auto grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pinCandidates.map((m) => {
                  const included = activeRowIds.has(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleTogglePinMember(m.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
                        included
                          ? 'border-emerald-400 bg-white text-emerald-900 shadow-2xs'
                          : 'border-stone-200 bg-white/70 text-slate-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{m.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {m.houseNo} {m.healthNote ? `• ${m.healthNote}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          included
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-100 text-slate-600'
                        }`}
                      >
                        {included ? 'Added ✓' : '+ Add'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Screen Table Preview */}
          <p className="text-right text-[10px] font-semibold text-slate-400 md:hidden">
            Swipe table → for all columns
          </p>
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    {previewCols.map((col) => (
                      <th key={col.id} className="px-3 py-3 whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                    {(activeTemplate.blankColumns || []).map((col) => (
                      <th
                        key={col.id}
                        className="border-l border-amber-200 bg-amber-50/70 px-3 py-3 text-amber-900 whitespace-nowrap min-w-[95px]"
                      >
                        <span className="inline-flex items-center gap-1">
                          <PenLine className="h-3 w-3" />
                          {col.label}
                        </span>
                      </th>
                    ))}
                    <th className="px-3 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {activeRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={previewCols.length + (activeTemplate.blankColumns || []).length + 1}
                        className="px-4 py-12 text-center text-sm text-slate-500"
                      >
                        Is template me abhi koi villager matched nahi hai.{' '}
                        <button
                          onClick={() => setShowPinPicker(true)}
                          className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Manually Add / Pin Villager
                        </button>{' '}
                        par click karke naam jodein!
                      </td>
                    </tr>
                  ) : (
                    activeRows.map((m, idx) => (
                      <tr key={m.id} className="hover:bg-stone-50">
                        {previewCols.map((col) => (
                          <td key={col.id} className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                            {getPrintCellValue(col.id, m, idx, false)}
                          </td>
                        ))}
                        {(activeTemplate.blankColumns || []).map((col) => (
                          <td
                            key={col.id}
                            className="border-l border-stone-200 bg-amber-50/15 px-3 py-2.5 text-slate-300"
                          >
                            &nbsp;
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-right">
                          <button
                            onClick={() => handleTogglePinMember(m.id)}
                            title="Remove from this document"
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Dynamic Print Page Orientation */}
        <style>{`@media print { @page { size: A4 ${printOrientation}; margin: 0; } }`}</style>

        {/* Print Options Modal */}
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
          showFullAadhaar={showFullAadhaar}
          setShowFullAadhaar={setShowFullAadhaar}
          signatureConfig={printSignatureConfig}
          setSignatureConfig={setPrintSignatureConfig}
          defaultSignatures={defaultPrintSignatures}
          rows={activeRows}
          onConfirmPrint={handleConfirmPrint}
        />

        {/* Print-Only Layout */}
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
              {activeRows.map((m, idx) => (
                <tr key={m.id}>
                  {activePrintCols.map((col) => (
                    <td
                      key={col.id}
                      style={printBlankColumns.length > 0 ? { paddingTop: '9px', paddingBottom: '9px' } : undefined}
                    >
                      {getPrintCellValue(col.id, m, idx, showFullAadhaar)}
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

        {/* Edit Template Modal */}
        <TemplateModal
          key={editingTemplate?.id || 'new'}
          isOpen={templateModalOpen}
          onClose={() => {
            setTemplateModalOpen(false);
            setEditingTemplate(null);
          }}
          initialTemplate={editingTemplate}
          onSave={handleSaveTemplate}
        />
      </div>
    );
  }

  // View 2: Templates Grid Dashboard
  return (
    <div className="space-y-3.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">{t('workspaceTitle')}</h2>
          <p className="text-xs text-slate-500">
            {t('workspaceSub')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t('resetDefaults')}
          </button>
          <button
            onClick={() => {
              setEditingTemplate(null);
              setTemplateModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700 whitespace-nowrap sm:px-4 cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{t('newTemplate')}</span>
            <span className="sm:hidden">New Template</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            categoryFilter === 'all'
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
          }`}
        >
          All Templates ({templates.length})
        </button>
        {TEMPLATE_CATEGORIES.map((c) => {
          const count = templates.filter((t) => t.category === c.id).length;
          return (
            <button
              key={c.id}
              onClick={() => setCategoryFilter(c.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                categoryFilter === c.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
              }`}
            >
              {c.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Template Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {visibleTemplates.map((tpl) => {
          const cat = getCategoryMeta(tpl.category);
          const matchedCount = getMembersForTemplate(tpl, houses, members).length;
          return (
            <div
              key={tpl.id}
              onClick={() => setActiveTemplateId(tpl.id)}
              className="group flex flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs transition active:scale-[0.99] hover:border-emerald-300 hover:shadow-sm cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}>
                  {cat.label}
                </span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTemplate(tpl);
                      setTemplateModalOpen(true);
                    }}
                    title="Edit template"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-800 cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDuplicate(tpl, e)}
                    title="Duplicate template"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-800 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteTemplate(tpl.id, e)}
                    title="Delete template"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex-1">
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition">
                  {tpl.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                  {tpl.description || tpl.reportTitle}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-slate-800">
                  <FileSpreadsheet className="h-3 w-3 text-emerald-600" />
                  {matchedCount} villager{matchedCount === 1 ? '' : 's'}
                </span>
                <span className="rounded-md bg-stone-100 px-2 py-0.5 font-medium">
                  {(tpl.columns || []).length} cols
                </span>
                {(tpl.blankColumns || []).length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                    <PenLine className="h-3 w-3" />
                    {tpl.blankColumns.length} blank
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-stone-100 pt-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTemplateId(tpl.id);
                  }}
                  className="flex-1 rounded-xl bg-stone-100 py-2 text-xs font-bold text-slate-800 transition hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                >
                  {t('openDocument')}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTemplateId(tpl.id);
                    setTimeout(() => preparePrintForTemplate(tpl), 30);
                  }}
                  className="flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t('print')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create/Edit Template Modal */}
      <TemplateModal
        key={editingTemplate?.id || 'new'}
        isOpen={templateModalOpen}
        onClose={() => {
          setTemplateModalOpen(false);
          setEditingTemplate(null);
        }}
        initialTemplate={editingTemplate}
        onSave={handleSaveTemplate}
      />
    </div>
  );
}
