import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Transaction } from '../types';

export const formatCurrency = (amount: number): string =>
  `\u20a9${amount.toLocaleString('ko-KR')}`;

export const formatDate = (dateStr: string): string =>
  format(parseISO(dateStr), 'M\uc6d4 d\uc77c (E)', { locale: ko });

export const formatMonth = (date: Date): string =>
  format(date, 'yyyy\ub144 M\uc6d4', { locale: ko });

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

/** \ud1b5\uacc4\uc6a9: 1\ub0e5\uc2a4(\ubd80\ubaa8) \uae30\uc900\uc73c\ub85c \uae08\uc561 \ud569\uc0b0. "\uc2dd\ube44>\uc678\uc2dd" => "\uc2dd\ube44" */
export const groupByCategory = (
  transactions: Transaction[],
): Record<string, number> => {
  return transactions.reduce(
    (acc, t) => {
      const parent = t.category.split('>')[0];
      acc[parent] = (acc[parent] || 0) + t.amount;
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

/** "\uc2dd\ube44>\uc678\uc2dd" => "\uc2dd\ube44 > \uc678\uc2dd" */
export const formatCategoryLabel = (cat: string): string =>
  cat.replace('>', ' > ');
