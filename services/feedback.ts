import {
  addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db, auth, loginAnonymously } from '../firebase';
import type { QuizQuestion } from '../types';

export type ReportReason = 'wrong_answer' | 'unclear' | 'out_of_syllabus' | 'typo' | 'other';

export interface FeedbackContext {
  board?: string;
  gradeLevel?: string;
  subject?: string;
  topic?: string;
  level?: number;
  source?: 'ai' | 'offline' | 'classroom';
  provider?: string;
}

export interface FeedbackItem {
  id: string;
  kind: 'report' | 'rating';
  reason?: string;
  rating?: number;
  questionText?: string;
  options?: string[];
  correctIndex?: number;
  board?: string;
  gradeLevel?: string;
  subject?: string;
  topic?: string;
  level?: number;
  score?: number;
  total?: number;
  source?: string;
  provider?: string;
  createdAtMs: number;
}

const COLLECTION = 'questionFeedback';
const clip = (v: unknown, n: number) => String(v ?? '').slice(0, n);

async function ensureAuth() {
  let user = auth.currentUser;
  if (!user) user = await loginAnonymously();
  return user;
}

/** Minimum data only: question + reason + syllabus context. No name, email or free text. */
export async function submitQuestionReport(
  question: QuizQuestion,
  reason: ReportReason,
  ctx: FeedbackContext = {},
): Promise<void> {
  const user = await ensureAuth();
  await addDoc(collection(db, COLLECTION), {
    kind: 'report',
    reason,
    reporterUid: user.uid,
    questionText: clip(question.text || question.question, 1000),
    options: (question.options || []).slice(0, 4).map(o => clip(o, 300)),
    correctIndex: Math.min(3, Math.max(0, Number(question.correctIndex) || 0)),
    topicTag: clip(question.topicTag || question.chapterTag, 80),
    board: clip(ctx.board, 40),
    gradeLevel: clip(ctx.gradeLevel, 10),
    subject: clip(ctx.subject, 60),
    topic: clip(ctx.topic, 120),
    level: Math.min(20, Math.max(1, Math.round(ctx.level || 1))),
    source: ctx.source || 'ai',
    provider: clip(ctx.provider || 'unknown', 30),
    createdAt: serverTimestamp(),
  });
}

export async function submitRoundRating(
  rating: number,
  ctx: FeedbackContext & { score?: number; total?: number } = {},
): Promise<void> {
  const user = await ensureAuth();
  await addDoc(collection(db, COLLECTION), {
    kind: 'rating',
    rating: Math.min(5, Math.max(1, Math.round(rating))),
    reporterUid: user.uid,
    board: clip(ctx.board, 40),
    gradeLevel: clip(ctx.gradeLevel, 10),
    subject: clip(ctx.subject, 60),
    topic: clip(ctx.topic, 120),
    level: Math.min(20, Math.max(1, Math.round(ctx.level || 1))),
    score: Math.max(0, Math.round(ctx.score || 0)),
    total: Math.max(0, Math.round(ctx.total || 0)),
    source: ctx.source || 'ai',
    provider: clip(ctx.provider || 'unknown', 30),
    createdAt: serverTimestamp(),
  });
}

export async function listFeedback(max = 200): Promise<FeedbackItem[]> {
  const snap = await getDocs(query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), limit(max)));
  return snap.docs.map(d => {
    const data: any = d.data();
    return {
      id: d.id,
      kind: data.kind === 'rating' ? 'rating' : 'report',
      reason: data.reason,
      rating: data.rating,
      questionText: data.questionText,
      options: Array.isArray(data.options) ? data.options.map(String) : undefined,
      correctIndex: data.correctIndex,
      board: data.board,
      gradeLevel: data.gradeLevel,
      subject: data.subject,
      topic: data.topic || data.topicTag,
      level: data.level,
      score: data.score,
      total: data.total,
      source: data.source,
      provider: data.provider,
      createdAtMs: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0,
    } as FeedbackItem;
  });
}

export async function deleteFeedback(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
