/**
 * Shared form state for the multi-page configure wizard.
 * Persisted to localStorage so state survives page navigation.
 */

export type TeachingMode = 'explain' | 'drill' | 'viva' | 'revision-sprint';
export type ExamPreset = 'none' | 'cbse' | 'jee' | 'neet' | 'upsc';
export type StudyCircleRole = 'captain' | 'challenger' | 'solver';

export interface ConfigureForm {
  requirement: string;
  webSearch: boolean;
  interactiveMode: boolean;
  teachingMode: TeachingMode;
  examPreset: ExamPreset;
  examFocus: string;
  includeMcq: boolean;
  includeCheatsheet: boolean;
  allowLiveQuestions: boolean;
  includeMiniDebate: boolean;
  includeTimedViva: boolean;
  includeSpotError: boolean;
  assessmentMinutes: 5 | 10 | 15;
  includeParentReport: boolean;
  includeNextWeekPlan: boolean;
  includeStudyCircle: boolean;
  studyCircleRole: StudyCircleRole;
  examMode: boolean;
  examDurationMinutes: 30 | 45 | 60 | 90;
}

export const FORM_STORAGE_KEY = 'configureForm';

export const defaultForm: ConfigureForm = {
  requirement: '',
  webSearch: false,
  interactiveMode: false,
  teachingMode: 'explain',
  examPreset: 'none',
  examFocus: '',
  includeMcq: true,
  includeCheatsheet: true,
  allowLiveQuestions: true,
  includeMiniDebate: true,
  includeTimedViva: true,
  includeSpotError: true,
  assessmentMinutes: 10,
  includeParentReport: true,
  includeNextWeekPlan: true,
  includeStudyCircle: true,
  studyCircleRole: 'captain',
  examMode: false,
  examDurationMinutes: 45,
};

export function loadForm(): ConfigureForm {
  if (typeof window === 'undefined') return defaultForm;
  try {
    const raw = localStorage.getItem(FORM_STORAGE_KEY);
    if (!raw) return defaultForm;
    return { ...defaultForm, ...JSON.parse(raw) };
  } catch {
    return defaultForm;
  }
}

export function saveForm(form: Partial<ConfigureForm>) {
  if (typeof window === 'undefined') return;
  try {
    const current = loadForm();
    localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify({ ...current, ...form }));
  } catch {
    /* ignore */
  }
}
