import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { refreshWaterReminders } from '../utils/water';
import { initDefaultReminders } from '../utils/reminders';
import { AuthStackParamList, RootStackParamList } from './types';
import TabNavigator from './TabNavigator';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import RoutinesScreen from '../screens/RoutinesScreen';
import RoutineEditScreen from '../screens/RoutineEditScreen';
import LibraryScreen from '../screens/LibraryScreen';
import { useAuth } from '../contexts/AuthContext';
import WorkoutDetailScreen from '../screens/WorkoutDetailScreen';
import WeightScreen from '../screens/WeightScreen';
import MeasurementsScreen from '../screens/MeasurementsScreen';
import PhotosScreen from '../screens/PhotosScreen';
import PhotoCompareScreen from '../screens/PhotoCompareScreen';
import AnalysisHistoryScreen from '../screens/AnalysisHistoryScreen';
import AnalysisDetailScreen from '../screens/AnalysisDetailScreen';
import BackupScreen from '../screens/BackupScreen';
import CalendarScreen from '../screens/CalendarScreen';
import ActivitiesScreen from '../screens/ActivitiesScreen';
import RemindersScreen from '../screens/RemindersScreen';
import NutritionScreen from '../screens/NutritionScreen';
import WaterScreen from '../screens/WaterScreen';
import PlansScreen from '../screens/PlansScreen';
import PlanEditScreen from '../screens/PlanEditScreen';
import HistoryScreen from '../screens/HistoryScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CheckinScreen from '../screens/CheckinScreen';
import BalanceScreen from '../screens/BalanceScreen';
import RealExpenditureScreen from '../screens/RealExpenditureScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import RunGuidedScreen from '../screens/RunGuidedScreen';
import RunFormScreen from '../screens/RunFormScreen';
import RunHistoryScreen from '../screens/RunHistoryScreen';
import RunDetailScreen from '../screens/RunDetailScreen';
import RunLearnScreen from '../screens/RunLearnScreen';
import RunLearnDetailScreen from '../screens/RunLearnDetailScreen';
import { evaluateGate } from '../services/onboarding';
import { setGate, useGate } from '../utils/onboardingGate';

const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.card,
    primary: colors.primary,
    text: colors.text,
    border: colors.border,
  },
};

export default function RootNavigator() {
  const { user, loading } = useAuth();
  const insets = useSafeAreaInsets();

  const gate = useGate();

  useEffect(() => {
    if (!user) {
      setGate('loading');
      return;
    }
    let alive = true;
    evaluateGate(user.uid)
      .then((g) => alive && setGate(g))
      .catch(() => alive && setGate('done'));
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (user && gate === 'done') {
      refreshWaterReminders(user.uid).catch(() => {});
      initDefaultReminders().catch(() => {});
    }
  }, [user, gate]);

  if (loading || (user && gate === 'loading')) {
    return (
      <View
        style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}
      >
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={theme}>
      {user ? (
        <Stack.Navigator
          initialRouteName={gate === 'needed' ? 'Onboarding' : 'Tabs'}
          screenOptions={({ route }) => ({
            headerShown: false,
            contentStyle: route.name === 'Tabs' || route.name === 'Onboarding' ? undefined : { paddingBottom: insets.bottom },
          })}
        >
          <Stack.Screen name="Tabs" component={TabNavigator} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ gestureEnabled: false }} />
          <Stack.Screen name="Routines" component={RoutinesScreen} options={{ headerShown: true, title: 'Meus treinos' }} />
          <Stack.Screen name="RoutineEdit" component={RoutineEditScreen} options={{ headerShown: true, title: 'Editar treino' }} />
          <Stack.Screen name="Library" component={LibraryScreen} options={{ headerShown: true, title: 'Exercícios' }} />
          <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} options={{ headerShown: true, title: 'Treino feito' }} />
          <Stack.Screen name="Weight" component={WeightScreen} options={{ headerShown: true, title: 'Peso' }} />
          <Stack.Screen name="Measurements" component={MeasurementsScreen} options={{ headerShown: true, title: 'Medidas' }} />
          <Stack.Screen name="Photos" component={PhotosScreen} options={{ headerShown: true, title: 'Fotos de progresso' }} />
          <Stack.Screen name="PhotoCompare" component={PhotoCompareScreen} options={{ headerShown: true, title: 'Comparar fotos' }} />
          <Stack.Screen name="Backup" component={BackupScreen} options={{ headerShown: true, title: 'Dados e backup' }} />
          <Stack.Screen name="Calendar" component={CalendarScreen} options={{ headerShown: true, title: 'Calendário' }} />
          <Stack.Screen name="Activities" component={ActivitiesScreen} options={{ headerShown: true, title: 'Atividades extras' }} />
          <Stack.Screen name="Reminders" component={RemindersScreen} options={{ headerShown: true, title: 'Lembretes' }} />
          <Stack.Screen name="Nutrition" component={NutritionScreen} options={{ headerShown: true, title: 'Gráficos de alimentação' }} />
          <Stack.Screen name="Water" component={WaterScreen} options={{ headerShown: true, title: 'Água' }} />
          <Stack.Screen name="Plans" component={PlansScreen} options={{ headerShown: true, title: 'Meus planos' }} />
          <Stack.Screen name="PlanEdit" component={PlanEditScreen} options={{ headerShown: true, title: 'Editar plano' }} />
          <Stack.Screen name="History" component={HistoryScreen} options={{ headerShown: true, title: 'Histórico de treinos' }} />
          <Stack.Screen name="Analysis" component={AnalysisScreen} options={{ headerShown: true, title: 'Análise com IA' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: 'Perfil' }} />
          <Stack.Screen name="Checkin" component={CheckinScreen} options={{ headerShown: true, title: 'Check-in da semana' }} />
          <Stack.Screen name="Balance" component={BalanceScreen} options={{ headerShown: true, title: 'Balanço de calorias' }} />
          <Stack.Screen name="RealExpenditure" component={RealExpenditureScreen} options={{ headerShown: true, title: 'Gasto real' }} />
          <Stack.Screen name="AnalysisHistory" component={AnalysisHistoryScreen} options={{ headerShown: true, title: 'Análises anteriores' }} />
          <Stack.Screen name="AnalysisDetail" component={AnalysisDetailScreen} options={{ headerShown: true, title: 'Análise' }} />
          <Stack.Screen name="RunGuided" component={RunGuidedScreen} options={{ headerShown: true, title: 'Sessão guiada', gestureEnabled: false }} />
          <Stack.Screen name="RunForm" component={RunFormScreen} options={{ headerShown: true, title: 'Registrar corrida' }} />
          <Stack.Screen name="RunHistory" component={RunHistoryScreen} options={{ headerShown: true, title: 'Corridas' }} />
          <Stack.Screen name="RunDetail" component={RunDetailScreen} options={{ headerShown: true, title: 'Corrida' }} />
          <Stack.Screen name="RunLearn" component={RunLearnScreen} options={{ headerShown: true, title: 'Aprender corrida' }} />
          <Stack.Screen name="RunLearnDetail" component={RunLearnDetailScreen} options={{ headerShown: true, title: 'Aprender' }} />
        </Stack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
