import React, { createContext, useContext, useState } from 'react';
import {
  CLIMBING_DEMO_WORKOUT,
  EXERCISE_CATALOG,
  INITIAL_ACTIVE_WORKOUT,
  INITIAL_BODY_METRICS,
  INITIAL_RECOVERY_LOGS,
  SYNTHETIC_HISTORY_WORKOUTS,
  TODAY_DATE,
} from './mockData';
import {
  BodyMetric,
  ClimbingAttempt,
  ExerciseDefinition,
  ExerciseSet,
  RecoveryLog,
  ScreenId,
  Workout,
} from './types';

interface PrototypeStoreValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  selectedWorkoutId: string;
  openWorkoutDetails: (id: string) => void;

  // Interactive Strength Workout State
  activeWorkout: Workout;
  updateActiveTitle: (title: string) => void;
  toggleSetCompleted: (exerciseRowId: string, setId: string) => void;
  updateSetField: (exerciseRowId: string, setId: string, patch: Partial<ExerciseSet>) => void;
  duplicateSet: (exerciseRowId: string, setId: string) => void;
  addSet: (exerciseRowId: string) => void;
  removeSet: (exerciseRowId: string, setId: string) => void;
  updateExerciseNotes: (exerciseRowId: string, notes: string) => void;
  addExerciseToActive: (exercise: ExerciseDefinition) => void;
  removeExerciseFromActive: (exerciseRowId: string) => void;
  restoreWorkoutExercises: (exercises: Workout['exercises']) => void;
  completeActiveWorkout: () => void;
  resetActiveWorkout: () => void;
  duplicateWorkoutToActive: (workout: Workout) => void;

  // Exercise Catalog
  exercises: ExerciseDefinition[];
  createCustomExercise: (ex: Omit<ExerciseDefinition, 'id' | 'isCustom'>) => ExerciseDefinition;

  // History
  workouts: Workout[];

  // Climbing Interactive State
  climbingSession: Workout;
  addClimbingAttempt: (attempt: Omit<ClimbingAttempt, 'id'>) => void;
  toggleClimbingAttemptResult: (attemptId: string) => void;
  updateClimbingLocation: (location: string) => void;

  // Recovery & Body Metrics
  recoveryLogs: RecoveryLog[];
  todayRecovery: RecoveryLog;
  saveTodayRecovery: (patch: Partial<RecoveryLog>) => void;
  bodyMetrics: BodyMetric[];
  addBodyMetric: (weightKg: number, waistCm?: number | null) => void;
}

const PrototypeStoreContext = createContext<PrototypeStoreValue | null>(null);

export const PrototypeStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>(SYNTHETIC_HISTORY_WORKOUTS);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string>('w-2026-11-25-core');
  const [activeWorkout, setActiveWorkout] = useState<Workout>(INITIAL_ACTIVE_WORKOUT);
  const [exercises, setExercises] = useState<ExerciseDefinition[]>(EXERCISE_CATALOG);
  const [climbingSession, setClimbingSession] = useState<Workout>(CLIMBING_DEMO_WORKOUT);
  const [recoveryLogs, setRecoveryLogs] = useState<RecoveryLog[]>(INITIAL_RECOVERY_LOGS);
  const [todayRecovery, setTodayRecovery] = useState<RecoveryLog>({
    date: TODAY_DATE,
    sleepDurationMinutes: 450,
    sleepQuality: 4,
    fatigueLevel: 2,
    muscleSoreness: 2,
    fingerCondition: 'normal',
    mood: 4,
    notes: '',
    isSynthetic: true,
  });
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>(INITIAL_BODY_METRICS);

  const openWorkoutDetails = (id: string) => {
    setSelectedWorkoutId(id);
    setScreen('workout-details');
  };

  const updateActiveTitle = (title: string) => {
    setActiveWorkout((prev) => ({ ...prev, title }));
  };

  const toggleSetCompleted = (exerciseRowId: string, setId: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id !== exerciseRowId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, isCompleted: !s.isCompleted } : s)),
            }
      ),
    }));
  };

  const updateSetField = (exerciseRowId: string, setId: string, patch: Partial<ExerciseSet>) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id !== exerciseRowId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
      ),
    }));
  };

  const duplicateSet = (exerciseRowId: string, setId: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exerciseRowId) return ex;
        const source = ex.sets.find((s) => s.id === setId) ?? ex.sets[ex.sets.length - 1];
        if (!source) return ex;
        const newSet: ExerciseSet = {
          ...source,
          id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          setNumber: ex.sets.length + 1,
          isCompleted: false,
        };
        return { ...ex, sets: [...ex.sets, newSet] };
      }),
    }));
  };

  const addSet = (exerciseRowId: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exerciseRowId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        const newSet: ExerciseSet = last
          ? {
              ...last,
              id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              setNumber: ex.sets.length + 1,
              isCompleted: false,
            }
          : {
              id: `set-${Date.now()}`,
              setNumber: 1,
              repetitions: 10,
              isWarmup: false,
              isCompleted: false,
              side: 'not_applicable',
            };
        return { ...ex, sets: [...ex.sets, newSet] };
      }),
    }));
  };

  const removeSet = (exerciseRowId: string, setId: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exerciseRowId) return ex;
        const filtered = ex.sets
          .filter((s) => s.id !== setId)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...ex, sets: filtered };
      }),
    }));
  };

  const updateExerciseNotes = (exerciseRowId: string, notes: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => (ex.id === exerciseRowId ? { ...ex, notes } : ex)),
    }));
  };

  const addExerciseToActive = (exercise: ExerciseDefinition) => {
    const defaultSet: ExerciseSet = {
      id: `set-${Date.now()}`,
      setNumber: 1,
      repetitions: exercise.metrics.includes('repetitions') ? 10 : null,
      weightKg: exercise.metrics.includes('weight_kg') ? 10 : null,
      durationSeconds: exercise.metrics.includes('duration_seconds') ? 30 : null,
      platformHeightCm: exercise.metrics.includes('platform_height_cm') ? 50 : null,
      distanceMeters: exercise.metrics.includes('distance_meters') ? 30 : null,
      side: exercise.metrics.includes('side') ? 'both' : 'not_applicable',
      isWarmup: false,
      isCompleted: false,
    };
    setActiveWorkout((prev) => ({
      ...prev,
      status: 'in_progress',
      exercises: [
        ...prev.exercises,
        {
          id: `we-${Date.now()}`,
          exerciseId: exercise.id,
          position: prev.exercises.length + 1,
          sets: [defaultSet],
        },
      ],
    }));
    setScreen('active-workout');
  };

  const removeExerciseFromActive = (exerciseRowId: string) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises
        .filter((ex) => ex.id !== exerciseRowId)
        .map((ex, idx) => ({ ...ex, position: idx + 1 })),
    }));
  };

  const restoreWorkoutExercises = (exercisesSnapshot: Workout['exercises']) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: exercisesSnapshot,
    }));
  };

  const completeActiveWorkout = () => {
    const completed: Workout = {
      ...activeWorkout,
      id: `w-completed-${Date.now()}`,
      status: 'completed',
      fixtureLabel: 'Сохранено в прототипе',
    };
    setWorkouts((prev) => [completed, ...prev.filter((w) => w.id !== completed.id)]);
    setSelectedWorkoutId(completed.id);
    setActiveWorkout((prev) => ({ ...prev, status: 'completed' }));
    setScreen('workout-details');
  };

  const resetActiveWorkout = () => {
    setActiveWorkout(INITIAL_ACTIVE_WORKOUT);
  };

  const duplicateWorkoutToActive = (workout: Workout) => {
    setActiveWorkout({
      ...workout,
      id: `w-draft-${Date.now()}`,
      status: 'in_progress',
      workoutDate: TODAY_DATE,
      title: `${workout.title} (копия)`,
      exercises: workout.exercises.map((ex) => ({
        ...ex,
        id: `we-${Date.now()}-${ex.position}`,
        sets: ex.sets.map((s) => ({
          ...s,
          id: `set-${Date.now()}-${s.setNumber}-${Math.random().toString(36).slice(2, 5)}`,
          isCompleted: false,
        })),
      })),
    });
    setScreen('active-workout');
  };

  const createCustomExercise = (ex: Omit<ExerciseDefinition, 'id' | 'isCustom'>) => {
    const created: ExerciseDefinition = {
      ...ex,
      id: `custom_${Date.now()}`,
      isCustom: true,
    };
    setExercises((prev) => [created, ...prev]);
    return created;
  };

  const addClimbingAttempt = (attempt: Omit<ClimbingAttempt, 'id'>) => {
    setClimbingSession((prev) => ({
      ...prev,
      climbingAttempts: [
        ...(prev.climbingAttempts ?? []),
        { ...attempt, id: `ca-${Date.now()}` },
      ],
    }));
  };

  const toggleClimbingAttemptResult = (attemptId: string) => {
    setClimbingSession((prev) => ({
      ...prev,
      climbingAttempts: (prev.climbingAttempts ?? []).map((a) =>
        a.id === attemptId
          ? { ...a, result: a.result === 'completed' ? 'incomplete' : 'completed' }
          : a
      ),
    }));
  };

  const updateClimbingLocation = (location: string) => {
    setClimbingSession((prev) => ({ ...prev, location }));
  };

  const saveTodayRecovery = (patch: Partial<RecoveryLog>) => {
    setTodayRecovery((prev) => {
      const updated = { ...prev, ...patch };
      setRecoveryLogs((logs) => {
        const others = logs.filter((l) => l.date !== updated.date);
        return [...others, updated].sort((a, b) => a.date.localeCompare(b.date));
      });
      return updated;
    });
  };

  const addBodyMetric = (weightKg: number, waistCm?: number | null) => {
    setBodyMetrics((prev) => [
      ...prev,
      {
        id: `bm-${Date.now()}`,
        measuredAt: TODAY_DATE,
        weightKg,
        waistCm: waistCm ?? null,
        notes: 'Запись из прототипа',
        isSynthetic: true,
      },
    ]);
  };

  return (
    <PrototypeStoreContext.Provider
      value={{
        screen,
        setScreen,
        selectedWorkoutId,
        openWorkoutDetails,
        activeWorkout,
        updateActiveTitle,
        toggleSetCompleted,
        updateSetField,
        duplicateSet,
        addSet,
        removeSet,
        updateExerciseNotes,
        addExerciseToActive,
        removeExerciseFromActive,
        restoreWorkoutExercises,
        completeActiveWorkout,
        resetActiveWorkout,
        duplicateWorkoutToActive,
        exercises,
        createCustomExercise,
        workouts,
        climbingSession,
        addClimbingAttempt,
        toggleClimbingAttemptResult,
        updateClimbingLocation,
        recoveryLogs,
        todayRecovery,
        saveTodayRecovery,
        bodyMetrics,
        addBodyMetric,
      }}
    >
      {children}
    </PrototypeStoreContext.Provider>
  );
};

export function usePrototypeStore() {
  const ctx = useContext(PrototypeStoreContext);
  if (!ctx) throw new Error('usePrototypeStore must be used inside PrototypeStoreProvider');
  return ctx;
}
