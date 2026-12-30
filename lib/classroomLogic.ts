// Pure helpers for classroom challenge links (no Firebase imports, unit-testable).

export interface ClassroomResultLike {
  studentName: string;
  classLabel: string;
  score: number;
  total: number;
  totalTimeSec: number;
  missedTags: string[];
  submittedAtMs: number;
}

export const CLASSROOM_TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** Unguessable link token: 24 random bytes, base64url (~192 bits). */
export function newClassroomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isClassroomExpired(expiresAtMs: number, nowMs = Date.now()): boolean {
  return !Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs;
}

export function clampExpiryDays(days: number): number {
  if (!Number.isFinite(days)) return 7;
  return Math.min(30, Math.max(1, Math.round(days)));
}

/** Teacher-only ordering: score desc, then faster time, then earliest submit. */
export function sortClassroomResults<T extends ClassroomResultLike>(results: T[]): T[] {
  return [...results].sort((a, b) =>
    b.score - a.score ||
    a.totalTimeSec - b.totalTimeSec ||
    a.submittedAtMs - b.submittedAtMs
  );
}

export interface WeakTopicCount { tag: string; missed: number; students: number }

export function aggregateWeakTopics(results: ClassroomResultLike[]): WeakTopicCount[] {
  const map = new Map<string, WeakTopicCount>();
  for (const r of results) {
    const seen = new Set<string>();
    for (const raw of r.missedTags || []) {
      const tag = String(raw || '').trim().slice(0, 80);
      if (!tag) continue;
      const entry = map.get(tag) || { tag, missed: 0, students: 0 };
      entry.missed += 1;
      if (!seen.has(tag)) { entry.students += 1; seen.add(tag); }
      map.set(tag, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.missed - a.missed || b.students - a.students || a.tag.localeCompare(b.tag));
}

export function classroomSummary(results: ClassroomResultLike[]) {
  const n = results.length;
  if (n === 0) return { students: 0, avgScorePct: 0, avgTimeSec: 0, fullMarks: 0 };
  const pct = results.reduce((s, r) => s + (r.total > 0 ? (r.score / r.total) * 100 : 0), 0) / n;
  const time = results.reduce((s, r) => s + (Number(r.totalTimeSec) || 0), 0) / n;
  return {
    students: n,
    avgScorePct: Math.round(pct),
    avgTimeSec: Math.round(time),
    fullMarks: results.filter(r => r.total > 0 && r.score === r.total).length,
  };
}

export function sanitizeStudentName(name: string): string {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function resultsToCsv(results: ClassroomResultLike[]): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [
    ['Student', 'Class', 'Score', 'Total', 'Time (sec)', 'Weak topics', 'Submitted'].join(','),
    ...sortClassroomResults(results).map(r => [
      esc(r.studentName), esc(r.classLabel), r.score, r.total, r.totalTimeSec,
      esc((r.missedTags || []).join('; ')),
      esc(new Date(r.submittedAtMs).toISOString()),
    ].join(',')),
  ];
  return rows.join('\n');
}
