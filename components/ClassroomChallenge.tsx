import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, CheckCircle, Clock, Copy, Download, Link2, Lock, Play,
  QrCode, RefreshCw, Share2, ShieldCheck, Trophy, Users, XCircle,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { Button } from './Button';
import { trackActivity } from '../services/activity';
import { ReportQuestionButton } from './FeedbackWidgets';
import { DifficultyLevel, QuestionType, StudyFocus, type QuizQuestion, type UserProfile } from '../types';
import { generateQuizQuestions, generateOfflineQuizQuestions, validateTopicLock } from '../services/geminiService';
import { findBankByTopic, normalizeSubject } from '../lib/offlineBanks';
import {
  createClassroomChallenge, getClassroomChallenge, listMyClassroomChallenges,
  listClassroomResults, setClassroomStatus, deleteClassroomChallenge,
  submitClassroomResult, classroomLink,
  type ClassroomChallenge, type ClassroomResult,
} from '../services/classroomChallenge';
import {
  aggregateWeakTopics, classroomSummary, isClassroomExpired, resultsToCsv,
  sanitizeStudentName, sortClassroomResults, CLASSROOM_TOKEN_RE,
} from '../lib/classroomLogic';

interface Props {
  token?: string;
  currentUser: FirebaseUser | null;
  authLoading: boolean;
  profile: UserProfile;
  onGoogleLogin: () => void;
  onBack: () => void;
  onOpenChallenge: (id: string) => void;
}

const card = 'bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[10px] border-t-[#1e3a8a] rounded-3xl p-5 md:p-8 shadow-xl space-y-5 text-left';
const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-[#1e3a8a]';
const labelCls = 'block text-[11px] font-headline font-black uppercase tracking-widest text-slate-500 mb-1';

function friendlyError(err: any): string {
  const msg = String(err?.message || err || '');
  if (msg.includes('TEACHER_LOGIN_REQUIRED')) return 'Please continue with Google first. Only the teacher who creates a challenge can see class results.';
  if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
    return 'This challenge is not available. It may have expired, been closed, or the link is incorrect. Please ask your teacher for a fresh link.';
  }
  return msg.slice(0, 240) || 'Something went wrong. Please try again.';
}

export const ClassroomChallengePage: React.FC<Props> = ({
  token, currentUser, authLoading, profile, onGoogleLogin, onBack, onOpenChallenge,
}) => {
  const isTeacher = Boolean(currentUser && !currentUser.isAnonymous);
  useEffect(() => { if (!token) trackActivity('classroom_teacher_view'); }, [token]);
  const [challenge, setChallenge] = useState<ClassroomChallenge | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);
  const [myChallenges, setMyChallenges] = useState<ClassroomChallenge[]>([]);
  const [results, setResults] = useState<ClassroomResult[] | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  // Teacher create form
  const [board, setBoard] = useState(profile.board || 'CBSE');
  const [gradeLevel, setGradeLevel] = useState(/^\d+$/.test(profile.gradeLevel || '') ? profile.gradeLevel : '10');
  const [section, setSection] = useState(profile.section || '');
  const [subject, setSubject] = useState(profile.subject || 'Science');
  const [topic, setTopic] = useState(profile.topic || '');
  const [timerSec, setTimerSec] = useState(45);
  const [expiryDays, setExpiryDays] = useState(7);
  const [draft, setDraft] = useState<{ questions: QuizQuestion[]; source: 'ai' | 'offline'; lockLabel: string } | null>(null);

  // Student play state
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [playing, setPlaying] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(45);
  const [finished, setFinished] = useState<{ score: number; totalTimeSec: number; already: boolean; saveFailed: boolean } | null>(null);
  const startedAtRef = useRef(0);
  const questionStartRef = useRef(0);
  const answerTimesRef = useRef<number[]>([]);

  useEffect(() => {
    document.title = token ? 'Classroom Challenge | ScholarEarn' : 'Teacher Classroom Challenge Link | ScholarEarn';
  }, [token]);

  const loadChallenge = useCallback(async () => {
    if (!token) return;
    if (!CLASSROOM_TOKEN_RE.test(token)) { setError('This challenge link is not valid. Please ask your teacher for the correct link.'); setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      const found = await getClassroomChallenge(token);
      if (!found) setError('This challenge was not found. It may have been deleted. Please ask your teacher for a fresh link.');
      else { setChallenge(found); setStudentClass(found.classLabel); }
    } catch (err) { setError(friendlyError(err)); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { void loadChallenge(); }, [loadChallenge]);

  const isOwner = Boolean(challenge && currentUser && challenge.ownerUid === currentUser.uid);
  const expired = challenge ? isClassroomExpired(challenge.expiresAtMs) : false;

  const refreshMine = useCallback(async () => {
    if (!isTeacher) return;
    try { setMyChallenges(await listMyClassroomChallenges()); } catch { /* list is optional */ }
  }, [isTeacher]);

  useEffect(() => { if (!token) void refreshMine(); }, [token, refreshMine]);

  const refreshResults = useCallback(async () => {
    if (!challenge || !isOwner) return;
    try { setResults(await listClassroomResults(challenge.id)); }
    catch (err) { setError(friendlyError(err)); }
  }, [challenge, isOwner]);

  useEffect(() => { void refreshResults(); }, [refreshResults]);

  useEffect(() => {
    if (!challenge) { setQrUrl(''); return; }
    let cancelled = false;
    import('qrcode')
      .then(QR => QR.toDataURL(classroomLink(challenge.id), { width: 320, margin: 2 }))
      .then(url => { if (!cancelled) setQrUrl(url); })
      .catch(() => { if (!cancelled) setQrUrl(''); });
    return () => { cancelled = true; };
  }, [challenge]);

  const generateDraft = async () => {
    if (!topic.trim()) { setError('Enter the topic for this challenge.'); return; }
    // Subject/topic mismatch guard (all subjects): if this topic belongs
    // to a known bank for another class/subject, say so instead of
    // generating mismatched questions.
    const knownBank = findBankByTopic(topic.trim());
    const scienceSub = knownBank?.subject === 'Science'
      && ['physics', 'chemistry', 'biology'].includes(normalizeSubject(subject));
    if (knownBank && !scienceSub && normalizeSubject(knownBank.subject) !== normalizeSubject(subject)) {
      setError(`"${topic.trim()}" is a ${knownBank.subject} topic, but the subject is set to "${subject}". Change the subject to ${knownBank.subject}, then generate again.`);
      return;
    }
    setBusy(true); setError(null); setDraft(null);
    const draftProfile: UserProfile = {
      ...profile, educationLevel: 'School', board, gradeLevel, section,
      subject, topic: topic.trim(), focus: StudyFocus.TOPICS, level: 1,
    };
    const lockInput = { subject, topic: topic.trim(), gradeLevel };
    let lastError: any = null;
    // Two AI attempts: generation can be slow or briefly unavailable.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const questions = await generateQuizQuestions(draftProfile, false, undefined, topic.trim(), DifficultyLevel.DEFAULT, 0, undefined, undefined, undefined, [], [], undefined, timerSec);
        const lock = validateTopicLock(questions, lockInput);
        if (lock.relevantCount >= 5) {
          setDraft({ questions: lock.relevant.slice(0, 5), source: 'ai', lockLabel: lock.label });
          setBusy(false); return;
        }
        lastError = new Error(`AI returned only ${lock.relevantCount} on-topic questions for ${lock.label}.`);
      } catch (err) { lastError = err; }
    }
    // Offline fallback ONLY if a bank matches this class/subject/topic.
    const offline = generateOfflineQuizQuestions(draftProfile, topic.trim());
    const offlineLock = validateTopicLock(offline, lockInput);
    if (offline.length >= 5 && offlineLock.ok) {
      setDraft({ questions: offline.slice(0, 5), source: 'offline', lockLabel: offlineLock.label });
    } else {
      // Block publish honestly — never substitute unrelated questions.
      setError(`Could not generate on-topic questions for Class ${gradeLevel} ${subject} — ${topic.trim()}. ${String(lastError?.message || 'Live AI was unavailable.')} No offline set exists for this exact topic yet, so publishing is blocked. Please tap Generate again in a few seconds.`);
    }
    setBusy(false);
  };

  const publish = async () => {
    if (!draft) return;
    const lock = validateTopicLock(draft.questions, { subject, topic: topic.trim(), gradeLevel });
    if (draft.questions.length < 5 || !lock.ok) {
      setError(`Publishing blocked: questions do not all match ${lock.label}. Please regenerate.`);
      return;
    }
    setBusy(true); setError(null);
    try {
      const created = await createClassroomChallenge({
        board, gradeLevel, section: section.trim().toUpperCase(), subject,
        topic: topic.trim(), timerSec, expiryDays,
        questions: draft.questions, questionSource: draft.source,
      });
      trackActivity('classroom_challenge_created', { subject, topic: topic.trim(), class: `Class ${gradeLevel}`, board });
      onOpenChallenge(created.id);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  };

  const copyLink = async () => {
    if (!challenge) return;
    try { await navigator.clipboard.writeText(classroomLink(challenge.id)); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError('Copy failed. Long-press the link to copy it manually.'); }
  };

  const shareLink = async () => {
    if (!challenge) return;
    const url = classroomLink(challenge.id);
    const text = `${challenge.classLabel} ${challenge.subject} challenge: ${challenge.topic}. Open the link, enter your name and class, and answer before the timer ends.`;
    if (navigator.share) { try { await navigator.share({ title: 'ScholarEarn Classroom Challenge', text, url }); return; } catch { /* fall through */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  };

  const finishRound = useCallback(async (finalAnswers: (number | null)[]) => {
    if (!challenge) return;
    const score = challenge.questions.reduce((s, q, i) => s + (finalAnswers[i] === q.correctIndex ? 1 : 0), 0);
    const totalTimeSec = Math.round(answerTimesRef.current.reduce((a, b) => a + b, 0));
    const missedTags = challenge.questions
      .filter((q, i) => finalAnswers[i] !== q.correctIndex)
      .map(q => q.topicTag || q.chapterTag || challenge.topic);
    setPlaying(false);
    let already = false; let saveFailed = false;
    try {
      const outcome = await submitClassroomResult(challenge, {
        studentName, classLabel: studentClass || challenge.classLabel, score, totalTimeSec, missedTags,
      });
      already = outcome === 'already';
    } catch { saveFailed = true; }
    setFinished({ score, totalTimeSec, already, saveFailed });
  }, [challenge, studentName, studentClass]);

  const answerQuestion = useCallback((choice: number | null) => {
    if (!challenge || !playing) return;
    answerTimesRef.current[qIndex] = Math.min(challenge.timerSec, (Date.now() - questionStartRef.current) / 1000);
    const next = [...answers]; next[qIndex] = choice; setAnswers(next);
    if (qIndex + 1 >= challenge.questions.length) { void finishRound(next); return; }
    setQIndex(qIndex + 1);
    setTimeLeft(challenge.timerSec);
    questionStartRef.current = Date.now();
  }, [challenge, playing, qIndex, answers, finishRound]);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setTimeLeft(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [playing, qIndex]);

  useEffect(() => {
    if (playing && timeLeft === 0) answerQuestion(null);
  }, [playing, timeLeft, answerQuestion]);

  const startRound = () => {
    if (!challenge) return;
    if (!sanitizeStudentName(studentName)) { setError('Enter your name so your teacher can see your result.'); return; }
    setError(null);
    setAnswers(Array(challenge.questions.length).fill(null));
    answerTimesRef.current = [];
    setQIndex(0); setTimeLeft(challenge.timerSec);
    startedAtRef.current = Date.now(); questionStartRef.current = Date.now();
    setFinished(null); setPlaying(true);
  };

  const sortedResults = useMemo(() => sortClassroomResults(results || []), [results]);
  const weakTopics = useMemo(() => aggregateWeakTopics(results || []), [results]);
  const summary = useMemo(() => classroomSummary(results || []), [results]);

  const downloadCsv = () => {
    if (!challenge || !results) return;
    const blob = new Blob([resultsToCsv(results)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `scholarearn-classroom-${challenge.classLabel.replace(/\s+/g, '-')}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const header = (
    <a href="/" onClick={e => { e.preventDefault(); onBack(); }}
      className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200 cursor-pointer">
      <ArrowLeft className="w-4 h-4" /> Back to Home
    </a>
  );

  if (loading || authLoading) {
    return <div className="w-full max-w-2xl mx-auto space-y-4 pb-12">{header}<div className={card}><p className="font-bold">Loading classroom challenge…</p></div></div>;
  }

  // ---------- Teacher create / my challenges ----------
  if (!token) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4 pb-12">
        {header}
        <div className={card}>
          <div className="space-y-2 border-b border-[#e4dcc4] pb-4">
            <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> For Teachers
            </p>
            <h1 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a]">Classroom Challenge Link</h1>
            <p className="text-sm text-slate-600">
              Create one timed challenge for your class. Share one link or QR code. Students play as guests with
              name and class only — no student account. Results and weak topics are visible only to you.
              There is no public ranking of children.
            </p>
          </div>

          {error && <p className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold px-3 py-2">{error}</p>}

          {!isTeacher ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold flex items-start gap-2"><Lock className="w-4 h-4 mt-0.5 shrink-0" />
                Continue with Google as the teacher, so only you can see your class results.</p>
              <Button type="button" onClick={onGoogleLogin}><ShieldCheck className="w-4 h-4" /> Continue with Google</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><label className={labelCls}>Board</label>
                  <select className={inputCls} value={board} onChange={e => setBoard(e.target.value)}>
                    {['CBSE', 'ICSE', 'State Board', 'IB', 'Cambridge', 'Other / Not sure'].map(b => <option key={b}>{b}</option>)}
                  </select></div>
                <div><label className={labelCls}>Class</label>
                  <select className={inputCls} value={gradeLevel} onChange={e => setGradeLevel(e.target.value)}>
                    {[6, 7, 8, 9, 10, 11, 12].map(c => <option key={c} value={c}>Class {c}</option>)}
                  </select></div>
                <div><label className={labelCls}>Section</label>
                  <input className={inputCls} value={section} maxLength={10} placeholder="A" onChange={e => setSection(e.target.value)} /></div>
                <div><label className={labelCls}>Subject</label>
                  <input className={inputCls} value={subject} maxLength={60} list="classroom-subjects" onChange={e => { setSubject(e.target.value); setDraft(null); }} />
                  <datalist id="classroom-subjects">{['Physical Education','Mathematics','Science','Physics','Chemistry','Biology','English','Social Science','Hindi','Accountancy','Business Studies','Economics','Computer Science'].map(x => <option key={x} value={x} />)}</datalist></div>
                <div><label className={labelCls}>Seconds / question</label>
                  <select className={inputCls} value={timerSec} onChange={e => setTimerSec(Number(e.target.value))}>
                    {[30, 45, 60, 90].map(s => <option key={s} value={s}>{s} seconds</option>)}
                  </select></div>
                <div><label className={labelCls}>Link expires in</label>
                  <select className={inputCls} value={expiryDays} onChange={e => setExpiryDays(Number(e.target.value))}>
                    {[1, 3, 7, 14, 30].map(d => <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>)}
                  </select></div>
              </div>
              <div><label className={labelCls}>Topic</label>
                <input className={inputCls} value={topic} maxLength={120} placeholder="e.g. Light - Reflection and Refraction"
                  onChange={e => { setTopic(e.target.value); setDraft(null); }} /></div>

              {!draft ? (
                <Button type="button" disabled={busy} onClick={() => void generateDraft()}>
                  {busy ? 'Generating questions…' : 'Generate 5 Questions'}
                </Button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-bold">
                    Preview — check every question before sharing.
                    <span className="block text-emerald-700 font-semibold">Topic-lock checked: {draft.questions.length}/{draft.questions.length} questions match {draft.lockLabel}.</span>
                    {draft.source === 'offline' && <span className="block text-amber-700 font-semibold">Live AI was unavailable, so this is the built-in offline bank for this exact topic ({draft.lockLabel}) — not a generic set. Generate again for AI questions.</span>}
                  </p>
                  <ol className="space-y-3 list-decimal pl-5 text-sm">
                    {draft.questions.map((q, i) => (
                      <li key={i}>
                        <p className="font-semibold">{q.text || q.question}</p>
                        <p className="text-emerald-700 font-semibold">Answer: {q.options[q.correctIndex]}</p>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button type="button" disabled={busy} onClick={() => void publish()}>
                      <Link2 className="w-4 h-4" /> {busy ? 'Creating link…' : 'Publish Challenge Link'}
                    </Button>
                    <Button type="button" variant="outline" disabled={busy} onClick={() => void generateDraft()}>
                      <RefreshCw className="w-4 h-4" /> Regenerate
                    </Button>
                  </div>
                </div>
              )}

              {myChallenges.length > 0 && (
                <div className="space-y-2 border-t border-[#e4dcc4] pt-4">
                  <h2 className="font-headline font-extrabold text-[#1e3a8a]">My Challenges</h2>
                  {myChallenges.map(c => (
                    <button key={c.id} type="button" onClick={() => onOpenChallenge(c.id)}
                      className="w-full text-left rounded-xl border border-slate-200 bg-white px-3 py-2.5 hover:border-[#1e3a8a] cursor-pointer">
                      <span className="block text-sm font-bold">{c.classLabel} · {c.subject} — {c.topic}</span>
                      <span className="block text-xs text-slate-500">
                        {c.status === 'closed' ? 'Closed' : isClassroomExpired(c.expiresAtMs) ? 'Expired' : `Open until ${new Date(c.expiresAtMs).toLocaleDateString('en-IN')}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------- Challenge link: teacher results or student play ----------
  if (!challenge) {
    return <div className="w-full max-w-2xl mx-auto space-y-4 pb-12">{header}<div className={card}>
      <h1 className="text-xl font-headline font-extrabold text-[#1e3a8a]">Challenge Not Available</h1>
      <p className="text-sm font-semibold text-slate-600">{error || 'This challenge could not be loaded.'}</p>
    </div></div>;
  }

  const closedForStudents = challenge.status === 'closed' || expired;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4 pb-12">
      {header}
      <div className={card}>
        <div className="space-y-1 border-b border-[#e4dcc4] pb-4">
          <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> Classroom Challenge
          </p>
          <h1 className="text-2xl font-headline font-extrabold text-[#1e3a8a]">{challenge.topic}</h1>
          <p className="text-sm text-slate-600 font-semibold">
            {challenge.classLabel} · {challenge.subject} · {challenge.board} · {challenge.questionCount} questions · {challenge.timerSec} seconds each
          </p>
          <p className="text-xs text-slate-500">
            By {challenge.teacherName} · {closedForStudents ? 'This challenge is closed.' : `Open until ${new Date(challenge.expiresAtMs).toLocaleString('en-IN')}`}
          </p>
        </div>

        {error && <p className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold px-3 py-2">{error}</p>}

        {isOwner ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {qrUrl && <img src={qrUrl} alt="QR code for classroom challenge link" className="w-40 h-40 rounded-xl border border-slate-200 bg-white" />}
              <div className="space-y-2 flex-1 w-full">
                <p className="text-sm font-bold flex items-center gap-1.5"><QrCode className="w-4 h-4" /> Share with your class</p>
                <p className="text-xs break-all rounded-lg bg-white border border-slate-200 px-2 py-1.5">{classroomLink(challenge.id)}</p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => void copyLink()}><Copy className="w-4 h-4" /> {copied ? 'Copied' : 'Copy Link'}</Button>
                  <Button type="button" variant="outline" onClick={() => void shareLink()}><Share2 className="w-4 h-4" /> Share</Button>
                </div>
                <p className="text-xs text-slate-500">Students enter name and class only. Only you see the results below.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="sm:w-auto" onClick={() => void refreshResults()}><RefreshCw className="w-4 h-4" /> Refresh Results</Button>
              {results && results.length > 0 && (
                <Button type="button" variant="outline" className="sm:w-auto" onClick={downloadCsv}><Download className="w-4 h-4" /> Download CSV</Button>
              )}
              <Button type="button" variant="outline" className="sm:w-auto" disabled={busy}
                onClick={async () => { setBusy(true); try { await setClassroomStatus(challenge.id, challenge.status === 'open' ? 'closed' : 'open'); await loadChallenge(); } catch (e) { setError(friendlyError(e)); } finally { setBusy(false); } }}>
                {challenge.status === 'open' ? 'Close Challenge' : 'Reopen Challenge'}
              </Button>
              <Button type="button" variant="danger" className="sm:w-auto" disabled={busy}
                onClick={async () => {
                  if (!window.confirm('Delete this challenge and all student results? This cannot be undone.')) return;
                  setBusy(true);
                  try { await deleteClassroomChallenge(challenge.id); onBack(); }
                  catch (e) { setError(friendlyError(e)); setBusy(false); }
                }}>
                Delete
              </Button>
            </div>

            {results === null ? <p className="text-sm font-semibold">Loading results…</p> : results.length === 0 ? (
              <p className="text-sm font-semibold text-slate-600">No student has submitted yet. Share the link or QR code with your class.</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    [`${summary.students}`, 'Students'],
                    [`${summary.avgScorePct}%`, 'Average score'],
                    [`${summary.avgTimeSec}s`, 'Average time'],
                  ].map(([v, l]) => (
                    <div key={l} className="rounded-xl bg-white border border-slate-200 py-3">
                      <p className="text-lg font-headline font-extrabold text-[#1e3a8a]">{v}</p>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{l}</p>
                    </div>
                  ))}
                </div>

                {weakTopics.length > 0 && (
                  <div>
                    <h2 className="font-headline font-extrabold text-[#1e3a8a] mb-1">Weak Topics to Reteach</h2>
                    <ul className="text-sm space-y-1">
                      {weakTopics.slice(0, 8).map(w => (
                        <li key={w.tag} className="flex justify-between rounded-lg bg-white border border-slate-200 px-3 py-1.5">
                          <span className="font-semibold">{w.tag}</span>
                          <span className="text-slate-500">{w.students} student{w.students > 1 ? 's' : ''} · {w.missed} missed</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h2 className="font-headline font-extrabold text-[#1e3a8a] mb-1">Class Results <span className="text-xs text-slate-500 font-semibold">(teacher only)</span></h2>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
                        <th className="px-3 py-2">#</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Class</th>
                        <th className="px-3 py-2">Score</th><th className="px-3 py-2">Time</th>
                      </tr></thead>
                      <tbody>
                        {sortedResults.map((r, i) => (
                          <tr key={r.id} className="border-b border-slate-100 last:border-0">
                            <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                            <td className="px-3 py-2 font-semibold">{r.studentName}</td>
                            <td className="px-3 py-2">{r.classLabel}</td>
                            <td className="px-3 py-2 font-bold">{r.score}/{r.total}</td>
                            <td className="px-3 py-2">{r.totalTimeSec}s</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : finished ? (
          <div className="space-y-3 text-center">
            <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-headline font-extrabold text-[#1e3a8a]">Well done, {sanitizeStudentName(studentName)}!</h2>
            <p className="text-sm font-semibold">You scored {finished.score}/{challenge.questionCount} in {finished.totalTimeSec} seconds.</p>
            {finished.already && <p className="text-sm text-slate-600">You had already submitted this challenge, so your first result is kept for your teacher.</p>}
            {finished.saveFailed && <p className="text-sm font-semibold text-red-700">Your result could not be sent. Please show this screen to your teacher.</p>}
            {!finished.saveFailed && !finished.already && <p className="text-sm text-slate-600">Your result has been sent to your teacher.</p>}
            <div className="text-left space-y-2">
              {challenge.questions.map((q, i) => (
                <div key={i} className="rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm">
                  <p className="font-semibold flex gap-1.5">
                    {answers[i] === q.correctIndex
                      ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      : <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />}
                    {q.text}
                  </p>
                  <p className="text-slate-600 pl-6">Correct answer: <strong>{q.options[q.correctIndex]}</strong>{q.explanation ? ` — ${q.explanation}` : ''}</p>
                  <div className="pl-6 pt-1">
                    <ReportQuestionButton light question={q} ctx={{ board: challenge.board, gradeLevel: challenge.gradeLevel, subject: challenge.subject, topic: challenge.topic, source: 'classroom', provider: challenge.questionSource }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : playing ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Question {qIndex + 1} of {challenge.questions.length}</span>
              <span className={`flex items-center gap-1 ${timeLeft <= 10 ? 'text-red-600' : 'text-[#1e3a8a]'}`}>
                <Clock className="w-4 h-4" /> {timeLeft}s
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-[#b45309] transition-all duration-1000" style={{ width: `${(timeLeft / challenge.timerSec) * 100}%` }} />
            </div>
            {challenge.questions[qIndex]?.contextMaterial && (
              <p className="rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm whitespace-pre-wrap">{challenge.questions[qIndex].contextMaterial}</p>
            )}
            <p className="text-base md:text-lg font-bold">{challenge.questions[qIndex]?.text}</p>
            <div className="grid gap-2">
              {challenge.questions[qIndex]?.options.map((opt, i) => (
                <button key={i} type="button" onClick={() => answerQuestion(i)}
                  className="text-left rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-semibold hover:border-[#1e3a8a] active:scale-[0.99] cursor-pointer">
                  <span className="font-headline font-black text-[#b45309] mr-2">{'ABCD'[i]}.</span>{opt}
                </button>
              ))}
            </div>
          </div>
        ) : closedForStudents ? (
          <p className="text-sm font-semibold text-slate-600">This challenge is closed. Please ask your teacher for a new link.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Play as a guest. Enter your name and class only — your teacher will see your name, score and time.
              No email, no phone number, and no public ranking.
            </p>
            <div><label className={labelCls}>Your Name</label>
              <input className={inputCls} value={studentName} maxLength={40} placeholder="e.g. Aarav" autoComplete="off"
                onChange={e => setStudentName(e.target.value)} /></div>
            <div><label className={labelCls}>Class</label>
              <input className={inputCls} value={studentClass} maxLength={20} onChange={e => setStudentClass(e.target.value)} /></div>
            <Button type="button" onClick={startRound}><Play className="w-4 h-4" /> Start Challenge</Button>
          </div>
        )}
      </div>
    </div>
  );
};
