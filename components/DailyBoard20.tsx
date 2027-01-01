import React, { useEffect, useMemo, useRef, useState } from 'react';
import { trackActivity } from '../services/activity';
import { ArrowLeft, CalendarDays, CheckCircle, Clock, Copy, Flame, MessageCircle, Pause, Play, Timer, Zap } from 'lucide-react';
import {
  DAILY_COVERAGE_GAPS,
  DAILY_STREAMS,
  DAILY_SUBJECTS,
  addDaysToKey,
  computeStreak,
  dailyPoolCounts,
  dailySelectionUrl,
  dailyStreamLabel,
  dailyWhatsAppUrl,
  getDailyBoard20,
  istDateKey,
  resolveDailySelection,
} from '../lib/dailyBoard20.js';

interface Props {
  onBack: () => void;
  onOpenTopic: (slug: string) => void;
}

const card = 'bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[10px] border-t-[#1e3a8a] rounded-3xl p-5 md:p-8 shadow-xl space-y-5 text-left';
const primaryBtn = 'px-5 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-headline font-extrabold text-sm cursor-pointer disabled:opacity-50 inline-block no-underline';
const ghostBtn = 'px-4 py-2.5 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-headline font-extrabold text-sm cursor-pointer bg-white inline-block no-underline';

const STORAGE_KEY = 'scholarearn_daily_board20_v2';
const SELECTION_KEY = 'scholarearn_daily_selection_v1';

interface DailyState {
  // done dates per setKey (e.g. "10-science"), checked ids per "date:setKey"
  doneBySet: Record<string, string[]>;
  checkedByKey: Record<string, string[]>;
}

const loadState = (): DailyState => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      doneBySet: raw.doneBySet && typeof raw.doneBySet === 'object' ? raw.doneBySet : {},
      checkedByKey: raw.checkedByKey && typeof raw.checkedByKey === 'object' ? raw.checkedByKey : {},
    };
  } catch {
    return { doneBySet: {}, checkedByKey: {} };
  }
};

const loadSelection = (): { classLevel: string; subject: string } => {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('class') || params.get('sub')) {
      return resolveDailySelection(params.get('class') || undefined, params.get('sub') || undefined);
    }
    const saved = JSON.parse(localStorage.getItem(SELECTION_KEY) || '{}');
    return resolveDailySelection(saved.classLevel, saved.subject);
  } catch {
    return resolveDailySelection(undefined, undefined);
  }
};

const saveState = (state: DailyState, todayKey: string) => {
  try {
    // Keep only the last 14 days of tick marks; done dates stay for the streak.
    const cutoff = addDaysToKey(todayKey, -14);
    const checkedByKey = Object.fromEntries(
      Object.entries(state.checkedByKey).filter(([key]) => key.slice(0, 10) >= cutoff)
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ doneBySet: state.doneBySet, checkedByKey }));
  } catch { /* local streak is optional */ }
};

const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const DailyBoard20Page: React.FC<Props> = ({ onBack, onOpenTopic }) => {
  const todayKey = useMemo(() => istDateKey(), []);
  const [selection, setSelection] = useState(loadSelection);
  const daily = useMemo(
    () => getDailyBoard20(todayKey, selection.classLevel, selection.subject),
    [todayKey, selection]
  );
  const poolCounts = useMemo(() => dailyPoolCounts(), []);
  const totalPool = useMemo(
    () => Object.values(poolCounts).reduce((sum, n) => sum + n, 0),
    [poolCounts]
  );
  const totalCombos = useMemo(
    () => Object.values(DAILY_SUBJECTS).reduce((sum, subjects) => sum + subjects.length, 0),
    []
  );
  const checkKey = `${todayKey}:${daily.setKey}`;
  const [state, setState] = useState<DailyState>(() => loadState());
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  useEffect(() => { trackActivity('daily_board_view', { class: `Class ${selection.classLevel}`, subject: selection.subject }); }, []); // eslint-disable-line
  useEffect(() => { trackActivity('daily_board_select', { class: `Class ${selection.classLevel}`, subject: selection.subject }); }, [selection.classLevel, selection.subject]);
  const startedAtRef = useRef(0);
  const baseElapsedRef = useRef(0);

  const checked = useMemo(
    () => new Set(state.checkedByKey[checkKey] || []),
    [state.checkedByKey, checkKey]
  );
  const setDoneDates = state.doneBySet[daily.setKey] || [];
  const streakInfo = useMemo(
    () => computeStreak(setDoneDates, todayKey),
    [setDoneDates, todayKey]
  );

  const chooseSelection = (classLevel: string, subject?: string) => {
    const next = resolveDailySelection(
      classLevel,
      subject || (classLevel === selection.classLevel ? selection.subject : undefined)
    );
    setSelection(next);
    setElapsed(0);
    baseElapsedRef.current = 0;
    setTimerRunning(false);
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify(next));
      window.history.replaceState(null, '', dailySelectionUrl(next.classLevel, next.subject));
    } catch { /* selection persistence optional */ }
  };
  const budgetSeconds = Math.round(daily.totalBudgetMinutes * 60);

  useEffect(() => {
    if (!timerRunning) return;
    const tick = () => setElapsed(baseElapsedRef.current + Math.floor((Date.now() - startedAtRef.current) / 1000));
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const toggleTimer = () => {
    if (timerRunning) {
      baseElapsedRef.current = elapsed;
      setTimerRunning(false);
    } else {
      startedAtRef.current = Date.now();
      setTimerRunning(true);
    }
  };

  const updateState = (next: DailyState) => {
    setState(next);
    saveState(next, todayKey);
  };

  const toggleChecked = (id: string) => {
    const nextChecked = new Set(checked);
    if (nextChecked.has(id)) nextChecked.delete(id);
    else nextChecked.add(id);
    const allDone = nextChecked.size >= daily.items.length;
    updateState({
      doneBySet: allDone && !setDoneDates.includes(todayKey)
        ? { ...state.doneBySet, [daily.setKey]: [...setDoneDates, todayKey] }
        : state.doneBySet,
      checkedByKey: { ...state.checkedByKey, [checkKey]: [...nextChecked] },
    });
  };

  const markAllDone = () => {
    updateState({
      doneBySet: setDoneDates.includes(todayKey)
        ? state.doneBySet
        : { ...state.doneBySet, [daily.setKey]: [...setDoneDates, todayKey] },
      checkedByKey: { ...state.checkedByKey, [checkKey]: daily.items.map((item) => item.id) },
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://scholarearn.com${dailySelectionUrl(daily.classLevel, daily.subject)}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard optional */ }
  };

  let questionNumber = 0;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4 pb-12">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200 cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Home
      </button>
      <div className={card}>
        <div className="space-y-3 border-b border-[#e4dcc4] pb-5">
          <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" /> Daily Board 20 · {daily.dateLabel} (India date)
          </p>
          <h1 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a]">
            Today's 20 important questions - Class {daily.classLevel} {daily.subject}
          </h1>
          <p className="text-sm text-slate-600">
            Select your class and subject: 20 questions for that subject every day, grouped by
            marks with a time budget for each. Write or plan your answer inside the budget first,
            then open the answer skeleton and check your value points. A new set comes tomorrow -
            same 20 for every Class {daily.classLevel} {daily.subject} student today.
          </p>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Select class">
              {Object.keys(DAILY_SUBJECTS).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => chooseSelection(cls)}
                  className={`px-4 py-2 rounded-xl font-headline font-extrabold text-sm cursor-pointer ${selection.classLevel === cls ? 'bg-[#1e3a8a] text-white' : 'border border-[#1e3a8a] text-[#1e3a8a] bg-white'}`}
                >
                  Class {cls}
                </button>
              ))}
            </div>
            {DAILY_STREAMS[selection.classLevel].map((stream) => (
              <div key={stream.label} className="space-y-1.5">
                <p className="text-[11px] font-headline font-black uppercase tracking-widest text-slate-500">
                  Class {selection.classLevel} · {stream.label}
                </p>
                <div className="flex flex-wrap gap-2" role="group" aria-label={`Select subject - ${stream.label}`}>
                  {stream.subjects.map((subject) => (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => chooseSelection(selection.classLevel, subject)}
                      className={`px-3.5 py-2 rounded-xl font-headline font-extrabold text-sm cursor-pointer ${selection.subject === subject ? 'bg-[#b45309] text-white' : 'border border-[#b45309] text-[#b45309] bg-white'}`}
                    >
                      {subject}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Now showing: Class {daily.classLevel} {daily.subject}
              {dailyStreamLabel(daily.classLevel, daily.subject)
                ? ` (${dailyStreamLabel(daily.classLevel, daily.subject)})`
                : ''} · {daily.poolSize} questions in this subject pool, rotating daily.
              Original important / expected-type practice - not copied board questions,
              not guaranteed in any exam.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            {[
              { label: 'Questions', value: `${daily.items.length}` },
              { label: 'Total marks', value: `${daily.totalMarks}` },
              { label: 'Full-set budget', value: `${daily.totalBudgetMinutes} min` },
              { label: 'Class / Subject', value: `${daily.classLevel} ${daily.subject}` },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-[#e4dcc4] bg-white p-3">
                <p className="text-lg font-headline font-extrabold text-[#1e3a8a]">{s.value}</p>
                <p className="text-[10px] font-headline font-black uppercase tracking-widest text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 text-amber-800 px-3 py-2 text-sm font-headline font-extrabold">
              <Flame className="w-4 h-4" />
              {streakInfo.streak > 0
                ? `${streakInfo.streak}-day streak${streakInfo.doneToday ? ' - today done' : ' - finish today to keep it'}`
                : 'Start your streak today'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 text-[#1e3a8a] px-3 py-2 text-sm font-headline font-extrabold">
              <CheckCircle className="w-4 h-4" /> {checked.size}/{daily.items.length} ticked
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-headline font-extrabold ${elapsed > budgetSeconds ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-[#1e3a8a]'}`}>
              <Clock className="w-4 h-4" /> {fmtClock(elapsed)} / {fmtClock(budgetSeconds)}
            </span>
            <button type="button" onClick={toggleTimer} className={ghostBtn}>
              <span className="inline-flex items-center gap-1.5">
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timerRunning ? 'Pause timer' : elapsed > 0 ? 'Resume timer' : 'Start session timer'}
              </span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={dailyWhatsAppUrl(daily, streakInfo.streak)} target="_blank" rel="noreferrer" className={primaryBtn}>
              <span className="inline-flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> Share on WhatsApp</span>
            </a>
            <button type="button" onClick={copyLink} className={ghostBtn}>
              <span className="inline-flex items-center gap-1.5"><Copy className="w-4 h-4" /> {copied ? 'Link copied' : 'Copy daily link'}</span>
            </button>
            {!streakInfo.doneToday && (
              <button type="button" onClick={markAllDone} className={ghostBtn}>Mark today's 20 done</button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Free as guest, no login. Your streak and ticks are saved only on this device.
            Original important / expected-type practice questions based on CBSE syllabus topics -
            not copied board questions and not guaranteed to appear in any exam.
          </p>
        </div>

        {daily.groups.map((group) => (
          <section key={group.marks} className="space-y-3">
            <h2 className="text-base md:text-lg font-headline font-extrabold text-[#0f172a] flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#b45309]" />
              {group.marks}-mark questions ({group.items.length}) - target {group.budget} each
            </h2>
            {group.items.map((item) => {
              questionNumber += 1;
              const number = questionNumber;
              const isChecked = checked.has(item.id);
              return (
                <div key={item.id} className={`rounded-2xl border p-4 space-y-2 ${isChecked ? 'border-green-300 bg-green-50' : 'border-[#e4dcc4] bg-white'}`}>
                  <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
                    Q{number} · {item.topic} · {item.type}
                  </p>
                  <p className="text-sm font-bold text-[#0f172a]">{item.q}</p>
                  <details>
                    <summary className="text-xs font-headline font-extrabold text-[#1e3a8a] cursor-pointer">
                      Show answer skeleton (value points) - attempt first
                    </summary>
                    <p className="text-sm text-slate-700 mt-1">{item.skeleton}</p>
                  </details>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 text-xs font-headline font-extrabold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleChecked(item.id)}
                        className="w-4 h-4 accent-[#2563eb]"
                      />
                      Done in budget
                    </label>
                    <a href={item.challengeUrl} className="inline-flex items-center gap-1 text-xs font-headline font-extrabold text-[#2563eb] underline">
                      <Zap className="w-3.5 h-3.5" /> Timed guest challenge: {item.topic}
                    </a>
                    {item.slug ? (
                      <button
                        type="button"
                        onClick={() => onOpenTopic(item.slug)}
                        className="text-xs font-headline font-extrabold text-[#1e3a8a] underline cursor-pointer"
                      >
                        Revise full topic (20 questions)
                      </button>
                    ) : (
                      <a href="/topics" className="text-xs font-headline font-extrabold text-[#1e3a8a] underline">
                        All board topics
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        <section className="rounded-2xl border border-[#1e3a8a] bg-white p-4 md:p-5 space-y-4" aria-label="Board coverage">
          <div className="space-y-1">
            <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
              Board Coverage · Classes 10 and 12
            </p>
            <h2 className="text-lg md:text-xl font-headline font-extrabold text-[#1e3a8a]">
              {totalCombos} class-subject sets · {totalPool} questions in the Daily pool
            </h2>
            <p className="text-sm text-slate-600">
              Every subject below gets its own Daily Board 20 (6x1 + 4x2 + 4x3 + 3x4 + 3x5 marks)
              with answer skeletons and time budgets. Tap any subject to open today's set.
              Questions are original important / expected-type practice based on the CBSE syllabus -
              not copied board or publisher questions, and not guaranteed to appear in any exam.
            </p>
          </div>
          {Object.keys(DAILY_STREAMS).map((cls) => (
            <div key={cls} className="space-y-2">
              <h3 className="text-sm font-headline font-extrabold text-[#0f172a]">
                Class {cls} - {DAILY_SUBJECTS[cls].length} subjects in Daily Board 20
              </h3>
              {DAILY_STREAMS[cls].map((stream) => (
                <div key={stream.label} className="space-y-1.5">
                  <p className="text-[11px] font-headline font-black uppercase tracking-widest text-slate-500">
                    {stream.label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {stream.subjects.map((subject) => (
                      <button
                        key={subject}
                        type="button"
                        onClick={() => chooseSelection(cls, subject)}
                        className={`px-3 py-1.5 rounded-xl font-headline font-bold text-xs cursor-pointer ${selection.classLevel === cls && selection.subject === subject ? 'bg-[#1e3a8a] text-white' : 'border border-[#1e3a8a] text-[#1e3a8a] bg-[#faf6eb]'}`}
                      >
                        {subject} · {poolCounts[`${cls} ${subject}`] || 0} Qs
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <p className="text-xs text-slate-500">
                <span className="font-headline font-extrabold text-slate-700">Not in Daily Board 20 yet (Class {cls}):</span>{' '}
                {DAILY_COVERAGE_GAPS[cls].join(', ')}. We add subjects only when a full
                board-pattern question bank with answer skeletons is ready - no fake coverage.
              </p>
            </div>
          ))}
          <p className="text-xs text-slate-500">
            Some subjects (English, Mathematics, Economics) are offered across streams by schools;
            pick the subject directly above. Case-study and competency practice for stream subjects
            is in Case-Study Speed Mode.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href="/case-study" className={ghostBtn}>Case-Study Speed Mode</a>
            <a href="/topics" className={ghostBtn}>All board topics</a>
          </div>
        </section>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
          <p className="text-sm font-bold text-slate-800">
            {streakInfo.doneToday
              ? `Today's Class ${daily.classLevel} ${daily.subject} Daily Board 20 is done. ${streakInfo.streak > 1 ? `${streakInfo.streak}-day streak - ` : ''}come back tomorrow for a fresh 20, or pick another subject above.`
              : 'Tick each question after attempting it inside its time budget. Finish all 20 to start or keep your streak.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={dailyWhatsAppUrl(daily, streakInfo.streak)} target="_blank" rel="noreferrer" className={primaryBtn}>
              <span className="inline-flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> Challenge a friend on WhatsApp</span>
            </a>
            <a href="/topics" className={ghostBtn}>All board topics</a>
            <a href="/case-study" className={ghostBtn}>Case-Study Speed Mode</a>
          </div>
        </div>
      </div>
    </div>
  );
};
