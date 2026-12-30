import React, { useEffect, useState } from 'react';
import { Flag, Star, Check, Trash2, RefreshCw } from 'lucide-react';
import type { QuizQuestion } from '../types';
import {
  submitQuestionReport, submitRoundRating, listFeedback, deleteFeedback,
  type FeedbackContext, type FeedbackItem, type ReportReason,
} from '../services/feedback';
import { auth, loginWithGoogle, googleSignInErrorMessage } from '../firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'wrong_answer', label: 'Wrong answer' },
  { id: 'unclear', label: 'Question unclear' },
  { id: 'out_of_syllabus', label: 'Out of syllabus' },
  { id: 'typo', label: 'Typo / mistake' },
  { id: 'other', label: 'Other problem' },
];

export function ReportQuestionButton({ question, ctx, light = false }: { question: QuizQuestion; ctx?: FeedbackContext; light?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const key = `${question.text}|${ctx?.topic || ''}`;

  useEffect(() => { setOpen(false); setState('idle'); }, [key]);

  if (state === 'sent') {
    return (
      <p className={`flex items-center gap-1.5 text-[11px] font-bold ${light ? 'text-emerald-700' : 'text-emerald-300'}`} data-testid="report-sent">
        <Check className="w-3.5 h-3.5" /> Thanks — reported. We will check this question.
      </p>
    );
  }

  const send = async (reason: ReportReason) => {
    setState('sending');
    try {
      await submitQuestionReport(question, reason, ctx);
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`inline-flex items-center gap-1.5 text-[11px] font-bold underline underline-offset-2 cursor-pointer ${light ? 'text-slate-600 hover:text-amber-700' : 'text-slate-300 hover:text-amber-300'}`}
        data-testid="report-question"
      >
        <Flag className="w-3.5 h-3.5" /> Report this question
      </button>
      {open && (
        <div className="flex flex-wrap gap-1.5" data-testid="report-reasons">
          {REASONS.map(r => (
            <button
              key={r.id}
              type="button"
              disabled={state === 'sending'}
              onClick={() => send(r.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold disabled:opacity-50 cursor-pointer ${light ? 'bg-white hover:bg-amber-100 border-slate-300 text-slate-800' : 'bg-white/10 hover:bg-amber-500/25 border-white/15 text-slate-100'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
      {state === 'failed' && (
        <p className="text-[11px] font-bold text-rose-300">Could not send the report. Please try again.</p>
      )}
    </div>
  );
}

export function RoundRating({ ctx }: { ctx?: FeedbackContext & { score?: number; total?: number } }) {
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const rate = async (n: number) => {
    if (busy || sent) return;
    setBusy(true);
    try {
      await submitRoundRating(n, ctx);
      setSent(n);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center space-y-2" data-testid="round-rating">
      <p className="text-xs font-headline font-extrabold uppercase tracking-wider text-slate-200">
        {sent ? 'Thanks for your rating' : 'How was this round?'}
      </p>
      <div className="flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
            disabled={busy || !!sent}
            onClick={() => rate(n)}
            className="p-1.5 cursor-pointer disabled:cursor-default"
          >
            <Star className={`w-7 h-7 ${sent >= n ? 'text-amber-300 fill-amber-300' : 'text-slate-400 hover:text-amber-300'}`} />
          </button>
        ))}
      </div>
      {failed && !sent && <p className="text-[11px] font-bold text-rose-300">Could not send rating. Tap again.</p>}
    </div>
  );
}

const FOUNDER_EMAIL = 'alsamy36@gmail.com';

export function AdminFeedbackPage({ onBack }: { onBack: () => void }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const isFounder = !!user && !user.isAnonymous && user.email === FOUNDER_EMAIL && user.emailVerified;

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await listFeedback(200));
    } catch (e: any) {
      setError('Could not load feedback. If rules were just published, wait a minute and refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isFounder) load(); }, [isFounder]);

  const reports = items.filter(i => i.kind === 'report');
  const ratings = items.filter(i => i.kind === 'rating');
  const avg = ratings.length ? (ratings.reduce((s, r) => s + (r.rating || 0), 0) / ratings.length).toFixed(1) : '—';
  const wrong = reports.filter(r => r.reason === 'wrong_answer').length;

  return (
    <div className="w-full max-w-3xl mx-auto py-6 space-y-5 text-left">
      <button type="button" onClick={onBack} className="text-xs font-bold text-sky-300 hover:underline cursor-pointer">← Back</button>
      <h1 className="text-2xl font-headline font-extrabold text-on-surface">Founder Feedback</h1>
      {!isFounder ? (
        <div className="p-5 bg-white/5 border border-white/10 rounded-2xl space-y-3">
          <p className="text-sm text-slate-200">Founder only. Sign in with the founder Google account to see question reports and ratings.</p>
          <button
            type="button"
            onClick={() => loginWithGoogle().catch((e) => setError(googleSignInErrorMessage(e)))}
            className="px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Continue with Google
          </button>
          {error && <p className="text-xs font-bold text-rose-300">{error}</p>}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Reports', String(reports.length)],
              ['Wrong answer', String(wrong)],
              ['Ratings', String(ratings.length)],
              ['Avg rating', `${avg} / 5`],
            ].map(([label, value]) => (
              <div key={label} className="bg-white/5 border border-white/10 rounded-2xl p-3.5 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">{label}</p>
                <p className="text-xl font-headline font-extrabold text-on-surface mt-1">{value}</p>
              </div>
            ))}
          </div>
          <button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:underline cursor-pointer disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          {error && <p className="text-xs font-bold text-rose-300">{error}</p>}
          {!loading && items.length === 0 && !error && (
            <p className="text-sm text-slate-300">No feedback yet. Reports and ratings from students will appear here.</p>
          )}
          <div className="space-y-3">
            {items.map(item => (
              <div key={item.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    {item.kind === 'report' ? `Report · ${String(item.reason || '').replace(/_/g, ' ')}` : `Rating · ${item.rating}/5`}
                    {item.provider ? ` · ${item.provider}` : ''}{item.source ? ` · ${item.source}` : ''}
                  </p>
                  <button
                    type="button"
                    aria-label="Delete feedback"
                    onClick={async () => { await deleteFeedback(item.id).catch(() => {}); setItems(prev => prev.filter(i => i.id !== item.id)); }}
                    className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  {[item.board, item.gradeLevel && `Class ${item.gradeLevel}`, item.subject, item.topic, item.level && `Level ${item.level}`].filter(Boolean).join(' · ')}
                  {item.createdAtMs ? ` · ${new Date(item.createdAtMs).toLocaleString('en-IN')}` : ''}
                </p>
                {item.questionText && <p className="text-sm font-bold text-slate-100">{item.questionText}</p>}
                {item.options && (
                  <ol className="text-xs text-slate-300 list-decimal pl-5 space-y-0.5">
                    {item.options.map((o, i) => (
                      <li key={i} className={i === item.correctIndex ? 'text-emerald-300 font-bold' : ''}>{o}{i === item.correctIndex ? ' ✓ marked correct' : ''}</li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
