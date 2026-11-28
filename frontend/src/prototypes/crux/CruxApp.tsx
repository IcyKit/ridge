import React from 'react';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { CruxShell } from './CruxShell';
import { CruxActiveWorkout } from './screens/CruxActiveWorkout';
import { CruxAnalytics } from './screens/CruxAnalytics';
import { CruxClimbing } from './screens/CruxClimbing';
import { CruxDashboard } from './screens/CruxDashboard';
import { CruxExerciseSelect } from './screens/CruxExerciseSelect';
import { CruxHistory, CruxWorkoutDetails } from './screens/CruxHistoryAndDetails';
import { CruxRecovery } from './screens/CruxRecovery';

export const CruxApp: React.FC<{ isNarrowPreview?: boolean }> = ({ isNarrowPreview = false }) => {
  const { screen } = usePrototypeStore();

  return (
    <CruxShell isNarrowPreview={isNarrowPreview}>
      {screen === 'dashboard' && <CruxDashboard />}
      {screen === 'active-workout' && <CruxActiveWorkout />}
      {screen === 'exercise-select' && <CruxExerciseSelect />}
      {screen === 'history' && <CruxHistory />}
      {screen === 'workout-details' && <CruxWorkoutDetails />}
      {screen === 'climbing' && <CruxClimbing />}
      {screen === 'analytics' && <CruxAnalytics />}
      {screen === 'recovery' && <CruxRecovery />}
    </CruxShell>
  );
};
