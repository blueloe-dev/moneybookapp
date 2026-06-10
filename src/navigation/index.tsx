import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootTabParamList, RootStackParamList } from '../types';
import HomeScreen from '../screens/HomeScreen';
import RecordsScreen from '../screens/RecordsScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import RecurringScreen from '../screens/RecurringScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import CategoryScreen from '../screens/CategoryScreen';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const RED = '#FF5252';

const TAB_META: Record<string, { icon: string; label: string }> = {
  Home:     { icon: '⌂', label: '홈' },
  Records:  { icon: '≡', label: '기록' },
  Stats:    { icon: '▦', label: '분석' },
  Settings: { icon: '⊞', label: '더보기' },
};

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const routes = state.routes; // [Home, Records, Stats, Settings]

  const renderTab = (routeIdx: number) => {
    const route = routes[routeIdx];
    if (!route) return null;
    const focused = state.index === routeIdx;
    const meta = TAB_META[route.name] ?? { icon: '●', label: route.name };
    const onPress = () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) {
        navigation.navigate(route.name as any);
      }
    };
    return (
      <TouchableOpacity key={route.key} style={tb.tab} onPress={onPress} activeOpacity={0.7}>
        <Text style={[tb.icon, focused && tb.iconActive]}>{meta.icon}</Text>
        <Text style={[tb.label, focused && tb.labelActive]}>{meta.label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={tb.container}>
      {renderTab(0)}
      {renderTab(1)}
      <TouchableOpacity
        style={tb.addBtn}
        onPress={() => (navigation as any).getParent()?.navigate('AddTransaction', {})}
        activeOpacity={0.85}
      >
        <Text style={tb.addBtnTxt}>+</Text>
      </TouchableOpacity>
      {renderTab(2)}
      {renderTab(3)}
    </View>
  );
}

const tb = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#F0F0F0',
    paddingBottom: Platform.OS === 'ios' ? 20 : 6,
    paddingTop: 8,
    height: Platform.OS === 'ios' ? 80 : 58,
  },
  tab: { flex: 1, alignItems: 'center' },
  icon: { fontSize: 21, color: '#C8C8C8', marginBottom: 2 },
  iconActive: { color: RED },
  label: { fontSize: 10, color: '#C8C8C8', fontWeight: '600' },
  labelActive: { color: RED },
  addBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: RED,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: RED, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
    elevation: 6, marginBottom: Platform.OS === 'ios' ? 10 : 0,
  },
  addBtnTxt: { color: '#fff', fontSize: 28, fontWeight: '300', lineHeight: 32, marginTop: -2 },
});

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home"     component={HomeScreen} />
      <Tab.Screen name="Records"  component={RecordsScreen} />
      <Tab.Screen name="Stats"    component={StatsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="AddTransaction"
          component={AddTransactionScreen}
          options={{
            title: '내역 추가', headerTintColor: RED,
            headerTitleStyle: { fontWeight: 'bold' }, headerBackTitle: '',
          }}
        />
        <Stack.Screen
          name="Recurring"
          component={RecurringScreen}
          options={{
            title: '반복 내역', headerTintColor: RED,
            headerTitleStyle: { fontWeight: 'bold' }, headerBackTitle: '',
          }}
        />
        <Stack.Screen
          name="Category"
          component={CategoryScreen}
          options={{
            title: '카테고리 관리', headerTintColor: RED,
            headerTitleStyle: { fontWeight: 'bold' }, headerBackTitle: '',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
