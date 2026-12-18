/**
 * Phase 0 Dirty Dozen Security Rule Verification Suite
 * Designed for @firebase/rules-unit-testing against Firestore Emulator.
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const PROJECT_ID = 'absentia-rules-test';
const ADMIN_UID = 'adminUid001';
const ADMIN_EMAIL = 'crazinayan@gmail.com';
const STUDENT_A_UID = 'studentUidA001';
const STUDENT_A_EMAIL = 'ayush@sibmnagpur.edu.in';
const STUDENT_B_UID = 'studentUidB002';

function makeValidStudentPayload(uid: string, email: string) {
  return {
    ownerUid: uid,
    userId: '2602241276',
    authEmail: email,
    credentialStatus: 'Google Verified · Device Keystore',
    fullName: 'AYUSH MALADHRI',
    prn: '2602241276',
    programme: 'MBA',
    batch: '2026 – 2028',
    dob: '04-10-2002',
    cgpa: '8.72',
    bloodGroup: 'B+',
    emergencyContact: '8080523654',
    favouriteColour: 'Maroon',
    hobby: 'Cricket',
    hostelTokenNo: '7008',
    hostelRoomNo: '309',
    address: 'Wathoda Campus Hostel, Nagpur 440008',
    selectedSpecialisation: 'Business Analytics',
    selectedCourseCount: 15,
    setupCompleted: true,
    overallPercentage: 87.5,
    totalPresent: 21,
    totalConducted: 24,
    coursesAbove: 14,
    coursesBelow: 1,
    hasCustomPhoto: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function runDirtyDozenChecks(): Promise<void> {
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  try {
    const studentAContext = testEnv.authenticatedContext(STUDENT_A_UID, {
      email: STUDENT_A_EMAIL,
      email_verified: true,
    });
    const studentBContext = testEnv.authenticatedContext(STUDENT_B_UID, {
      email: 'peer@sibmnagpur.edu.in',
      email_verified: true,
    });
    const spoofedAdminContext = testEnv.authenticatedContext('spoofAdminUid', {
      email: ADMIN_EMAIL,
      email_verified: false,
    });
    const verifiedAdminContext = testEnv.authenticatedContext(ADMIN_UID, {
      email: ADMIN_EMAIL,
      email_verified: true,
    });
    const anonContext = testEnv.unauthenticatedContext();

    // Baseline valid create by owner
    await assertSucceeds(
      setDoc(
        doc(studentAContext.firestore(), 'students', STUDENT_A_UID),
        makeValidStudentPayload(STUDENT_A_UID, STUDENT_A_EMAIL)
      )
    );

    // 1. Unauthenticated list attempt
    await assertFails(getDocs(collection(anonContext.firestore(), 'students')));

    // 2. Unverified admin email spoof
    await assertFails(
      getDoc(doc(spoofedAdminContext.firestore(), 'students', STUDENT_A_UID))
    );
    await assertFails(
      getDocs(collection(spoofedAdminContext.firestore(), 'students'))
    );

    // 3. Peer student PII snooping (get)
    await assertFails(
      getDoc(doc(studentBContext.firestore(), 'students', STUDENT_A_UID))
    );

    // 4. Peer student directory scrape (list)
    await assertFails(
      getDocs(collection(studentBContext.firestore(), 'students'))
    );

    // 5. Identity spoofing on create
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'students', STUDENT_B_UID), {
        ...makeValidStudentPayload(STUDENT_A_UID, 'peer@sibmnagpur.edu.in'),
      })
    );

    // 6. Path-UID mismatch
    await assertFails(
      setDoc(
        doc(studentBContext.firestore(), 'students', 'otherDocId123'),
        makeValidStudentPayload(STUDENT_B_UID, 'peer@sibmnagpur.edu.in')
      )
    );

    // 7. Shadow / Ghost field injection (plaintext password)
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'students', STUDENT_B_UID), {
        ...makeValidStudentPayload(STUDENT_B_UID, 'peer@sibmnagpur.edu.in'),
        password: 'plaintext_forbidden',
      })
    );

    // 8. Self-privilege escalation into /admins
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'admins', STUDENT_B_UID), {
        email: 'peer@sibmnagpur.edu.in',
        displayName: 'Unauthorized',
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 9. Owner immutability bypass on update
    await assertFails(
      updateDoc(doc(studentAContext.firestore(), 'students', STUDENT_A_UID), {
        ownerUid: STUDENT_B_UID,
        updatedAt: serverTimestamp(),
      })
    );

    // 10. Forged client timestamp injection
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'students', STUDENT_B_UID), {
        ...makeValidStudentPayload(STUDENT_B_UID, 'peer@sibmnagpur.edu.in'),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );

    // 11. Resource exhaustion / oversized address
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'students', STUDENT_B_UID), {
        ...makeValidStudentPayload(STUDENT_B_UID, 'peer@sibmnagpur.edu.in'),
        address: 'A'.repeat(400),
      })
    );

    // 12. Impossible attendance metric poisoning
    await assertFails(
      setDoc(doc(studentBContext.firestore(), 'students', STUDENT_B_UID), {
        ...makeValidStudentPayload(STUDENT_B_UID, 'peer@sibmnagpur.edu.in'),
        totalPresent: 50,
        totalConducted: 10,
      })
    );

    // Verified admin can list all students
    await assertSucceeds(
      getDocs(collection(verifiedAdminContext.firestore(), 'students'))
    );
  } finally {
    await testEnv.cleanup();
  }
}
