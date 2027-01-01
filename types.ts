export enum QuestionType {
  MCQ = 'MCQ',
  WORD_PROBLEM = 'WORD_PROBLEM',
  CASE_STUDY = 'CASE_STUDY',
  VISUAL_ANALYSIS = 'VISUAL_ANALYSIS'
}

export enum StudyFocus {
  SYLLABUS = 'Syllabus',
  PATTERN = 'Exam Pattern',
  TOPICS = 'Specific Topics'
}

export interface TestRecord {
  topic: string;
  score: number;
  total: number;
  date: string;
  type: 'individual' | 'classroom';
  subject: string;
  grade?: string;
  section?: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  content: string;
  timestamp: number;
}

export interface MissedQuestionRecord {
  id: string;
  question: QuizQuestion;
  selectedOptionIndex: number | null;
  topic: string;
  subject: string;
  gradeLevel?: string;
  chapterTag?: string;
  missedAt: string;
  attempts: number;
}

export interface TopicAccuracyStat {
  topic: string;
  correct: number;
  total: number;
}

export interface UserProfile {
  name: string;
  gradeLevel: string;
  section?: string;
  subject: string;
  board?: string; // e.g. CBSE, ICSE, State Board, IB, Cambridge, Other / Not sure, or Course/Exam
  boardState?: string; // State selected when educationLevel === 'School' and board === 'State Board'
  boardPattern?: string; // e.g. 'Mixed Board Pattern', 'MCQ Focus', 'Assertion-Reasoning Focus', 'Case Study & Passage-Based Focus', 'Competency & Application Focus'
  focus: StudyFocus;
  topic: string;
  level: number; // Progressive level for current active session (starts at 1)
  highestLevel?: number; // Highest progressive level achieved across sessions
  totalQuizzes: number;
  totalPoints: number;
  testHistory?: TestRecord[];
  missedQuestions?: MissedQuestionRecord[];
  topicStats?: Record<string, TopicAccuracyStat>;
  progressMap?: Record<string, number>;
  role?: 'admin' | 'user';
  isGuest?: boolean;
  educationLevel?: 'School' | 'College' | 'Competitive' | 'Personal';
}

export interface QuizQuestion {
  id: number;
  type: QuestionType;
  text: string;
  question?: string;
  topicTag?: string;
  chapterTag?: string;
  contextMaterial?: string; // Holds the Case Study text or Image Description
  options: string[];
  correctIndex: number;
  explanation: string;
  stepByStepSolution?: string;
  commonMistakeNote?: string;
  inquiryPrompt?: string; // A challenge or question for the student to explore further
}

export interface QuizSession {
  profile: UserProfile;
  questions: QuizQuestion[];
  userAnswers: (number | null)[];
  answerTimes?: (number | null)[];
  score: number;
  questionTimer?: number; // in seconds
  sourceTitles?: string[];
  isMistakeRetry?: boolean;
}

export enum DifficultyLevel {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  DEFAULT = 'Default'
}

export interface Group {
  id: string;
  name: string;
  score: number;
  members: string[];
  difficulty?: DifficultyLevel;
}

export interface ClassroomSession {
  id: string;
  groups: Group[];
  currentGroupIndex: number;
  subject: string;
  gradeLevel: string;
  section: string;
  topic: string;
  isStarted: boolean;
  questionTimer?: number; // in seconds
  sourceTitles?: string[];
}

export enum AppScreen {
  LANDING = 'LANDING',
  SIGN_IN = 'SIGN_IN',
  ENTRY = 'ENTRY',
  CLASSROOM_SETUP = 'CLASSROOM_SETUP',
  LOADING = 'LOADING',
  QUIZ = 'QUIZ',
  RESULTS = 'RESULTS',
  LEADERBOARD = 'LEADERBOARD',
  API_KEY_REQUIRED = 'API_KEY_REQUIRED',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  PROGRESS = 'PROGRESS',
  SEO_PILOT = 'SEO_PILOT',
  LEGAL_ABOUT = 'LEGAL_ABOUT',
  LEGAL_PRIVACY = 'LEGAL_PRIVACY',
  LEGAL_TERMS = 'LEGAL_TERMS',
  LEGAL_REWARDS = 'LEGAL_REWARDS',
  NOT_FOUND = 'NOT_FOUND',
  CLASSROOM_LINK = 'CLASSROOM_LINK',
  FEEDBACK_ADMIN = 'FEEDBACK_ADMIN',
  CASE_STUDY = 'CASE_STUDY',
  DAILY_BOARD_20 = 'DAILY_BOARD_20',
  FOUNDER_CRM = 'FOUNDER_CRM'
}
