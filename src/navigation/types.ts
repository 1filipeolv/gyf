import { Analysis, Plan, Routine, Workout } from '../types';

export type TabParamList = {
  Workout: undefined;
  FoodHome: undefined;
  BodyHome: undefined;
  Evolution: undefined;
  Steps: undefined;
};

export type RootStackParamList = {
  Tabs: { screen?: keyof TabParamList } | undefined;
  Routines: undefined;
  RoutineEdit: { routine?: Routine; planId?: string };
  Plans: undefined;
  PlanEdit: { plan?: Plan } | undefined;
  Library: undefined;
  WorkoutDetail: { workout: Workout };
  Weight: undefined;
  Measurements: undefined;
  Photos: undefined;
  PhotoCompare: undefined;
  Backup: undefined;
  Calendar: undefined;
  Activities: undefined;
  Reminders: undefined;
  Onboarding: undefined;
  Nutrition: undefined;
  Water: undefined;
  Balance: undefined;
  History: undefined;
  Analysis: { run?: 'weekly' } | undefined;
  Profile: undefined;
  Checkin: undefined;
  RealExpenditure: undefined;
  AnalysisHistory: undefined;
  AnalysisDetail: { analysis: Analysis };
  RunGuided: { week: number; session: number };
  RunForm: { runId?: string; durationSec?: number; week?: number; session?: number } | undefined;
  RunHistory: undefined;
  RunDetail: { runId: string };
  RunLearn: undefined;
  RunLearnDetail: { id: string };
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};