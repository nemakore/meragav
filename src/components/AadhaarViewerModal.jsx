import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import { formatAadhaar, formatAgeLabel, maskAadhaar } from '../utils/helpers';
import { getAadhaarImage, saveAadhaarImage } from '../utils/storage';
import { getAadhaarImageFromCloud, getCloudSyncKey, isCloudSyncEnabled } from '../utils/firebase';

export default function AadhaarViewerModal({ member, house, onClose }) {
  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullNumber, setShowFullNumber] = useState(false);

  useEffect(() => {
    if (!member) return;
    let active = true;
    setLoading(true);
    setShowFullNumber(false);

    (async () => {
      let data = await getAadhaarImage(member.id);
      if (!data && isCloudSyncEnabled()) {
        data = await getAadhaarImageFromCloud(getCloudSyncKey(), member.id);
        if (data) await saveAadhaarImage(member.id, data);
      }
      if (active) {
        setImageData(data);
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [member]);

  if (!member) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-t-3xl bg-white shadow-2xl border border-stone-200 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">{member.name}</h3>
              <p className="text-xs text-slate-500">
                House {house?.houseNo || '—'} ({house?.ward || '—'}) • {formatAgeLabel(member.dob)}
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

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-stone-50 border border-stone-200 px-4 py-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Aadhaar Number
              </p>
              <p className="font-mono text-sm font-bold text-slate-900">
                {showFullNumber
                  ? formatAadhaar(member.aadhaarNumber)
                  : maskAadhaar(member.aadhaarNumber)}
              </p>
            </div>
            {member.aadhaarNumber && (
              <button
                onClick={() => setShowFullNumber((v) => !v)}
                className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                {showFullNumber ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showFullNumber ? 'Mask' : 'Reveal'}
              </button>
            )}
          </div>

          <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-stone-200 bg-stone-100 p-3">
            {loading ? (
              <p className="text-sm text-slate-500">Loading Aadhaar image...</p>
            ) : imageData ? (
              <img
                src={imageData}
                loading="lazy"
                decoding="async"
                alt={`Aadhaar of ${member.name}`}
                className="max-h-[380px] w-auto rounded-lg object-contain shadow-sm"
              />
            ) : (
              <p className="text-sm text-slate-500">No Aadhaar image found on this device.</p>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Privacy Note: Aadhaar image is stored strictly inside this browser&apos;s local storage.
          </p>
        </div>
      </div>
    </div>
  );
}
