import React, { useState, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions,
  TouchableOpacity, SafeAreaView, Modal, TouchableWithoutFeedback,
} from 'react-native';
import Svg, { Path, Line as SvgLine, Text as SvgText, Circle as SvgCircle } from 'react-native-svg';
import {
  subMonths, addMonths, subWeeks, addWeeks, subYears, addYears,
  startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear,
  format,
} from 'date-fns';
import { ko } from 'date-fns/locale';
import { useApp } from '../context/AppContext';
import { Transaction } from '../types';
import { sumByType, groupByCategory } from '../utils/helpers';

const RED  = '#FF5252';
const BLUE = '#2196F3';
const { width: SW } = Dimensions.get('window');

// ── 기간 타입 ─────────────────────────────────────────────

type Period = 'weekly' | 'monthly' | 'yearly';
const PERIOD_OPTIONS: { key: Period; label: string }[] = [
  { key: 'weekly',  label: '주별' },
  { key: 'monthly', label: '월별' },
  { key: 'yearly',  label: '년별' },
];

// ── 기간별 트랜잭션 필터 ──────────────────────────────────

function getPeriodRange(date: Date, period: Period) {
  if (period === 'weekly') {
    return { start: startOfWeek(date, { weekStartsOn: 1 }), end: endOfWeek(date, { weekStartsOn: 1 }) };
  }
  if (period === 'monthly') {
    return { start: startOfMonth(date), end: endOfMonth(date) };
  }
  return { start: startOfYear(date), end: endOfYear(date) };
}

function filterByPeriod(txs: Transaction[], date: Date, period: Period) {
  const { start, end } = getPeriodRange(date, period);
  return txs.filter((t) => {
    const d = new Date(t.date);
    return d >= start && d <= end;
  });
}

// ── 기간 라벨 ─────────────────────────────────────────────

function periodLabel(date: Date, period: Period) {
  if (period === 'weekly') {
    const start = startOfWeek(date, { weekStartsOn: 1 });
    const end   = endOfWeek(date,   { weekStartsOn: 1 });
    return `${format(start, 'yyyy-MM-dd')} ~ ${format(end, 'yyyy-MM-dd')}`;
  }
  if (period === 'monthly') return format(date, 'yyyy년 M월', { locale: ko });
  return format(date, 'yyyy년', { locale: ko });
}

// ── 기간 이동 ─────────────────────────────────────────────

function prevDate(date: Date, period: Period) {
  if (period === 'weekly')  return subWeeks(date, 1);
  if (period === 'monthly') return subMonths(date, 1);
  return subYears(date, 1);
}

function nextDate(date: Date, period: Period) {
  if (period === 'weekly')  return addWeeks(date, 1);
  if (period === 'monthly') return addMonths(date, 1);
  return addYears(date, 1);
}

// ── 항목별 색상 팔레트 (인덱스 기반, 항상 다른 색) ──────────

const PALETTE = [
  '#FF5252', '#FF9800', '#FFC107', '#8BC34A', '#26A69A',
  '#42A5F5', '#AB47BC', '#EC407A', '#FF7043', '#66BB6A',
  '#29B6F6', '#7E57C2', '#FFCA28', '#26C6DA', '#D4E157',
];

function itemColor(idx: number) {
  return PALETTE[idx % PALETTE.length];
}

// ── SVG 파이 차트 ─────────────────────────────────────────

const PIE_H = 290;
const CX = SW / 2;
const CY = PIE_H / 2;
const R  = 90;
const LR = 126;
const f  = (n: number) => n.toFixed(2);

function polar(r: number, angle: number) {
  return { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
}

function arcPath(a0: number, a1: number) {
  const so = polar(R, a0), eo = polar(R, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${f(CX)} ${f(CY)} L ${f(so.x)} ${f(so.y)} A ${R} ${R} 0 ${large} 1 ${f(eo.x)} ${f(eo.y)} Z`;
}

interface Slice { name: string; value: number; color: string; pct: number; path: string; midAngle: number }

function buildSlices(entries: { name: string; value: number; color: string; pct: number }[]): Slice[] {
  if (!entries.length) return [];
  const total = entries.reduce((s, e) => s + e.value, 0);
  let angle = -Math.PI / 2;
  return entries.map((d) => {
    const sweep = (d.value / total) * 2 * Math.PI;
    const mid = angle + sweep / 2;
    const path = arcPath(angle, angle + sweep);
    angle += sweep;
    return { ...d, path, midAngle: mid };
  });
}

function PieChart({ slices }: { slices: Slice[] }) {
  if (!slices.length) return null;

  // 항목이 1개면 꽉 찬 원으로 표시
  if (slices.length === 1) {
    const s = slices[0];
    const lx = CX + R + 10;
    return (
      <Svg width={SW} height={PIE_H}>
        <SvgCircle cx={CX} cy={CY} r={R} fill={s.color} />
        <SvgLine x1={CX + R} y1={CY} x2={lx - 4} y2={CY} stroke={s.color} strokeWidth="1.5" />
        <SvgText x={lx} y={CY - 5} fontSize="10" fill="#333" textAnchor="start" fontWeight="700">{s.name}</SvgText>
        <SvgText x={lx} y={CY + 8} fontSize="10" fill="#888" textAnchor="start">100%</SvgText>
      </Svg>
    );
  }

  return (
    <Svg width={SW} height={PIE_H}>
      {slices.map((s, i) => <Path key={i} d={s.path} fill={s.color} />)}
      {slices.map((s, i) => {
        if (s.pct < 4) return null;
        const ls = polar(R + 6, s.midAngle);
        const le = polar(LR - 14, s.midAngle);
        const lp = polar(LR, s.midAngle);
        const right = Math.cos(s.midAngle) >= 0;
        const anchor = right ? 'start' : 'end';
        const dx = right ? 3 : -3;
        return (
          <React.Fragment key={`lbl-${i}`}>
            <SvgLine x1={ls.x} y1={ls.y} x2={le.x} y2={le.y} stroke={s.color} strokeWidth="1.5" />
            <SvgText x={lp.x + dx} y={lp.y - 5} fontSize="10" fill="#333" textAnchor={anchor} fontWeight="700">
              {s.name}
            </SvgText>
            <SvgText x={lp.x + dx} y={lp.y + 8} fontSize="10" fill="#888" textAnchor={anchor}>
              {s.pct.toFixed(1)}%
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

// ── 메인 화면 ─────────────────────────────────────────────

export default function StatsScreen() {
  const { transactions } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView]     = useState<'expense' | 'income'>('expense');
  const [period, setPeriod] = useState<Period>('monthly');
  const [showPicker, setShowPicker]           = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear]           = useState(currentDate.getFullYear());

  const openMonthPicker = () => {
    setPickerYear(currentDate.getFullYear());
    setShowMonthPicker(true);
  };
  const selectMonth = (month: number) => {
    const d = new Date(pickerYear, month - 1, 1);
    setCurrentDate(d);
    setShowMonthPicker(false);
  };
  const goThisMonth = () => {
    const now = new Date();
    setCurrentDate(now);
    setShowMonthPicker(false);
  };

  const periodTxs = useMemo(
    () => filterByPeriod(transactions, currentDate, period),
    [transactions, currentDate, period],
  );

  const expenseTotal = useMemo(() => sumByType(periodTxs, 'expense'), [periodTxs]);
  const incomeTotal  = useMemo(() => sumByType(periodTxs, 'income'),  [periodTxs]);
  const total = view === 'expense' ? expenseTotal : incomeTotal;

  const filtered   = useMemo(() => periodTxs.filter((t) => t.type === view), [periodTxs, view]);
  const byCategory = useMemo(() => groupByCategory(filtered), [filtered]);
  const sortedCats = useMemo(() => Object.entries(byCategory).sort((a, b) => b[1] - a[1]), [byCategory]);

  // 인덱스 기반 색상 — 같은 퍼센트여도 항상 다른 색
  const catsWithColor = useMemo(
    () => sortedCats.map(([name, value], idx) => ({
      name, value,
      color: itemColor(idx),
      pct: total > 0 ? (value / total) * 100 : 0,
    })),
    [sortedCats, total],
  );

  const slices = useMemo(() => buildSlices(catsWithColor), [catsWithColor]);

  const accent = view === 'expense' ? RED : BLUE;
  const label  = periodLabel(currentDate, period);

  return (
    <SafeAreaView style={s.safe}>

      {/* ① 최상단 탭 바 */}
      <View style={s.topBar}>
        <View style={s.topTabs}>
          {['통계', '예산', '내용'].map((tab) => {
            const active = tab === '통계';
            return (
              <TouchableOpacity key={tab} style={s.topTab}>
                <Text style={[s.topTabTxt, active && { color: '#222', fontWeight: '700' }]}>{tab}</Text>
                {active && <View style={[s.topUnderline, { backgroundColor: accent }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 기간 선택 버튼 */}
        <TouchableOpacity style={s.periodBtn} onPress={() => setShowPicker(true)}>
          <Text style={s.periodTxt}>
            {PERIOD_OPTIONS.find((o) => o.key === period)?.label} ∨
          </Text>
        </TouchableOpacity>
      </View>

      {/* ② 기간 이동 */}
      <View style={s.monthRow}>
        <TouchableOpacity onPress={() => setCurrentDate((d) => prevDate(d, period))}>
          <Text style={s.arrow}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={period === 'monthly' ? openMonthPicker : undefined} activeOpacity={period === 'monthly' ? 0.6 : 1}>
          <Text style={[s.monthTxt, period === 'weekly' && s.monthTxtSmall]}>{label}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setCurrentDate((d) => nextDate(d, period))}>
          <Text style={s.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ③ 수입 / 지출 탭 */}
      <View style={s.viewTabRow}>
        {(['income', 'expense'] as const).map((t) => {
          const active = view === t;
          const color  = t === 'expense' ? RED : BLUE;
          const amt    = t === 'expense' ? expenseTotal : incomeTotal;
          return (
            <TouchableOpacity key={t} style={s.viewTab} onPress={() => setView(t)}>
              <Text style={[s.viewTabTxt, active && { color, fontWeight: '700' }]}>
                {t === 'income' ? '수입' : '지출'}
                {active && amt > 0 ? `  ${amt.toLocaleString()}원` : ''}
              </Text>
              {active && <View style={[s.viewUnderline, { backgroundColor: color }]} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        {slices.length > 0 ? (
          <>
            <PieChart slices={slices} />
            <View>
              {catsWithColor.map(({ name, value: amt, color, pct }, idx) => (
                <View key={name} style={[s.catRow, idx > 0 && s.catBorder]}>
                  <View style={[s.badge, { backgroundColor: color }]}>
                    <Text style={s.badgeTxt}>{Math.round(pct)}%</Text>
                  </View>
                  <Text style={s.catName}>{name}</Text>
                  <Text style={s.catAmt}>{amt.toLocaleString()}원</Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={s.empty}>
            <Text style={s.emptyTxt}>
              {view === 'expense' ? '지출' : '수입'} 내역이 없어요
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ④ 기간 선택 드롭다운 모달 */}
      <Modal transparent visible={showPicker} animationType="fade" onRequestClose={() => setShowPicker(false)}>
        <TouchableWithoutFeedback onPress={() => setShowPicker(false)}>
          <View style={s.backdrop}>
            <TouchableWithoutFeedback>
              <View style={s.dropdown}>
                {PERIOD_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[s.dropItem, opt.key === period && s.dropItemActive]}
                    onPress={() => { setPeriod(opt.key); setShowPicker(false); }}
                  >
                    <Text style={[s.dropItemTxt, opt.key === period && { color: RED, fontWeight: '700' }]}>
                      {opt.label}
                    </Text>
                    {opt.key === period && <Text style={{ color: RED }}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ⑤ 월 선택 달력 모달 */}
      <Modal transparent visible={showMonthPicker} animationType="fade" onRequestClose={() => setShowMonthPicker(false)}>
        <TouchableWithoutFeedback onPress={() => setShowMonthPicker(false)}>
          <View style={s.mpBackdrop}>
            <TouchableWithoutFeedback>
              <View style={s.mpCard}>
                {/* 헤더 */}
                <View style={s.mpHeader}>
                  <Text style={s.mpHeaderTxt}>날짜</Text>
                  <TouchableOpacity onPress={goThisMonth} style={s.mpThisMonthBtn}>
                    <Text style={s.mpThisMonthTxt}>이번 달</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setShowMonthPicker(false)} style={s.mpCloseBtn}>
                    <Text style={s.mpCloseTxt}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* 연도 이동 */}
                <View style={s.mpYearRow}>
                  <TouchableOpacity onPress={() => setPickerYear((y) => y - 1)} style={s.mpYearArrow}>
                    <Text style={s.mpArrowTxt}>‹</Text>
                  </TouchableOpacity>
                  <Text style={s.mpYearTxt}>{pickerYear}년</Text>
                  <TouchableOpacity onPress={() => setPickerYear((y) => y + 1)} style={s.mpYearArrow}>
                    <Text style={s.mpArrowTxt}>›</Text>
                  </TouchableOpacity>
                </View>

                {/* 월 그리드 4×3 */}
                <View style={s.mpGrid}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                    const isSelected =
                      pickerYear === currentDate.getFullYear() &&
                      m === currentDate.getMonth() + 1;
                    return (
                      <TouchableOpacity
                        key={m}
                        style={s.mpMonthCell}
                        onPress={() => selectMonth(m)}
                      >
                        <Text style={[s.mpMonthTxt, isSelected && s.mpMonthSelected]}>
                          {m}월
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },

  topBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 20, paddingTop: 10,
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  topTabs: { flexDirection: 'row', flex: 1 },
  topTab: { marginRight: 22, paddingBottom: 10, alignItems: 'center', position: 'relative' },
  topTabTxt: { fontSize: 16, color: '#bbb', fontWeight: '500' },
  topUnderline: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, borderRadius: 1 },
  periodBtn: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 5, marginBottom: 8,
  },
  periodTxt: { fontSize: 13, color: '#555' },

  monthRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14,
  },
  arrow: { fontSize: 26, color: '#333', paddingHorizontal: 24 },
  monthTxt: { fontSize: 17, fontWeight: 'bold', color: '#222', textAlign: 'center', minWidth: 160 },
  monthTxtSmall: { fontSize: 13 },

  viewTabRow: {
    flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  viewTab: { flex: 1, alignItems: 'center', paddingVertical: 12, position: 'relative' },
  viewTabTxt: { fontSize: 15, color: '#bbb' },
  viewUnderline: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2 },

  catRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 14,
  },
  catBorder: { borderTopWidth: 1, borderTopColor: '#f5f5f5' },
  badge: { width: 50, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  badgeTxt: { fontSize: 13, color: '#fff', fontWeight: '700' },
  catName: { flex: 1, fontSize: 15, color: '#333' },
  catAmt: { fontSize: 15, fontWeight: '600', color: '#333' },

  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTxt: { color: '#bbb', fontSize: 15 },

  // 드롭다운
  backdrop: { flex: 1, justifyContent: 'flex-start', alignItems: 'flex-end', paddingTop: 56, paddingRight: 20 },
  dropdown: {
    backgroundColor: '#fff', borderRadius: 12, minWidth: 120,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
    overflow: 'hidden',
  },
  dropItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
  dropItemActive: { backgroundColor: '#fff5f5' },
  dropItemTxt: { fontSize: 15, color: '#333' },

  // 월 선택 달력
  mpBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center', alignItems: 'center',
  },
  mpCard: {
    width: SW - 48, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, elevation: 12,
  },
  mpHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#3D4466', paddingHorizontal: 20, paddingVertical: 16,
  },
  mpHeaderTxt: { flex: 1, fontSize: 17, fontWeight: '700', color: '#fff' },
  mpThisMonthBtn: {
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', borderRadius: 14,
    paddingHorizontal: 12, paddingVertical: 4, marginRight: 12,
  },
  mpThisMonthTxt: { fontSize: 13, color: '#fff' },
  mpCloseBtn: { padding: 4 },
  mpCloseTxt: { fontSize: 18, color: '#fff' },

  mpYearRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  mpYearArrow: { paddingHorizontal: 28 },
  mpArrowTxt: { fontSize: 22, color: '#555' },
  mpYearTxt: { fontSize: 17, fontWeight: '700', color: '#222', minWidth: 80, textAlign: 'center' },

  mpGrid: {
    flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 12, paddingHorizontal: 8,
  },
  mpMonthCell: {
    width: '25%', alignItems: 'center', paddingVertical: 16,
  },
  mpMonthTxt: { fontSize: 16, color: '#333' },
  mpMonthSelected: { color: RED, fontWeight: '700' },
});
