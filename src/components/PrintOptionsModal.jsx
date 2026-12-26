import React, { useState } from 'react';
import {
  CheckSquare,
  FileText,
  PenLine,
  Plus,
  Printer,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { formatAadhaar, formatDOB, maskAadhaar } from '../utils/helpers';

const QUICK_BLANK_COLUMNS = [
  'Signature',
  'Remarks',
  'Thumb',
  'Date',
  'Weight / BP',
  'Verified (✓)',
];

export const PRINT_COLUMNS = [
  { id: 'sno', label: 'S.No', defaultOn: true },
  { id: 'houseNo', label: 'House No', defaultOn: true },
  { id: 'ward', label: 'Village Name', defaultOn: true },
  { id: 'name', label: 'Name', defaultOn: true },
  { id: 'relation', label: 'Relation', defaultOn: true },
  { id: 'gender', label: 'Gender', defaultOn: true },
  { id: 'dob', label: 'DOB', defaultOn: true },
  { id: 'age', label: 'Age (Auto)', defaultOn: true },
  { id: 'education', label: 'Education', defaultOn: true },
  { id: 'occupation', label: 'Occupation', defaultOn: true },
  { id: 'mobile', label: 'Mobile', defaultOn: true },
  { id: 'email', label: 'Email', defaultOn: false },
  { id: 'rationCardType', label: 'Ration Card', defaultOn: true },
  { id: 'aadhaar', label: 'Aadhaar', defaultOn: true },
  { id: 'healthNote', label: 'Health / ASHA Note', defaultOn: false },
];

const COLUMN_PRESETS = [
  {
    id: 'basic',
    label: 'Name, Relation, Gender, DOB',
    cols: ['sno', 'name', 'relation', 'gender', 'dob'],
    orientation: 'portrait',
  },
  {
    id: 'all',
    label: 'All Columns',
    cols: PRINT_COLUMNS.map((c) => c.id),
    orientation: 'landscape',
  },
  {
    id: 'asha',
    label: 'ASHA Health List',
    cols: ['sno', 'houseNo', 'name', 'relation', 'gender', 'dob', 'age', 'mobile', 'healthNote'],
    orientation: 'landscape',
  },
  {
    id: 'ration',
    label: 'Ration List',
    cols: ['sno', 'houseNo', 'ward', 'name', 'relation', 'rationCardType', 'mobile', 'aadhaar'],
    orientation: 'landscape',
  },
];

export function getPrintCellValue(colId, member, idx, showFullAadhaar) {
  switch (colId) {
    case 'sno':
      return idx + 1;
    case 'houseNo':
      return member.houseNo || '—';
    case 'ward':
      return member.ward || '—';
    case 'name':
      return member.name || '—';
    case 'relation':
      return member.relation || '—';
    case 'gender':
      return member.gender || '—';
    case 'dob':
      return formatDOB(member.dob);
    case 'age':
      return member.age !== null && member.age !== undefined ? `${member.age} yrs` : '—';
    case 'education':
      return member.education || '—';
    case 'occupation':
      return member.occupation || '—';
    case 'mobile':
      return member.mobile || '—';
    case 'email':
      return member.email || '—';
    case 'rationCardType':
      return member.rationCardType || 'None';
    case 'aadhaar':
      if (!member.aadhaarNumber) return 'Pending';
      return showFullAadhaar
        ? formatAadhaar(member.aadhaarNumber)
        : maskAadhaar(member.aadhaarNumber);
    case 'healthNote':
      return member.healthNote || '—';
    default:
      return '—';
  }
}

export default function PrintOptionsModal({
  isOpen,
  onClose,
  selectedColumns,
  setSelectedColumns,
  blankColumns,
  setBlankColumns,
  headerConfig,
  setHeaderConfig,
  defaultHeader,
  orientation,
  setOrientation,
  showFullAadhaar,
  setShowFullAadhaar,
  signatureConfig,
  setSignatureConfig,
  defaultSignatures,
  rows,
  onConfirmPrint,
}) {
  const [newBlankColName, setNewBlankColName] = useState('');

  if (!isOpen) return null;

  const activeCols = PRINT_COLUMNS.filter((c) => selectedColumns.includes(c.id));
  const totalColCount = activeCols.length + blankColumns.length;
  const previewRows = rows.slice(0, 3);

  const addBlankColumn = (label) => {
    const clean = (label || '').trim();
    if (!clean) return;
    setBlankColumns((prev) => [
      ...prev,
      { id: `blank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, label: clean },
    ]);
    setNewBlankColName('');
  };

  const removeBlankColumn = (id) => {
    setBlankColumns((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleColumn = (id) => {
    setSelectedColumns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyPreset = (preset) => {
    setSelectedColumns(preset.cols);
    setOrientation(preset.orientation);
  };

  const selectAll = () => setSelectedColumns(PRINT_COLUMNS.map((c) => c.id));
  const clearAll = () => setSelectedColumns([]);

  const headerFields = [
    { key: 'title', label: 'Panchayat / Village Line', placeholder: defaultHeader.title },
    { key: 'location', label: 'Block / District / State', placeholder: defaultHeader.location },
    { key: 'reportTitle', label: 'Report Title', placeholder: defaultHeader.reportTitle },
    { key: 'meta', label: 'Date & Total Records Line', placeholder: defaultHeader.meta },
  ];

  const anyHeaderOn = headerFields.some((f) => headerConfig[f.key]?.enabled);

  const toggleHeaderField = (key) => {
    setHeaderConfig((prev) => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled },
    }));
  };

  const updateHeaderText = (key, text) => {
    setHeaderConfig((prev) => ({
      ...prev,
      [key]: { ...prev[key], text },
    }));
  };

  const toggleAllHeaders = (enabled) => {
    setHeaderConfig((prev) => ({
      title: { ...prev.title, enabled },
      location: { ...prev.location, enabled },
      reportTitle: { ...prev.reportTitle, enabled },
      meta: { ...prev.meta, enabled },
    }));
  };

  const signatureSlots = [
    { key: 'asha', label: 'Signature 1 (ASHA Worker)' },
    { key: 'ration', label: 'Signature 2 (Ration Dealer)' },
    { key: 'sarpanch', label: 'Signature 3 (Sarpanch)' },
  ];

  const toggleSignatureField = (key) => {
    setSignatureConfig((prev) => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled },
    }));
  };

  const updateSignatureText = (key, field, value) => {
    setSignatureConfig((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const toggleAllSignatures = (enabled) => {
    setSignatureConfig((prev) => ({
      asha: { ...prev.asha, enabled },
      ration: { ...prev.ration, enabled },
      sarpanch: { ...prev.sarpanch, enabled },
    }));
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-2xl max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Printer className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Print Setup — Select Columns
              </h3>
              <p className="text-xs text-slate-500">
                Choose exactly which columns to print ({rows.length} record{rows.length === 1 ? '' : 's'})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 p-4 sm:space-y-5 sm:p-5">
          {/* Editable & Toggleable Print Header */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                Print Header (Edit or Hide lines)
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => toggleAllHeaders(true)}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  Show All
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllHeaders(false)}
                  className="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                >
                  Hide All
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {headerFields.map((field) => {
                const state = headerConfig[field.key] || { enabled: true, text: '' };
                return (
                  <div key={field.key} className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={state.enabled}
                      onChange={() => toggleHeaderField(field.key)}
                      title={`Show/hide ${field.label}`}
                      className="h-4 w-4 shrink-0 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        disabled={!state.enabled}
                        value={state.text}
                        onChange={(e) => updateHeaderText(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none transition focus:border-indigo-500 disabled:bg-stone-100 disabled:text-slate-400 disabled:line-through"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="pt-1 text-[11px] text-slate-500">
              {anyHeaderOn
                ? 'Blank box par default text print hoga. Checkbox untick karne par woh line PDF me nahi aayegi.'
                : 'Saari header lines hidden hain — PDF sidhe table se shuru hogi!'}
            </p>
            <p className="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1.5">
              Browser ka date/title (e.g. <em>12/25/26, 10:36 PM MeraGav...</em>) hatane ke liye Print dialog me <strong>More settings → Headers and footers</strong> ko <strong>uncheck</strong> kar dein (aur auto margin: 0 bhi laga diya hai).
            </p>
          </div>

          {/* Quick Column Presets */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">Quick Presets (1-Click)</p>
            <div className="flex flex-wrap gap-2">
              {COLUMN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Individual Column Checkboxes */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                Select Columns ({activeCols.length} / {PRINT_COLUMNS.length})
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PRINT_COLUMNS.map((col) => {
                const checked = selectedColumns.includes(col.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => toggleColumn(col.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
                      checked
                        ? 'border-emerald-300 bg-white text-slate-900 shadow-2xs'
                        : 'border-stone-200 bg-transparent text-slate-500 hover:bg-white/60'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span className="truncate">{col.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extra Blank Columns for Pen Entry (Offline) */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PenLine className="h-4 w-4 text-amber-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Extra Blank Columns (Pen se likhne ke liye)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Print me khaali columns add karein jinko baad me pen se bhar sakein
                  </p>
                </div>
              </div>
              {blankColumns.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBlankColumns([])}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear ({blankColumns.length})
                </button>
              )}
            </div>

            {/* Quick 1-click suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_BLANK_COLUMNS.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => addBlankColumn(label)}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>

            {/* Custom blank column input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newBlankColName}
                onChange={(e) => setNewBlankColName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBlankColumn(newBlankColName);
                  }
                }}
                placeholder="Custom column name (e.g. Form No, Fee Paid, Sign)..."
                className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => addBlankColumn(newBlankColName)}
                disabled={!newBlankColName.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {/* Added blank columns list */}
            {blankColumns.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {blankColumns.map((col) => (
                  <span
                    key={col.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs"
                  >
                    {col.label}
                    <button
                      type="button"
                      onClick={() => removeBlankColumn(col.id)}
                      title={`Remove ${col.label}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Layout & Privacy Options */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-700">Page Orientation</p>
              <div className="flex gap-2">
                {['portrait', 'landscape'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOrientation(mode)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                      orientation === mode
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center gap-2 rounded-xl border border-stone-200 bg-white p-3.5">
              <p className="text-xs font-semibold text-slate-700">Privacy</p>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showFullAadhaar}
                  onChange={(e) => setShowFullAadhaar(e.target.checked)}
                  disabled={!selectedColumns.includes('aadhaar')}
                  className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-40"
                />
                Show full Aadhaar number (unmasked)
              </label>
            </div>
          </div>

          {/* Editable & Toggleable Signature Block */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                Signature Block (Edit or Hide each)
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => toggleAllSignatures(true)}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  Show All
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllSignatures(false)}
                  className="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                >
                  Hide All
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {signatureSlots.map((slot) => {
                const state = signatureConfig[slot.key] || { enabled: true, title: '', name: '' };
                const defaults = defaultSignatures[slot.key] || { title: '', name: '' };
                return (
                  <div key={slot.key} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={state.enabled}
                        onChange={() => toggleSignatureField(slot.key)}
                        title={`Show/hide ${slot.label}`}
                        className="h-4 w-4 shrink-0 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <input
                        type="text"
                        disabled={!state.enabled}
                        value={state.title}
                        onChange={(e) => updateSignatureText(slot.key, 'title', e.target.value)}
                        placeholder={defaults.title}
                        className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none transition focus:border-indigo-500 disabled:bg-stone-100 disabled:text-slate-400 disabled:line-through"
                      />
                    </div>
                    <input
                      type="text"
                      disabled={!state.enabled}
                      value={state.name}
                      onChange={(e) => updateSignatureText(slot.key, 'name', e.target.value)}
                      placeholder={defaults.name}
                      className="flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none transition focus:border-indigo-500 disabled:bg-stone-100 disabled:text-slate-400 disabled:line-through"
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              Blank box par default designation/name print hoga. Untick karne par woh signature line hat jayegi.
            </p>
          </div>

          {/* Live Mini Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              Live Print Preview (first {previewRows.length} rows)
            </div>
            {totalColCount === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-center text-xs font-medium text-amber-800">
                Please select at least 1 column to print.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                <table className="min-w-full border-collapse text-left text-[11px]">
                  <thead className="bg-stone-100 text-slate-700">
                    <tr>
                      {activeCols.map((col) => (
                        <th
                          key={col.id}
                          className="border-b border-r border-stone-200 px-2.5 py-1.5 font-bold whitespace-nowrap last:border-r-0"
                        >
                          {col.label}
                        </th>
                      ))}
                      {blankColumns.map((col) => (
                        <th
                          key={col.id}
                          className="border-b border-r border-amber-200 bg-amber-50 px-2.5 py-1.5 font-bold text-amber-900 whitespace-nowrap last:border-r-0 min-w-[90px]"
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((m, idx) => (
                      <tr key={m.id} className="border-b border-stone-100 last:border-b-0">
                        {activeCols.map((col) => (
                          <td
                            key={col.id}
                            className="border-r border-stone-100 px-2.5 py-1.5 text-slate-700 whitespace-nowrap last:border-r-0"
                          >
                            {getPrintCellValue(col.id, m, idx, showFullAadhaar)}
                          </td>
                        ))}
                        {blankColumns.map((col) => (
                          <td
                            key={col.id}
                            className="border-r border-stone-200 px-2.5 py-2.5 text-slate-300 whitespace-nowrap last:border-r-0"
                          >
                            &nbsp;
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 grid grid-cols-2 gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:flex sm:items-center sm:justify-end sm:gap-2.5 sm:px-5 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-stone-100 sm:w-auto sm:py-2 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={totalColCount === 0 || rows.length === 0}
            onClick={onConfirmPrint}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 sm:w-auto sm:py-2 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print Now ({totalColCount} cols)
          </button>
        </div>
      </div>
    </div>
  );
}
