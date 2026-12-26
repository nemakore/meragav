import { initializeApp, getApps } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  writeBatch,
  getFirestore,
} from 'firebase/firestore';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD8KGQ2MXoBgz-zsNdj3CTNy33eNR4ckqQ',
  authDomain: 'meragav-village-db.firebaseapp.com',
  projectId: 'meragav-village-db',
  storageBucket: 'meragav-village-db.firebasestorage.app',
  messagingSenderId: '470885358888',
  appId: '1:470885358888:web:0ba75f293e525f930e441d',
};

const SYNC_KEY_STORAGE = 'meragav_cloud_sync_key_v1';
const SYNC_ENABLED_STORAGE = 'meragav_cloud_sync_enabled_v1';

let appInstance = null;
let dbInstance = null;
let authInstance = null;

export function getFirebaseApp() {
  if (appInstance) return appInstance;
  appInstance = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  return appInstance;
}

export function getFirebaseAuth() {
  if (authInstance) return authInstance;
  authInstance = getAuth(getFirebaseApp());
  return authInstance;
}

export function getFirebaseDb() {
  if (dbInstance) return dbInstance;
  const app = getFirebaseApp();
  try {
    dbInstance = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

// --- Auth Helpers ---
export function subscribeToAuth(callback) {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}

export async function signInWithEmail(email, password) {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(email, password, displayName) {
  const auth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName && displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred.user;
}

export async function signInWithGoogle() {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function sendResetPassword(email) {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser() {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function getCloudSyncKey() {
  return localStorage.getItem(SYNC_KEY_STORAGE) || 'rampur-main';
}

export function setCloudSyncKey(key) {
  const clean = (key || 'rampur-main')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'rampur-main';
  localStorage.setItem(SYNC_KEY_STORAGE, clean);
  return clean;
}

export function isCloudSyncEnabled() {
  const saved = localStorage.getItem(SYNC_ENABLED_STORAGE);
  if (saved === null) return true; // Enabled by default once Firebase is connected
  return saved === 'true';
}

export function setCloudSyncEnabled(enabled) {
  localStorage.setItem(SYNC_ENABLED_STORAGE, enabled ? 'true' : 'false');
}

function villageDocRef(db, villageKey) {
  return doc(db, 'villages', villageKey);
}

export function subscribeToVillageCloud(villageKey, { onConfig, onHouses, onMembers, onError, onStatus }) {
  const db = getFirebaseDb();
  const baseRef = villageDocRef(db, villageKey);

  const unsubs = [];

  unsubs.push(
    onSnapshot(
      baseRef,
      { includeMetadataChanges: true },
      (snap) => {
        if (onStatus) {
          onStatus(snap.metadata.fromCache ? 'cached' : 'online');
        }
        if (snap.exists()) {
          const data = snap.data();
          if (data && data.config && onConfig) {
            onConfig(data.config);
          }
        }
      },
      (err) => {
        if (onError) onError(err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'villages', villageKey, 'houses'),
      (snap) => {
        if (!snap.empty || !snap.metadata.fromCache) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (onHouses) onHouses(list, snap.empty);
        }
      },
      (err) => {
        if (onError) onError(err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'villages', villageKey, 'members'),
      (snap) => {
        if (!snap.empty || !snap.metadata.fromCache) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (onMembers) onMembers(list, snap.empty);
        }
      },
      (err) => {
        if (onError) onError(err);
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
  };
}

export async function syncConfigToCloud(villageKey, config) {
  const db = getFirebaseDb();
  await setDoc(
    villageDocRef(db, villageKey),
    { config, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function syncHouseToCloud(villageKey, house) {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'villages', villageKey, 'houses', house.id),
    { ...house, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function deleteHouseFromCloud(villageKey, houseId, memberIds = []) {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'villages', villageKey, 'houses', houseId));
  memberIds.forEach((mid) => {
    batch.delete(doc(db, 'villages', villageKey, 'members', mid));
    batch.delete(doc(db, 'villages', villageKey, 'aadhaarImages', mid));
  });
  await batch.commit();
}

export async function syncMemberToCloud(villageKey, member) {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'villages', villageKey, 'members', member.id),
    { ...member, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function deleteMemberFromCloud(villageKey, memberId) {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'villages', villageKey, 'members', memberId));
  batch.delete(doc(db, 'villages', villageKey, 'aadhaarImages', memberId));
  await batch.commit();
}

export async function clearAllVillageDataFromCloud(villageKey) {
  const db = getFirebaseDb();
  const subcollections = ['houses', 'members', 'aadhaarImages'];
  const allRefs = [];

  for (const sub of subcollections) {
    const snap = await getDocs(collection(db, 'villages', villageKey, sub));
    snap.docs.forEach((d) => allRefs.push(d.ref));
  }

  for (let i = 0; i < allRefs.length; i += 400) {
    const batch = writeBatch(db);
    allRefs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function syncAadhaarImageToCloud(villageKey, memberId, dataUrl) {
  const db = getFirebaseDb();
  // Guard Firestore 1MB document limit (~900KB safe threshold)
  if (!dataUrl || dataUrl.length > 900000) return false;
  await setDoc(doc(db, 'villages', villageKey, 'aadhaarImages', memberId), {
    dataUrl,
    updatedAt: new Date().toISOString(),
  });
  return true;
}

export async function getAadhaarImageFromCloud(villageKey, memberId) {
  try {
    const db = getFirebaseDb();
    const snap = await getDoc(doc(db, 'villages', villageKey, 'aadhaarImages', memberId));
    return snap.exists() ? snap.data()?.dataUrl || null : null;
  } catch {
    return null;
  }
}

export async function deleteAadhaarImageFromCloud(villageKey, memberId) {
  try {
    const db = getFirebaseDb();
    await deleteDoc(doc(db, 'villages', villageKey, 'aadhaarImages', memberId));
  } catch {
    // ignore
  }
}

export async function pushFullSnapshotToCloud(villageKey, { config, houses, members }) {
  const db = getFirebaseDb();
  const now = new Date().toISOString();

  await setDoc(
    villageDocRef(db, villageKey),
    { config, updatedAt: now },
    { merge: true }
  );

  // Batch up to 400 writes at a time
  const items = [
    ...houses.map((h) => ({ type: 'houses', id: h.id, data: h })),
    ...members.map((m) => ({ type: 'members', id: m.id, data: m })),
  ];

  for (let i = 0; i < items.length; i += 400) {
    const batch = writeBatch(db);
    const slice = items.slice(i, i + 400);
    slice.forEach((item) => {
      batch.set(
        doc(db, 'villages', villageKey, item.type, item.id),
        { ...item.data, updatedAt: now },
        { merge: true }
      );
    });
    await batch.commit();
  }
}
