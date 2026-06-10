/**
 * 로컬 저장소 서비스 (AsyncStorage 기반)
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Transaction, RecurringTransaction,
  CategoryItem, EXPENSE_CATEGORIES, INCOME_CATEGORIES,
} from '../types';

const KEYS = {
  TRANSACTIONS:  'moneybook:transactions',
  RECURRING:     'moneybook:recurring',
  CATS_EXPENSE:  'moneybook:cats_v2_expense',
  CATS_INCOME:   'moneybook:cats_v2_income',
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

// ── 카테고리 v2 CRUD (1뎁스 + 2뎁스) ─────────────────────

function catKey(type: 'expense' | 'income') {
  return type === 'expense' ? KEYS.CATS_EXPENSE : KEYS.CATS_INCOME;
}

function defaultItems(type: 'expense' | 'income'): CategoryItem[] {
  const names = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return names.map((name) => ({ name, isDefault: true, children: [] }));
}

/** 카테고리 목록 fetch. 최초 로드시 기본값으로 초기화. */
export const fetchCategories = async (type: 'expense' | 'income'): Promise<CategoryItem[]> => {
  const raw = await AsyncStorage.getItem(catKey(type));
  if (raw) return JSON.parse(raw) as CategoryItem[];
  const defaults = defaultItems(type);
  await AsyncStorage.setItem(catKey(type), JSON.stringify(defaults));
  return defaults;
};

const saveCategories = async (type: 'expense' | 'income', items: CategoryItem[]): Promise<CategoryItem[]> => {
  await AsyncStorage.setItem(catKey(type), JSON.stringify(items));
  return items;
};

/** 새 1뎁스 커스텀 카테고리 추가 */
export const addCat = async (type: 'expense' | 'income', name: string): Promise<CategoryItem[]> => {
  const items = await fetchCategories(type);
  if (items.some((c) => c.name === name)) return items;
  return saveCategories(type, [...items, { name, isDefault: false, children: [] }]);
};

/** 커스텀 1뎁스 카테고리 삭제 (기본 카테고리는 삭제 불가) */
export const deleteCat = async (type: 'expense' | 'income', name: string): Promise<CategoryItem[]> => {
  const items = await fetchCategories(type);
  return saveCategories(type, items.filter((c) => !(c.name === name && !c.isDefault)));
};

/** 2뎁스 서브카테고리 추가 (기본/커스텀 모두 가능) */
export const addSubcat = async (
  type: 'expense' | 'income',
  parentName: string,
  childName: string,
): Promise<CategoryItem[]> => {
  const items = await fetchCategories(type);
  return saveCategories(
    type,
    items.map((c) =>
      c.name === parentName && !c.children.includes(childName)
        ? { ...c, children: [...c.children, childName] }
        : c,
    ),
  );
};

/** 2뎁스 서브카테고리 삭제 */
export const deleteSubcat = async (
  type: 'expense' | 'income',
  parentName: string,
  childName: string,
): Promise<CategoryItem[]> => {
  const items = await fetchCategories(type);
  return saveCategories(
    type,
    items.map((c) =>
      c.name === parentName
        ? { ...c, children: c.children.filter((ch) => ch !== childName) }
        : c,
    ),
  );
};

// ── 유틸 ──────────────────────────────────────────────

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
