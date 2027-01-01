import React, { useEffect, useMemo, useRef, useState } from 'react';
import { trackActivity } from '../services/activity';
import { ArrowLeft, CheckCircle, Clock, Play, RefreshCw, Target, Timer, XCircle } from 'lucide-react';
import {
  CASE_SETS,
  CASE_BUDGET_SECONDS_PER_MARK,
  CASE_READING_TARGET_SECONDS,
  computeCaseResult,
  getCaseSetByTopicSlug,
  type CaseSet,
} from '../lib/caseStudy.js';
import { dailySelectionUrl } from '../lib/dailyBoard20.js';

interface Props {
  initialTopicSlug?: string;
  onBack: () => void;
  onOpenTopic: (slug: string) => void;
}

const card = 'bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[10px] border-t-[#1e3a8a] rounded-3xl p-5 md:p-8 shadow-xl space-y-5 text-left';
const primaryBtn = 'px-5 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-headline font-extrabold text-sm cursor-pointer disabled:opacity-50';
const ghostBtn = 'px-4 py-2.5 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-headline font-extrabold text-sm cursor-pointer bg-white';

const fmt = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

type Phase = 'select' | 'playing' | 'results';

export const CaseStudySpeedPage: React.FC<Props> = ({ initialTopicSlug, onBack, onOpenTopic }) => {
  const preselected = useMemo(
    () => (initialTopicSlug ? getCaseSetByTopicSlug(initialTopicSlug) : null),
    [initialTopicSlug]
  );
  const [phase, setPhase] = useState<Phase>('select');
  const [activeCase, setActiveCase] = useState<CaseSet | null>(preselected);
  const [partIndex, setPartIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [perPartSeconds, setPerPartSeconds] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [showStimulus, setShowStimulus] = useState(true);
  useEffect(() => { trackActivity('case_study_view', { topic: preselected?.topic, subject: preselected?.subject }); }, []); // eslint-disable-line
  const startedAtRef = useRef(0);
  const partStartRef = useRef(0);
  const finishedRef = useRef(false);

  const budgetSeconds = activeCase ? activeCase.subparts.length * CASE_BUDGET_SECONDS_PER_MARK : 0;
  const result = useMemo(
    () => (phase === 'results' && activeCase ? computeCaseResult(activeCase, answers, perPartSeconds, elapsed) : null),
    [phase, activeCase, answers, perPartSeconds, elapsed]
  );

  const finish = (finalAnswers: (number | null)[], finalPerPart: number[], finalElapsed: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setAnswers(finalAnswers);
    setPerPartSeconds(finalPerPart);
    setElapsed(finalElapsed);
    trackActivity('case_study_complete', { topic: activeCase?.topic, subject: activeCase?.subject });
    setPhase('results');
    try {
      const key = 'scholarearn_case_study_best';
      const prev = JSON.parse(localStorage.getItem(key) || '{}');
      if (activeCase) {
        const r = computeCaseResult(activeCase, finalAnswers, finalPerPart, finalElapsed);
        const old = prev[activeCase.id];
        if (!old || r.marksEarned > old.marksEarned || (r.marksEarned === old.marksEarned && r.secondsUsed < old.secondsUsed)) {
          prev[activeCase.id] = { marksEarned: r.marksEarned, secondsUsed: r.secondsUsed, at: new Date().toISOString() };
          localStorage.setItem(key, JSON.stringify(prev));
        }
      }
    } catch { /* local best is optional */ }
  };

  useEffect(() => {
    if (phase !== 'playing' || !activeCase) return;
    const tick = () => {
      const now = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsed(now);
      if (now >= budgetSeconds) {
        // Time over: auto-submit like the exam hall collecting the paper.
        const perPart = [...perPartSeconds];
        perPart[partIndex] = (perPart[partIndex] || 0) + Math.floor((Date.now() - partStartRef.current) / 1000);
        finish(answers, perPart, budgetSeconds);
      }
    };
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeCase, budgetSeconds, answers, perPartSeconds, partIndex]);

  const startCase = (caseSet: CaseSet) => {
    finishedRef.current = false;
    setActiveCase(caseSet);
    setAnswers(new Array(caseSet.subparts.length).fill(null));
    setPerPartSeconds(new Array(caseSet.subparts.length).fill(0));
    setPartIndex(0);
    setElapsed(0);
    setShowStimulus(true);
    startedAtRef.current = Date.now();
    partStartRef.current = Date.now();
    trackActivity('case_study_start', { topic: caseSet.topic, subject: caseSet.subject, class: `Class ${caseSet.classLevel}` });
    setPhase('playing');
  };

  const moveNext = (skip = false) => {
    if (!activeCase) return;
    const spent = Math.floor((Date.now() - partStartRef.current) / 1000);
    const perPart = [...perPartSeconds];
    perPart[partIndex] = (perPart[partIndex] || 0) + spent;
    const finalAnswers = [...answers];
    if (skip) finalAnswers[partIndex] = null;
    if (partIndex >= activeCase.subparts.length - 1) {
      finish(finalAnswers, perPart, Math.floor((Date.now() - startedAtRef.current) / 1000));
    } else {
      setAnswers(finalAnswers);
      setPerPartSeconds(perPart);
      setPartIndex(partIndex + 1);
      partStartRef.current = Date.now();
    }
  };

  if (phase === 'select') {
    return (
      <div className="w-full max-w-3xl mx-auto space-y-4 pb-12">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200 cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Home
        </button>
        <div className={card}>
          <div className="space-y-2 border-b border-[#e4dcc4] pb-4">
            <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5" /> Case-Study Speed Mode
            </p>
            <h1 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a]">Train the 4-mark case study without losing time</h1>
            <p className="text-sm text-slate-600">
              One case, four 1-mark sub-parts, one marks-based timer: {fmt(CASE_BUDGET_SECONDS_PER_MARK * 4)} total
              ({CASE_BUDGET_SECONDS_PER_MARK} seconds per mark including reading). Read the case in about {CASE_READING_TARGET_SECONDS} seconds,
              underline the data and keywords, then answer sub-parts in order. Your result shows accuracy,
              time per mark, marks at risk and the weak part to revise next. Free as guest, no login.
            </p>
            <p className="text-xs text-slate-500">Original practice cases based on CBSE syllabus topics. Not copied board questions and not guaranteed to appear in any exam.</p>
          </div>
          <div className="space-y-3">
            {CASE_SETS.map((c) => (
              <div key={c.id} className={`rounded-2xl border p-4 space-y-2 ${preselected?.id === c.id ? 'border-[#2563eb] bg-blue-50' : 'border-[#e4dcc4] bg-white'}`}>
                <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
                  CBSE Class {c.classLevel} · {c.subject} · {c.topic}
                </p>
                <p className="text-sm font-bold text-[#0f172a]">{c.title}</p>
                <p className="text-xs text-slate-500">4 marks · 4 sub-parts · {fmt(c.subparts.length * CASE_BUDGET_SECONDS_PER_MARK)} budget</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => startCase(c)} className={primaryBtn}>
                    <span className="inline-flex items-center gap-1.5"><Play className="w-4 h-4" /> Start timed case</span>
                  </button>
                  {c.topicSlug ? (
                    <button type="button" onClick={() => onOpenTopic(c.topicSlug)} className={ghostBtn}>Revise topic first</button>
                  ) : (
                    <a href={dailySelectionUrl(c.classLevel, c.subject)} className={`${ghostBtn} inline-block no-underline`}>Daily Board 20: {c.subject}</a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!activeCase) return null;

  if (phase === 'playing') {
    const part = activeCase.subparts[partIndex];
    const remaining = Math.max(0, budgetSeconds - elapsed);
    const paceWarning = elapsed > CASE_READING_TARGET_SECONDS && partIndex === 0 && answers.every((a) => a === null);
    return (
      <div className="w-full max-w-3xl mx-auto space-y-4 pb-12">
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dcc4] pb-4">
            <div>
              <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
                Class {activeCase.classLevel} {activeCase.subject} · {activeCase.topic}
              </p>
              <p className="text-sm font-bold text-[#0f172a]">{activeCase.title}</p>
            </div>
            <div className={`rounded-xl px-3 py-2 text-center ${remaining <= 60 ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-[#1e3a8a]'}`}>
              <p className="text-[10px] font-headline font-black uppercase tracking-widest flex items-center gap-1"><Clock className="w-3 h-3" /> Time left</p>
              <p className="text-xl font-headline font-extrabold">{fmt(remaining)}</p>
              <p className="text-[10px]">of {fmt(budgetSeconds)} for 4 marks</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e4dcc4] bg-white p-4 space-y-2">
            <button type="button" onClick={() => setShowStimulus(!showStimulus)} className="text-xs font-headline font-extrabold text-[#1e3a8a] underline cursor-pointer">
              {showStimulus ? 'Hide case' : 'Show case again'}
            </button>
            {showStimulus && <p className="text-sm text-slate-700 leading-relaxed">{activeCase.stimulus}</p>}
            {paceWarning && (
              <p className="text-xs font-bold text-amber-700">Reading target crossed ({CASE_READING_TARGET_SECONDS}s). Start answering sub-part 1 now - do not re-read the whole case.</p>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-headline font-black uppercase tracking-widest text-slate-500">
              Sub-part {partIndex + 1} of {activeCase.subparts.length} · 1 mark · {part.tag}
            </p>
            <p className="text-base font-bold text-[#0f172a]">{part.q}</p>
            <div className="grid gap-2">
              {part.options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const next = [...answers];
                    next[partIndex] = i;
                    setAnswers(next);
                  }}
                  className={`text-left rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer ${answers[partIndex] === i ? 'border-[#2563eb] bg-blue-50 text-[#1e3a8a]' : 'border-slate-300 bg-white text-slate-700 hover:border-[#2563eb]'}`}
                >
                  {'ABCD'[i]}. {opt}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => moveNext(false)} disabled={answers[partIndex] === null} className={primaryBtn}>
                {partIndex >= activeCase.subparts.length - 1 ? 'Submit case' : 'Next sub-part'}
              </button>
              <button type="button" onClick={() => moveNext(true)} className={ghostBtn}>Skip (0 marks, save time)</button>
            </div>
            <p className="text-xs text-slate-500">Exam mode: no instant answers. Review with explanations comes after you submit.</p>
          </div>
        </div>
      </div>
    );
  }

  // Results
  if (!result) return null;
  const challengeUrl = `/?audience=School&board=CBSE&class=${activeCase.classLevel}&subject=${encodeURIComponent(activeCase.subject)}&topic=${encodeURIComponent(activeCase.topic)}&level=1&timer=45`;
  return (
    <div className="w-full max-w-3xl mx-auto space-y-4 pb-12">
      <div className={card}>
        <div className="space-y-2 border-b border-[#e4dcc4] pb-4">
          <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" /> Case-Study Result
          </p>
          <h2 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a]">
            {result.marksEarned}/{result.totalMarks} marks in {fmt(result.secondsUsed)}
          </h2>
          <p className="text-sm font-semibold text-slate-700">{result.verdict}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          {[
            { label: 'Accuracy', value: `${result.accuracyPct}%` },
            { label: 'Time per mark', value: `${result.paceSecPerMark}s` },
            { label: 'Marks per minute', value: `${result.marksPerMinute}` },
            { label: 'Marks at risk', value: `${result.marksAtRisk}` },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-[#e4dcc4] bg-white p-3">
              <p className="text-lg font-headline font-extrabold text-[#1e3a8a]">{s.value}</p>
              <p className="text-[10px] font-headline font-black uppercase tracking-widest text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-600">
          Budget was {fmt(result.budgetSeconds)} ({CASE_BUDGET_SECONDS_PER_MARK}s per mark including reading).
          {result.withinBudget ? ' You finished inside the budget.' : ' You went over the budget - in the real paper that time comes from another question.'}
        </p>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-1">
          <p className="text-xs font-headline font-black uppercase tracking-widest text-amber-700">Revise next (weak / slow parts)</p>
          <p className="text-sm font-bold text-slate-800">{result.nextFocus.join(' · ')}</p>
          {result.slowTags.length > 0 && <p className="text-xs text-slate-600">Slow sub-parts (over 2 minutes): {result.slowTags.join(', ')}</p>}
        </div>
        <div className="space-y-3">
          <h3 className="text-base font-headline font-extrabold text-[#0f172a]">Review - answers and why</h3>
          {activeCase.subparts.map((part, i) => {
            const correct = answers[i] === part.answer;
            return (
              <div key={i} className="rounded-2xl border border-[#e4dcc4] bg-white p-4 space-y-1.5">
                <p className="text-sm font-bold text-[#0f172a] flex items-start gap-2">
                  {correct ? <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                  <span>{i + 1}. {part.q}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Your answer: {answers[i] === null || answers[i] === undefined ? 'Skipped / not attempted' : `${'ABCD'[answers[i] as number]}. ${part.options[answers[i] as number]}`}
                  {' · '}Time on this part: {fmt(perPartSeconds[i] || 0)}
                </p>
                <p className="text-sm text-slate-700"><strong>Correct: {'ABCD'[part.answer]}. {part.options[part.answer]}</strong> - {part.why}</p>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => startCase(activeCase)} className={primaryBtn}>
            <span className="inline-flex items-center gap-1.5"><RefreshCw className="w-4 h-4" /> Retry this case faster</span>
          </button>
          <button type="button" onClick={() => { setPhase('select'); }} className={ghostBtn}>Try another case</button>
          {activeCase.topicSlug ? (
            <button type="button" onClick={() => onOpenTopic(activeCase.topicSlug)} className={ghostBtn}>20 questions: {activeCase.topic}</button>
          ) : (
            <a href={dailySelectionUrl(activeCase.classLevel, activeCase.subject)} className={`${ghostBtn} inline-block no-underline`}>Daily Board 20: {activeCase.subject}</a>
          )}
          <a href={challengeUrl} className={`${ghostBtn} inline-block no-underline`}>Free guest challenge</a>
        </div>
      </div>
    </div>
  );
};
