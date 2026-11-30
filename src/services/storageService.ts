import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes, uploadString } from 'firebase/storage';
import { db, isFirebaseConfigured, storage } from './firebase';
import type {
  CertificateRecord,
  ReferenceScreenConfig,
  StudentLabRecord,
  UserProfile,
} from '../types';
import { DEFAULT_REFERENCE_SCREENS } from '../data/curriculum';
import { buildSampleCohort } from '../data/seedCohort';

const LOCAL_KEYS = {
  users: 'bcc_cbis15_users_v1',
  records: 'bcc_cbis15_records_v1',
  refScreens: 'bcc_cbis15_ref_screens_v1',
  certificates: 'bcc_cbis15_certs_v1',
  cohortSeeded: 'bcc_cbis15_cohort_seeded_v1',
};

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn('LocalStorage write warning (quota?):', err);
  }
}

/**
 * Downscales & JPEG-compresses uploaded screenshots cleanly before storing in localStorage
 * or uploading to Firebase Storage (keeps full legibility for Packet Tracer CLI text while staying compact).
 */
export async function compressImageFile(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function ensureLocalCohortSeeded() {
  if (localStorage.getItem(LOCAL_KEYS.cohortSeeded)) return;
  const existing = readLocalJson<Record<string, StudentLabRecord>>(LOCAL_KEYS.records, {});
  const sample = buildSampleCohort();
  for (const rec of sample) {
    if (!existing[rec.userId]) {
      existing[rec.userId] = rec;
    }
  }
  writeLocalJson(LOCAL_KEYS.records, existing);
  localStorage.setItem(LOCAL_KEYS.cohortSeeded, 'true');
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
    return;
  }
  const all = readLocalJson<Record<string, UserProfile>>(LOCAL_KEYS.users, {});
  all[profile.uid] = profile;
  writeLocalJson(LOCAL_KEYS.users, all);
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  }
  const all = readLocalJson<Record<string, UserProfile>>(LOCAL_KEYS.users, {});
  return all[uid] || null;
}

export async function loadStudentProgress(uid: string): Promise<StudentLabRecord | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'labProgress', uid));
    return snap.exists() ? (snap.data() as StudentLabRecord) : null;
  }
  ensureLocalCohortSeeded();
  const all = readLocalJson<Record<string, StudentLabRecord>>(LOCAL_KEYS.records, {});
  return all[uid] || null;
}

export async function saveStudentProgress(record: StudentLabRecord): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'labProgress', record.userId), record, { merge: true });
    return;
  }
  ensureLocalCohortSeeded();
  const all = readLocalJson<Record<string, StudentLabRecord>>(LOCAL_KEYS.records, {});
  all[record.userId] = record;
  writeLocalJson(LOCAL_KEYS.records, all);
}

export async function saveCertificateRecord(cert: CertificateRecord): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'certificates', cert.verificationId), cert, { merge: true });
    return;
  }
  const all = readLocalJson<Record<string, CertificateRecord>>(LOCAL_KEYS.certificates, {});
  all[cert.verificationId] = cert;
  writeLocalJson(LOCAL_KEYS.certificates, all);
}

export async function loadAllStudents(): Promise<StudentLabRecord[]> {
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, 'labProgress'));
    return snap.docs.map((d) => d.data() as StudentLabRecord);
  }
  ensureLocalCohortSeeded();
  const all = readLocalJson<Record<string, StudentLabRecord>>(LOCAL_KEYS.records, {});
  return Object.values(all);
}

export function subscribeAllStudents(callback: (students: StudentLabRecord[]) => void): Unsubscribe {
  if (isFirebaseConfigured && db) {
    return onSnapshot(collection(db, 'labProgress'), (snap) => {
      callback(snap.docs.map((d) => d.data() as StudentLabRecord));
    });
  }
  ensureLocalCohortSeeded();
  const emit = () => {
    const all = readLocalJson<Record<string, StudentLabRecord>>(LOCAL_KEYS.records, {});
    callback(Object.values(all));
  };
  emit();
  const interval = window.setInterval(emit, 3000);
  return () => window.clearInterval(interval);
}

export async function loadReferenceScreens(): Promise<ReferenceScreenConfig[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'courseConfig', 'referenceScreens'));
      if (snap.exists()) {
        const data = snap.data() as { screens?: Record<string, ReferenceScreenConfig> };
        if (data.screens) {
          return DEFAULT_REFERENCE_SCREENS.map((def) => data.screens?.[String(def.screenIndex)] || def);
        }
      }
    } catch (err) {
      console.warn('Fallback to default archive reference screens:', err);
    }
    return DEFAULT_REFERENCE_SCREENS;
  }

  const saved = readLocalJson<Record<string, ReferenceScreenConfig>>(LOCAL_KEYS.refScreens, {});
  return DEFAULT_REFERENCE_SCREENS.map((def) => saved[String(def.screenIndex)] || def);
}

export async function saveReferenceScreen(config: ReferenceScreenConfig): Promise<ReferenceScreenConfig> {
  let finalConfig = { ...config };

  if (isFirebaseConfigured && storage && config.imageUrl.startsWith('data:')) {
    const storagePath = `reference-screens/screen-${config.screenIndex}-${Date.now()}.jpg`;
    const storageRef = ref(storage, storagePath);
    await uploadString(storageRef, config.imageUrl, 'data_url');
    finalConfig.imageUrl = await getDownloadURL(storageRef);
  }

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'courseConfig', 'referenceScreens'),
      { screens: { [String(config.screenIndex)]: finalConfig } },
      { merge: true }
    );
    return finalConfig;
  }

  const saved = readLocalJson<Record<string, ReferenceScreenConfig>>(LOCAL_KEYS.refScreens, {});
  saved[String(config.screenIndex)] = finalConfig;
  writeLocalJson(LOCAL_KEYS.refScreens, saved);
  return finalConfig;
}

export async function resetReferenceScreensToDefaults(): Promise<ReferenceScreenConfig[]> {
  if (isFirebaseConfigured && db) {
    const map: Record<string, ReferenceScreenConfig> = {};
    DEFAULT_REFERENCE_SCREENS.forEach((s) => {
      map[String(s.screenIndex)] = s;
    });
    await setDoc(doc(db, 'courseConfig', 'referenceScreens'), { screens: map }, { merge: false });
    return DEFAULT_REFERENCE_SCREENS;
  }
  localStorage.removeItem(LOCAL_KEYS.refScreens);
  return DEFAULT_REFERENCE_SCREENS;
}

export async function uploadStudentScreenshot(
  userId: string,
  scopeKey: string,
  dataUrl: string,
  file?: File
): Promise<{ url: string; storagePath?: string }> {
  if (isFirebaseConfigured && storage) {
    const storagePath = `student-submissions/${userId}/${scopeKey}-${Date.now()}.jpg`;
    const storageRef = ref(storage, storagePath);
    if (file && !dataUrl.startsWith('data:')) {
      await uploadBytes(storageRef, file);
    } else {
      await uploadString(storageRef, dataUrl, 'data_url');
    }
    const url = await getDownloadURL(storageRef);
    return { url, storagePath };
  }
  return { url: dataUrl };
}

/**
 * Resolves .pkt download URL from Firebase Storage if configured and uploaded,
 * otherwise serves the bundled file from /assets/pkt/<filename>.
 */
export async function resolvePktDownloadUrl(fileName: string, fallbackLocalPath: string): Promise<string> {
  if (isFirebaseConfigured && storage) {
    try {
      const storageRef = ref(storage, `pkt-files/${fileName}`);
      return await getDownloadURL(storageRef);
    } catch {
      return fallbackLocalPath;
    }
  }
  return fallbackLocalPath;
}
