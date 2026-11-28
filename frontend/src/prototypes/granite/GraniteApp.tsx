import React from 'react';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { GraniteShell } from './GraniteShell';
import { GraniteActiveWorkout } from './screens/GraniteActiveWorkout';
import { GraniteAnalytics } from './screens/GraniteAnalytics';
import { GraniteClimbing } from './screens/GraniteClimbing';
import { GraniteDashboard } from './screens/GraniteDashboard';
import { GraniteExerciseSelect } from './screens/GraniteExerciseSelect';
import { GraniteHistory, GraniteWorkoutDetails } from './screens/GraniteHistoryAndDetails';
import { GraniteRecovery } from './screens/GraniteRecovery';

export const GraniteApp: React.FC<{ isNarrowPreview?: boolean }> = ({ isNarrowPreview = false }) => {
  const { screen } = usePrototypeStore();

  return (
    <GraniteShell isNarrowPreview={isNarrowPreview}>
      {screen === 'dashboard' && <GraniteDashboard />}
      {screen === 'active-workout' && <GraniteActiveWorkout />}
      {screen === 'exercise-select' && <GraniteExerciseSelect />}
      {screen === 'history' && <GraniteHistory />}
      {screen === 'workout-details' && <GraniteWorkoutDetails />}
      {screen === 'climbing' && <GraniteClimbing />}
      {screen === 'analytics' && <GraniteAnalytics />}
      {screen === 'recovery' && <GraniteRecovery />}
    </GraniteShell>
  );
};
