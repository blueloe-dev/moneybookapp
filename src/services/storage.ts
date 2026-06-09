/**
 * 로컬 저장소 서비스 (AsyncStorage 기반)
 *
 * 나중에 클라우드 동기화를 추가할 때는 이 파일의 함수들을
 * Firebase 버전으로 교체하거나 레이어를 추가하면 됩니다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, RecurringTransaction } from '../types';

const KEYS = {
  TRANSACTIONS: 'moneybook:transactions',
  RECURRING: 'moneybook:recurring',
};

// ── 헬퍼 ──────────────────────────────────────────────

async function getAll<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T[]) : [];
}

async function saveAll<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

// ── 거래 내역 CRUD ──────────────────────────────────────

export const fetchTransactions = async (): Promise<Transaction[]> => {
  const items = await getAll<Transaction>(KEYS.TRANSACTIONS);
  // 최신 날짜 순 정렬
  return items.sort((a, b) => b.date.localeCompare(a.date));
};

export const addTransaction = async (
  data: Omit<Transaction, 'id'>,
): Promise<Transaction> => {
  const items = await getAll<Transaction>(KEYS.TRANSACTIONS);
  const newItem: Transaction = { ...data, id: generateId() };
  await saveAll(KEYS.TRANSACTIONS, [...items, newItem]);
  return newItem;
};

export const updateTransaction = async (
  id: string,
  data: Partial<Transaction>,
): Promise<Transaction> => {
  const items = await getAll<Transaction>(KEYS.TRANSACTIONS);
  const updated = items.map((t) => (t.id === id ? { ...t, ...data } : t));
  await saveAll(KEYS.TRANSACTIONS, updated);
  return updated.find((t) => t.id === id)!;
};

export const deleteTransaction = async (id: string): Promise<void> => {
  const items = await getAll<Transaction>(KEYS.TRANSACTIONS);
  await saveAll(KEYS.TRANSACTIONS, items.filter((t) => t.id !== id));
};

// ── 반복 지출 CRUD ─────────────────────────────────────

export const fetchRecurring = async (): Promise<RecurringTransaction[]> => {
  return getAll<RecurringTransaction>(KEYS.RECURRING);
};

export const addRecurring = async (
  data: Omit<RecurringTransaction, 'id'>,
): Promise<RecurringTransaction> => {
  const items = await getAll<RecurringTransaction>(KEYS.RECURRING);
  const newItem: RecurringTransaction = { ...data, id: generateId() };
  await saveAll(KEYS.RECURRING, [...items, newItem]);
  return newItem;
};

export const updateRecurring = async (
  id: string,
  data: Partial<RecurringTransaction>,
): Promise<RecurringTransaction> => {
  const items = await getAll<RecurringTransaction>(KEYS.RECURRING);
  const updated = items.map((r) => (r.id === id ? { ...r, ...data } : r));
  await saveAll(KEYS.RECURRING, updated);
  return updated.find((r) => r.id === id)!;
};

export const deleteRecurring = async (id: string): Promise<void> => {
  const items = await getAll<RecurringTransaction>(KEYS.RECURRING);
  await saveAll(KEYS.RECURRING, items.filter((r) => r.id !== id));
};

// ── 유틸 ──────────────────────────────────────────────

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
