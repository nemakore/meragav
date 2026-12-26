import React, { useState } from 'react';
import {
  CheckSquare,
  FilePlus2,
  PenLine,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { RATION_CARD_TYPES } from '../utils/helpers';
import { PRINT_COLUMNS } from './PrintOptionsModal';
import { TEMPLATE_CATEGORIES } from '../utils/workspaceTemplates';

export default function TemplateModal({ isOpen, onClose, initialTemplate, onSave }) {
  const isEditing = Boolean(initialTemplate);

  const [name, setName] = useState(initialTemplate?.name || '');
  const [description, setDescription] = useState(initialTemplate?.description || '');
  const [category, setCategory] = useState(initialTemplate?.category || 'asha');
  const [reportTitle, setReportTitle] = useState(initialTemplate?.reportTitle || '');
  const [orientation, setOrientation] = useState(initialTemplate?.orientation || 'landscape');

  const [minAge, setMinAge] = useState(initialTemplate?.filters?.minAge ?? '');
  const [maxAge, setMaxAge] = useState(initialTemplate?.filters?.maxAge ?? '');
  const [gender, setGender] = useState(initialTemplate?.filters?.gender || 'All');
  const [ward, setWard] = useState(initialTemplate?.filters?.ward || 'All');
  const [rationCardType, setRationCardType] = useState(initialTemplate?.filters?.rationCardType || 'All');
  const [keyword, setKeyword] = useState(initialTemplate?.filters?.keyword || '');

  const [columns, setColumns] = useState(
    initialTemplate?.columns || ['sno', 'houseNo', 'name', 'relation', 'gender', 'age', 'mobile', 'healthNote']
  );
  const [blankColumns, setBlankColumns] = useState(initialTemplate?.blankColumns || []);
  const [newBlankCol, setNewBlankCol] = useState('');
  const [signatures, setSignatures] = useState(
    initialTemplate?.signatures || { asha: true, ration: false, sarpanch: true }
  );

  if (!isOpen) return null;

  const toggleCol = (id) => {
    setColumns((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const addBlankCol = () => {
    const clean = newBlankCol.trim();
    if (!clean) return;
    setBlankColumns((prev) => [
      ...prev,
      { id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, label: clean },
    ]);
    setNewBlankCol('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      ...(initialTemplate || {}),
      name: name.trim(),
      description: description.trim(),
      category,
      reportTitle: reportTitle.trim() || name.trim(),
      orientation,
      filters: {
        minAge: minAge === '' ? '' : String(minAge),
        maxAge: maxAge === '' ? '' : String(maxAge),
        gender,
        ward,
        rationCardType,
        keyword: keyword.trim(),
      },
      columns,
      blankColumns,
      signatures,
      pinnedMemberIds: initialTemplate?.pinnedMemberIds || [],
      excludedMemberIds: initialTemplate?.excludedMemberIds || [],
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl border border-stone-200 bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FilePlus2 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEditing ? `Edit Template — ${initialTemplate.name}` : 'Create Document Template'}
              </h3>
              <p className="text-xs text-slate-500">
                Save once, reuse every month with live auto-updated data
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

        <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:space-y-5 sm:p-5">
          {/* Basic Info */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Template Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Monthly BP & Sugar Patient List"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                {TEMPLATE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Page Orientation</label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                <option value="landscape">Landscape (Wide)</option>
                <option value="portrait">Portrait (Tall)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Print Heading / Report Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g. Garodar Bai Monthly ANC Register"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Short Description (Optional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Monthly checkup report submitted to PHC office"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Smart Auto-Filter Rules */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
            <div>
              <p className="text-xs font-bold text-slate-800">Auto-Filter Rules</p>
              <p className="text-[11px] text-slate-500">
                Leave blank to only use manually pinned villagers inside the template.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Min Age</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={minAge}
                  onChange={(e) => setMinAge(e.target.value)}
                  placeholder="Any"
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Max Age</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={maxAge}
                  onChange={(e) => setMaxAge(e.target.value)}
                  placeholder="Any"
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                >
                  <option value="All">All</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Village Name</label>
                <input
                  type="text"
                  value={ward === 'All' ? '' : ward}
                  onChange={(e) => setWard(e.target.value.trim() ? e.target.value : 'All')}
                  placeholder="All Villages (or type name)"
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Ration Card</label>
                <select
                  value={rationCardType}
                  onChange={(e) => setRationCardType(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                >
                  <option value="All">All Cards</option>
                  <option value="BPL_OR_AAY">BPL or Antyodaya (AAY)</option>
                  {RATION_CARD_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Health / Note Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. bp, sugar, diabetes, garodar, kachpatti"
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Default Print Columns */}
          <div>
            <p className="mb-2 text-xs font-bold text-slate-800">
              Default Print Columns ({columns.length})
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PRINT_COLUMNS.map((col) => {
                const checked = columns.includes(col.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => toggleCol(col.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition cursor-pointer ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50/50 text-slate-900'
                        : 'border-stone-200 bg-white text-slate-500 hover:bg-stone-50'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span className="truncate">{col.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Blank Pen Columns */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <PenLine className="h-4 w-4 text-amber-700" />
              Default Blank Columns (for Pen entry)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newBlankCol}
                onChange={(e) => setNewBlankCol(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBlankCol();
                  }
                }}
                placeholder="e.g. BP Reading, Sugar Level, Sign..."
                className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={addBlankCol}
                disabled={!newBlankCol.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            {blankColumns.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {blankColumns.map((col) => (
                  <span
                    key={col.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    {col.label}
                    <button
                      type="button"
                      onClick={() => setBlankColumns((prev) => prev.filter((c) => c.id !== col.id))}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Default Signatures */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-semibold text-slate-700">
            <span>Default Signatures:</span>
            {[
              { key: 'asha', label: 'ASHA Worker' },
              { key: 'ration', label: 'Ration Dealer' },
              { key: 'sarpanch', label: 'Sarpanch / Secretary' },
            ].map((s) => (
              <label key={s.key} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(signatures[s.key])}
                  onChange={(e) =>
                    setSignatures((prev) => ({ ...prev, [s.key]: e.target.checked }))
                  }
                  className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                />
                {s.label}
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-stone-100 pt-3.5 sm:flex sm:items-center sm:justify-end sm:gap-2.5 sm:pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-stone-50 sm:w-auto sm:py-2 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 sm:w-auto sm:py-2 cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Create Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
