import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  ScanText,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  EDUCATION_LEVELS,
  formatAgeLabel,
  OCCUPATIONS,
  RELATIONS,
} from '../utils/helpers';
import { extractAadhaarDataFromImage } from '../utils/aadhaarOCR';
import { getAadhaarImage } from '../utils/storage';

export default function MemberModal({
  isOpen,
  onClose,
  houses,
  defaultHouseId,
  initialMember,
  onSave,
}) {
  const isEditing = Boolean(initialMember);

  const [houseId, setHouseId] = useState('');
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Son');
  const [gender, setGender] = useState('Male');
  const [dob, setDob] = useState('');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [healthNote, setHealthNote] = useState('');

  // Image & OCR handling
  const [aadhaarImageData, setAadhaarImageData] = useState(null);
  const [imageAction, setImageAction] = useState('keep'); // 'keep' | 'replace' | 'remove'
  const [uploading, setUploading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanResultMsg, setScanResultMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialMember) {
      setHouseId(initialMember.houseId || defaultHouseId || houses[0]?.id || '');
      setName(initialMember.name || '');
      setRelation(initialMember.relation || 'Son');
      setGender(initialMember.gender || 'Male');
      setDob(initialMember.dob || '');
      setEducation(initialMember.education || '');
      setOccupation(initialMember.occupation || '');
      setMobile(initialMember.mobile || '');
      setEmail(initialMember.email || '');
      setAadhaarNumber(initialMember.aadhaarNumber || '');
      setHealthNote(initialMember.healthNote || '');
      setImageAction('keep');
      setAadhaarImageData(null);
      setScanResultMsg('');
      setScanning(false);
      setScanProgress(0);

      if (initialMember.hasAadhaarImage) {
        getAadhaarImage(initialMember.id).then((img) => {
          if (img) setAadhaarImageData(img);
        });
      }
    } else {
      setHouseId(defaultHouseId || houses[0]?.id || '');
      setName('');
      setRelation('Son');
      setGender('Male');
      setDob('');
      setEducation('Studying');
      setOccupation('Student');
      setMobile('');
      setEmail('');
      setAadhaarNumber('');
      setHealthNote('');
      setImageAction('keep');
      setAadhaarImageData(null);
      setScanResultMsg('');
      setScanning(false);
      setScanProgress(0);
    }
  }, [isOpen, initialMember, defaultHouseId, houses]);

  if (!isOpen) return null;

  const runAadhaarOCR = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      setScanning(true);
      setScanProgress(0);
      setScanResultMsg('');
      const extracted = await extractAadhaarDataFromImage(imageUrl, (pct) => {
        setScanProgress(pct);
      });

      const filled = [];
      if (extracted.name) {
        setName(extracted.name);
        filled.push('Name');
      }
      if (extracted.dob) {
        setDob(extracted.dob);
        filled.push('DOB');
      }
      if (extracted.gender) {
        setGender(extracted.gender);
        filled.push('Gender');
      }
      if (extracted.aadhaarNumber) {
        setAadhaarNumber(extracted.aadhaarNumber);
        filled.push('Aadhaar No');
      }
      if (extracted.mobile) {
        setMobile(extracted.mobile);
        filled.push('Mobile');
      }

      if (filled.length > 0) {
        setScanResultMsg(`Auto-filled: ${filled.join(', ')}. Kripya ek baar check karke Save karein!`);
      } else {
        setScanResultMsg('Clear text nahi mila — photo seedha aur saaf karke dobara try karein ya manually bharein.');
      }
    } catch {
      setScanResultMsg('Scan failed (internet required on first use to load OCR model).');
    } finally {
      setScanning(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const compressed = await compressImageFile(file, 1100, 0.82);
      setAadhaarImageData(compressed);
      setImageAction('replace');
      setUploading(false);
      // Automatically fetch details from newly uploaded Aadhaar photo!
      runAadhaarOCR(compressed);
    } catch (err) {
      setUploading(false);
      alert(err.message || 'Could not process image.');
    }
  };

  const handleRemoveImage = () => {
    setAadhaarImageData(null);
    setImageAction('remove');
    setScanResultMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !houseId) return;

    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '').slice(0, 12);

    const payload = {
      houseId,
      name: name.trim(),
      relation,
      gender,
      dob,
      education,
      occupation,
      mobile: mobile.replace(/\D/g, '').slice(0, 10),
      email: email.trim(),
      aadhaarNumber: cleanAadhaar,
      healthNote: healthNote.trim(),
    };

    onSave(payload, { imageAction, imageData: aadhaarImageData });
  };

  const liveAge = dob ? formatAgeLabel(dob) : null;

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-white shadow-xl border border-stone-200 sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <User className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEditing ? `Edit Villager — ${initialMember.name}` : 'Add New Villager / Family Member'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Age automatically updates every year from Date of Birth (DOB)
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                House Number <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={houseId}
                onChange={(e) => setHouseId(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                {houses.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.houseNo} ({h.ward})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aman Sharma"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Relation with Head</label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                {RELATIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Date of Birth (DOB)
                </label>
                {liveAge && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    Auto Age: {liveAge}
                  </span>
                )}
              </div>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mobile (WhatsApp)</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit number"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Education</label>
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                <option value="">Select Education</option>
                {EDUCATION_LEVELS.map((ed) => (
                  <option key={ed} value={ed}>{ed}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Occupation</label>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              >
                <option value="">Select Occupation</option>
                {OCCUPATIONS.map((occ) => (
                  <option key={occ} value={occ}>{occ}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email (Optional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Aadhaar Number (12 digits)</label>
              <input
                type="text"
                maxLength={14}
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              ASHA / Health Note (Optional)
            </label>
            <input
              type="text"
              value={healthNote}
              onChange={(e) => setHealthNote(e.target.value)}
              placeholder="e.g. Vaccination due, Scholarship eligible, BP monitoring..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {/* Aadhaar Image Upload + Auto-Fill OCR */}
          <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 p-4 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-emerald-200 text-emerald-700">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Aadhaar Card Photo Upload (Auto-Fill Data)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Photo upload karte hi Name, DOB, Gender &amp; Aadhaar No automatically fetch hoga!
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Processing...' : aadhaarImageData ? 'Replace Photo' : 'Upload & Scan'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
                {aadhaarImageData && (
                  <>
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={() => runAadhaarOCR(aadhaarImageData)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                    >
                      {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanText className="h-3.5 w-3.5" />}
                      Re-scan
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>

            {scanning && (
              <div className="space-y-1.5 rounded-lg bg-white border border-emerald-200 p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Scanning Aadhaar photo locally...
                  </span>
                  <span>{scanProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                    style={{ width: `${Math.max(5, scanProgress)}%` }}
                  />
                </div>
              </div>
            )}

            {!scanning && scanResultMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{scanResultMsg}</span>
              </div>
            )}

            {aadhaarImageData && (
              <div className="overflow-hidden rounded-lg border border-stone-200 bg-white p-2">
                <img
                  src={aadhaarImageData}
                  loading="lazy"
                  decoding="async"
                  alt="Aadhaar Preview"
                  className="mx-auto max-h-48 rounded object-contain"
                />
              </div>
            )}
          </div>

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
              {isEditing ? 'Update Villager' : 'Save Villager'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
