import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { TabParamList } from './types';
import WorkoutScreen from '../screens/WorkoutScreen';
import FoodHomeScreen from '../screens/FoodHomeScreen';
import BodyHomeScreen from '../screens/BodyHomeScreen';
import EvolutionScreen from '../screens/EvolutionScreen';
import MoreScreen from '../screens/MoreScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const icons: Record<keyof TabParamList, keyof typeof Ionicons.glyphMap> = {
  Workout: 'barbell',
  FoodHome: 'nutrition',
  BodyHome: 'body',
  Evolution: 'trending-up',
  More: 'ellipsis-horizontal-circle',
};

const labels: Record<keyof TabParamList, string> = {
  Workout: 'Treino',
  FoodHome: 'Alimentação',
  BodyHome: 'Corpo',
  Evolution: 'Evolução',
  More: 'Mais',
};

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      initialRouteName="Workout"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryLight,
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
      <Tab.Screen name="Workout" component={WorkoutScreen} />
      <Tab.Screen name="FoodHome" component={FoodHomeScreen} />
      <Tab.Screen name="BodyHome" component={BodyHomeScreen} />
      <Tab.Screen name="Evolution" component={EvolutionScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}
