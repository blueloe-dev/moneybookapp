import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, Alert,
  Modal, TextInput, ScrollView, Switch, SafeAreaView,
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  RecurringTransaction, RecurringFrequency, TransactionType,
  Category, EXPENSE_CATEGORIES, INCOME_CATEGORIES,
} from '../types';
import { formatCurrency } from '../utils/helpers';

const PURPLE = '#6C63FF';

const FREQ_LABELS: Record<RecurringFrequency, string> = {
  daily: '매일',
  weekly: '매주',
  monthly: '매월',
};
const DOW_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

export default function RecurringScreen() {
  const { recurring, addRec, updateRec, deleteRec } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editItem, setEditItem] = useState<RecurringTransaction | null>(null);

  const handleToggle = async (item: RecurringTransaction) => {
    await updateRec(item.id, { isActive: !item.isActive });
  };

  const handleDelete = (id: string) => {
    Alert.alert('삭제', '이 반복 항목을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteRec(id) },
    ]);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditItem(item);
    setModalVisible(true);
  };

  const openNew = () => {
    setEditItem(null);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>반복 지출 관리</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openNew}>
          <Text style={styles.addBtnText}>+ 추가</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={recurring}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>등록된 반복 항목이 없어요</Text>
            <Text style={styles.emptySubText}>월세, 구독료 등을 등록해보세요</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item.id)}>
            <View style={styles.cardLeft}>
              <View style={[styles.badge, { backgroundColor: item.type === 'expense' ? '#ffe8e8' : '#e8f8ee' }]}>
                <Text style={{ color: item.type === 'expense' ? '#e74c3c' : '#2ecc71', fontSize: 12, fontWeight: '700' }}>
                  {item.type === 'expense' ? '지출' : '수입'}
                </Text>
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.cardTitle}>{item.category} · {item.memo || '메모 없음'}</Text>
                <Text style={styles.cardFreq}>
                  {FREQ_LABELS[item.frequency]}
                  {item.frequency === 'monthly' ? ` ${item.dayOfMonth}일` : ''}
                  {item.frequency === 'weekly' ? ` ${DOW_LABELS[item.dayOfWeek ?? 1]}요일` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.cardRight}>
              <Text style={[styles.cardAmount, { color: item.type === 'expense' ? '#e74c3c' : '#2ecc71' }]}>
                {formatCurrency(item.amount)}
              </Text>
              <Switch
                value={item.isActive}
                onValueChange={() => handleToggle(item)}
                trackColor={{ true: PURPLE }}
                thumbColor="#fff"
                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
              />
            </View>
          </TouchableOpacity>
        )}
      />

      <RecurringModal
        visible={modalVisible}
        editItem={editItem}
        onClose={() => setModalVisible(false)}
        onSave={async (data) => {
          if (editItem) {
            await updateRec(editItem.id, data);
          } else {
            await addRec({ ...data, isActive: true, startDate: new Date().toISOString(), createdAt: new Date().toISOString() });
          }
          setModalVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

// ── 추가/수정 모달 ────────────────────────────────────────

function RecurringModal({
  visible, editItem, onClose, onSave,
}: {
  visible: boolean;
  editItem: RecurringTransaction | null;
  onClose: () => void;
  onSave: (data: Omit<RecurringTransaction, 'id' | 'isActive' | 'startDate' | 'createdAt'>) => void;
}) {
  const [type, setType] = useState<TransactionType>(editItem?.type ?? 'expense');
  const [amount, setAmount] = useState(editItem ? String(editItem.amount) : '');
  const [category, setCategory] = useState<Category>(editItem?.category ?? '식비');
  const [memo, setMemo] = useState(editItem?.memo ?? '');
  const [freq, setFreq] = useState<RecurringFrequency>(editItem?.frequency ?? 'monthly');
  const [dayOfMonth, setDayOfMonth] = useState(editItem?.dayOfMonth ?? 1);
  const [dayOfWeek, setDayOfWeek] = useState(editItem?.dayOfWeek ?? 1);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSave = () => {
    const num = parseInt(amount, 10);
    if (!num || num <= 0) { Alert.alert('금액을 입력해주세요'); return; }
    onSave({ type, amount: num, category, memo, frequency: freq, dayOfMonth, dayOfWeek });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet">
      <ScrollView style={{ flex: 1, backgroundColor: '#f5f5f5' }} keyboardShouldPersistTaps="handled">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: '#999', fontSize: 16 }}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{editItem ? '수정' : '반복 추가'}</Text>
          <TouchableOpacity onPress={handleSave}>
            <Text style={{ color: PURPLE, fontSize: 16, fontWeight: '700' }}>저장</Text>
          </TouchableOpacity>
        </View>

        {/* 타입 */}
        <View style={styles.section}>
          <View style={styles.typeRow}>
            {(['expense', 'income'] as TransactionType[]).map((t) => (
              <TouchableOpacity key={t} style={[styles.typeBtn, type === t && styles.typeBtnActive]} onPress={() => setType(t)}>
                <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
                  {t === 'expense' ? '지출' : '수입'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 금액 */}
        <View style={styles.section}>
          <Text style={styles.label}>금액</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={(v) => setAmount(v.replace(/[^0-9]/g, ''))}
            keyboardType="numeric"
            placeholder="0"
          />
        </View>

        {/* 카테고리 */}
        <View style={styles.section}>
          <Text style={styles.label}>카테고리</Text>
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <TouchableOpacity key={cat} style={[styles.catChip, category === cat && styles.catChipActive]} onPress={() => setCategory(cat)}>
                <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 반복 주기 */}
        <View style={styles.section}>
          <Text style={styles.label}>반복 주기</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['daily', 'weekly', 'monthly'] as RecurringFrequency[]).map((f) => (
              <TouchableOpacity key={f} style={[styles.catChip, freq === f && styles.catChipActive]} onPress={() => setFreq(f)}>
                <Text style={[styles.catText, freq === f && styles.catTextActive]}>{FREQ_LABELS[f]}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {freq === 'monthly' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <TouchableOpacity key={d} style={[styles.dayChip, dayOfMonth === d && styles.dayChipActive]} onPress={() => setDayOfMonth(d)}>
                  <Text style={{ color: dayOfMonth === d ? '#fff' : '#555', fontSize: 13 }}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {freq === 'weekly' && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {DOW_LABELS.map((d, i) => (
                <TouchableOpacity key={i} style={[styles.catChip, dayOfWeek === i && styles.catChipActive]} onPress={() => setDayOfWeek(i)}>
                  <Text style={[styles.catText, dayOfWeek === i && styles.catTextActive]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* 메모 */}
        <View style={styles.section}>
          <Text style={styles.label}>메모</Text>
          <TextInput style={styles.input} value={memo} onChangeText={setMemo} placeholder="예: 넷플릭스" />
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  titleRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#fff',
  },
  title: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  addBtn: { backgroundColor: PURPLE, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  card: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 10, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  cardFreq: { fontSize: 13, color: '#999', marginTop: 2 },
  cardRight: { alignItems: 'flex-end' },
  cardAmount: { fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: '#aaa', fontSize: 16, fontWeight: '600' },
  emptySubText: { color: '#bbb', fontSize: 13, marginTop: 8 },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#333' },
  section: { backgroundColor: '#fff', margin: 12, borderRadius: 12, padding: 16 },
  label: { fontSize: 13, color: '#999', marginBottom: 10, fontWeight: '600' },
  input: {
    fontSize: 18, borderBottomWidth: 2, borderBottomColor: PURPLE, paddingVertical: 4, color: '#333',
  },
  typeRow: { flexDirection: 'row', backgroundColor: '#eee', borderRadius: 10, padding: 3 },
  typeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  typeBtnActive: { backgroundColor: PURPLE },
  typeBtnText: { fontSize: 15, color: '#666', fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f0f0f0' },
  catChipActive: { backgroundColor: PURPLE },
  catText: { fontSize: 13, color: '#555' },
  catTextActive: { color: '#fff', fontWeight: '600' },
  dayChip: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0f0f0',
    justifyContent: 'center', alignItems: 'center',
  },
  dayChipActive: { backgroundColor: PURPLE },
});
