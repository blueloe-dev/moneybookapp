import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface MenuItem {
  label: string;
  subtitle?: string;
  onPress: () => void;
}

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();

  const menus: MenuItem[] = [
    {
      label: '반복 내역',
      subtitle: '정기적으로 반복되는 수입/지출 관리',
      onPress: () => navigation.navigate('Recurring'),
    },
    {
      label: '카테고리 관리',
      subtitle: '나만의 카테고리 추가 및 삭제',
      onPress: () => navigation.navigate('Category', { type: 'expense' }),
    },
  ];

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.headerTitle}>설정</Text>
      </View>
      <View style={s.section}>
        {menus.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={[s.row, idx < menus.length - 1 && s.rowBorder]}
            onPress={item.onPress}
            activeOpacity={0.7}
          >
            <View style={s.rowLeft}>
              <Text style={s.rowLabel}>{item.label}</Text>
              {item.subtitle && <Text style={s.rowSubtitle}>{item.subtitle}</Text>}
            </View>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#111' },
  section: {
    marginTop: 20,
    marginHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowLeft: { flex: 1 },
  rowLabel: { fontSize: 16, fontWeight: '600', color: '#111' },
  rowSubtitle: { fontSize: 12, color: '#999', marginTop: 2 },
  chevron: { fontSize: 22, color: '#ccc', fontWeight: '300' },
});
