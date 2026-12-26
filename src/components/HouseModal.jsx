import React, { useEffect, useState } from 'react';
import { Home, X } from 'lucide-react';
import { RATION_CARD_TYPES } from '../utils/helpers';

export default function HouseModal({ isOpen, onClose, initialHouse, defaultVillageName, onSave }) {
  const isEditing = Boolean(initialHouse);

  const [houseNo, setHouseNo] = useState('');
  const [ward, setWard] = useState('Rampur');
  const [mohalla, setMohalla] = useState('');
  const [rationCardType, setRationCardType] = useState('APL');
  const [rationCardNo, setRationCardNo] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Optional Mukhiya creation when adding a new house
  const [addHeadNow, setAddHeadNow] = useState(true);
  const [headName, setHeadName] = useState('');
  const [headMobile, setHeadMobile] = useState('');
  const [headDob, setHeadDob] = useState('');
  const [headGender, setHeadGender] = useState('Male');

  useEffect(() => {
    if (isOpen) {
      if (initialHouse) {
        setHouseNo(initialHouse.houseNo || '');
        setWard(initialHouse.ward || defaultVillageName || '');
        setMohalla(initialHouse.mohalla || '');
        setRationCardType(initialHouse.rationCardType || 'APL');
        setRationCardNo(initialHouse.rationCardNo || '');
        setAddress(initialHouse.address || '');
        setNotes(initialHouse.notes || '');
        setAddHeadNow(false);
      } else {
        setHouseNo('');
        setWard(defaultVillageName || '');
        setMohalla('');
        setRationCardType('BPL');
        setRationCardNo('');
        setAddress('');
        setNotes('');
        setAddHeadNow(true);
        setHeadName('');
        setHeadMobile('');
        setHeadDob('');
        setHeadGender('Male');
      }
    }
  }, [isOpen, initialHouse]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!houseNo.trim()) return;

    const housePayload = {
      houseNo: houseNo.trim(),
      ward,
      mohalla: mohalla.trim(),
      rationCardType,
      rationCardNo: rationCardNo.trim(),
      address: address.trim(),
      notes: notes.trim(),
    };

    const headPayload =
      !isEditing && addHeadNow && headName.trim()
        ? {
            name: headName.trim(),
            relation: 'Head (Mukhiya)',
            gender: headGender,
            dob: headDob,
            mobile: headMobile.trim(),
            education: '',
            occupation: 'Farmer (Kisan)',
            email: '',
            aadhaarNumber: '',
            hasAadhaarImage: false,
            healthNote: '',
          }
        : null;

    onSave(housePayload, headPayload);
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-white shadow-xl border border-stone-200 sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Home className="h-4.5 w-4.5" />
            </span>
            <h3 className="text-base font-bold text-slate-900">
              {isEditing ? `Edit House (${initialHouse.houseNo})` : 'Add New House / Family'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                House Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                placeholder="e.g. H-109"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Village Name</label>
              <input
                type="text"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="e.g. Rampur"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Ration Card Type</label>
              <select
                value={rationCardType}
                onChange={(e) => setRationCardType(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                {RATION_CARD_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Ration Card No</label>
              <input
                type="text"
                value={rationCardNo}
                onChange={(e) => setRationCardNo(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mohalla / Area</label>
              <input
                type="text"
                value={mohalla}
                onChange={(e) => setMohalla(e.target.value)}
                placeholder="e.g. Mandir Chowk"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Address / Landmark</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Near Primary School"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Family Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes (e.g. Dairy, Pension active, etc.)"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {!isEditing && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addHeadNow}
                  onChange={(e) => setAddHeadNow(e.target.checked)}
                  className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                Also add Head of Family (Mukhiya) right now
              </label>

              {addHeadNow && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={headName}
                      onChange={(e) => setHeadName(e.target.value)}
                      placeholder="Mukhiya Full Name"
                      className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <input
                    type="tel"
                    value={headMobile}
                    onChange={(e) => setHeadMobile(e.target.value)}
                    placeholder="Mobile (10-digit)"
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                  />
                  <input
                    type="date"
                    value={headDob}
                    onChange={(e) => setHeadDob(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                  />
                  <select
                    value={headGender}
                    onChange={(e) => setHeadGender(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
            >
              {isEditing ? 'Update House' : 'Save House'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
