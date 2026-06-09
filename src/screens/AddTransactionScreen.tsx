import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { format } from 'date-fns';
import { useApp } from '../context/AppContext';
import {
  TransactionType, Category,
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, RootStackParamList,
} from '../types';
import { formatCurrency } from '../utils/helpers';

const PURPLE = '#6C63FF';
type Route = RouteProp<RootStackParamList, 'AddTransaction'>;

// 웹/네이티브 날짜 선택 컴포넌트
function DatePicker({ date, onChange }: { date: Date; onChange: (d: Date) => void }) {
  if (Platform.OS === 'web') {
    // 웹: HTML input[type=date] 사용
    const toInputValue = (d: Date) => format(d, 'yyyy-MM-dd');
    return (
      <input
        type="date"
        value={toInputValue(date)}
        max={toInputValue(new Date())}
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

  // 네이티브: 동적 import (웹 번들에 포함 안 됨)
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

export default function AddTransactionScreen() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { transactions, addTx, updateTx } = useApp();

  const editId = route.params?.transactionId;
  const existing = editId ? transactions.find((t) => t.id === editId) : null;

  const [type, setType] = useState<TransactionType>(existing?.type ?? 'expense');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [category, setCategory] = useState<Category>(existing?.category ?? '식비');
  const [memo, setMemo] = useState(existing?.memo ?? '');
  const [date, setDate] = useState(existing ? new Date(existing.date) : new Date());

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!cats.includes(category)) setCategory(cats[0]);
  }, [type]);

  const handleSave = async () => {
    const num = parseInt(amount.replace(/,/g, ''), 10);
    if (!num || num <= 0) {
      Alert.alert('오류', '금액을 입력해주세요');
      return;
    }
    const data = {
      type, amount: num, category, memo,
      date: date.toISOString(),
      createdAt: new Date().toISOString(),
    };
    try {
      if (editId) await updateTx(editId, data);
      else await addTx(data);
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('저장 실패', e.message);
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

      {/* 금액 */}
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

      {/* 카테고리 */}
      <View style={styles.section}>
        <Text style={styles.label}>카테고리</Text>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, category === cat && styles.catChipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 날짜 */}
      <View style={styles.section}>
        <Text style={styles.label}>날짜</Text>
        <DatePicker date={date} onChange={setDate} />
      </View>

      {/* 메모 */}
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

      {/* 저장 버튼 */}
      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>{editId ? '수정하기' : '저장하기'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  typeRow: {
    flexDirection: 'row', margin: 16, backgroundColor: '#eee', borderRadius: 12, padding: 4,
  },
  typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  typeBtnActive: { backgroundColor: PURPLE },
  typeBtnText: { fontSize: 16, color: '#666', fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  section: { backgroundColor: '#fff', margin: 16, borderRadius: 12, padding: 16 },
  label: { fontSize: 13, color: '#999', marginBottom: 8, fontWeight: '600' },
  amountInput: {
    fontSize: 32, fontWeight: 'bold', color: '#333', borderBottomWidth: 2,
    borderBottomColor: PURPLE, paddingVertical: 4,
  },
  amountPreview: { fontSize: 14, color: '#999', marginTop: 4 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#eee',
  },
  catChipActive: { backgroundColor: PURPLE, borderColor: PURPLE },
  catText: { fontSize: 14, color: '#555' },
  catTextActive: { color: '#fff', fontWeight: '600' },
  dateBtn: {
    paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#f8f8f8',
    borderRadius: 10, borderWidth: 1, borderColor: '#eee',
  },
  dateText: { fontSize: 16, color: '#333' },
  memoInput: {
    fontSize: 15, color: '#333', minHeight: 60,
    borderWidth: 1, borderColor: '#eee', borderRadius: 10,
    padding: 10, textAlignVertical: 'top',
  },
  saveBtn: {
    margin: 16, backgroundColor: PURPLE, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', shadowColor: PURPLE, shadowOpacity: 0.3,
    shadowRadius: 8, elevation: 4, marginBottom: 40,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
