import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView, Platform, Alert,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types';

type Route = RouteProp<RootStackParamList, 'Category'>;

const RED    = '#FF5252';
const PURPLE = '#6C63FF';
const GRAY   = '#f5f5f5';

// ── 2뎁스 추가 인라인 폼 ─────────────────────────────────

function SubcatInput({
  onAdd,
}: {
  onAdd: (name: string) => void;
}) {
  const [val, setVal] = useState('');
  const submit = () => {
    const name = val.trim();
    if (!name) return;
    onAdd(name);
    setVal('');
  };
  return (
    <View style={si.row}>
      <TextInput
        style={si.input}
        value={val}
        onChangeText={setVal}
        placeholder="세부 카테고리 이름"
        placeholderTextColor="#bbb"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <TouchableOpacity style={si.btn} onPress={submit}>
        <Text style={si.btnTxt}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const si = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  input: {
    flex: 1, fontSize: 14, color: '#333',
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 8,
    backgroundColor: '#fafafa',
  },
  btn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center',
  },
  btnTxt: { color: '#fff', fontSize: 20, lineHeight: 22, fontWeight: '700' },
});

// ── 메인 화면 ─────────────────────────────────────────────

export default function CategoryScreen() {
  const route = useRoute<Route>();
  const {
    expenseCats, incomeCats,
    addCategory, deleteCategory,
    addSubcategory, deleteSubcategory,
  } = useApp();

  const [tab, setTab] = useState<'expense' | 'income'>(route.params?.type ?? 'expense');
  const [expanded, setExpanded] = useState<string | null>(null); // 펼쳐진 1뎁스 이름
  const [newCatInput, setNewCatInput] = useState('');

  const cats = tab === 'expense' ? expenseCats : incomeCats;

  // ── 1뎁스 삭제 ──
  const handleDeleteCat = async (name: string) => {
    const doDelete = () => deleteCategory(tab, name);
    if (Platform.OS === 'web') {
      if (window.confirm(`"${name}" 카테고리를 삭제할까요?\n하위 카테고리도 모두 삭제됩니다.`)) doDelete();
    } else {
      Alert.alert('삭제', `"${name}" 카테고리를 삭제할까요?\n하위 카테고리도 모두 삭제됩니다.`, [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  // ── 2뎁스 삭제 ──
  const handleDeleteSubcat = async (parent: string, child: string) => {
    const doDelete = () => deleteSubcategory(tab, parent, child);
    if (Platform.OS === 'web') {
      if (window.confirm(`"${child}" 세부 카테고리를 삭제할까요?`)) doDelete();
    } else {
      Alert.alert('삭제', `"${child}" 세부 카테고리를 삭제할까요?`, [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  // ── 새 1뎁스 추가 ──
  const handleAddCat = async () => {
    const name = newCatInput.trim();
    if (!name) return;
    if (cats.some((c) => c.name === name)) {
      Alert.alert('중복', '이미 존재하는 카테고리입니다.');
      return;
    }
    await addCategory(tab, name);
    setNewCatInput('');
    setExpanded(name); // 방금 추가한 항목 자동 펼침
  };

  // ── 2뎁스 추가 ──
  const handleAddSubcat = async (parent: string, child: string) => {
    const parentCat = cats.find((c) => c.name === parent);
    if (parentCat?.children.includes(child)) {
      Alert.alert('중복', '이미 존재하는 세부 카테고리입니다.');
      return;
    }
    await addSubcategory(tab, parent, child);
  };

  return (
    <SafeAreaView style={s.safe}>
      {/* 탭 */}
      <View style={s.tabRow}>
        {(['expense', 'income'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tab, tab === t && s.tabActive]}
            onPress={() => { setTab(t); setExpanded(null); }}
          >
            <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>
              {t === 'expense' ? '지출' : '수입'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.hint}>카테고리를 탭하면 세부 항목을 관리할 수 있어요</Text>

        {/* 카테고리 목록 */}
        {cats.map((cat) => {
          const isOpen = expanded === cat.name;
          return (
            <View key={cat.name} style={s.catCard}>
              {/* 1뎁스 헤더 행 */}
              <TouchableOpacity
                style={s.catHeader}
                onPress={() => setExpanded(isOpen ? null : cat.name)}
                activeOpacity={0.7}
              >
                <View style={s.catLeft}>
                  <Text style={s.catName}>{cat.name}</Text>
                  {cat.children.length > 0 && (
                    <View style={s.childBadge}>
                      <Text style={s.childBadgeTxt}>{cat.children.length}</Text>
                    </View>
                  )}
                  {cat.isDefault && <Text style={s.defaultTag}>기본</Text>}
                </View>
                <View style={s.catRight}>
                  {!cat.isDefault && (
                    <TouchableOpacity
                      onPress={() => handleDeleteCat(cat.name)}
                      style={s.deleteBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={s.deleteTxt}>삭제</Text>
                    </TouchableOpacity>
                  )}
                  <Text style={[s.chevron, isOpen && s.chevronOpen]}>&#x203A;</Text>
                </View>
              </TouchableOpacity>

              {/* 2뎁스 패널 */}
              {isOpen && (
                <View style={s.subPanel}>
                  {cat.children.length > 0 && (
                    <View style={s.subChips}>
                      {cat.children.map((child) => (
                        <View key={child} style={s.subChip}>
                          <Text style={s.subChipTxt}>{child}</Text>
                          <TouchableOpacity
                            onPress={() => handleDeleteSubcat(cat.name, child)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            <Text style={s.subChipDel}>&#x2715;</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                  <SubcatInput onAdd={(child) => handleAddSubcat(cat.name, child)} />
                </View>
              )}
            </View>
          );
        })}

        {/* 새 1뎁스 추가 */}
        <View style={s.addSection}>
          <Text style={s.addSectionLabel}>새 카테고리 추가</Text>
          <View style={s.addRow}>
            <TextInput
              style={s.addInput}
              value={newCatInput}
              onChangeText={setNewCatInput}
              placeholder="카테고리 이름"
              placeholderTextColor="#bbb"
              returnKeyType="done"
              onSubmitEditing={handleAddCat}
            />
            <TouchableOpacity style={s.addBtn} onPress={handleAddCat}>
              <Text style={s.addBtnTxt}>추가</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f5f5' },
  tabRow: {
    flexDirection: 'row', margin: 16, backgroundColor: '#e8e8e8', borderRadius: 12, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: '#6C63FF' },
  tabTxt: { fontSize: 15, color: '#666', fontWeight: '600' },
  tabTxtActive: { color: '#fff' },
  scroll: { flex: 1 },
  hint: {
    fontSize: 12, color: '#aaa', textAlign: 'center',
    marginBottom: 12, marginHorizontal: 16,
  },
  catCard: {
    marginHorizontal: 16, marginBottom: 8, backgroundColor: '#fff',
    borderRadius: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  catHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 16,
  },
  catLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  catName: { fontSize: 15, fontWeight: '600', color: '#222' },
  childBadge: {
    backgroundColor: '#6C63FF', borderRadius: 10,
    minWidth: 20, height: 20, paddingHorizontal: 6,
    alignItems: 'center', justifyContent: 'center',
  },
  childBadgeTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  defaultTag: {
    fontSize: 11, color: '#aaa', backgroundColor: '#f0f0f0',
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
  },
  catRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deleteBtn: {
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: '#fff0f0', borderRadius: 6,
  },
  deleteTxt: { fontSize: 12, color: '#FF5252', fontWeight: '600' },
  chevron: { fontSize: 20, color: '#ccc' },
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  subPanel: {
    paddingHorizontal: 16, paddingBottom: 14,
    borderTopWidth: 1, borderTopColor: '#f5f5f5',
    backgroundColor: '#fafafa',
  },
  subChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 12 },
  subChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  subChipTxt: { fontSize: 13, color: '#444' },
  subChipDel: { fontSize: 11, color: '#bbb', fontWeight: '700' },
  addSection: { margin: 16, marginTop: 8 },
  addSectionLabel: { fontSize: 12, color: '#999', fontWeight: '700', marginBottom: 8, letterSpacing: 0.4 },
  addRow: {
    flexDirection: 'row', gap: 10, backgroundColor: '#fff',
    borderRadius: 12, padding: 12,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  addInput: {
    flex: 1, fontSize: 15, color: '#333',
    borderWidth: 1, borderColor: '#eee', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  addBtn: {
    backgroundColor: '#6C63FF', paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: 10, justifyContent: 'center',
  },
  addBtnTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
