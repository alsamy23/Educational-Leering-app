import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Clock, CheckCircle, X, ArrowRight, RefreshCw, Zap, Play, Pause } from 'lucide-react';
import { PILOT_SAMPLE_QUESTION } from '../services/geminiService';

const SAMPLE_TIMER_SECONDS = 30;
const FAST_THRESHOLD_RATIO = 0.5;

export interface SpeedAccuracyLabel {
  label: 'Accurate and fast' | 'Accurate but slow' | 'Fast but inaccurate' | 'Inaccurate and slow';
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
  note: string;
}

export function getSpeedAccuracyFeedback(
  isAccurate: boolean,
  elapsedSeconds: number,
  timerLimitSeconds: number
): SpeedAccuracyLabel {
  const effectiveLimit = timerLimitSeconds > 0 ? timerLimitSeconds : 30;
  const isFast = elapsedSeconds <= Math.max(5, Math.round(effectiveLimit * FAST_THRESHOLD_RATIO));

  if (isAccurate && isFast) {
    return {
      label: 'Accurate and fast',
      tone: 'emerald',
      note: 'Strong recall under time pressure. You are ready for the next level.'
    };
  }
  if (isAccurate && !isFast) {
    return {
      label: 'Accurate but slow',
      tone: 'amber',
      note: 'You know the concept. Replay timed rounds to trim seconds without losing accuracy.'
    };
  }
  if (!isAccurate && isFast) {
    return {
      label: 'Fast but inaccurate',
      tone: 'sky',
      note: 'Good pace, but slow down slightly to double-check key details before locking in.'
    };
  }
  return {
    label: 'Inaccurate and slow',
    tone: 'rose',
    note: 'Review the step-by-step explanation below, then retry this level to build confidence and speed.'
  };
}

type SamplePhase = 'ready' | 'active' | 'answered';

interface PlayableSampleQuestionCardProps {
  onChooseTopic: () => void;
  onStarted?: () => void;
  onAnswered?: (payload: { isCorrect: boolean; elapsedSeconds: number; timedOut: boolean; label: string }) => void;
}

export const PlayableSampleQuestionCard: React.FC<PlayableSampleQuestionCardProps> = ({
  onChooseTopic,
  onStarted,
  onAnswered
}) => {
  const [phase, setPhase] = useState<SamplePhase>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(SAMPLE_TIMER_SECONDS);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Track active (visible-tab) answering milliseconds only
  const activeElapsedMsRef = useRef<number>(0);
  const segmentStartMsRef = useRef<number | null>(null);
  const completedRef = useRef<boolean>(false);
  const cardRef = useRef<HTMLElement | null>(null);
  const onAnsweredRef = useRef(onAnswered);
  onAnsweredRef.current = onAnswered;

  const isReady = phase === 'ready';
  const isActive = phase === 'active';
  const isAnswered = phase === 'answered';
  const isTimedOut = selectedIdx === -1;
  const isCorrect = selectedIdx === PILOT_SAMPLE_QUESTION.correctIndex;

  const getActiveElapsedMs = useCallback((): number => {
    const runningMs =
      segmentStartMsRef.current !== null ? Math.max(0, Date.now() - segmentStartMsRef.current) : 0;
    return activeElapsedMsRef.current + runningMs;
  }, []);

  const finishSampleTimeout = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    segmentStartMsRef.current = null;
    activeElapsedMsRef.current = SAMPLE_TIMER_SECONDS * 1000;
    setIsPaused(false);
    setTimeLeft(0);
    setSelectedIdx(-1);
    setElapsedSec(SAMPLE_TIMER_SECONDS);
    setPhase('answered');
    const result = getSpeedAccuracyFeedback(false, SAMPLE_TIMER_SECONDS, SAMPLE_TIMER_SECONDS);
    onAnsweredRef.current?.({
      isCorrect: false,
      elapsedSeconds: SAMPLE_TIMER_SECONDS,
      timedOut: true,
      label: result.label
    });
  }, []);

  // Pause countdown when browser tab is hidden; resume when visible
  useEffect(() => {
    if (!isActive) return;

    const handleVisibilityChange = () => {
      if (completedRef.current) return;
      if (document.hidden || document.visibilityState === 'hidden') {
        if (segmentStartMsRef.current !== null) {
          activeElapsedMsRef.current += Math.max(0, Date.now() - segmentStartMsRef.current);
          segmentStartMsRef.current = null;
        }
        setIsPaused(true);
      } else {
        if (segmentStartMsRef.current === null) {
          segmentStartMsRef.current = Date.now();
        }
        setIsPaused(false);
        const elapsedMs = getActiveElapsedMs();
        if (elapsedMs >= SAMPLE_TIMER_SECONDS * 1000) {
          finishSampleTimeout();
        } else {
          setTimeLeft(Math.max(1, SAMPLE_TIMER_SECONDS - Math.floor(elapsedMs / 1000)));
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isActive, getActiveElapsedMs, finishSampleTimeout]);

  // Countdown tick based on accumulated active time (never starts in 'ready')
  useEffect(() => {
    if (!isActive || isPaused) return;

    const syncTimer = () => {
      if (completedRef.current) return;
      const elapsedMs = getActiveElapsedMs();
      if (elapsedMs >= SAMPLE_TIMER_SECONDS * 1000) {
        finishSampleTimeout();
        return;
      }
      const remaining = Math.max(1, SAMPLE_TIMER_SECONDS - Math.floor(elapsedMs / 1000));
      setTimeLeft(remaining);
    };

    syncTimer();
    const interval = setInterval(syncTimer, 200);
    return () => clearInterval(interval);
  }, [isActive, isPaused, getActiveElapsedMs, finishSampleTimeout]);

  const handleStart = () => {
    completedRef.current = false;
    activeElapsedMsRef.current = 0;
    const hiddenNow = typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden');
    segmentStartMsRef.current = hiddenNow ? null : Date.now();
    setIsPaused(hiddenNow);
    setSelectedIdx(null);
    setElapsedSec(null);
    setTimeLeft(SAMPLE_TIMER_SECONDS);
    setPhase('active');
    onStarted?.();
    requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSelect = (idx: number) => {
    if (!isActive || completedRef.current) return;
    completedRef.current = true;
    const elapsedMs = getActiveElapsedMs();
    activeElapsedMsRef.current = elapsedMs;
    segmentStartMsRef.current = null;
    setIsPaused(false);

    const spent = Math.max(1, Math.min(SAMPLE_TIMER_SECONDS, Math.round(elapsedMs / 1000)));
    setSelectedIdx(idx);
    setElapsedSec(spent);
    setPhase('answered');
    const correct = idx === PILOT_SAMPLE_QUESTION.correctIndex;
    const result = getSpeedAccuracyFeedback(correct, spent, SAMPLE_TIMER_SECONDS);
    onAnsweredRef.current?.({
      isCorrect: correct,
      elapsedSeconds: spent,
      timedOut: false,
      label: result.label
    });
  };

  const handleRetry = () => {
    completedRef.current = false;
    activeElapsedMsRef.current = 0;
    segmentStartMsRef.current = null;
    setIsPaused(false);
    setSelectedIdx(null);
    setElapsedSec(null);
    setTimeLeft(SAMPLE_TIMER_SECONDS);
    setPhase('ready');
  };

  const speedResult =
    elapsedSec !== null ? getSpeedAccuracyFeedback(isCorrect, elapsedSec, SAMPLE_TIMER_SECONDS) : null;

  const toneClasses: Record<SpeedAccuracyLabel['tone'], string> = {
    emerald: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    amber: 'bg-amber-100 text-amber-900 border-amber-300',
    sky: 'bg-sky-100 text-sky-900 border-sky-300',
    rose: 'bg-rose-100 text-rose-900 border-rose-300'
  };

  const timerBadgeClasses = isReady
    ? 'bg-slate-100 border-slate-300 text-slate-700'
    : isAnswered
      ? 'bg-slate-100 border-slate-300 text-slate-700'
      : isPaused
        ? 'bg-amber-100 border-amber-300 text-amber-900'
        : timeLeft <= 10
          ? 'bg-rose-100 border-rose-300 text-rose-800'
          : 'bg-[#1e3a8a] border-[#172554] text-white';

  const timerBadgeLabel = isReady
    ? `${SAMPLE_TIMER_SECONDS}s ready`
    : isAnswered
      ? `${elapsedSec}s spent`
      : isPaused
        ? `Paused · ${timeLeft}s`
        : `${timeLeft}s left`;

  return (
    <section
      ref={cardRef}
      aria-label="Try one sample timed question"
      className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[6px] border-t-[#b45309] rounded-3xl p-4 md:p-6 shadow-xl space-y-3 md:space-y-4 text-left scroll-mt-16"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4dcc4] pb-2.5 md:pb-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" /> Try One Now · 30-second sample
          </p>
          <p className="text-xs font-headline font-extrabold text-[#1e3a8a]">
            Level 1 · Plot Structure and Narrative
          </p>
          <p className="text-[10px] font-body text-[#475569]">
            Full 5-question rounds default to 45s per question.
          </p>
        </div>
        <div
          data-testid="sample-timer-badge"
          className={`flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl border font-mono text-xs font-black ${timerBadgeClasses}`}
        >
          {isPaused ? <Pause className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
          <span>{timerBadgeLabel}</span>
        </div>
      </div>

      {isReady ? (
        <div
          data-testid="sample-ready-state"
          className="bg-white/80 border border-[#e4dcc4] rounded-2xl p-4 md:p-5 text-center space-y-3"
        >
          <p className="text-sm md:text-base font-headline font-extrabold text-[#0f172a]">
            One question. 30 seconds. Accuracy + speed feedback.
          </p>
          <p className="text-xs font-body text-[#475569]">
            The question and options stay hidden until you start. Timer pauses if you switch tabs.
          </p>
          <button
            type="button"
            data-testid="start-sample-btn"
            onClick={handleStart}
            className="w-full sm:w-auto sm:min-w-[220px] py-3 px-6 rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-headline font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current text-amber-300" />
            <span>Start 30s Sample</span>
          </button>
        </div>
      ) : (
        <>
          <p
            data-testid="sample-question-text"
            className="text-sm md:text-base font-headline font-extrabold text-[#0f172a] leading-snug"
          >
            {PILOT_SAMPLE_QUESTION.text}
          </p>

          <div className="grid grid-cols-1 gap-2">
            {PILOT_SAMPLE_QUESTION.options.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isThisCorrect = idx === PILOT_SAMPLE_QUESTION.correctIndex;
              const isThisSelected = idx === selectedIdx;

              let btnStyle =
                'bg-[#fcfaf4] border-[#d6ccb0] text-[#1e293b] hover:border-[#1e3a8a] hover:bg-white cursor-pointer';
              if (isAnswered) {
                if (isThisCorrect) {
                  btnStyle = 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-1 ring-emerald-500 cursor-default';
                } else if (isThisSelected) {
                  btnStyle = 'bg-rose-50 border-rose-600 text-rose-950 ring-1 ring-rose-500 cursor-default';
                } else {
                  btnStyle = 'bg-slate-100/70 border-slate-200 text-slate-500 cursor-default';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelect(idx)}
                  disabled={isAnswered}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${btnStyle}`}
                >
                  <span className="flex items-center gap-2.5 text-xs md:text-sm font-body font-bold">
                    <span className="w-6 h-6 rounded-lg bg-[#e4dcc4]/70 text-[#1e3a8a] font-headline font-black text-xs flex items-center justify-center flex-none">
                      {letter}
                    </span>
                    <span>{option}</span>
                  </span>
                  {isAnswered && isThisCorrect && <CheckCircle className="w-4 h-4 text-emerald-700 flex-none" />}
                  {isAnswered && isThisSelected && !isThisCorrect && <X className="w-4 h-4 text-rose-700 flex-none" />}
                </button>
              );
            })}
          </div>

          {isAnswered && speedResult && (
            <div data-testid="sample-feedback" className="space-y-3 pt-2 border-t border-[#e4dcc4]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-headline font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border ${toneClasses[speedResult.tone]}`}>
                  {speedResult.label}
                </span>
                <span className="text-xs font-mono font-bold text-[#475569]">
                  {isTimedOut
                    ? 'Time ran out (30s)'
                    : isCorrect
                      ? `Correct in ${elapsedSec}s`
                      : `Incorrect in ${elapsedSec}s`}
                </span>
              </div>

              <p className="text-xs md:text-sm font-body text-[#334155] leading-relaxed bg-white/80 border border-[#e4dcc4] rounded-xl p-3">
                <strong className="text-[#1e3a8a]">Explanation:</strong> {PILOT_SAMPLE_QUESTION.explanation}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={onChooseTopic}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-headline font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Choose Your Topic</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="py-3 px-4 rounded-xl bg-white hover:bg-[#f5efe0] border border-[#d6ccb0] text-[#1e3a8a] font-headline font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Sample</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
