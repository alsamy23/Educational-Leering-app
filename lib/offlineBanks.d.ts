import type { QuizQuestion } from '../types';

export interface OfflineBank {
  id: string;
  classLevel: string | null;
  subject: string;
  title: string;
  match: string[];
  questions: QuizQuestion[];
}
export declare const OFFLINE_BANKS: OfflineBank[];
export declare function normalizeSubject(subject: string): string;
export declare function getOfflineBank(input?: {
  classLevel?: string; subject?: string; topic?: string;
}): OfflineBank | null;
export declare function findBankByTopic(topic: string): OfflineBank | null;
