import { useCallback, useEffect, useRef, useState } from 'react';
import { requestTailoredActionPlan } from '../services/api';
import type { AiGeneratedPlan, AirQualityData, HouseholdProfile, RoutineItem } from '../types';
import { mapPlanToRoutineItems } from '../utils/aiPlanSanitizer';

interface UseActionPlanOptions {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  generatedPlan: AiGeneratedPlan | null;
  autoGenerateSignal: number;
  onPlanGenerated: (plan: AiGeneratedPlan) => void;
  onApplyPlanToRoutine: (items: RoutineItem[]) => void;
}

/**
 * Manages AI daily action-plan generation requests, AbortController cancellation,
 * automatic trigger signals, and applying generated routines into the schedule.
 */
export function useActionPlan({
  profile,
  airQuality,
  generatedPlan,
  autoGenerateSignal,
  onPlanGenerated,
  onApplyPlanToRoutine,
}: UseActionPlanOptions) {
  const [focusNote, setFocusNote] = useState('');
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planAppliedNotice, setPlanAppliedNotice] = useState(false);

  const lastSignalRef = useRef(autoGenerateSignal);
  const planAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      planAbortRef.current?.abort();
    };
  }, []);

  const generatePlan = useCallback(async () => {
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;

    setPlanLoading(true);
    setPlanError(null);
    setPlanAppliedNotice(false);
    try {
      const plan = await requestTailoredActionPlan({
        profile,
        airQuality,
        focusNote: focusNote.trim() || undefined,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      onPlanGenerated(plan);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setPlanError(err instanceof Error ? err.message : 'Unable to generate tailored action plan.');
    } finally {
      if (planAbortRef.current === controller) {
        setPlanLoading(false);
      }
    }
  }, [profile, airQuality, focusNote, onPlanGenerated]);

  useEffect(() => {
    if (autoGenerateSignal > lastSignalRef.current) {
      lastSignalRef.current = autoGenerateSignal;
      void generatePlan();
    }
  }, [autoGenerateSignal, generatePlan]);

  const applyPlan = useCallback(() => {
    if (!generatedPlan || generatedPlan.routines.length === 0) return;
    onApplyPlanToRoutine(mapPlanToRoutineItems(generatedPlan));
    setPlanAppliedNotice(true);
  }, [generatedPlan, onApplyPlanToRoutine]);

  return {
    focusNote,
    setFocusNote,
    planLoading,
    planError,
    planAppliedNotice,
    generatePlan,
    applyPlan,
  };
}
