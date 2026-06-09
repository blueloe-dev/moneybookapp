import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Transaction } from '../types';

export const formatCurrency = (amount: number): string =>
  `₩${amount.toLocaleString('ko-KR')}`;

export const formatDate = (dateStr: string): string =>
  format(parseISO(dateStr), 'M월 d일 (E)', { locale: ko });

export const formatMonth = (date: Date): string =>
  format(date, 'yyyy년 M월', { locale: ko });

export const getMonthTransactions = (
  transactions: Transaction[],
  month: Date,
): Transaction[] => {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  return transactions.filter((t) =>
    isWithinInterval(parseISO(t.date), { start, end }),
  );
};

export const sumByType = (
  transactions: Transaction[],
  type: 'income' | 'expense',
): number =>
  transactions.filter((t) => t.type === type).reduce((acc, t) => acc + t.amount, 0);

export const groupByCategory = (
  transactions: Transaction[],
): Record<string, number> => {
  return transactions.reduce(
    (acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    },
    {} as Record<string, number>,
  );
};

export const groupByDate = (
  transactions: Transaction[],
): Record<string, Transaction[]> => {
  return transactions.reduce(
    (acc, t) => {
      const day = t.date.substring(0, 10);
      if (!acc[day]) acc[day] = [];
      acc[day].push(t);
      return acc;
    },
    {} as Record<string, Transaction[]>,
  );
};
