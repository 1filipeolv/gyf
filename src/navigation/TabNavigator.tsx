import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { TabParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import MoreScreen from '../screens/MoreScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import HistoryScreen from '../screens/HistoryScreen';
import ProgressScreen from '../screens/ProgressScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const icons: Record<keyof TabParamList, keyof typeof Ionicons.glyphMap> = {
  Today: 'home',
  Workout: 'barbell',
  Progress: 'trending-up',
  More: 'ellipsis-horizontal-circle',
  History: 'time',
  Analysis: 'sparkles',
  Profile: 'person',
};

const labels: Record<keyof TabParamList, string> = {
  Today: 'Hoje',
  Workout: 'Treino',
  Progress: 'Progresso',
  More: 'Mais',
  History: 'Histórico',
  Analysis: 'Análise',
  Profile: 'Perfil',
};

const hidden = { tabBarButton: () => null, tabBarItemStyle: { display: 'none' as const } };

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 56 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarItemStyle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarAllowFontScaling: false,
        tabBarLabel: labels[route.name],
        tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name]} size={size + 2} color={color} />,
      })}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="Workout" component={WorkoutScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
      <Tab.Screen name="History" component={HistoryScreen} options={hidden} />
      <Tab.Screen name="Analysis" component={AnalysisScreen} options={hidden} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={hidden} />
    </Tab.Navigator>
  );
}
