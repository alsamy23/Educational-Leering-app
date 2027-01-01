export interface DailyItem {
  id: string;
  slug: string;
  classLevel: string;
  subject: string;
  topic: string;
  marks: number;
  type: string;
  q: string;
  skeleton: string;
  budget: string;
  budgetMinutes: number;
  topicUrl: string;
  challengeUrl: string;
}

export interface DailyGroup {
  marks: number;
  budget: string;
  budgetMinutes: number;
  items: DailyItem[];
}

export interface DailyBoard20 {
  dateKey: string;
  dateLabel: string;
  classLevel: string;
  subject: string;
  setKey: string;
  poolSize: number;
  items: DailyItem[];
  groups: DailyGroup[];
  totalMarks: number;
  totalBudgetMinutes: number;
  topics: string[];
}

export interface StreakInfo {
  streak: number;
  doneToday: boolean;
  totalDone: number;
}

export const DAILY_PATH: string;
export const DAILY_SITE_URL: string;
export const DAILY_SUBJECTS: Record<string, string[]>;
export const DAILY_STREAMS: Record<string, { label: string; subjects: string[] }[]>;
export const DAILY_COVERAGE_GAPS: Record<string, string[]>;
export const dailyStreamLabel: (classLevel: string, subject: string) => string;
export const DAILY_DEFAULT: { classLevel: string; subject: string };
export const subjectSlug: (subject: string) => string;
export const resolveDailySelection: (
  classLevel?: string,
  subject?: string
) => { classLevel: string; subject: string };
export const dailySelectionUrl: (classLevel: string, subject: string) => string;
export const DAILY_MARKS_DISTRIBUTION: { marks: number; count: number }[];
export const DAILY_BUDGET_MINUTES: Record<number, number>;
export const DAILY_TOTAL_MARKS: number;
export const DAILY_TOTAL_BUDGET_MINUTES: number;
export const DAILY_POOL: DailyItem[];
export const dailyPoolCounts: () => Record<string, number>;
export const istDateKey: (date?: Date) => string;
export const isDateKey: (value: unknown) => boolean;
export const addDaysToKey: (dateKey: string, days: number) => string;
export const formatDateKey: (dateKey: string) => string;
export const getDailyBoard20: (
  dateKey?: string,
  classLevel?: string,
  subject?: string
) => DailyBoard20;
export const computeStreak: (doneDates: string[], todayKey?: string) => StreakInfo;
export const dailyShareText: (daily: DailyBoard20, streak?: number) => string;
export const dailyWhatsAppUrl: (daily: DailyBoard20, streak?: number) => string;
