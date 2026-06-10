import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  SafeAreaView, ScrollView, Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  subMonths, addMonths, format, isToday, parseISO,
  startOfMonth, endOfMonth, eachDayOfInterval, getDay,
} from 'date-fns';
import { ko } from 'date-fns/locale';
import { useApp } from '../context/AppContext';
import { RootStackParamList, Transaction } from '../types';
import { getMonthTransactions, sumByType, groupByDate } from '../utils/helpers';

const RED    = '#FF5252';
const BLUE   = '#2196F3';
const PURPLE = '#5B5FEF';
const W      = Dimensions.get('window').width;

type Nav      = NativeStackNavigationProp<RootStackParamList>;
type ViewMode = 'list' | 'calendar';
type TxFilter = 'all' | 'expense' | 'income';
type GroupBy  = 'date' | 'category';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

const CAT_CONFIG: Record<string, { icon: string; color: string }> = {
  '식비':     { icon: '🍜', color: '#FF9F43' },
  '교통':     { icon: '🚌', color: '#00CECA' },
  '쇼핑':     { icon: '🛒', color: '#FF6B6B' },
  '의료':     { icon: '💊', color: '#EE5A24' },
  '문화/여가': { icon: '🎬', color: '#A29BFE' },
  '통신':     { icon: '📱', color: '#74B9FF' },
  '주거':     { icon: '🏠', color: '#FDCB6E' },
  '교육':     { icon: '📚', color: '#00B894' },
  '정기결제': { icon: '🔄', color: '#636E72' },
  '급여':     { icon: '💰', color: '#0984E3' },
  '부수입':   { icon: '💵', color: '#6C5CE7' },
  '저축':     { icon: '🏦', color: '#00B894' },
  '기타':     { icon: '📦', color: '#B2BEC3' },
};

function getCatConfig(cat: string) {
  return CAT_CONFIG[cat.split('>')[0]] ?? { icon: '•', color: '#B2BEC3' };
}

function shortAmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000)    return Math.round(n / 1_000) + 'K';
  return n.toLocaleString();
}

function buildWeeks(days: Date[]): (Date | null)[][] {
  const pad: (Date | null)[] = [...Array(getDay(days[0])).fill(null), ...days];
  while (pad.length % 7 !== 0) pad.push(null);
  const rows: (Date | null)[][] = [];
  for (let i = 0; i < pad.length; i += 7) rows.push(pad.slice(i, i + 7));
  return rows;
}

// ── 거래 행 컴포넌트 ──────────────────────────────────────────
function TxItem({ tx, onPress }: { tx: Transaction; onPress: () => void }) {
  const cfg    = getCatConfig(tx.category);
  const parent = tx.category.split('>')[0];
  const child  = tx.category.includes('>') ? tx.category.split('>')[1] : '';
  return (
    <TouchableOpacity style={s.txRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.txIcon, { backgroundColor: cfg.color + '22' }]}>
        <Text style={s.txIconTxt}>{cfg.icon}</Text>
      </View>
      <View style={s.txBody}>
        <Text style={s.txName} numberOfLines={1}>{tx.memo || parent}</Text>
        <Text style={s.txSub}>{child ? `${parent} > ${child}` : parent}</Text>
      </View>
      <Text style={[s.txAmt, { color: tx.type === 'expense' ? RED : BLUE }]}>
        {tx.type === 'expense' ? '-' : '+'}{tx.amount.toLocaleString()}원
      </Text>
    </TouchableOpacity>
  );
}

// ── 메인 화면 ─────────────────────────────────────────────────
export default function RecordsScreen() {
  const navigation  = useNavigation<Nav>();
  const { transactions } = useApp();

  const [month,        setMonth]        = useState(new Date());
  const [viewMode,     setViewMode]     = useState<ViewMode>('list');
  const [filter,       setFilter]       = useState<TxFilter>('all');
  const [groupBy,      setGroupBy]      = useState<GroupBy>('date');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const monthTxs = useMemo(() => getMonthTransactions(transactions, month), [transactions, month]);
  const income   = useMemo(() => sumByType(monthTxs, 'income'),  [monthTxs]);
  const expense  = useMemo(() => sumByType(monthTxs, 'expense'), [monthTxs]);

  const filtered = useMemo(
    () => filter === 'all' ? monthTxs : monthTxs.filter(t => t.type === filter),
    [monthTxs, filter],
  );

  type ListGroup = { key: string; label: string; txs: Transaction[] };
  const listGroups = useMemo((): ListGroup[] => {
    if (groupBy === 'date') {
      const byDate = groupByDate(filtered);
      return Object.entries(byDate)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([date, txs]) => ({
          key: date,
          label: format(parseISO(date), 'M.d (EEE)', { locale: ko }),
          txs: (txs as Transaction[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        }));
    }
    const map: Record<string, Transaction[]> = {};
    filtered.forEach(t => {
      const p = t.category.split('>')[0];
      (map[p] = map[p] ?? []).push(t);
    });
    return Object.entries(map)
      .sort((a, b) =>
        b[1].reduce((n, t) => n + t.amount, 0) - a[1].reduce((n, t) => n + t.amount, 0))
      .map(([cat, txs]) => ({ key: cat, label: cat, txs }));
  }, [filtered, groupBy]);

  const calDays  = useMemo(() => eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) }), [month]);
  const calWeeks = useMemo(() => buildWeeks(calDays), [calDays]);

  const { dailyInc, dailyExp } = useMemo(() => {
    const inc: Record<string, number> = {};
    const exp: Record<string, number> = {};
    monthTxs.forEach(t => {
      const d = t.date.slice(0, 10);
      if (t.type === 'income') inc[d] = (inc[d] || 0) + t.amount;
      else                      exp[d] = (exp[d] || 0) + t.amount;
    });
    return { dailyInc: inc, dailyExp: exp };
  }, [monthTxs]);

  const selTxs     = useMemo(() => monthTxs.filter(t => t.date.startsWith(selectedDate)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [monthTxs, selectedDate]);
  const selIncome  = useMemo(() => sumByType(selTxs, 'income'),  [selTxs]);
  const selExpense = useMemo(() => sumByType(selTxs, 'expense'), [selTxs]);

  const changeMonth = useCallback((delta: -1 | 1) => {
    setMonth(m => {
      const nm = delta === -1 ? subMonths(m, 1) : addMonths(m, 1);
      const today = new Date();
      const inNew = today.getMonth() === nm.getMonth() && today.getFullYear() === nm.getFullYear();
      setSelectedDate(format(inNew ? today : startOfMonth(nm), 'yyyy-MM-dd'));
      return nm;
    });
  }, []);

  const cycleFilter = () => setFilter(f => f === 'all' ? 'expense' : f === 'expense' ? 'income' : 'all');
  const filterLabel = filter === 'expense' ? '지출 ✓' : filter === 'income' ? '수입 ✓' : '수입·지출';
  const filterColor = filter === 'expense' ? RED : filter === 'income' ? BLUE : '#888';

  const CELL = (W - 32) / 7;

  return (
    <SafeAreaView style={s.safe}>
      {/* ─ 헤더 ─ */}
      <View style={s.header}>
        <Text style={s.headerTitle}>기록</Text>
        <View style={s.headerRight}>
          <TouchableOpacity style={s.iconBtn}><Text style={s.iconTxt}>🔍</Text></TouchableOpacity>
          <TouchableOpacity style={s.iconBtn}><Text style={s.iconTxt}>🔔</Text></TouchableOpacity>
          <View style={s.viewSwitch}>
            <TouchableOpacity
              style={[s.switchBtn, viewMode === 'list' && s.switchActive]}
              onPress={() => setViewMode('list')}
            >
              <Text style={[s.switchTxt, viewMode === 'list' && s.switchTxtActive]}>목록</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.switchBtn, viewMode === 'calendar' && s.switchActive]}
              onPress={() => setViewMode('calendar')}
            >
              <Text style={[s.switchTxt, viewMode === 'calendar' && s.switchTxtActive]}>달력</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ─ 월 선택 ─ */}
      <View style={s.monthRow}>
        {viewMode === 'calendar'
          ? <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}>
              <Text style={s.monthArrow}>‹</Text>
            </TouchableOpacity>
          : <Text style={s.monthIconTxt}>≡</Text>
        }
        <View style={s.monthCenter}>
          <Text style={s.monthLabel}>{format(month, 'yyyy년 M월')}</Text>
          <Text style={s.monthDown}> ∨</Text>
        </View>
        {viewMode === 'calendar'
          ? <TouchableOpacity onPress={() => changeMonth(1)} hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}>
              <Text style={s.monthArrow}>›</Text>
            </TouchableOpacity>
          : <View style={{ width: 28 }} />
        }
      </View>

      {viewMode === 'list' ? (
        /* ══════ 목록 뷰 ══════ */
        <>
          <View style={s.filterRow}>
            <View style={s.filterLeft}>
              <TouchableOpacity
                style={[s.pill, groupBy === 'date' && s.pillActive]}
                onPress={() => setGroupBy('date')}
              >
                <Text style={[s.pillTxt, groupBy === 'date' && s.pillTxtActive]}>전체</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.pill, groupBy === 'category' && s.pillActive]}
                onPress={() => setGroupBy('category')}
              >
                <Text style={[s.pillTxt, groupBy === 'category' && s.pillTxtActive]}>카테고리</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={cycleFilter}>
              <Text style={[s.typeFilterTxt, { color: filterColor }]}>{filterLabel}</Text>
            </TouchableOpacity>
          </View>

          <View style={s.summaryBar}>
            <View style={s.summaryItem}>
              <Text style={s.summaryLabel}>수입</Text>
              <Text style={[s.summaryAmt, { color: BLUE }]}>{income.toLocaleString()}</Text>
            </View>
            <View style={s.sumDiv} />
            <View style={s.summaryItem}>
              <Text style={s.summaryLabel}>지출</Text>
              <Text style={[s.summaryAmt, { color: RED }]}>{expense.toLocaleString()}</Text>
            </View>
            <View style={s.sumDiv} />
            <View style={s.summaryItem}>
              <Text style={s.summaryLabel}>합계</Text>
              <Text style={[s.summaryAmt, { color: income - expense >= 0 ? '#222' : RED }]}>
                {(income - expense).toLocaleString()}
              </Text>
            </View>
          </View>

          {listGroups.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>📭</Text>
              <Text style={s.emptyTxt}>이 달의 내역이 없어요</Text>
            </View>
          ) : (
            <FlatList
              data={listGroups}
              keyExtractor={g => g.key}
              contentContainerStyle={{ paddingBottom: 32 }}
              renderItem={({ item: g }) => {
                const gInc = g.txs.filter(t => t.type === 'income').reduce((n, t) => n + t.amount, 0);
                const gExp = g.txs.filter(t => t.type === 'expense').reduce((n, t) => n + t.amount, 0);
                return (
                  <View>
                    <View style={s.groupHeader}>
                      <Text style={s.groupLabel}>{g.label}</Text>
                      {groupBy === 'date' && (
                        <View style={s.groupAmts}>
                          {gInc > 0 && <Text style={[s.groupAmt, { color: BLUE }]}>+{gInc.toLocaleString()}</Text>}
                          {gExp > 0 && <Text style={[s.groupAmt, { color: RED }]}>-{gExp.toLocaleString()}</Text>}
                        </View>
                      )}
                    </View>
                    {g.txs.map(tx => (
                      <TxItem
                        key={tx.id} tx={tx}
                        onPress={() => navigation.navigate('AddTransaction', { transactionId: tx.id })}
                      />
                    ))}
                  </View>
                );
              }}
            />
          )}
        </>
      ) : (
        /* ══════ 달력 뷰 ══════ */
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          <View style={s.calendar}>
            <View style={s.calRow}>
              {DOW.map((d, i) => (
                <Text key={d} style={[s.calDow, { width: CELL }, i === 0 && { color: RED }, i === 6 && { color: BLUE }]}>
                  {d}
                </Text>
              ))}
            </View>
            {calWeeks.map((week, wi) => (
              <View key={wi} style={s.calRow}>
                {week.map((day, di) => {
                  if (!day) return <View key={di} style={{ width: CELL, height: 62 }} />;
                  const ds  = format(day, 'yyyy-MM-dd');
                  const inc = dailyInc[ds] || 0;
                  const exp = dailyExp[ds] || 0;
                  const sel = ds === selectedDate;
                  const tod = isToday(day);
                  return (
                    <TouchableOpacity key={di} style={[s.calCell, { width: CELL }]} onPress={() => setSelectedDate(ds)}>
                      <View style={[s.calNumWrap, sel && s.calNumSel, !sel && tod && s.calNumToday]}>
                        <Text style={[
                          s.calNum,
                          sel && s.calNumSelTxt,
                          !sel && tod && s.calNumTodayTxt,
                          !sel && di === 0 && { color: RED },
                          !sel && di === 6 && { color: BLUE },
                        ]}>
                          {format(day, 'd')}
                        </Text>
                      </View>
                      {inc > 0 && <Text style={s.calInc} numberOfLines={1}>+{shortAmt(inc)}</Text>}
                      {exp > 0 && <Text style={s.calExp} numberOfLines={1}>-{shortAmt(exp)}</Text>}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={s.selSection}>
            <Text style={s.selTitle}>
              {format(parseISO(selectedDate), 'M월 d일 (EEE)', { locale: ko })}
            </Text>
            {selTxs.length > 0 && (
              <View style={s.selSummary}>
                {selIncome  > 0 && <Text style={[s.selAmt, { color: BLUE }]}>수입 {selIncome.toLocaleString()}원</Text>}
                {selExpense > 0 && <Text style={[s.selAmt, { color: RED }]}>지출 -{selExpense.toLocaleString()}원</Text>}
                <Text style={[s.selAmt, { color: '#444' }]}>합계 {(selIncome - selExpense).toLocaleString()}원</Text>
              </View>
            )}
            {selTxs.length === 0
              ? <Text style={s.selEmpty}>이 날의 내역이 없어요</Text>
              : selTxs.map(tx => (
                  <TxItem
                    key={tx.id} tx={tx}
                    onPress={() => navigation.navigate('AddTransaction', { transactionId: tx.id })}
                  />
                ))
            }
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111', letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtn: { padding: 7 },
  iconTxt: { fontSize: 17 },
  viewSwitch: {
    flexDirection: 'row', backgroundColor: '#F2F2F2', borderRadius: 10, padding: 3, marginLeft: 6,
  },
  switchBtn:     { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  switchActive:  { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  switchTxt:     { fontSize: 12, fontWeight: '600', color: '#bbb' },
  switchTxtActive: { color: '#222' },

  monthRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F8F8F8',
  },
  monthArrow:   { fontSize: 24, color: '#C0C0C0', width: 28, textAlign: 'center' },
  monthIconTxt: { fontSize: 18, color: '#888', width: 28 },
  monthCenter:  { flexDirection: 'row', alignItems: 'center' },
  monthLabel:   { fontSize: 15, fontWeight: '700', color: '#222' },
  monthDown:    { fontSize: 12, color: '#888' },

  filterRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 10,
  },
  filterLeft:    { flexDirection: 'row', gap: 8 },
  pill:          { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F2F2F2' },
  pillActive:    { backgroundColor: PURPLE },
  pillTxt:       { fontSize: 13, fontWeight: '600', color: '#999' },
  pillTxtActive: { color: '#fff' },
  typeFilterTxt: { fontSize: 13, fontWeight: '600' },

  summaryBar: {
    flexDirection: 'row', backgroundColor: '#FAFAFA',
    marginHorizontal: 16, marginBottom: 4, borderRadius: 12, paddingVertical: 10,
  },
  summaryItem:  { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 10, color: '#aaa', fontWeight: '600', marginBottom: 3 },
  summaryAmt:   { fontSize: 13, fontWeight: '800' },
  sumDiv:       { width: 1, backgroundColor: '#eee', marginVertical: 4 },

  groupHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4,
  },
  groupLabel: { fontSize: 12, fontWeight: '700', color: '#888' },
  groupAmts:  { flexDirection: 'row', gap: 10 },
  groupAmt:   { fontSize: 12, fontWeight: '700' },

  txRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginVertical: 3,
    backgroundColor: '#fff', borderRadius: 14, padding: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  txIcon:    { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txIconTxt: { fontSize: 20 },
  txBody:    { flex: 1 },
  txName:    { fontSize: 14, fontWeight: '700', color: '#222' },
  txSub:     { fontSize: 12, color: '#aaa', marginTop: 2 },
  txAmt:     { fontSize: 15, fontWeight: '800' },

  empty:     { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyIcon: { fontSize: 46, marginBottom: 14 },
  emptyTxt:  { fontSize: 15, color: '#ccc', fontWeight: '600' },

  calendar:   { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 },
  calRow:     { flexDirection: 'row' },
  calDow:     { textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#bbb', paddingVertical: 8 },
  calCell:    { height: 62, alignItems: 'center', paddingTop: 4 },
  calNumWrap: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  calNumSel:     { backgroundColor: PURPLE },
  calNumToday:   { backgroundColor: '#F0EEFF' },
  calNum:        { fontSize: 13, fontWeight: '600', color: '#333' },
  calNumSelTxt:  { color: '#fff', fontWeight: '800' },
  calNumTodayTxt:{ color: PURPLE, fontWeight: '700' },
  calInc: { fontSize: 9, color: BLUE, fontWeight: '700' },
  calExp: { fontSize: 9, color: RED,  fontWeight: '700' },

  selSection: { paddingHorizontal: 0, paddingTop: 0 },
  selTitle: {
    fontSize: 15, fontWeight: '700', color: '#333',
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8,
    borderTopWidth: 1, borderTopColor: '#F0F0F0',
  },
  selSummary: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingBottom: 8, flexWrap: 'wrap' },
  selAmt:     { fontSize: 13, fontWeight: '600' },
  selEmpty:   { fontSize: 14, color: '#ccc', textAlign: 'center', paddingVertical: 28 },
});
