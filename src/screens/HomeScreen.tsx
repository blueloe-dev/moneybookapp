import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  SafeAreaView, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { subMonths, addMonths, format } from 'date-fns';
import { useApp } from '../context/AppContext';
import { RootStackParamList, Transaction } from '../types';
import {
  formatCurrency, formatDate, formatMonth,
  getMonthTransactions, sumByType, groupByDate,
} from '../utils/helpers';

const PURPLE = '#6C63FF';
type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { transactions, loading, deleteTx } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthTxs = useMemo(
    () => getMonthTransactions(transactions, currentMonth),
    [transactions, currentMonth],
  );
  const income = useMemo(() => sumByType(monthTxs, 'income'), [monthTxs]);
  const expense = useMemo(() => sumByType(monthTxs, 'expense'), [monthTxs]);
  const grouped = useMemo(() => groupByDate(monthTxs), [monthTxs]);
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const handleDelete = (id: string) => {
    Alert.alert('삭제', '이 내역을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteTx(id) },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={PURPLE} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 월 선택 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setCurrentMonth((m) => subMonths(m, 1))}>
          <Text style={styles.arrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>{formatMonth(currentMonth)}</Text>
        <TouchableOpacity onPress={() => setCurrentMonth((m) => addMonths(m, 1))}>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* 수입/지출 요약 카드 */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>수입</Text>
          <Text style={[styles.summaryAmount, { color: '#2ecc71' }]}>
            {formatCurrency(income)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>지출</Text>
          <Text style={[styles.summaryAmount, { color: '#e74c3c' }]}>
            {formatCurrency(expense)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>잔액</Text>
          <Text style={[styles.summaryAmount, { color: income - expense >= 0 ? PURPLE : '#e74c3c' }]}>
            {formatCurrency(income - expense)}
          </Text>
        </View>
      </View>

      {/* 거래 목록 */}
      <FlatList
        data={sortedDates}
        keyExtractor={(d) => d}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>이번 달 내역이 없어요</Text>
          </View>
        }
        renderItem={({ item: date }) => (
          <View>
            <View style={styles.dateHeader}>
              <Text style={styles.dateText}>
                {formatDate(date + 'T00:00:00')}
              </Text>
              <Text style={styles.dateDiff}>
                {formatCurrency(
                  grouped[date].reduce(
                    (s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0,
                  ),
                )}
              </Text>
            </View>
            {grouped[date].map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                onEdit={() => navigation.navigate('AddTransaction', { transactionId: tx.id })}
                onDelete={() => handleDelete(tx.id)}
              />
            ))}
          </View>
        )}
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddTransaction', {})}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function TransactionRow({
  tx, onEdit, onDelete,
}: {
  tx: Transaction;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <TouchableOpacity style={styles.txRow} onPress={onEdit} onLongPress={onDelete}>
      <View style={styles.txLeft}>
        <View style={[styles.dot, { backgroundColor: tx.type === 'income' ? '#2ecc71' : '#e74c3c' }]} />
        <View>
          <Text style={styles.txCategory}>{tx.category}</Text>
          {tx.memo ? <Text style={styles.txMemo}>{tx.memo}</Text> : null}
        </View>
      </View>
      <Text style={[styles.txAmount, { color: tx.type === 'income' ? '#2ecc71' : '#e74c3c' }]}>
        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#fff',
  },
  arrow: { fontSize: 28, color: PURPLE, paddingHorizontal: 8 },
  monthText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  summaryCard: {
    flexDirection: 'row', backgroundColor: '#fff', margin: 16, borderRadius: 16,
    padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  summaryAmount: { fontSize: 15, fontWeight: 'bold' },
  divider: { width: 1, backgroundColor: '#eee' },
  dateHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 8,
    backgroundColor: '#f0f0f0',
  },
  dateText: { fontSize: 13, color: '#666', fontWeight: '600' },
  dateDiff: { fontSize: 13, color: '#666' },
  txRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  txCategory: { fontSize: 15, fontWeight: '600', color: '#333' },
  txMemo: { fontSize: 12, color: '#999', marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: 'bold' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#bbb', fontSize: 15 },
  fab: {
    position: 'absolute', right: 24, bottom: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: PURPLE, justifyContent: 'center', alignItems: 'center',
    shadowColor: PURPLE, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
});
