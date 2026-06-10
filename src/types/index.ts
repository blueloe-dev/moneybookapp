export type TransactionType = 'income' | 'expense';

// ── 카테고리 ──────────────────────────────────────────────

export interface CategoryItem {
  name: string;       // 1뎁스 이름
  isDefault: boolean; // true = 삭제 불가 기본 카테고리
  children: string[]; // 2뎁스 목록
}

// 기본 카테고리 이름 목록 (1뎁스)
export const EXPENSE_CATEGORIES: string[] = [
  '식비', '교통', '쇼핑', '의료', '문화/여가', '통신', '주거', '교육', '정기결제', '기타',
];

export const INCOME_CATEGORIES: string[] = [
  '급여', '부수입', '저축', '기타',
];

// 카테고리 문자열 파싱 유틸 (구분자: ">")
// 예) "식비>외식" → { parent: "식비", child: "외식" }
// 예) "식비"     → { parent: "식비", child: "" }
export function parseCategoryString(cat: string): { parent: string; child: string } {
  const idx = cat.indexOf('>');
  if (idx === -1) return { parent: cat, child: '' };
  return { parent: cat.slice(0, idx), child: cat.slice(idx + 1) };
}

export function buildCategoryString(parent: string, child: string): string {
  return child ? `${parent}>${child}` : parent;
}

// ── 결제수단 ─────────────────────────────────────────────

export const PAYMENT_METHODS = [
  '현금', '체크카드', '신용카드', '카카오페이', '네이버페이', '토스', '계좌이체', '기타',
];

// ── 거래 내역 ─────────────────────────────────────────────

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;      // "1뎁스" 또는 "1뎁스>2뎁스"
  memo: string;
  paymentMethod?: string;
  date: string;          // ISO string
  recurringId?: string;
  createdAt: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';

export interface RecurringTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  memo: string;
  paymentMethod?: string;
  frequency: RecurringFrequency;
  dayOfMonth?: number;
  dayOfWeek?: number;
  isActive: boolean;
  startDate: string;
  createdAt: string;
}

// ── 네비게이션 ────────────────────────────────────────────

export type RootTabParamList = {
  Home: undefined;
  Records: undefined;
  Stats: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Main: undefined;
  AddTransaction: { transactionId?: string };
  Recurring: undefined;
  Category: { type: 'expense' | 'income' };
};
