export interface CaseSubpart {
  q: string;
  options: string[];
  answer: number;
  why: string;
  tag: string;
}

export interface CaseSet {
  id: string;
  topicSlug: string;
  classLevel: string;
  subject: string;
  topic: string;
  title: string;
  stimulus: string;
  subparts: CaseSubpart[];
}

export interface CaseResult {
  totalMarks: number;
  marksEarned: number;
  attempted: number;
  accuracyPct: number;
  secondsUsed: number;
  budgetSeconds: number;
  withinBudget: boolean;
  paceSecPerMark: number;
  marksPerMinute: number;
  marksAtRisk: number;
  weakTags: string[];
  slowTags: string[];
  nextFocus: string[];
  verdict: string;
}

export const CASE_BUDGET_SECONDS_PER_MARK: number;
export const CASE_READING_TARGET_SECONDS: number;
export const CASE_SETS: CaseSet[];
export const getCaseSet: (id: string) => CaseSet | null;
export const getCaseSetByTopicSlug: (slug: string) => CaseSet | null;
export const computeCaseResult: (
  caseSet: CaseSet,
  answers: (number | null)[],
  perPartSeconds: number[],
  secondsUsed: number
) => CaseResult;
