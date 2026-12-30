import type { QuizQuestion } from '../types';

export interface TopicLockResult {
  ok: boolean;
  domain: string | null;
  relevant: QuizQuestion[];
  relevantCount: number;
  total: number;
  offTopicIndexes: number[];
  label: string;
}
export declare function normalizeText(s: unknown): string;
export declare function topicKeywords(topic: string): string[];
export declare const DOMAIN_MARKERS: Record<string, string[]>;
export declare function detectDomain(input?: { subject?: string; topic?: string }): string | null;
export declare function validateTopicLock(
  questions: QuizQuestion[],
  input?: { subject?: string; topic?: string; gradeLevel?: string }
): TopicLockResult;
export interface PeBank { id: string; title: string; match: string[]; questions: QuizQuestion[] }
export declare const PE_BANKS: PeBank[];
export declare function getPeBank(topic: string): PeBank | null;
export declare function isPeSubject(subject: string): boolean;
