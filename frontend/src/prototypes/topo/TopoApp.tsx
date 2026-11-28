import React from 'react';
import { usePrototypeStore } from '../shared/PrototypeStore';
import { TopoShell } from './TopoShell';
import { TopoActiveWorkout } from './screens/TopoActiveWorkout';
import { TopoAnalytics } from './screens/TopoAnalytics';
import { TopoClimbing } from './screens/TopoClimbing';
import { TopoDashboard } from './screens/TopoDashboard';
import { TopoExerciseSelect } from './screens/TopoExerciseSelect';
import { TopoHistory, TopoWorkoutDetails } from './screens/TopoHistoryAndDetails';
import { TopoRecovery } from './screens/TopoRecovery';

export const TopoApp: React.FC<{ isNarrowPreview?: boolean }> = ({ isNarrowPreview = false }) => {
  const { screen } = usePrototypeStore();

  return (
    <TopoShell isNarrowPreview={isNarrowPreview}>
      {screen === 'dashboard' && <TopoDashboard />}
      {screen === 'active-workout' && <TopoActiveWorkout />}
      {screen === 'exercise-select' && <TopoExerciseSelect />}
      {screen === 'history' && <TopoHistory />}
      {screen === 'workout-details' && <TopoWorkoutDetails />}
      {screen === 'climbing' && <TopoClimbing />}
      {screen === 'analytics' && <TopoAnalytics />}
      {screen === 'recovery' && <TopoRecovery />}
    </TopoShell>
  );
};
