import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  MessageCircle,
  RotateCcw,
  Users,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  cleanPhoneNumber,
  getAgeYears,
  interpolateTemplate,
  WHATSAPP_TEMPLATES,
} from '../utils/helpers';
import { getT } from '../utils/i18n';

const AUDIENCE_PRESETS = [
  { id: 'selected', label: 'Selected from Table' },
  { id: 'age_13_20', label: 'Age 13–20 (Youth)' },
  { id: 'heads', label: 'All Mukhiya (1 per House)' },
  { id: 'bpl_aay', label: 'BPL / Antyodaya Families' },
  { id: 'age_0_5', label: 'Infants 0–5 (Parents)' },
  { id: 'age_60_plus', label: 'Senior Citizens 60+' },
  { id: 'missing_aadhaar', label: 'Pending Aadhaar' },
  { id: 'all', label: 'All Villagers' },
];

export default function WhatsAppView({
  config,
  houses,
  members,
  presetAudience,
  selectedMemberIds,
}) {
  const t = getT(config.language);
  const [audience, setAudience] = useState(
    selectedMemberIds.length > 0 ? 'selected' : presetAudience || 'age_13_20'
  );
  const [deduplicateMobile, setDeduplicateMobile] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState(WHATSAPP_TEMPLATES[0].id);
  const [message, setMessage] = useState(WHATSAPP_TEMPLATES[0].text);
  const [sentKeys, setSentKeys] = useState(() => new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (selectedMemberIds.length > 0) {
      setAudience('selected');
    } else if (presetAudience) {
      setAudience(presetAudience);
    }
  }, [selectedMemberIds, presetAudience]);

  const houseMap = useMemo(() => {
    const map = {};
    houses.forEach((h) => {
      map[h.id] = h;
    });
    return map;
  }, [houses]);

  const recipients = useMemo(() => {
    const base = members
      .map((m) => ({
        member: m,
        house: houseMap[m.houseId] || {},
        age: getAgeYears(m.dob),
        phone: cleanPhoneNumber(m.mobile),
      }))
      .filter(({ phone }) => phone.length === 10)
      .filter(({ member, house, age }) => {
        if (audience === 'selected') return selectedMemberIds.includes(member.id);
        if (audience === 'age_13_20') return age !== null && age >= 13 && age <= 20;
        if (audience === 'heads') return member.relation === 'Head (Mukhiya)';
        if (audience === 'bpl_aay') {
          return house.rationCardType === 'BPL' || house.rationCardType === 'Antyodaya (AAY)';
        }
        if (audience === 'age_0_5') return age !== null && age >= 0 && age <= 5;
        if (audience === 'age_60_plus') return age !== null && age >= 60;
        if (audience === 'missing_aadhaar') {
          return !member.aadhaarNumber || member.aadhaarNumber.trim().length < 4;
        }
        return true;
      });

    if (!deduplicateMobile) return base;

    const seen = new Set();
    return base.filter((item) => {
      if (seen.has(item.phone)) return false;
      seen.add(item.phone);
      return true;
    });
  }, [members, houseMap, audience, selectedMemberIds, deduplicateMobile]);

  const handleTemplateSelect = (tpl) => {
    setSelectedTemplateId(tpl.id);
    setMessage(tpl.text);
  };

  const handleMarkSentAndOpen = (item) => {
    const text = interpolateTemplate(message, item.member, item.house, config.villageName);
    const url = buildWhatsAppUrl(item.phone, text);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentKeys((prev) => new Set(prev).add(item.member.id));
  };

  const handleCopyNumbers = async () => {
    const nums = Array.from(new Set(recipients.map((r) => `+91${r.phone}`))).join(', ');
    if (!nums) return;
    try {
      await navigator.clipboard.writeText(nums);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      alert('Numbers:\n' + nums);
    }
  };

  const previewRecipient = recipients[0] || {
    member: { name: 'Aman Sharma', dob: '2008-03-14' },
    house: { houseNo: 'H-101', ward: config.villageName || 'Rampur' },
  };
  const previewText = interpolateTemplate(
    message,
    previewRecipient.member,
    previewRecipient.house,
    config.villageName
  );

  const sentCount = recipients.filter((r) => sentKeys.has(r.member.id)).length;
  const progressPct = recipients.length ? Math.round((sentCount / recipients.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">{t('whatsappTitle')}</h2>
          <p className="text-xs text-slate-500">
            {t('whatsappSub')}
          </p>
        </div>
        <button
          onClick={handleCopyNumbers}
          disabled={recipients.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
        >
          <Copy className="h-4 w-4" />
          {copied ? 'Copied All Numbers!' : `Copy All Numbers (${recipients.length})`}
        </button>
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-sky-600" />
        <p>
          <strong>Tip:</strong> WhatsApp Web/App browser security ke karan ek sath 50 tabs auto-open nahi karta.
          Isliye niche <strong>Streamlined Sending Queue</strong> diya hai: bas ek-ek karke <strong>Send</strong> click karein—har message naam aur house number ke sath pehle se ready milega, aur &quot;Sent&quot; tick lag jayega!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Composer & Audience */}
        <div className="space-y-3.5 lg:col-span-5">
          {/* Audience Selection */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              1. Select Audience
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {AUDIENCE_PRESETS.map((p) => {
                const disabled = p.id === 'selected' && selectedMemberIds.length === 0;
                const active = audience === p.id;
                return (
                  <button
                    key={p.id}
                    disabled={disabled}
                    onClick={() => {
                      setAudience(p.id);
                      setSentKeys(new Set());
                    }}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : 'border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100'
                    }`}
                  >
                    {p.label}
                    {p.id === 'selected' && selectedMemberIds.length > 0 && (
                      <span className="ml-1 opacity-90">({selectedMemberIds.length})</span>
                    )}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2 pt-2 border-t border-stone-100 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={deduplicateMobile}
                onChange={(e) => setDeduplicateMobile(e.target.checked)}
                className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
              />
              Unique mobile numbers only (1 message per family)
            </label>
          </div>

          {/* Templates & Message */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              2. Message Template
            </h3>

            <div className="flex flex-wrap gap-1.5">
              {WHATSAPP_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => handleTemplateSelect(tpl)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    selectedTemplateId === tpl.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                  }`}
                >
                  {tpl.title}
                </button>
              ))}
            </div>

            <textarea
              rows={5}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSelectedTemplateId('custom');
              }}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm leading-relaxed outline-none focus:border-emerald-500 focus:bg-white"
              placeholder="Write your message here..."
            />

            <p className="text-[11px] text-slate-500">
              Tokens: <code className="rounded bg-stone-100 px-1 py-0.5">{'{name}'}</code>{' '}
              <code className="rounded bg-stone-100 px-1 py-0.5">{'{houseNo}'}</code>{' '}
              <code className="rounded bg-stone-100 px-1 py-0.5">{'{ward}'}</code>{' '}
              <code className="rounded bg-stone-100 px-1 py-0.5">{'{age}'}</code>{' '}
              <code className="rounded bg-stone-100 px-1 py-0.5">{'{village}'}</code>
            </p>

            {/* Live WhatsApp Bubble Preview */}
            <div className="rounded-xl bg-[#e7ffdb] border border-emerald-200 p-3.5 text-xs text-slate-800 whitespace-pre-wrap">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                Preview for {previewRecipient.member?.name}:
              </p>
              {previewText}
            </div>
          </div>
        </div>

        {/* Right: Recipient Queue */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  3. Sending Queue ({recipients.length} Recipients)
                </h3>
                <p className="text-xs text-slate-500">
                  Sent: {sentCount} / {recipients.length} ({progressPct}%)
                </p>
              </div>
              {sentCount > 0 && (
                <button
                  onClick={() => setSentKeys(new Set())}
                  className="flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-stone-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Sent Marks
                </button>
              )}
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {recipients.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-slate-500">
                No villagers with a valid 10-digit mobile number in this audience.
              </div>
            ) : (
              <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
                {recipients.map((item) => {
                  const isSent = sentKeys.has(item.member.id);
                  return (
                    <div
                      key={item.member.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        isSent
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {item.member.name}
                          </p>
                          <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {item.house.houseNo || '—'}
                          </span>
                          {item.age !== null && (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {item.age} yrs
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          +91 {item.phone} • {item.house.ward || '—'}
                        </p>
                      </div>

                      <button
                        onClick={() => handleMarkSentAndOpen(item)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          isSent
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                        }`}
                      >
                        {isSent ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sent (Resend)
                          </>
                        ) : (
                          <>
                            Send
                            <ExternalLink className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
