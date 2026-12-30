import {
  collection, doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs,
  query, where, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db, auth, loginAnonymously } from '../firebase';
import type { QuizQuestion } from '../types';
import { newClassroomToken, clampExpiryDays, sanitizeStudentName } from '../lib/classroomLogic';

export interface ClassroomChallenge {
  id: string;
  ownerUid: string;
  teacherName: string;
  board: string;
  gradeLevel: string;
  section: string;
  classLabel: string;
  subject: string;
  topic: string;
  timerSec: number;
  questionCount: number;
  questions: QuizQuestion[];
  questionSource: 'ai' | 'offline';
  status: 'open' | 'closed';
  createdAtMs: number;
  expiresAtMs: number;
}

export interface ClassroomResult {
  id: string;
  studentName: string;
  classLabel: string;
  score: number;
  total: number;
  totalTimeSec: number;
  missedTags: string[];
  submittedAtMs: number;
}

const COLLECTION = 'classroomChallenges';

function toMs(v: unknown): number {
  if (v instanceof Timestamp) return v.toMillis();
  if (v && typeof v === 'object' && 'seconds' in (v as any)) return Number((v as any).seconds) * 1000;
  return Number(v) || 0;
}

function mapChallenge(id: string, data: any): ClassroomChallenge {
  return {
    id,
    ownerUid: String(data.ownerUid || ''),
    teacherName: String(data.teacherName || 'Teacher'),
    board: String(data.board || 'CBSE'),
    gradeLevel: String(data.gradeLevel || ''),
    section: String(data.section || ''),
    classLabel: String(data.classLabel || ''),
    subject: String(data.subject || ''),
    topic: String(data.topic || ''),
    timerSec: Number(data.timerSec) || 45,
    questionCount: Number(data.questionCount) || (Array.isArray(data.questions) ? data.questions.length : 0),
    questions: Array.isArray(data.questions) ? data.questions : [],
    questionSource: data.questionSource === 'offline' ? 'offline' : 'ai',
    status: data.status === 'closed' ? 'closed' : 'open',
    createdAtMs: toMs(data.createdAt),
    expiresAtMs: toMs(data.expiresAt),
  };
}

/** Keep stored questions small and rule-valid: only fields the player needs. */
function slimQuestion(q: QuizQuestion, i: number) {
  return {
    id: i + 1,
    type: String(q.type || 'MCQ').slice(0, 30),
    text: String(q.text || q.question || '').slice(0, 1200),
    ...(q.contextMaterial ? { contextMaterial: String(q.contextMaterial).slice(0, 2000) } : {}),
    options: (q.options || []).slice(0, 4).map(o => String(o).slice(0, 400)),
    correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
    explanation: String(q.explanation || '').slice(0, 1200),
    topicTag: String(q.topicTag || q.chapterTag || '').slice(0, 80),
  };
}

export async function createClassroomChallenge(input: {
  board: string; gradeLevel: string; section: string; subject: string; topic: string;
  timerSec: number; expiryDays: number; questions: QuizQuestion[]; questionSource: 'ai' | 'offline';
}): Promise<ClassroomChallenge> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) throw new Error('TEACHER_LOGIN_REQUIRED');
  const questions = input.questions.slice(0, 10).map(slimQuestion).filter(q => q.text && q.options.length >= 2);
  if (questions.length < 3) throw new Error('NOT_ENOUGH_QUESTIONS');
  const id = newClassroomToken();
  const classLabel = `Class ${input.gradeLevel}${input.section ? `-${input.section}` : ''}`.slice(0, 20);
  const expiresAtMs = Date.now() + clampExpiryDays(input.expiryDays) * 24 * 60 * 60 * 1000;
  const payload = {
    ownerUid: user.uid,
    teacherName: String(user.displayName || 'Teacher').slice(0, 60),
    board: input.board.slice(0, 40),
    gradeLevel: input.gradeLevel.slice(0, 10),
    section: input.section.slice(0, 10),
    classLabel,
    subject: input.subject.slice(0, 60),
    topic: input.topic.slice(0, 120),
    timerSec: Math.min(180, Math.max(10, Math.round(input.timerSec) || 45)),
    questionCount: questions.length,
    questions,
    questionSource: input.questionSource,
    status: 'open' as const,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(expiresAtMs),
  };
  await setDoc(doc(db, COLLECTION, id), payload);
  return mapChallenge(id, { ...payload, createdAt: Timestamp.now() });
}

export async function getClassroomChallenge(id: string): Promise<ClassroomChallenge | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  return snap.exists() ? mapChallenge(snap.id, snap.data()) : null;
}

export async function listMyClassroomChallenges(): Promise<ClassroomChallenge[]> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) return [];
  const snap = await getDocs(query(collection(db, COLLECTION), where('ownerUid', '==', user.uid)));
  return snap.docs.map(d => mapChallenge(d.id, d.data()))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function setClassroomStatus(id: string, status: 'open' | 'closed'): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), { status });
}

export async function deleteClassroomChallenge(id: string): Promise<void> {
  const results = await getDocs(collection(db, COLLECTION, id, 'results'));
  await Promise.all(results.docs.map(d => deleteDoc(d.ref)));
  await deleteDoc(doc(db, COLLECTION, id));
}

/** Students play as guests: silent anonymous auth, name + class only. One result per guest identity. */
export async function submitClassroomResult(challenge: ClassroomChallenge, input: {
  studentName: string; classLabel: string; score: number; totalTimeSec: number; missedTags: string[];
}): Promise<'submitted' | 'already'> {
  let user = auth.currentUser;
  if (!user) user = await loginAnonymously();
  const ref = doc(db, COLLECTION, challenge.id, 'results', user.uid);
  const existing = await getDoc(ref).catch(() => null);
  if (existing?.exists()) return 'already';
  await setDoc(ref, {
    studentName: sanitizeStudentName(input.studentName),
    classLabel: String(input.classLabel || challenge.classLabel).slice(0, 20),
    score: Math.min(challenge.questionCount, Math.max(0, Math.round(input.score))),
    total: challenge.questionCount,
    totalTimeSec: Math.min(3600, Math.max(0, Math.round(input.totalTimeSec))),
    missedTags: input.missedTags.slice(0, 10).map(t => String(t).slice(0, 80)),
    submittedAt: serverTimestamp(),
  });
  return 'submitted';
}

export async function listClassroomResults(challengeId: string): Promise<ClassroomResult[]> {
  const snap = await getDocs(collection(db, COLLECTION, challengeId, 'results'));
  return snap.docs.map(d => {
    const data: any = d.data();
    return {
      id: d.id,
      studentName: String(data.studentName || 'Student'),
      classLabel: String(data.classLabel || ''),
      score: Number(data.score) || 0,
      total: Number(data.total) || 0,
      totalTimeSec: Number(data.totalTimeSec) || 0,
      missedTags: Array.isArray(data.missedTags) ? data.missedTags.map(String) : [],
      submittedAtMs: toMs(data.submittedAt),
    };
  });
}

export function classroomLink(id: string): string {
  return `${window.location.origin}/classroom/${id}`;
}
