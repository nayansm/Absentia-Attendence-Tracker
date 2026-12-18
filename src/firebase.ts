import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { CloudStudentRecord, StudentProfile } from './types/attendance';

export const BOOTSTRAP_ADMIN_EMAIL = 'crazinayan@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isBootstrapAdminEmail(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

export async function checkIsAdminUser(
  user: User | null | undefined
): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isBootstrapAdminEmail(user)) return true;
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function signInWithGooglePortal(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutGooglePortal(): Promise<void> {
  await signOut(auth);
}

function clampString(value: string | undefined, max: number, fallback = ''): string {
  const trimmed = (value ?? fallback).trim();
  const base = trimmed || fallback;
  return base.slice(0, max);
}

export interface StudentSyncInput {
  profile: StudentProfile;
  selectedSpecialisation: string | null;
  selectedCourseCount: number;
  setupCompleted: boolean;
  overallPercentage: number | null;
  totalPresent: number;
  totalConducted: number;
  coursesAbove: number;
  coursesBelow: number;
  hasLocalKeystore: boolean;
}

export async function syncStudentRecordToCloud(
  user: User,
  input: StudentSyncInput
): Promise<void> {
  if (!user.emailVerified || !user.email) {
    return;
  }

  const studentPath = `students/${user.uid}`;
  const studentRef = doc(db, 'students', user.uid);

  const safeConducted = Math.max(0, Math.min(5000, Math.trunc(input.totalConducted)));
  const safePresent = Math.max(
    0,
    Math.min(safeConducted, Math.trunc(input.totalPresent))
  );
  const safeOverall =
    input.overallPercentage === null || Number.isNaN(input.overallPercentage)
      ? null
      : Math.max(0, Math.min(100, Number(input.overallPercentage.toFixed(2))));

  const mutableFields = {
    userId: clampString(
      input.profile.userId || input.profile.prn || user.email,
      80,
      'student'
    ),
    authEmail: clampString(user.email, 160, user.email),
    credentialStatus: input.hasLocalKeystore
      ? 'Google Verified · Device Keystore'
      : 'Google Verified',
    fullName: clampString(input.profile.fullName, 120, 'MBA Student'),
    prn: clampString(input.profile.prn, 40, 'PENDING'),
    programme: clampString(input.profile.programme, 40, 'MBA'),
    batch: clampString(input.profile.batch, 40, '2026 – 2028'),
    dob: clampString(input.profile.dob, 30, 'Not set'),
    cgpa: clampString(input.profile.cgpa, 20, '0.00'),
    bloodGroup: clampString(input.profile.bloodGroup, 15, 'N/A'),
    emergencyContact: clampString(input.profile.emergencyContact, 30, 'Not set'),
    favouriteColour: clampString(input.profile.favouriteColour, 60, ''),
    hobby: clampString(input.profile.hobby, 80, ''),
    hostelTokenNo: clampString(input.profile.hostelTokenNo, 30, 'N/A'),
    hostelRoomNo: clampString(input.profile.hostelRoomNo, 30, 'N/A'),
    address: clampString(input.profile.address, 260, ''),
    selectedSpecialisation: clampString(
      input.selectedSpecialisation || 'Not Selected',
      80,
      ''
    ),
    selectedCourseCount: Math.max(
      0,
      Math.min(50, Math.trunc(input.selectedCourseCount))
    ),
    setupCompleted: Boolean(input.setupCompleted),
    overallPercentage: safeOverall,
    totalPresent: safePresent,
    totalConducted: safeConducted,
    coursesAbove: Math.max(0, Math.min(50, Math.trunc(input.coursesAbove))),
    coursesBelow: Math.max(0, Math.min(50, Math.trunc(input.coursesBelow))),
    hasCustomPhoto: Boolean(input.profile.customAvatarDataUrl),
  };

  let exists = false;
  try {
    const snap = await getDoc(studentRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, studentPath);
  }

  if (!exists) {
    try {
      await setDoc(studentRef, {
        ownerUid: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, studentPath);
    }
  } else {
    try {
      await updateDoc(studentRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, studentPath);
    }
  }
}

function timestampToMs(val: unknown): number | null {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return null;
}

export async function fetchAdminStudentDirectory(
  user: User
): Promise<CloudStudentRecord[]> {
  if (!user.emailVerified) {
    throw new Error('Verified account required to load student directory.');
  }
  const pathForList = 'students';
  try {
    const q = query(collection(db, pathForList), limit(100));
    const snapshot = await getDocs(q);
    const rows: CloudStudentRecord[] = snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        ownerUid: String(d.ownerUid || docSnap.id),
        userId: String(d.userId || ''),
        authEmail: String(d.authEmail || ''),
        credentialStatus: String(d.credentialStatus || 'Google Verified'),
        fullName: String(d.fullName || ''),
        prn: String(d.prn || ''),
        programme: String(d.programme || 'MBA'),
        batch: String(d.batch || ''),
        dob: String(d.dob || ''),
        cgpa: String(d.cgpa || ''),
        bloodGroup: String(d.bloodGroup || ''),
        emergencyContact: String(d.emergencyContact || ''),
        favouriteColour: String(d.favouriteColour || ''),
        hobby: String(d.hobby || ''),
        hostelTokenNo: String(d.hostelTokenNo || ''),
        hostelRoomNo: String(d.hostelRoomNo || ''),
        address: String(d.address || ''),
        selectedSpecialisation: String(d.selectedSpecialisation || ''),
        selectedCourseCount: Number(d.selectedCourseCount || 0),
        setupCompleted: Boolean(d.setupCompleted),
        overallPercentage:
          typeof d.overallPercentage === 'number' ? d.overallPercentage : null,
        totalPresent: Number(d.totalPresent || 0),
        totalConducted: Number(d.totalConducted || 0),
        coursesAbove: Number(d.coursesAbove || 0),
        coursesBelow: Number(d.coursesBelow || 0),
        hasCustomPhoto: Boolean(d.hasCustomPhoto),
        createdAtMs: timestampToMs(d.createdAt),
        updatedAtMs: timestampToMs(d.updatedAt),
      };
    });

    rows.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, pathForList);
  }
}

export async function deleteAdminStudentEntry(studentUid: string): Promise<void> {
  const pathForDelete = `students/${studentUid}`;
  try {
    await deleteDoc(doc(db, 'students', studentUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, pathForDelete);
  }
}
