export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'todo' | 'attempted' | 'solved' | 'revisit';
export type ThemePreference = 'light' | 'dark' | 'system';
export type BootAnimationPreference = 'every-load' | 'once-per-session' | 'off';
export type ThreeDEffectsPreference = 'full' | 'reduced' | 'off';
export type Boot3DFinalePreference = boolean;
export type QuestionCategory = 'aptitude' | 'coding' | 'technical' | 'HR';

export interface Problem {
  id: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  tags: string[];
  url: string;
}

export interface CompanyQuestion {
  id: string;
  title: string;
  category: QuestionCategory;
  answer: string;
  tip: string;
}

export interface Company {
  id: string;
  name: string;
  sector: string;
  description: string;
  eligibility: string;
  process: string[];
  questions: CompanyQuestion[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  section: string;
}

export interface Quiz {
  id: string;
  title: string;
  category: string;
  durationMinutes: number;
  questions: QuizQuestion[];
}

export interface StudyTask {
  id: string;
  title: string;
  date: string;
  durationMinutes: number;
  done: boolean;
  source?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  submittedAt: string;
  answers: Record<string, number>;
  durationSeconds: number;
  score: number;
  total: number;
  questionTimes?: Record<string, number>;
}

export type CompanyQuestionResult = 'known' | 'practice';

export interface QuizSession {
  quizId: string;
  answers: Record<string, number>;
  flagged: string[];
  startedAt: string;
  expiresAt: string;
  activeQuestion?: number;
  questionTimes?: Record<string, number>;
  visited?: string[];
}

export interface Profile {
  name: string;
  branch: string;
  targetCompanies: string[];
  driveDate: string;
}
