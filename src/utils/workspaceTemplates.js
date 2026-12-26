import { getAgeYears } from './helpers';

const TEMPLATES_STORAGE_KEY = 'meragav_doc_templates_v1';

export const TEMPLATE_CATEGORIES = [
  { id: 'asha', label: 'ASHA Worker', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'panchayat', label: 'Gram Panchayat', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'ration', label: 'Ration Centre', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'custom', label: 'Custom', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
];

export function getDefaultTemplates() {
  return [
    {
      id: 'tpl_bp_sugar',
      name: 'BP & Sugar Patient List',
      description: 'Monthly hypertension & diabetes follow-up register for ASHA Worker.',
      category: 'asha',
      reportTitle: 'BP & Sugar (Hypertension / Diabetes) Monthly Patient List',
      orientation: 'landscape',
      filters: {
        minAge: '',
        maxAge: '',
        gender: 'All',
        ward: 'All',
        rationCardType: 'All',
        keyword: 'bp, sugar, diabetes, hypertension',
      },
      columns: ['sno', 'houseNo', 'ward', 'name', 'relation', 'gender', 'age', 'mobile', 'healthNote'],
      blankColumns: [
        { id: 'b_bp', label: 'BP Reading' },
        { id: 'b_sugar', label: 'Sugar Level' },
        { id: 'b_med', label: 'Medicine' },
        { id: 'b_sign', label: 'Sign' },
      ],
      signatures: { asha: true, ration: false, sarpanch: true },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
    {
      id: 'tpl_garodar_bai',
      name: 'Garodar Bai (Pregnant / ANC) List',
      description: 'Monthly list of pregnant women (Garodar Mahila) for maternal care & checkups.',
      category: 'asha',
      reportTitle: 'Garodar Bai (Pregnant Women / ANC) Monthly Register',
      orientation: 'landscape',
      filters: {
        minAge: '',
        maxAge: '',
        gender: 'Female',
        ward: 'All',
        rationCardType: 'All',
        keyword: 'garodar, pregnant, maternal, anc, delivery',
      },
      columns: ['sno', 'houseNo', 'ward', 'name', 'relation', 'age', 'mobile', 'healthNote'],
      blankColumns: [
        { id: 'b_lmp', label: 'LMP / Month' },
        { id: 'b_hb', label: 'Weight / HB' },
        { id: 'b_ifa', label: 'IFA / TT Dose' },
        { id: 'b_sign', label: 'Sign' },
      ],
      signatures: { asha: true, ration: false, sarpanch: false },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
    {
      id: 'tpl_kachpatti',
      name: 'Kachpatti Monthly List',
      description: 'Monthly register of villagers who took Kachpatti / follow-up card (pin manually or by note keyword).',
      category: 'asha',
      reportTitle: 'Kachpatti Monthly Beneficiaries List',
      orientation: 'landscape',
      filters: {
        minAge: '',
        maxAge: '',
        gender: 'All',
        ward: 'All',
        rationCardType: 'All',
        keyword: 'kachpatti, patti, anemia, ifa',
      },
      columns: ['sno', 'houseNo', 'ward', 'name', 'relation', 'gender', 'age', 'mobile', 'healthNote'],
      blankColumns: [
        { id: 'b_date', label: 'Date' },
        { id: 'b_qty', label: 'Details / Qty' },
        { id: 'b_rem', label: 'Remarks' },
        { id: 'b_sign', label: 'Sign' },
      ],
      signatures: { asha: true, ration: false, sarpanch: true },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
    {
      id: 'tpl_youth_13_20',
      name: '13–20 yrs Youth / Scholarship List',
      description: 'Official Gram Panchayat list of adolescents & youth aged 13 to 20 years.',
      category: 'panchayat',
      reportTitle: 'Youth / Scholarship Eligible List (13–20 Years)',
      orientation: 'landscape',
      filters: {
        minAge: '13',
        maxAge: '20',
        gender: 'All',
        ward: 'All',
        rationCardType: 'All',
        keyword: '',
      },
      columns: ['sno', 'houseNo', 'name', 'relation', 'gender', 'dob', 'age', 'education', 'mobile', 'aadhaar'],
      blankColumns: [
        { id: 'b_form', label: 'Form No' },
        { id: 'b_sign', label: 'Signature' },
      ],
      signatures: { asha: false, ration: false, sarpanch: true },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
    {
      id: 'tpl_infant_0_5',
      name: '0–5 yrs Vaccination (Tikakaran)',
      description: 'Monthly Anganwadi & ASHA child immunization tracking list.',
      category: 'asha',
      reportTitle: 'Child Immunization / Tikakaran Register (0–5 Years)',
      orientation: 'landscape',
      filters: {
        minAge: '0',
        maxAge: '5',
        gender: 'All',
        ward: 'All',
        rationCardType: 'All',
        keyword: '',
      },
      columns: ['sno', 'houseNo', 'ward', 'name', 'relation', 'gender', 'dob', 'age', 'mobile', 'healthNote'],
      blankColumns: [
        { id: 'b_vac', label: 'Vaccine Name' },
        { id: 'b_next', label: 'Next Due' },
        { id: 'b_psign', label: 'Parent Sign' },
      ],
      signatures: { asha: true, ration: false, sarpanch: false },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
    {
      id: 'tpl_ration_bpl',
      name: 'BPL / Antyodaya Ration Sheet',
      description: 'Monthly PDS ration distribution sheet with blank Kg & Thumb/Sign columns.',
      category: 'ration',
      reportTitle: 'BPL / Antyodaya Monthly Ration Distribution Sheet',
      orientation: 'landscape',
      filters: {
        minAge: '',
        maxAge: '',
        gender: 'All',
        ward: 'All',
        rationCardType: 'BPL_OR_AAY',
        keyword: '',
      },
      columns: ['sno', 'houseNo', 'ward', 'name', 'relation', 'rationCardType', 'mobile', 'aadhaar'],
      blankColumns: [
        { id: 'b_kg', label: 'Ration (Kg)' },
        { id: 'b_date', label: 'Date' },
        { id: 'b_thumb', label: 'Thumb / Sign' },
      ],
      signatures: { asha: false, ration: true, sarpanch: true },
      pinnedMemberIds: [],
      excludedMemberIds: [],
    },
  ];
}

export function loadWorkspaceTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  const defaults = getDefaultTemplates();
  saveWorkspaceTemplates(defaults);
  return defaults;
}

export function saveWorkspaceTemplates(templates) {
  try {
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
  } catch (err) {
    console.error('Failed to save workspace templates:', err);
  }
}

export function getMembersForTemplate(template, houses, members) {
  const houseMap = {};
  houses.forEach((h) => {
    houseMap[h.id] = h;
  });

  const pinnedSet = new Set(template.pinnedMemberIds || []);
  const excludedSet = new Set(template.excludedMemberIds || []);
  const f = template.filters || {};

  const keywords = (f.keyword || '')
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  return members
    .map((m) => {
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
    })
    .filter((m) => {
      if (excludedSet.has(m.id)) return false;
      if (pinnedSet.has(m.id)) return true;

      // If no smart filters are set at all, only show pinned members
      const hasAnyFilter =
        (f.minAge !== '' && f.minAge !== undefined) ||
        (f.maxAge !== '' && f.maxAge !== undefined) ||
        (f.gender && f.gender !== 'All') ||
        (f.ward && f.ward !== 'All') ||
        (f.rationCardType && f.rationCardType !== 'All') ||
        keywords.length > 0;

      if (!hasAnyFilter) return false;

      if (f.minAge !== '' && f.minAge !== undefined && (m.age === null || m.age < Number(f.minAge))) {
        return false;
      }
      if (f.maxAge !== '' && f.maxAge !== undefined && (m.age === null || m.age > Number(f.maxAge))) {
        return false;
      }
      if (f.gender && f.gender !== 'All' && m.gender !== f.gender) return false;
      if (f.ward && f.ward !== 'All' && m.ward !== f.ward) return false;
      if (f.rationCardType && f.rationCardType !== 'All') {
        if (f.rationCardType === 'BPL_OR_AAY') {
          if (m.rationCardType !== 'BPL' && m.rationCardType !== 'Antyodaya (AAY)') return false;
        } else if (m.rationCardType !== f.rationCardType) {
          return false;
        }
      }

      if (keywords.length > 0) {
        const haystack = `${m.healthNote || ''} ${m.occupation || ''} ${m.education || ''} ${m.name || ''}`.toLowerCase();
        const matchesKeyword = keywords.some((kw) => haystack.includes(kw));
        if (!matchesKeyword) return false;
      }

      return true;
    })
    .sort((a, b) => a.houseNo.localeCompare(b.houseNo, undefined, { numeric: true }));
}
