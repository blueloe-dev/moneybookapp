import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity, SafeAreaView,
} from 'react-native';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { subMonths, addMonths, format, startOfMonth, endOfMonth } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useApp } from '../context/AppContext';
import { CATEGORY_COLORS } from '../types';
import {
  getMonthTransactions, sumByType, groupByCategory, formatCurrency, formatMonth,
} from '../utils/helpers';

const PURPLE = '#6C63FF';
const WIDTH = Dimensions.get('window').width;

export default function StatsScreen() {
  const { transactions } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<'expense' | 'income'>('expense');

  const monthTxs = useMemo(
    () => getMonthTransactions(transactions, currentMonth),
    [transactions, currentMonth],
  );

  const filtered = useMemo(
    () => monthTxs.filter((t) => t.type === view),
    [monthTxs, view],
  );

  const total = useMemo(() => sumByType(monthTxs, view), [monthTxs, view]);
  const byCategory = useMemo(() => groupByCategory(filtered), [filtered]);

  // 파이 차트 데이터
  const pieData = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, amount]) => ({
      name,
      amount,
      color: CATEGORY_COLORS[name as keyof typeof CATEGORY_COLORS] ?? '#aaa',
      legendFontColor: '#555',
      legendFontSize: 13,
    }));

  // 최근 6개월 막대 차트
  const barMonths = Array.from({ length: 6 }, (_, i) => subMonths(currentMonth, 5 - i));
  const barData = {
    labels: barMonths.map((m) => format(m, 'M월', { locale: ko })),
    datasets: [{
      data: barMonths.map((m) => {
        const txs = getMonthTransactions(transactions, m);
        return sumByType(txs, view);
      }),
    }],
  };

  const chartConfig = {
    backgroundColor: '#fff',
    backgroundGradientFrom: '#fff',
    backgroundGradientTo: '#fff',
    color: (opacity = 1) => `rgba(108, 99, 255, ${opacity})`,
    labelColor: () => '#888',
    style: { borderRadius: 16 },
    propsForDots: { r: '4', strokeWidth: '2', stroke: PURPLE },
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 월 선택 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setCurrentMonth((m) => subMonths(m, 1))}>
          <Text style={styles.arrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>{formatMonth(currentMonth)}</Text>
        <TouchableOpacity onPress={() => setCurrentMonth((m) => addMonths(m, 1))}>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* 수입/지출 탭 */}
        <View style={styles.typeRow}>
          {(['expense', 'income'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typeBtn, view === t && styles.typeBtnActive]}
              onPress={() => setView(t)}
            >
              <Text style={[styles.typeBtnText, view === t && styles.typeBtnTextActive]}>
                {t === 'expense' ? '지출' : '수입'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 총액 */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>
            이번 달 {view === 'expense' ? '총 지출' : '총 수입'}
          </Text>
          <Text style={[styles.totalAmount, { color: view === 'expense' ? '#e74c3c' : '#2ecc71' }]}>
            {formatCurrency(total)}
          </Text>
        </View>

        {/* 파이 차트 */}
        {pieData.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>카테고리별 비중</Text>
            <PieChart
              data={pieData}
              width={WIDTH - 32}
              height={180}
              chartConfig={chartConfig}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="8"
              absolute={false}
            />
            {/* 카테고리 목록 */}
            {Object.entries(byCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, amt]) => (
                <View key={cat} style={styles.catRow}>
                  <View style={[styles.catDot, { backgroundColor: CATEGORY_COLORS[cat as keyof typeof CATEGORY_COLORS] ?? '#aaa' }]} />
                  <Text style={styles.catName}>{cat}</Text>
                  <Text style={styles.catPct}>
                    {total > 0 ? Math.round((amt / total) * 100) : 0}%
                  </Text>
                  <Text style={styles.catAmt}>{formatCurrency(amt)}</Text>
                </View>
              ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>데이터가 없어요</Text>
          </View>
        )}

        {/* 6개월 막대 차트 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>최근 6개월 추이</Text>
          <BarChart
            data={barData}
            width={WIDTH - 64}
            height={180}
            chartConfig={chartConfig}
            yAxisLabel="₩"
            yAxisSuffix=""
            showValuesOnTopOfBars={false}
            fromZero
            style={{ marginLeft: -8 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#fff',
  },
  arrow: { fontSize: 28, color: PURPLE, paddingHorizontal: 8 },
  monthText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  typeRow: {
    flexDirection: 'row', margin: 16, backgroundColor: '#eee', borderRadius: 12, padding: 4,
  },
  typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  typeBtnActive: { backgroundColor: PURPLE },
  typeBtnText: { fontSize: 16, color: '#666', fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  totalCard: {
    backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 8,
  },
  totalLabel: { fontSize: 13, color: '#999', marginBottom: 6 },
  totalAmount: { fontSize: 28, fontWeight: 'bold' },
  card: {
    backgroundColor: '#fff', margin: 16, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 16 },
  catRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 8,
    borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  catDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  catName: { flex: 1, fontSize: 14, color: '#444' },
  catPct: { fontSize: 13, color: '#999', marginRight: 12, width: 36, textAlign: 'right' },
  catAmt: { fontSize: 14, fontWeight: '600', color: '#333', width: 90, textAlign: 'right' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#bbb', fontSize: 15 },
});
