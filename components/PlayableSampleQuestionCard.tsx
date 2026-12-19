import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle, X, ArrowRight, RefreshCw, Zap } from 'lucide-react';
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

interface PlayableSampleQuestionCardProps {
  onChooseTopic: () => void;
  onAnswered?: (payload: { isCorrect: boolean; elapsedSeconds: number; timedOut: boolean; label: string }) => void;
}

export const PlayableSampleQuestionCard: React.FC<PlayableSampleQuestionCardProps> = ({
  onChooseTopic,
  onAnswered
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(SAMPLE_TIMER_SECONDS);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number | null>(null);
  const [timerActive, setTimerActive] = useState<boolean>(true);
  const startedAtRef = useRef<number>(Date.now());

  const isAnswered = selectedIdx !== null;
  const isTimedOut = selectedIdx === -1;
  const isCorrect = selectedIdx === PILOT_SAMPLE_QUESTION.correctIndex;

  useEffect(() => {
    if (!timerActive || isAnswered) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerActive(false);
          setSelectedIdx(-1);
          setElapsedSec(SAMPLE_TIMER_SECONDS);
          const result = getSpeedAccuracyFeedback(false, SAMPLE_TIMER_SECONDS, SAMPLE_TIMER_SECONDS);
          onAnswered?.({
            isCorrect: false,
            elapsedSeconds: SAMPLE_TIMER_SECONDS,
            timedOut: true,
            label: result.label
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, isAnswered, onAnswered]);

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    setTimerActive(false);
    const spent = Math.max(
      1,
      Math.min(SAMPLE_TIMER_SECONDS, Math.round((Date.now() - startedAtRef.current) / 1000))
    );
    setSelectedIdx(idx);
    setElapsedSec(spent);
    const correct = idx === PILOT_SAMPLE_QUESTION.correctIndex;
    const result = getSpeedAccuracyFeedback(correct, spent, SAMPLE_TIMER_SECONDS);
    onAnswered?.({
      isCorrect: correct,
      elapsedSeconds: spent,
      timedOut: false,
      label: result.label
    });
  };

  const handleRetry = () => {
    startedAtRef.current = Date.now();
    setSelectedIdx(null);
    setElapsedSec(null);
    setTimeLeft(SAMPLE_TIMER_SECONDS);
    setTimerActive(true);
  };

  const speedResult =
    elapsedSec !== null ? getSpeedAccuracyFeedback(isCorrect, elapsedSec, SAMPLE_TIMER_SECONDS) : null;

  const toneClasses: Record<SpeedAccuracyLabel['tone'], string> = {
    emerald: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    amber: 'bg-amber-100 text-amber-900 border-amber-300',
    sky: 'bg-sky-100 text-sky-900 border-sky-300',
    rose: 'bg-rose-100 text-rose-900 border-rose-300'
  };

  return (
    <section
      aria-label="Try one sample timed question"
      className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[6px] border-t-[#b45309] rounded-3xl p-4 md:p-6 shadow-xl space-y-3 md:space-y-4 text-left"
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
          className={`flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl border font-mono text-xs font-black ${
            isAnswered
              ? 'bg-slate-100 border-slate-300 text-slate-700'
              : timeLeft <= 10
                ? 'bg-rose-100 border-rose-300 text-rose-800'
                : 'bg-[#1e3a8a] border-[#172554] text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{isAnswered ? `${elapsedSec}s spent` : `${timeLeft}s left`}</span>
        </div>
      </div>

      <p className="text-sm md:text-base font-headline font-extrabold text-[#0f172a] leading-snug">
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
        <div className="space-y-3 pt-2 border-t border-[#e4dcc4]">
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
    </section>
  );
};
