import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  cleanStudentsMap,
  type MonthlyReport,
  type ReportFormValues,
  type ReportStatus,
} from './reportSchema';

export interface UserProfile {
  uid: string;
  fullName: string;
  roleTitle: string;
  email: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  fullName: string;
  grantedBy: string;
  createdAt: string;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapDocToReport(id: string, data: DocumentData): MonthlyReport {
  const status: ReportStatus =
    data.status === 'submitted' || data.status === 'approved' ? data.status : 'draft';
  const reportType = data.reportType === 'operator' ? 'operator' : 'supervisor';
  return {
    id,
    reportType,
    userId: String(data.userId ?? ''),
    staffName: String(data.staffName ?? ''),
    staffRole: String(data.staffRole ?? ''),
    reportMonth: Number(data.reportMonth ?? 1),
    reportYear: Number(data.reportYear ?? 2019),
    submissionDate: String(data.submissionDate ?? ''),
    status,
    activeStudents: Number(data.activeStudents ?? 0),
    shift1Students: Number(data.shift1Students ?? 0),
    shift2Students: Number(data.shift2Students ?? 0),
    handedOver: Number(data.handedOver ?? 0),
    received: Number(data.received ?? 0),
    returnedStudents: Number(data.returnedStudents ?? 0),
    droppedOut: Number(data.droppedOut ?? 0),
    targetQuota: Number(data.targetQuota ?? 0),
    newlyRegistered: Number(data.newlyRegistered ?? 0),
    remaining: Number(data.remaining ?? 0),
    movementNotes: String(data.movementNotes ?? ''),
    khatmCount: Number(data.khatmCount ?? 0),
    khatmNames: String(data.khatmNames ?? ''),
    qaidaCount: Number(data.qaidaCount ?? 0),
    qaidaNames: String(data.qaidaNames ?? ''),
    challenges: String(data.challenges ?? ''),
    solutions: String(data.solutions ?? ''),
    reflection: String(data.reflection ?? ''),
    feedback: String(data.feedback ?? ''),
    students: cleanStudentsMap(data.students),
    reviewedBy: String(data.reviewedBy ?? ''),
    reviewedAt: data.reviewedAt ? timestampToIso(data.reviewedAt) : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function sortReportsDesc(reports: MonthlyReport[]): MonthlyReport[] {
  return [...reports].sort((a, b) => {
    if (b.reportYear !== a.reportYear) return b.reportYear - a.reportYear;
    if (b.reportMonth !== a.reportMonth) return b.reportMonth - a.reportMonth;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      fullName: String(d.fullName ?? ''),
      roleTitle: String(d.roleTitle ?? ''),
      email: String(d.email ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  profile: { fullName: string; roleTitle: string; email: string },
  exists: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = profile.fullName.trim().slice(0, 200) || 'Staff Member';
  const cleanRole = profile.roleTitle.trim().slice(0, 200);
  const cleanEmail = profile.email.trim().slice(0, 255);
  try {
    if (!exists) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName: cleanName,
        roleTitle: cleanRole,
        email: cleanEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        fullName: cleanName,
        roleTitle: cleanRole,
        email: cleanEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean,
): Promise<boolean> {
  if (emailVerified && email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeMyReports(
  uid: string,
  onData: (reports: MonthlyReport[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'reports';
  const q = query(collection(db, 'reports'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToReport(d.id, d.data()));
      onData(sortReportsDesc(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeReviewReports(
  onData: (reports: MonthlyReport[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'reports';
  const q = query(collection(db, 'reports'), where('status', 'in', ['submitted', 'approved']));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToReport(d.id, d.data()));
      onData(sortReportsDesc(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function fetchReportById(id: string): Promise<MonthlyReport | null> {
  const path = `reports/${id}`;
  try {
    const snap = await getDoc(doc(db, 'reports', id));
    if (!snap.exists()) return null;
    return mapDocToReport(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveReport(
  values: ReportFormValues,
  status: 'draft' | 'submitted',
  existingId: string | null,
  uid: string,
): Promise<string> {
  const cleanedStudents = cleanStudentsMap(values.students);
  const basePayload = {
    reportType: values.reportType,
    staffName: values.staffName.trim().slice(0, 200),
    staffRole: values.staffRole.trim().slice(0, 200),
    reportMonth: values.reportMonth,
    reportYear: values.reportYear,
    submissionDate: values.submissionDate.slice(0, 20),
    status,
    activeStudents: values.activeStudents,
    shift1Students: values.shift1Students,
    shift2Students: values.shift2Students,
    handedOver: values.handedOver,
    received: values.received,
    returnedStudents: values.returnedStudents,
    droppedOut: values.droppedOut,
    targetQuota: values.targetQuota,
    newlyRegistered: values.newlyRegistered,
    remaining: values.remaining,
    movementNotes: values.movementNotes.trim().slice(0, 5000),
    khatmCount: values.khatmCount,
    khatmNames: values.khatmNames.trim().slice(0, 5000),
    qaidaCount: values.qaidaCount,
    qaidaNames: values.qaidaNames.trim().slice(0, 5000),
    challenges: values.challenges.trim().slice(0, 5000),
    solutions: values.solutions.trim().slice(0, 5000),
    reflection: values.reflection.trim().slice(0, 5000),
    students: cleanedStudents,
  };

  if (existingId === null) {
    const path = 'reports';
    try {
      const ref = await addDoc(collection(db, 'reports'), {
        ...basePayload,
        userId: uid,
        feedback: '',
        reviewedBy: '',
        reviewedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const path = `reports/${existingId}`;
  try {
    await updateDoc(doc(db, 'reports', existingId), {
      ...basePayload,
      updatedAt: serverTimestamp(),
    });
    return existingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDraftReport(id: string): Promise<void> {
  const path = `reports/${id}`;
  try {
    await deleteDoc(doc(db, 'reports', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reviewReport(
  id: string,
  approve: boolean,
  feedback: string,
  adminUid: string,
): Promise<void> {
  const path = `reports/${id}`;
  try {
    await updateDoc(doc(db, 'reports', id), {
      status: approve ? 'approved' : 'submitted',
      feedback: feedback.trim().slice(0, 5000),
      reviewedBy: adminUid,
      reviewedAt: approve ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllStaffProfiles(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => ({
      uid: String(d.data().uid ?? d.id),
      fullName: String(d.data().fullName ?? ''),
      roleTitle: String(d.data().roleTitle ?? ''),
      email: String(d.data().email ?? ''),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAdmins(): Promise<AdminUserRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => ({
      uid: String(d.data().uid ?? d.id),
      email: String(d.data().email ?? ''),
      fullName: String(d.data().fullName ?? ''),
      grantedBy: String(d.data().grantedBy ?? ''),
      createdAt: timestampToIso(d.data().createdAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminRole(
  targetUid: string,
  email: string,
  fullName: string,
  grantedByUid: string,
): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      uid: targetUid,
      email: email.trim().slice(0, 255),
      fullName: fullName.trim().slice(0, 200) || 'Reviewer',
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
