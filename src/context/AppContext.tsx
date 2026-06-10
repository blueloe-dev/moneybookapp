import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useCallback,
  ReactNode,
} from 'react';
import { Transaction, RecurringTransaction, CategoryItem } from '../types';
import {
  fetchTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  fetchRecurring,
  addRecurring,
  updateRecurring,
  deleteRecurring,
  fetchCategories,
  addCat,
  deleteCat,
  addSubcat,
  deleteSubcat,
} from '../services/storage';

// ── State & Actions ─────────────────────────────────────

interface AppState {
  transactions: Transaction[];
  recurring: RecurringTransaction[];
  expenseCats: CategoryItem[];
  incomeCats: CategoryItem[];
  loading: boolean;
  error: string | null;
}

type Action =
  | { type: 'SET_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'SET_RECURRING'; payload: RecurringTransaction[] }
  | { type: 'ADD_RECURRING'; payload: RecurringTransaction }
  | { type: 'UPDATE_RECURRING'; payload: RecurringTransaction }
  | { type: 'DELETE_RECURRING'; payload: string }
  | { type: 'SET_CATS'; catType: 'expense' | 'income'; cats: CategoryItem[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const initialState: AppState = {
  transactions: [],
  recurring: [],
  expenseCats: [],
  incomeCats: [],
  loading: true,
  error: null,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_TRANSACTIONS':
      return { ...state, transactions: action.payload };
    case 'ADD_TRANSACTION':
      return { ...state, transactions: [action.payload, ...state.transactions] };
    case 'UPDATE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.payload.id ? action.payload : t,
        ),
      };
    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      };
    case 'SET_RECURRING':
      return { ...state, recurring: action.payload };
    case 'ADD_RECURRING':
      return { ...state, recurring: [action.payload, ...state.recurring] };
    case 'UPDATE_RECURRING':
      return {
        ...state,
        recurring: state.recurring.map((r) =>
          r.id === action.payload.id ? action.payload : r,
        ),
      };
    case 'DELETE_RECURRING':
      return {
        ...state,
        recurring: state.recurring.filter((r) => r.id !== action.payload),
      };
    case 'SET_CATS':
      return action.catType === 'expense'
        ? { ...state, expenseCats: action.cats }
        : { ...state, incomeCats: action.cats };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────

interface AppContextValue extends AppState {
  addTx: (data: Omit<Transaction, 'id'>) => Promise<void>;
  updateTx: (id: string, data: Partial<Transaction>) => Promise<void>;
  deleteTx: (id: string) => Promise<void>;
  addRec: (data: Omit<RecurringTransaction, 'id'>) => Promise<void>;
  updateRec: (id: string, data: Partial<RecurringTransaction>) => Promise<void>;
  deleteRec: (id: string) => Promise<void>;
  // 카테고리 조작
  addCategory: (catType: 'expense' | 'income', name: string) => Promise<void>;
  deleteCategory: (catType: 'expense' | 'income', name: string) => Promise<void>;
  addSubcategory: (catType: 'expense' | 'income', parent: string, child: string) => Promise<void>;
  deleteSubcategory: (catType: 'expense' | 'income', parent: string, child: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const loadData = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const [txs, recs, expCats, incCats] = await Promise.all([
        fetchTransactions(),
        fetchRecurring(),
        fetchCategories('expense'),
        fetchCategories('income'),
      ]);
      dispatch({ type: 'SET_TRANSACTIONS', payload: txs });
      dispatch({ type: 'SET_RECURRING', payload: recs });
      dispatch({ type: 'SET_CATS', catType: 'expense', cats: expCats });
      dispatch({ type: 'SET_CATS', catType: 'income', cats: incCats });
    } catch (e: any) {
      dispatch({ type: 'SET_ERROR', payload: e.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const addTx = async (data: Omit<Transaction, 'id'>) => {
    const newItem = await addTransaction(data);
    dispatch({ type: 'ADD_TRANSACTION', payload: newItem });
  };
  const updateTx = async (id: string, data: Partial<Transaction>) => {
    const updated = await updateTransaction(id, data);
    dispatch({ type: 'UPDATE_TRANSACTION', payload: updated });
  };
  const deleteTx = async (id: string) => {
    await deleteTransaction(id);
    dispatch({ type: 'DELETE_TRANSACTION', payload: id });
  };
  const addRec = async (data: Omit<RecurringTransaction, 'id'>) => {
    const newItem = await addRecurring(data);
    dispatch({ type: 'ADD_RECURRING', payload: newItem });
  };
  const updateRec = async (id: string, data: Partial<RecurringTransaction>) => {
    const updated = await updateRecurring(id, data);
    dispatch({ type: 'UPDATE_RECURRING', payload: updated });
  };
  const deleteRec = async (id: string) => {
    await deleteRecurring(id);
    dispatch({ type: 'DELETE_RECURRING', payload: id });
  };

  const addCategory = async (catType: 'expense' | 'income', name: string) => {
    const cats = await addCat(catType, name);
    dispatch({ type: 'SET_CATS', catType, cats });
  };
  const deleteCategory = async (catType: 'expense' | 'income', name: string) => {
    const cats = await deleteCat(catType, name);
    dispatch({ type: 'SET_CATS', catType, cats });
  };
  const addSubcategory = async (catType: 'expense' | 'income', parent: string, child: string) => {
    const cats = await addSubcat(catType, parent, child);
    dispatch({ type: 'SET_CATS', catType, cats });
  };
  const deleteSubcategory = async (catType: 'expense' | 'income', parent: string, child: string) => {
    const cats = await deleteSubcat(catType, parent, child);
    dispatch({ type: 'SET_CATS', catType, cats });
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        addTx, updateTx, deleteTx,
        addRec, updateRec, deleteRec,
        addCategory, deleteCategory, addSubcategory, deleteSubcategory,
        refreshData: loadData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
