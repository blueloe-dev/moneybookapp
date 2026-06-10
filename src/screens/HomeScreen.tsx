import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { subMonths, addMonths, format } from 'date-fns';
import Svg, { Circle } from 'react-native-svg';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types';
import {
  formatCurrency, getMonthTransactions, sumByType, formatCategoryLabel,
} from '../utils/helpers';

const RED    = '#FF5252';
const BLUE   = '#2196F3';
type Nav = NativeStackNavigationProp<RootStackParamList>;

const PALETTE = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98FB98', '#87CEEB', '#DEB887', '#F4A460',
];

const CAT_ICONS: Record<string, string> = {
  '식비': '🍜', '교통': '🚌', '쇼핑': '🛒',
  '의료': '💊', '문화/여가': '🎬', '통신': '📱',
  '주거': '🏠', '교육': '📚', '정기결제': '🔄',
  '급여': '💰', '부수입': '💵', '저축': '🏦',
  '기타': '📦',
};

// ── 도넛 링 차트 ──────────────────────────────────────────
function DonutChart({ pct, color }: { pct: number; color: string }) {
  const size = 100;
  const R = 36;
  const circ = 2 * Math.PI * R;
  const filled = (Math.min(Math.max(pct, 0), 100) / 100) * circ;
  const cx = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={cx} cy={cx} r={R} fill="none" stroke="#F2F2F2" strokeWidth={9} />
      <Circle
        cx={cx} cy={cx} r={R}
        fill="none"
        stroke={color}
        strokeWidth={9}
        strokeDasharray={`${filled},${circ - filled}`}
        strokeLinecap="round"
        transform={`rotate(-90, ${cx}, ${cx})`}
      />
    </Svg>
  );
}

// ── 메인 대시보드 ─────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { transactions } = useApp();
  const [month, setMonth] = useState(new Date());
  const [view, setView] = useState<'expense' | 'income'>('expense');

  const monthTxs = useMemo(
    () => getMonthTransactions(transactions, month),
    [transactions, month],
  );
  const expenseTotal = useMemo(() => sumByType(monthTxs, 'expense'), [monthTxs]);
  const incomeTotal  = useMemo(() => sumByType(monthTxs, 'income'),  [monthTxs]);
  const viewTotal    = view === 'expense' ? expenseTotal : incomeTotal;

  const ringPct   = incomeTotal > 0 ? Math.round((expenseTotal / incomeTotal) * 100) : 0;
  const ringColor = view === 'expense' ? RED : BLUE;
  const displayPct = view === 'expense' ? ringPct : (incomeTotal > 0 ? 100 : 0);

  // 카테고리별 합계
  const catList = useMemo(() => {
    const map: Record<string, number> = {};
    monthTxs.filter(t => t.type === view).forEach(t => {
      const p = t.category.split('>')[0];
      map[p] = (map[p] || 0) + t.amount;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({
        name, amount,
        pct: viewTotal > 0 ? Math.round((amount / viewTotal) * 100) : 0,
      }));
  }, [monthTxs, view, viewTotal]);

  // 최근 거래 5건
  const recentTxs = useMemo(
    () => [...transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5),
    [transactions],
  );

  return (
    <SafeAreaView style={s.safe}>
      {/* 헤더 */}
      <View style={s.header}>
        <Text style={s.headerTitle}>가계부</Text>
        <View style={s.headerIcons}>
          <TouchableOpacity style={s.iconBtn}><Text style={s.iconTxt}>🔍</Text></TouchableOpacity>
          <TouchableOpacity style={s.iconBtn}><Text style={s.iconTxt}>🔔</Text></TouchableOpacity>
        </View>
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* 월 선택 */}
        <View style={s.monthRow}>
          <TouchableOpacity onPress={() => setMonth(m => subMonths(m, 1))} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={s.monthArrow}>&#x2039;</Text>
          </TouchableOpacity>
          <Text style={s.monthLabel}>{format(month, 'yyyy년 M월')}</Text>
          <TouchableOpacity onPress={() => setMonth(m => addMonths(m, 1))} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={s.monthArrow}>&#x203A;</Text>
          </TouchableOpacity>
        </View>

        {/* 수입 / 지출 탭 */}
        <View style={s.viewTabRow}>
          {(['expense', 'income'] as const).map((v) => {
            const active = view === v;
            const tc = v === 'expense' ? RED : BLUE;
            return (
              <TouchableOpacity key={v} style={s.viewTab} onPress={() => setView(v)}>
                <Text style={[s.viewTabTxt, active && { color: tc, fontWeight: '700' }]}>
                  {v === 'expense' ? '지출' : '수입'}
                </Text>
                {active && <View style={[s.viewTabLine, { backgroundColor: tc }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 요약 카드 */}
        <View style={s.summaryCard}>
          <View style={s.summaryLeft}>
            <Text style={s.summarySubLabel}>
              {format(month, 'M월')} {view === 'expense' ? '지출' : '수입'}
            </Text>
            <Text style={[s.summaryTotal, { color: ringColor }]}>
              {viewTotal.toLocaleString()}원
            </Text>
            <Text style={s.summaryRef}>
              {view === 'expense'
                ? `수입 ${incomeTotal.toLocaleString()}원`
                : `지출 ${expenseTotal.toLocaleString()}원`}
            </Text>
          </View>
          <View style={s.ringWrap}>
            <DonutChart pct={displayPct} color={ringColor} />
            <Text style={[s.ringPct, { color: ringColor }]}>{displayPct}%</Text>
          </View>
        </View>

        {/* 카테고리 */}
        {catList.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>카테고리</Text>
            {catList.map((cat, idx) => (
              <View key={cat.name} style={s.catRow}>
                <View style={[s.catIcon, { backgroundColor: PALETTE[idx % PALETTE.length] + '33' }]}>
                  <Text style={s.catIconTxt}>{CAT_ICONS[cat.name] ?? '•'}</Text>
                </View>
                <Text style={s.catName} numberOfLines={1}>{cat.name}</Text>
                <View style={s.catRight}>
                  <Text style={s.catAmt}>{cat.amount.toLocaleString()}원</Text>
                  <View style={s.barBg}>
                    <View
                      style={[
                        s.barFill,
                        { width: `${cat.pct}%` as any, backgroundColor: PALETTE[idx % PALETTE.length] },
                      ]}
                    />
                  </View>
                  <Text style={s.catPct}>{cat.pct}%</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 최근 거래 */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Text style={s.cardTitle}>최근 거래</Text>
            <TouchableOpacity onPress={() => (navigation as any).navigate('Records')}>
              <Text style={s.seeAll}>모두 보기 &#x203A;</Text>
            </TouchableOpacity>
          </View>
          {recentTxs.length === 0 ? (
            <Text style={s.emptyTxt}>아직 기록이 없어요</Text>
          ) : (
            recentTxs.map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={s.txRow}
                onPress={() => navigation.navigate('AddTransaction', { transactionId: tx.id })}
              >
                <View style={s.txLeft}>
                  <Text style={s.txCat}>{formatCategoryLabel(tx.category)}</Text>
                  {(tx.memo || tx.paymentMethod) ? (
                    <Text style={s.txSub}>{tx.memo || tx.paymentMethod}</Text>
                  ) : null}
                </View>
                <Text style={[s.txAmt, { color: tx.type === 'expense' ? RED : BLUE }]}>
                  {tx.type === 'expense' ? '-' : '+'}{tx.amount.toLocaleString()}원
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111', letterSpacing: -0.5 },
  headerIcons: { flexDirection: 'row', gap: 2 },
  iconBtn: { padding: 8 },
  iconTxt: { fontSize: 18 },

  monthRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, gap: 20,
  },
  monthArrow: { fontSize: 26, color: '#C0C0C0', fontWeight: '300' },
  monthLabel: { fontSize: 16, fontWeight: '700', color: '#222', minWidth: 110, textAlign: 'center' },

  viewTabRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 28,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  viewTab: { paddingBottom: 10, alignItems: 'center' },
  viewTabTxt: { fontSize: 15, fontWeight: '600', color: '#C0C0C0' },
  viewTabLine: { height: 2, width: '100%', borderRadius: 1, marginTop: 3 },

  summaryCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: 16, marginVertical: 14, padding: 20,
    backgroundColor: '#fff', borderRadius: 18,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  summaryLeft: { flex: 1, paddingRight: 8 },
  summarySubLabel: { fontSize: 12, color: '#aaa', marginBottom: 6 },
  summaryTotal: { fontSize: 27, fontWeight: '800', letterSpacing: -0.5, marginBottom: 8 },
  summaryRef: { fontSize: 13, color: '#bbb' },
  ringWrap: { alignItems: 'center', justifyContent: 'center', width: 100, height: 100 },
  ringPct: { position: 'absolute', fontSize: 15, fontWeight: '800' },

  card: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: '#fff', borderRadius: 18, padding: 18,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#222', marginBottom: 14 },
  seeAll: { fontSize: 13, color: '#bbb' },

  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  catIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  catIconTxt: { fontSize: 17 },
  catName: { fontSize: 14, fontWeight: '600', color: '#333', flex: 1 },
  catRight: { alignItems: 'flex-end' },
  catAmt: { fontSize: 13, fontWeight: '700', color: '#222', marginBottom: 4 },
  barBg: { width: 72, height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, marginBottom: 3, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  catPct: { fontSize: 11, color: '#bbb' },

  txRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F7F7F7',
  },
  txLeft: { flex: 1, paddingRight: 8 },
  txCat: { fontSize: 14, fontWeight: '600', color: '#333' },
  txSub: { fontSize: 12, color: '#aaa', marginTop: 2 },
  txAmt: { fontSize: 15, fontWeight: '800' },

  emptyTxt: { fontSize: 13, color: '#ddd', textAlign: 'center', paddingVertical: 20 },
});
