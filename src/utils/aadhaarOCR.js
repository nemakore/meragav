// Local client-side Aadhaar Card OCR using Tesseract.js (images stay strictly on device)

const SKIP_NAME_PATTERNS = [
  /government/i,
  /india/i,
  /unique/i,
  /identification/i,
  /authority/i,
  /aadhaar/i,
  /mera/i,
  /pehchan/i,
  /enrol/i,
  /vid/i,
  /dob/i,
  /birth/i,
  /year/i,
  /male/i,
  /female/i,
  /address/i,
  /issue/i,
  /print/i,
  /download/i,
  /www\./i,
  /http/i,
  /uidai/i,
];

function normalizeDobToISO(rawDate) {
  if (!rawDate) return '';
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = rawDate.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{4})/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    const yyyy = dmy[3];
    const dNum = Number(dd);
    const mNum = Number(mm);
    const yNum = Number(yyyy);
    if (dNum >= 1 && dNum <= 31 && mNum >= 1 && mNum <= 12 && yNum >= 1900 && yNum <= new Date().getFullYear()) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return '';
}

export function parseAadhaarText(rawText) {
  const text = rawText || '';
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/[|_=~`]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2);

  // 1. Aadhaar Number (12 digits, formatted or plain, ignoring 16-digit VID)
  let aadhaarNumber = '';
  const formattedMatch = text.match(/(?<!\d)(\d{4})\s+(\d{4})\s+(\d{4})(?!\s*\d)/);
  if (formattedMatch) {
    aadhaarNumber = `${formattedMatch[1]}${formattedMatch[2]}${formattedMatch[3]}`;
  } else {
    const plainMatch = text.match(/(?<!\d)([2-9]\d{11})(?!\d)/);
    if (plainMatch) aadhaarNumber = plainMatch[1];
  }

  // 2. Mobile Number (optional if printed on Aadhaar)
  let mobile = '';
  const mobileMatch = text.match(/(?:mobile|mob|ph|phone)?[:\s]*([6-9]\d{9})(?!\d)/i);
  if (mobileMatch) {
    mobile = mobileMatch[1];
  }

  // 3. Gender
  let gender = '';
  if (/\bFEMALE\b|\bMAHILA\b|महिला/i.test(text)) {
    gender = 'Female';
  } else if (/\bMALE\b|\bPURUSH\b|पुरुष/i.test(text)) {
    gender = 'Male';
  } else if (/\bTRANSGENDER\b/i.test(text)) {
    gender = 'Other';
  }

  // 4. Date of Birth (DOB or Year of Birth)
  let dob = '';
  let dobLineIdx = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/dob|birth|yob|जन्म/i.test(line)) {
      const parsed = normalizeDobToISO(line);
      if (parsed) {
        dob = parsed;
        dobLineIdx = i;
        break;
      }
      const yearOnly = line.match(/\b(19\d{2}|20\d{2})\b/);
      if (yearOnly) {
        dob = `${yearOnly[1]}-01-01`;
        dobLineIdx = i;
        break;
      }
    }
  }
  if (!dob) {
    const anyDate = normalizeDobToISO(text);
    if (anyDate) {
      dob = anyDate;
      dobLineIdx = lines.findIndex((l) => /\d{1,2}\s*[/\-.]\s*\d{1,2}\s*[/\-.]\s*\d{4}/.test(l));
    }
  }

  // 5. Name heuristic: look immediately above DOB line for clean alphabetic name
  let name = '';
  const isLikelyName = (str) => {
    const cleaned = str.replace(/[^A-Za-z.\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleaned.length < 3 || cleaned.length > 42) return '';
    if (SKIP_NAME_PATTERNS.some((re) => re.test(cleaned))) return '';
    const words = cleaned.split(' ').filter((w) => w.length >= 2);
    if (words.length === 0 || words.length > 5) return '';
    // Avoid lines with lots of uppercase single-letter OCR noise
    return words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  };

  if (dobLineIdx > 0) {
    for (let i = dobLineIdx - 1; i >= Math.max(0, dobLineIdx - 3); i -= 1) {
      const candidate = isLikelyName(lines[i]);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }
  if (!name) {
    for (const line of lines) {
      const candidate = isLikelyName(line);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }

  return { name, dob, gender, aadhaarNumber, mobile, rawText: text };
}

export async function extractAadhaarDataFromImage(imageDataUrl, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (msg) => {
      if (onProgress && msg.status === 'recognizing text' && typeof msg.progress === 'number') {
        onProgress(Math.round(msg.progress * 100));
      }
    },
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(imageDataUrl);
    return parseAadhaarText(text);
  } finally {
    await worker.terminate();
  }
}
