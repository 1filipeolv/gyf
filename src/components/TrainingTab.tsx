import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import ScreenContainer from './ScreenContainer';
import WorkoutHome from './WorkoutHome';
import RunHome from './RunHome';
import WeekHome from './WeekHome';
import ModeSwitch, { TrainMode } from './ModeSwitch';
import { useRunData } from '../hooks/useRunData';
import { normalizeRunDays } from '../utils/running';
import { defaultMode } from '../utils/runUi';
import { colors } from '../theme';

let manualMode: TrainMode | null = null;

export default function TrainingTab() {
  const data = useRunData();
  const [mode, setMode] = useState<TrainMode | null>(manualMode);

  if (!data.loaded && mode === null) {
    return (
      <ScreenContainer title="Treino" avatar>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </ScreenContainer>
    );
  }

  const current: TrainMode = mode ?? defaultMode(new Date().getDay(), normalizeRunDays(data.profile?.runDays));
  const change = (m: TrainMode) => {
    manualMode = m;
    setMode(m);
  };
  const top = <ModeSwitch mode={current} onChange={change} />;

  if (current === 'week') return <WeekHome data={data} top={top} />;
  return current === 'run' ? <RunHome data={data} top={top} /> : <WorkoutHome top={top} />;
}
