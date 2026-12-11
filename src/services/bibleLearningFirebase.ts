import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';

// Конфигурация Firebase из репозитория https://github.com/Slakwik/bible-learning
const firebaseConfig = {
  apiKey: 'AIzaSyBu_g78Wmrls7_Q6A1mTgQwb013LlTiWls',
  authDomain: 'bible-learning-b4b4d.firebaseapp.com',
  projectId: 'bible-learning-b4b4d',
  storageBucket: 'bible-learning-b4b4d.firebasestorage.app',
  messagingSenderId: '1093935422667',
  appId: '1:1093935422667:web:a1d86785a7ac3aea320f4e',
};

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const bibleAuth = getAuth(app);
export const bibleFirestore = getFirestore(app);

export interface SiteUserProfile {
  uid: string;
  name?: string;
  email?: string;
  role?: 'user' | 'leader' | 'admin';
}

export interface SiteClassInfo {
  id: string;
  name: string;
  description?: string;
  dayOfWeek?: string;
  startTime?: string;
  durationMinutes?: number;
  location?: string;
  leaderUid?: string;
  memberUids: string[];
  lessonSlugs: string[];
  archived?: boolean;
}

export interface SiteAnnouncement {
  id: string;
  title: string;
  body: string;
  archived?: boolean;
}

export type LessonAnswerRecord = Record<string, string> & {
  _savedAt?: string;
  _uid?: string;
  _lesson?: string;
  _class?: string;
};

export function onSiteAuthChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(bibleAuth, callback);
}

export async function loginToSite(email: string, password: string) {
  return signInWithEmailAndPassword(bibleAuth, email.trim(), password);
}

export async function logoutFromSite() {
  return signOut(bibleAuth);
}

export async function resetSitePassword(email: string) {
  bibleAuth.languageCode = 'ru';
  return sendPasswordResetEmail(bibleAuth, email.trim());
}

export async function fetchUserProfile(uid: string): Promise<SiteUserProfile | null> {
  const snap = await getDoc(doc(bibleFirestore, 'users', uid));
  if (!snap.exists()) return null;
  return { uid, ...(snap.data() as Omit<SiteUserProfile, 'uid'>) };
}

export async function fetchAllUserLessonAnswers(uid: string): Promise<Record<string, LessonAnswerRecord>> {
  const q = query(collection(bibleFirestore, 'answers'), where('_uid', '==', uid));
  const snap = await getDocs(q);
  const result: Record<string, LessonAnswerRecord> = {};
  snap.forEach((d) => {
    const data = d.data() as LessonAnswerRecord;
    if (data._lesson) result[data._lesson] = data;
  });
  return result;
}

export async function fetchLessonAnswersFromSite(
  uid: string,
  lessonSlug: string,
  classId?: string
): Promise<LessonAnswerRecord | null> {
  const ref = classId
    ? doc(bibleFirestore, 'classAnswers', `${classId}_${uid}_${lessonSlug}`)
    : doc(bibleFirestore, 'answers', `${uid}_${lessonSlug}`);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as LessonAnswerRecord) : null;
}

export async function saveLessonAnswersToSite(
  uid: string,
  lessonSlug: string,
  answers: Record<string, string>,
  classId?: string
): Promise<void> {
  const payload: LessonAnswerRecord = {
    ...answers,
    _savedAt: new Date().toISOString(),
    _uid: uid,
    _lesson: lessonSlug,
  };
  if (classId) {
    payload._class = classId;
  }
  const ref = classId
    ? doc(bibleFirestore, 'classAnswers', `${classId}_${uid}_${lessonSlug}`)
    : doc(bibleFirestore, 'answers', `${uid}_${lessonSlug}`);
  await setDoc(ref, payload);
}

export async function fetchMyClasses(uid: string, role?: string): Promise<SiteClassInfo[]> {
  const classesCol = collection(bibleFirestore, 'classes');
  const q =
    role === 'leader'
      ? query(classesCol, where('leaderUid', '==', uid))
      : role === 'admin'
        ? query(classesCol)
        : query(classesCol, where('memberUids', 'array-contains', uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<SiteClassInfo, 'id'>),
  }));
}

export async function fetchClassAnswersForUser(
  classId: string,
  uid: string
): Promise<Record<string, LessonAnswerRecord>> {
  const q = query(
    collection(bibleFirestore, 'classAnswers'),
    where('_class', '==', classId),
    where('_uid', '==', uid)
  );
  const snap = await getDocs(q);
  const result: Record<string, LessonAnswerRecord> = {};
  snap.forEach((d) => {
    const data = d.data() as LessonAnswerRecord;
    if (data._lesson) result[data._lesson] = data;
  });
  return result;
}

export async function fetchSiteAnnouncements(classId?: string): Promise<SiteAnnouncement[]> {
  const col = classId
    ? collection(bibleFirestore, 'classes', classId, 'announcements')
    : collection(bibleFirestore, 'announcements');
  const snap = await getDocs(col);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<SiteAnnouncement, 'id'>) }))
    .filter((a) => !a.archived);
}
