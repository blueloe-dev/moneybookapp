import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { format } from 'date-fns';
import { useApp } from '../context/AppContext';
import {
  TransactionType,
  PAYMENT_METHODS, RootStackParamList,
  parseCategoryString, buildCategoryString,
} from '../types';
import { formatCurrency } from '../utils/helpers';

const RED    = '#FF5252';
const PURPLE = '#6C63FF';

type Route = RouteProp<RootStackParamList, 'AddTransaction'>;

// ── 날짜 선택 (웹/네이티브 분기) ──────────────────────────

function DatePicker({ date, onChange }: { date: Date; onChange: (d: Date) => void }) {
  if (Platform.OS === 'web') {
    const toVal = (d: Date) => format(d, 'yyyy-MM-dd');
    return (
      <input
        type="date"
        value={toVal(date)}
        max={toVal(new Date())}
        onChange={(e) => {
          if (e.target.value) onChange(new Date(e.target.value + 'T00:00:00'));
        }}
        style={{
          fontSize: 16, padding: '10px 14px', borderRadius: 10,
          border: '1px solid #eee', backgroundColor: '#f8f8f8',
          color: '#333', width: '100%', boxSizing: 'border-box',
          outline: 'none', fontFamily: 'inherit',
        }}
      />
    );
  }

  const DateTimePicker = require('@react-native-community/datetimepicker').default;
  const [show, setShow] = useState(false);
  return (
    <>
      <TouchableOpacity style={styles.dateBtn} onPress={() => setShow(true)}>
        <Text style={styles.dateText}>{format(date, 'yyyy년 M월 d일')}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_: any, d?: Date) => {
            setShow(Platform.OS === 'ios');
            if (d) onChange(d);
          }}
          maximumDate={new Date()}
        />
      )}
    </>
  );
}

// ── 메인 화면 ──────────────────────────────────────────────

export default function AddTransactionScreen() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const {
    transactions, addTx, updateTx, deleteTx,
    expenseCats, incomeCats,
  } = useApp();

  const editId = route.params?.transactionId;
  const existing = editId ? transactions.find((t) => t.id === editId) : null;

  // 기존 카테고리 파싱
  const initCatParts = () => {
    if (existing?.category) return parseCategoryString(existing.category);
    return { parent: '식비', child: '' };
  };

  const initState = () => {
    const { parent, child } = initCatParts();
    return {
      type: (existing?.type ?? 'expense') as TransactionType,
      amount: existing ? String(existing.amount) : '',
      catParent: parent,
      catChild: child,
      memo: existing?.memo ?? '',
      date: existing ? new Date(existing.date) : new Date(),
      paymentMethod: existing?.paymentMethod ?? '체크카드',
    };
  };

  const [type, setType] = useState<TransactionType>(initState().type);
  const [amount, setAmount] = useState(initState().amount);
  const [catParent, setCatParent] = useState<string>(initState().catParent);
  const [catChild, setCatChild] = useState<string>(initState().catChild);
  const [memo, setMemo] = useState(initState().memo);
  const [date, setDate] = useState(initState().date);
  const [paymentMethod, setPaymentMethod] = useState(initState().paymentMethod);

  // 현재 탭의 카테고리 목록
  const allCats = type === 'expense' ? expenseCats : incomeCats;
  const selectedCatItem = allCats.find((c) => c.name === catParent);
  const hasChildren = (selectedCatItem?.children ?? []).length > 0;

  // type 변경 시 카테고리 초기화
  useEffect(() => {
    const defaults = type === 'expense' ? expenseCats : incomeCats;
    if (!defaults.find((c) => c.name === catParent)) {
      setCatParent(defaults[0]?.name ?? '');
    }
    setCatChild('');
  }, [type]);

  // 1뎁스 선택 시 2뎁스 초기화
  const handleSelectParent = (name: string) => {
    setCatParent(name);
    setCatChild('');
  };

  const buildData = (num: number) => ({
    type, amount: num,
    category: buildCategoryString(catParent, catChild),
    memo, paymentMethod,
    date: date.toISOString(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  });

  const validate = () => {
    const num = parseInt(amount.replace(/,/g, ''), 10);
    if (!num || num <= 0) { Alert.alert('오류', '금액을 입력해주세요'); return null; }
    return num;
  };

  const handleSave = async () => {
    const num = validate(); if (!num) return;
    try {
      if (editId) await updateTx(editId, buildData(num));
      else await addTx(buildData(num));
      navigation.goBack();
    } catch (e: any) { Alert.alert('저장 실패', e.message); }
  };

  const handleContinue = async () => {
    const num = validate(); if (!num) return;
    try {
      if (editId) await updateTx(editId, buildData(num));
      else await addTx(buildData(num));
      setAmount('');
      setMemo('');
      setType('expense');
      setCatParent(expenseCats[0]?.name ?? '식비');
      setCatChild('');
      setPaymentMethod('체크카드');
      (navigation as any).setParams({ transactionId: undefined });
    } catch (e: any) { Alert.alert('저장 실패', e.message); }
  };

  const handleDelete = async () => {
    const targetId = route.params?.transactionId;
    if (!targetId) return;
    const confirmed =
      Platform.OS === 'web'
        ? window.confirm('이 내역을 삭제할까요?')
        : await new Promise<boolean>((resolve) =>
            Alert.alert('삭제', '이 내역을 삭제할까요?', [
              { text: '취소', style: 'cancel', onPress: () => resolve(false) },
              { text: '삭제', style: 'destructive', onPress: () => resolve(true) },
            ]),
          );
    if (!confirmed) return;
    try {
      await deleteTx(targetId);
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('삭제 실패', e?.message ?? '알 수 없는 오류');
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      {/* 수입 / 지출 탭 */}
      <View style={styles.typeRow}>
        {(['expense', 'income'] as TransactionType[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.typeBtn, type === t && styles.typeBtnActive]}
            onPress={() => setType(t)}
          >
            <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
              {t === 'expense' ? '지출' : '수입'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 1. 날짜 */}
      <View style={styles.section}>
        <Text style={styles.label}>날짜</Text>
        <DatePicker date={date} onChange={setDate} />
      </View>

      {/* 2. 금액 */}
      <View style={styles.section}>
        <Text style={styles.label}>금액</Text>
        <TextInput
          style={styles.amountInput}
          value={amount}
          onChangeText={(v) => setAmount(v.replace(/[^0-9]/g, ''))}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor="#ccc"
        />
        {amount ? (
          <Text style={styles.amountPreview}>{formatCurrency(parseInt(amount, 10))}</Text>
        ) : null}
      </View>

      {/* 3. 카테고리 */}
      <View style={styles.section}>
        <Text style={styles.label}>카테고리</Text>

        {/* 1뎁스 칩 */}
        <View style={styles.chipGrid}>
          {allCats.map((cat) => {
            const active = catParent === cat.name;
            return (
              <TouchableOpacity
                key={cat.name}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => handleSelectParent(cat.name)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat.name}
                  {cat.children.length > 0 ? ' >' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2뎁스 칩 (선택된 1뎁스에 자식이 있을 때만) */}
        {hasChildren && (
          <View style={styles.subSection}>
            <Text style={styles.subLabel}>세부 카테고리</Text>
            <View style={styles.chipGrid}>
              {/* "없음" 선택지 */}
              <TouchableOpacity
                style={[styles.chip, styles.chipSub, catChild === '' && styles.chipSubActive]}
                onPress={() => setCatChild('')}
              >
                <Text style={[styles.chipText, catChild === '' && styles.chipSubTextActive]}>
                  없음
                </Text>
              </TouchableOpacity>
              {selectedCatItem!.children.map((child) => {
                const active = catChild === child;
                return (
                  <TouchableOpacity
                    key={child}
                    style={[styles.chip, styles.chipSub, active && styles.chipSubActive]}
                    onPress={() => setCatChild(child)}
                  >
                    <Text style={[styles.chipText, active && styles.chipSubTextActive]}>
                      {child}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* 선택된 카테고리 미리보기 */}
        <Text style={styles.catPreview}>
          선택: {buildCategoryString(catParent, catChild).replace('>', ' > ')}
        </Text>
      </View>

      {/* 4. 결제수단 */}
      <View style={styles.section}>
        <Text style={styles.label}>결제수단</Text>
        <View style={styles.chipGrid}>
          {PAYMENT_METHODS.map((pm) => (
            <TouchableOpacity
              key={pm}
              style={[styles.chip, paymentMethod === pm && styles.chipActive]}
              onPress={() => setPaymentMethod(pm)}
            >
              <Text style={[styles.chipText, paymentMethod === pm && styles.chipTextActive]}>{pm}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 5. 메모 */}
      <View style={styles.section}>
        <Text style={styles.label}>메모 (선택)</Text>
        <TextInput
          style={styles.memoInput}
          value={memo}
          onChangeText={setMemo}
          placeholder="메모를 입력하세요"
          placeholderTextColor="#ccc"
          multiline
        />
      </View>

      {/* 하단 버튼 */}
      <View style={styles.btnRow}>
        {editId && (
          <TouchableOpacity style={[styles.btn, styles.btnDelete]} onPress={handleDelete}>
            <Text style={styles.btnDeleteText}>삭제</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.btn, styles.btnSave]} onPress={handleSave}>
          <Text style={styles.btnSaveText}>저장</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnContinue]} onPress={handleContinue}>
          <Text style={styles.btnContinueText}>계속</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },

  typeRow: {
    flexDirection: 'row', margin: 16, backgroundColor: '#eee', borderRadius: 12, padding: 4,
  },
  typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  typeBtnActive: { backgroundColor: '#6C63FF' },
  typeBtnText: { fontSize: 16, color: '#666', fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  section: { backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12, borderRadius: 12, padding: 16 },
  label: { fontSize: 13, color: '#999', marginBottom: 10, fontWeight: '600', letterSpacing: 0.3 },
  amountInput: {
    fontSize: 32, fontWeight: 'bold', color: '#333',
    borderBottomWidth: 2, borderBottomColor: '#6C63FF', paddingVertical: 4,
  },
  amountPreview: { fontSize: 14, color: '#aaa', marginTop: 6 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#eee',
  },
  chipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  chipText: { fontSize: 14, color: '#555' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  subSection: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  subLabel: { fontSize: 12, color: '#aaa', fontWeight: '600', marginBottom: 8 },
  chipSub: { backgroundColor: '#f8f0ff', borderColor: '#e0ccff' },
  chipSubActive: { backgroundColor: '#AB47BC', borderColor: '#AB47BC' },
  chipSubTextActive: { color: '#fff', fontWeight: '600' },
  catPreview: { fontSize: 12, color: '#aaa', marginTop: 10, fontStyle: 'italic' },
  dateBtn: {
    paddingVertical: 12, paddingHorizontal: 16,
    backgroundColor: '#f8f8f8', borderRadius: 10, borderWidth: 1, borderColor: '#eee',
  },
  dateText: { fontSize: 16, color: '#333' },
  memoInput: {
    fontSize: 15, color: '#333', minHeight: 60,
    borderWidth: 1, borderColor: '#eee', borderRadius: 10,
    padding: 10, textAlignVertical: 'top',
  },
  btnRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 8, gap: 10 },
  btn: { flex: 1, paddingVertical: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnDelete: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#FF5252' },
  btnDeleteText: { color: '#FF5252', fontSize: 15, fontWeight: '700' },
  btnSave: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#6C63FF' },
  btnSaveText: { color: '#6C63FF', fontSize: 15, fontWeight: '700' },
  btnContinue: {
    backgroundColor: '#6C63FF',
    shadowColor: '#6C63FF', shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  btnContinueText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
