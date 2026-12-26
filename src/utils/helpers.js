// Date, age, formatting, compression, CSV export, and WhatsApp helpers

export function calculateAgeParts(dobString) {
  if (!dobString) return { years: null, months: null, days: null };
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return { years: null, months: null, days: null };

  const today = new Date();
  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) return { years: 0, months: 0, days: 0 };
  return { years, months, days };
}

export function getAgeYears(dobString) {
  const { years } = calculateAgeParts(dobString);
  return years;
}

export function formatAgeLabel(dobString) {
  const { years, months } = calculateAgeParts(dobString);
  if (years === null) return '—';
  if (years === 0) return `${months}m`;
  if (years < 5 && months > 0) return `${years}y ${months}m`;
  return `${years} yrs`;
}

export function formatDOB(dobString) {
  if (!dobString) return '—';
  const date = new Date(dobString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function maskAadhaar(aadhaar) {
  if (!aadhaar) return '—';
  const digits = String(aadhaar).replace(/\D/g, '');
  if (digits.length < 4) return 'XXXX-XXXX-' + digits;
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

export function formatAadhaar(aadhaar) {
  if (!aadhaar) return '—';
  const digits = String(aadhaar).replace(/\D/g, '').slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function cleanPhoneNumber(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

export function buildWhatsAppUrl(phone, message) {
  const clean = cleanPhoneNumber(phone);
  if (!clean || clean.length !== 10) return null;
  const encoded = encodeURIComponent(message || '');
  return `https://wa.me/91${clean}?text=${encoded}`;
}

export function interpolateTemplate(template, member, house, villageName) {
  const age = member?.dob ? getAgeYears(member.dob) : '';
  return (template || '')
    .replaceAll('{name}', member?.name || 'Ji')
    .replaceAll('{houseNo}', house?.houseNo || '—')
    .replaceAll('{ward}', house?.ward || '—')
    .replaceAll('{age}', age !== null && age !== '' ? String(age) : '—')
    .replaceAll('{village}', villageName || 'MeraGav');
}

export async function compressImageFile(file, maxWidth = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Convert to WebP for ~30-50% smaller file size (fallback to JPEG on older browsers)
        const webpData = canvas.toDataURL('image/webp', quality);
        if (webpData.startsWith('data:image/webp')) {
          resolve(webpData);
        } else {
          resolve(canvas.toDataURL('image/jpeg', quality));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function exportMembersToCSV(rows, filename = 'meragav-report.csv', options = {}) {
  const { includeAadhaar = false, maskAadhaarNumbers = true } = options;

  const headers = [
    'House No',
    'Village Name',
    'Ration Card Type',
    'Ration Card No',
    'Name',
    'Relation with Head',
    'Gender',
    'DOB',
    'Age (Years)',
    'Education',
    'Occupation',
    'Mobile',
    'Email',
    'Health / ASHA Note',
    ...(includeAadhaar ? ['Aadhaar No'] : []),
    'Aadhaar Image Uploaded',
  ];

  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => {
      const age = getAgeYears(row.dob);
      const aadhaarVal = row.aadhaarNumber
        ? maskAadhaarNumbers
          ? maskAadhaar(row.aadhaarNumber)
          : formatAadhaar(row.aadhaarNumber)
        : '';

      const values = [
        row.houseNo,
        row.ward,
        row.rationCardType,
        row.rationCardNo || '',
        row.name,
        row.relation,
        row.gender,
        row.dob,
        age ?? '',
        row.education,
        row.occupation,
        row.mobile || '',
        row.email || '',
        row.healthNote || '',
        ...(includeAadhaar ? [aadhaarVal] : []),
        row.hasAadhaarImage ? 'Yes' : 'No',
      ];
      return values.map(escapeCell).join(',');
    }),
  ];

  // UTF-8 BOM ensures Hindi/Devanagari characters open cleanly in Excel
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const OCCUPATIONS = [
  'Farmer (Kisan)',
  'Student',
  'Homemaker',
  'Daily Wage / Labour',
  'Private Job',
  'Government Job',
  'Business / Shop',
  'Dairy / Livestock',
  'Retired / Senior',
  'Unemployed',
  'Infant / Not Applicable',
  'Other',
];

export const EDUCATION_LEVELS = [
  'Not Applicable (0–5)',
  'Illiterate',
  'Primary (1–5)',
  'Middle (6–8)',
  '10th Pass (High School)',
  '12th Pass (Inter)',
  'ITI / Diploma',
  'Graduate',
  'Post Graduate',
  'Studying',
];

export const RELATIONS = [
  'Head (Mukhiya)',
  'Spouse',
  'Son',
  'Daughter',
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Daughter-in-law',
  'Grandson',
  'Granddaughter',
  'Other',
];

export const RATION_CARD_TYPES = ['BPL', 'Antyodaya (AAY)', 'APL', 'None'];

export const WHATSAPP_TEMPLATES = [
  {
    id: 'youth-13-20',
    title: 'Youth / Scholarship (13–20)',
    tag: 'Official',
    text: 'Namaste {name} ji (House {houseNo}), {village} Gram Panchayat ki taraf se suchna: 13–20 varsh ke yuvaon ke liye scholarship aur skill form shuru ho gaye hain. Kripya Aadhaar card aur marksheet ke sath Panchayat Bhavan me sampark karein. Dhanyawad!',
  },
  {
    id: 'gram-sabha',
    title: 'Gram Sabha Meeting',
    tag: 'Gram Panchayat',
    text: 'Namaste {name} ji (House {houseNo}, {ward}), aapko suchit kiya jata hai ki kal subah 10:00 baje Panchayat Bhavan me Gram Sabha ki zaroori baithak hai. Kripya parivar ke mukhiya ya ek sadasya avashya pahunche. — Gram Panchayat {village}',
  },
  {
    id: 'ration-dist',
    title: 'Ration Distribution Date',
    tag: 'Ration Centre',
    text: 'Namaste {name} ji (House {houseNo}), {village} Rashan Kendra par is mahine ka rashan vitran shuru ho gaya hai. Kripya apna Ration Card aur Aadhaar sath lekar subah 9 baje se shaam 5 baje ke beech prapt karein.',
  },
  {
    id: 'asha-camp',
    title: 'ASHA Health & Vaccination Camp',
    tag: 'ASHA Worker',
    text: 'Namaste {name} ji (House {houseNo}, {ward}), kal Anganwadi Kendra me ASHA worker dwara free swasthya janch aur tikakaran camp lagaya jayega. Bachhon aur mahilaon ki janch ke liye samay par pahunche.',
  },
  {
    id: 'aadhaar-pending',
    title: 'Pending Aadhaar Update',
    tag: 'Verification',
    text: 'Namaste {name} ji (House {houseNo}), gaon ke digital register me aapke parivar ke Aadhaar card ki copy jama karna baki hai. Kripya apna Aadhaar photo bhej dein ya Panchayat Bhavan me dikha dein.',
  },
];
