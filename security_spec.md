# ABSENTIA Security Specification (Phase 0)

## 1. Core Security & Privacy Invariants

1. **Zero Plaintext Password Storage**: Plaintext passwords MUST NEVER be transmitted to or stored in Firestore (`/students/{studentUid}` or `/admins/{adminUid}`). Authentication relies on verified Google Sign-In (`request.auth.token.email_verified == true`), while optional Moodle/Portal credentials encrypted for local unlock stay strictly inside browser-local AES-GCM storage.
2. **PII Isolation & Ownership Binding**: Every `/students/{studentUid}` document MUST have `studentUid == request.auth.uid` and `ownerUid == request.auth.uid` upon creation. Only the owning student or a verified administrator (`crazinayan@gmail.com` or an `/admins/{uid}` record with `email_verified == true`) may `get` a student document.
3. **Strict Admin-Only Directory Listing**: `allow list` on `/students` is restricted solely to `isAdmin()`. Regular authenticated students cannot list or scrape peer student PII, ID card details, CGPA, or attendance figures.
4. **Verified Identity Mandate**: All write operations require `request.auth != null && request.auth.token.email_verified == true`. Unverified email claims matching admin email are explicitly rejected.
5. **Anti-Update-Gap & Immutable Keys**: On update, `ownerUid` and `createdAt` remain strictly immutable, `updatedAt == request.time` is enforced, `isValidStudentRecord` validates every field type and length bound, and `affectedKeys().hasOnly(...)` blocks shadow/ghost fields.
6. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time`, never trusting client-forged timestamps.
7. **Domain Consistency**: `totalPresent <= totalConducted`, `overallPercentage` is either `null` or `0..100`, and all string/ID fields carry explicit `.size()` upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Read/List Attempt**: Anonymous request calls `getDocs(collection(db, 'students'))` -> MUST return `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: 'crazinayan@gmail.com'` and `email_verified: false` attempts `list` or `get` on `/students/{otherUid}` -> MUST return `PERMISSION_DENIED`.
3. **Peer Student PII Snooping (`get`)**: Verified student `uid_A` calls `getDoc(doc(db, 'students', 'uid_B'))` -> MUST return `PERMISSION_DENIED`.
4. **Peer Student Directory Scrape (`list`)**: Verified student `uid_A` calls `getDocs(collection(db, 'students'))` -> MUST return `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: Verified student `uid_A` creates `/students/uid_A` with `ownerUid: 'uid_B'` or `authEmail: 'other@example.com'` -> MUST return `PERMISSION_DENIED`.
6. **Path-UID Mismatch**: Verified student `uid_A` attempts `setDoc(doc(db, 'students', 'uid_B'), validPayloadForUidA)` -> MUST return `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection (including `password`)**: Student `uid_A` sends valid fields plus `"password": "secret"` or `"isAdmin": true` -> MUST return `PERMISSION_DENIED` via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
8. **Self-Privilege Escalation into `/admins`**: Verified student `uid_A` calls `setDoc(doc(db, 'admins', 'uid_A'), { email: 'a@b.com', displayName: 'Hacker', role: 'admin', ... })` -> MUST return `PERMISSION_DENIED`.
9. **Owner Immutability Bypass on Update**: Student `uid_A` attempts `updateDoc` changing `ownerUid` or `createdAt` -> MUST return `PERMISSION_DENIED`.
10. **Forged Timestamp Injection**: Student `uid_A` creates/updates with a client ISO/Timestamp instead of `serverTimestamp()` -> MUST return `PERMISSION_DENIED` (`request.time` mismatch).
11. **Resource Exhaustion / ID Poisoning**: Student writes a 500-character document ID or 10KB `fullName` / `address` string -> MUST return `PERMISSION_DENIED` (`isValidId` and `.size()` limits).
12. **Impossible Attendance Metric Poisoning**: Student writes `totalPresent: 120, totalConducted: 10` or `overallPercentage: 150` -> MUST return `PERMISSION_DENIED`.
