import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import { Transaction, RecurringTransaction } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyBW1-HB9joYEn_3Cqb5S1ZYUOD7Ru8PA2E',
  authDomain: 'moneybook-d3c83.firebaseapp.com',
  projectId: 'moneybook-d3c83',
  storageBucket: 'moneybook-d3c83.firebasestorage.app',
  messagingSenderId: '640786443794',
  appId: '1:640786443794:android:4810ffc6e4b7f4fc90f2cb', // Firebase 콘솔 > 프로젝트 설정 > 웹 앱에서 확인
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
export const auth = getAuth(app);

// ── 인증 ──────────────────────────────────────────────

export const signInAnon = (): Promise<User> =>
  signInAnonymously(auth).then((cred) => cred.user);

export const onAuthChange = (cb: (user: User | null) => void) =>
  onAuthStateChanged(auth, cb);

// ── 헬퍼 ──────────────────────────────────────────────

const userCol = (uid: string, col: string) =>
  collection(db, 'users', uid, col);

// ── 거래 내역 CRUD ──────────────────────────────────────

export const fetchTransactions = async (uid: string): Promise<Transaction[]> => {
  const q = query(userCol(uid, 'transactions'), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as Transaction), id: d.id }));
};

export const addTransaction = async (
  uid: string,
  data: Omit<Transaction, 'id'>,
): Promise<string> => {
  const ref = await addDoc(userCol(uid, 'transactions'), data);
  return ref.id;
};

export const updateTransaction = async (
  uid: string,
  id: string,
  data: Partial<Transaction>,
): Promise<void> => {
  await updateDoc(doc(db, 'users', uid, 'transactions', id), data);
};

export const deleteTransaction = async (uid: string, id: string): Promise<void> => {
  await deleteDoc(doc(db, 'users', uid, 'transactions', id));
};

// ── 반복 지출 CRUD ─────────────────────────────────────

export const fetchRecurring = async (uid: string): Promise<RecurringTransaction[]> => {
  const snap = await getDocs(userCol(uid, 'recurring'));
  return snap.docs.map((d) => ({ ...(d.data() as RecurringTransaction), id: d.id }));
};

export const addRecurring = async (
  uid: string,
  data: Omit<RecurringTransaction, 'id'>,
): Promise<string> => {
  const ref = await addDoc(userCol(uid, 'recurring'), data);
  return ref.id;
};

export const updateRecurring = async (
  uid: string,
  id: string,
  data: Partial<RecurringTransaction>,
): Promise<void> => {
  await updateDoc(doc(db, 'users', uid, 'recurring', id), data);
};

export const deleteRecurring = async (uid: string, id: string): Promise<void> => {
  await deleteDoc(doc(db, 'users', uid, 'recurring', id));
};
