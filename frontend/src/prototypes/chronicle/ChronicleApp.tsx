import React from 'react';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { ChronicleShell } from './ChronicleShell';
import { ChronicleActiveWorkout } from './screens/ChronicleActiveWorkout';
import { ChronicleAnalytics } from './screens/ChronicleAnalytics';
import { ChronicleClimbing } from './screens/ChronicleClimbing';
import { ChronicleDashboard } from './screens/ChronicleDashboard';
import { ChronicleExerciseSelect } from './screens/ChronicleExerciseSelect';
import { ChronicleHistory, ChronicleWorkoutDetails } from './screens/ChronicleHistoryAndDetails';
import { ChronicleRecovery } from './screens/ChronicleRecovery';

export const ChronicleApp: React.FC<{ isNarrowPreview?: boolean }> = ({ isNarrowPreview = false }) => {
  const { screen } = usePrototypeStore();

  return (
    <ChronicleShell isNarrowPreview={isNarrowPreview}>
      {screen === 'dashboard' && <ChronicleDashboard />}
      {screen === 'active-workout' && <ChronicleActiveWorkout />}
      {screen === 'exercise-select' && <ChronicleExerciseSelect />}
      {screen === 'history' && <ChronicleHistory />}
      {screen === 'workout-details' && <ChronicleWorkoutDetails />}
      {screen === 'climbing' && <ChronicleClimbing />}
      {screen === 'analytics' && <ChronicleAnalytics />}
      {screen === 'recovery' && <ChronicleRecovery />}
    </ChronicleShell>
  );
};
