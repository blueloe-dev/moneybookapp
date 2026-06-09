export type TransactionType = 'income' | 'expense';

export type Category =
  | '식비'
  | '교통'
  | '쇼핑'
  | '의료'
  | '문화/여가'
  | '통신'
  | '주거'
  | '교육'
  | '저축'
  | '급여'
  | '부수입'
  | '기타';

export const EXPENSE_CATEGORIES: Category[] = [
  '식비', '교통', '쇼핑', '의료', '문화/여가', '통신', '주거', '교육', '기타',
];

export const INCOME_CATEGORIES: Category[] = [
  '급여', '부수입', '저축', '기타',
];

export const CATEGORY_COLORS: Record<Category, string> = {
  식비: '#FF6384',
  교통: '#36A2EB',
  쇼핑: '#FFCE56',
  의료: '#4BC0C0',
  '문화/여가': '#9966FF',
  통신: '#FF9F40',
  주거: '#C9CBCF',
  교육: '#7EC8E3',
  저축: '#00B388',
  급여: '#6C63FF',
  부수입: '#F67280',
  기타: '#aaaaaa',
};

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  memo: string;
  date: string; // ISO string
  recurringId?: string; // 반복 지출과 연결된 경우
  createdAt: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';

export interface RecurringTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  memo: string;
  frequency: RecurringFrequency;
  dayOfMonth?: number;  // monthly: 1~31
  dayOfWeek?: number;   // weekly: 0(일)~6(토)
  isActive: boolean;
  startDate: string;
  createdAt: string;
}

export type RootTabParamList = {
  Home: undefined;
  Stats: undefined;
  Recurring: undefined;
};

export type RootStackParamList = {
  Main: undefined;
  AddTransaction: { transactionId?: string };
};
