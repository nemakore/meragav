import { DEFAULT_VILLAGE_CONFIG, getInitialHouses, getInitialMembers } from './sampleData';

const STORAGE_KEYS = {
  config: 'meragav_config_v1',
  houses: 'meragav_houses_v1',
  members: 'meragav_members_v1',
};

const IDB_NAME = 'meragav_aadhaar_db';
const IDB_STORE = 'images';
const IDB_VERSION = 1;

function openImageDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAadhaarImage(memberId, dataUrl) {
  try {
    const db = await openImageDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, memberId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback to localStorage if IndexedDB fails
    try {
      localStorage.setItem(`meragav_img_${memberId}`, dataUrl);
      return true;
    } catch {
      return false;
    }
  }
}

export async function getAadhaarImage(memberId) {
  try {
    const db = await openImageDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(memberId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return localStorage.getItem(`meragav_img_${memberId}`) || null;
  }
}

export async function deleteAadhaarImage(memberId) {
  try {
    const db = await openImageDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(memberId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  localStorage.removeItem(`meragav_img_${memberId}`);
}

export async function clearAllAadhaarImages() {
  try {
    const db = await openImageDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function loadVillageData() {
  try {
    const rawConfig = localStorage.getItem(STORAGE_KEYS.config);
    const rawHouses = localStorage.getItem(STORAGE_KEYS.houses);
    const rawMembers = localStorage.getItem(STORAGE_KEYS.members);

    if (rawHouses && rawMembers) {
      const config = rawConfig ? { ...DEFAULT_VILLAGE_CONFIG, ...JSON.parse(rawConfig) } : DEFAULT_VILLAGE_CONFIG;
      const defaultVillage = config.villageName || 'Rampur';
      let migrated = false;
      const houses = JSON.parse(rawHouses).map((h) => {
        if (!h.ward || /^Ward\s+\d+$/i.test(h.ward) || ['Sitapur', 'Khedi', 'Bhanpur'].includes(h.ward)) {
          migrated = true;
          return { ...h, ward: defaultVillage };
        }
        return h;
      });
      const result = { config, houses, members: JSON.parse(rawMembers) };
      if (migrated) saveVillageData({ houses });
      return result;
    }
  } catch {
    // Corrupt storage falls back to initial sample data
  }

  const initial = {
    config: DEFAULT_VILLAGE_CONFIG,
    houses: getInitialHouses(),
    members: getInitialMembers(),
  };
  saveVillageData(initial);
  return initial;
}

export function saveVillageData({ config, houses, members }) {
  try {
    if (config !== undefined) {
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    }
    if (houses !== undefined) {
      localStorage.setItem(STORAGE_KEYS.houses, JSON.stringify(houses));
    }
    if (members !== undefined) {
      localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(members));
    }
  } catch (err) {
    console.error('Failed to persist village data:', err);
  }
}
