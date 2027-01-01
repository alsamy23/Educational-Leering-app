import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, ShieldCheck, GraduationCap } from 'lucide-react';
import { auth, loginWithGoogle, googleSignInErrorMessage, logout } from '../firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';

const FOUNDER = 'alsamy36@gmail.com';
type Row = { label: string; count: number };
interface Summary {
  dataStarts: string;
  activity: {
    visitorsToday: number; newVisitorsToday: number; returningVisitorsToday: number;
    visitors7d: number; visitors30d: number; pageViewsToday: number;
    counts: Record<string, number>; topPages: Row[]; topTools: Row[]; topTopics: Row[];
    topSubjects: Row[]; searches: Row[]; failedSearches: Row[];
    chart14d: { day: string; views: number }[];
    activeDevices30d: number; inactiveDevices30d: number;
    funnel: { guestStart: number; googleLoginClick: number; googleLoginSuccess: number; challengeStart: number; challengeComplete: number };
  };
  totals: {
    registeredUsers: number; quizRoundsSaved: number; classroomChallenges: number;
    classroomResults: number; feedbackReports: number; feedbackRatings: number;
    avgRating: number | null; emailSent: number; emailOptOuts: number;
  };
  privacy: string;
}

const Card: React.FC<{ title: string; value: React.ReactNode; sub?: string }> = ({ title, value, sub }) => (
  <div className="rounded-2xl border border-[#1E294B] bg-[#131C31] p-4 min-h-[96px]">
    <div className="text-[11px] font-extrabold uppercase tracking-widest text-sky-300">{title}</div>
    <div className="mt-1 text-3xl font-black text-[#F8FAFC]">{value}</div>
    {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
  </div>
);
const List: React.FC<{ title: string; rows: Row[]; empty: string }> = ({ title, rows, empty }) => (
  <section className="rounded-2xl border border-[#1E294B] bg-[#131C31] p-4">
    <h3 className="font-extrabold text-[#FCD34D]">{title}</h3>
    {rows.length === 0 ? <p className="mt-2 text-sm text-slate-400">{empty}</p> : (
      <ul className="mt-2 space-y-1.5">
        {rows.map(r => (
          <li key={r.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-slate-200">{r.label}</span>
            <b className="text-sky-300">{r.count}</b>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const FounderCrmPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); setAuthReady(true); }), []);
  const isFounder = !!user && !user.isAnonymous && (user.email || '').toLowerCase() === FOUNDER && user.emailVerified;

  const load = useCallback(async () => {
    if (!user) return;
    setBusy(true); setError('');
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/crm?action=summary', { headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) throw new Error(body.error || `CRM failed (${res.status})`);
      setData(body);
    } catch (e: any) { setError(e?.message || 'Could not load CRM.'); }
    finally { setBusy(false); }
  }, [user]);
  useEffect(() => { if (isFounder) void load(); }, [isFounder, load]);

  const a = data?.activity; const t = data?.totals;
  const maxViews = Math.max(1, ...(a?.chart14d.map(d => d.views) || [1]));
  return (
    <div className="w-full max-w-6xl mx-auto px-3 py-5 text-[#F8FAFC]">
      <button onClick={onBack} className="flex items-center gap-2 min-h-[44px] text-sky-300 font-bold cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Home
      </button>
      <div className="mt-2 flex items-start gap-3">
        <div className="rounded-2xl bg-[#2563EB] p-3"><GraduationCap className="w-7 h-7 text-[#FCD34D]" /></div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">ScholarEarn Founder CRM</h1>
          <p className="text-sm text-[#FCD34D] font-bold">Know it? Answer it faster in the exam.</p>
          <p className="mt-1 text-xs text-slate-400">Visitor &amp; learning activity — aggregate only, no student names or scores.</p>
        </div>
      </div>

      {!authReady ? <p className="mt-8 text-slate-300">Checking login…</p> : !isFounder ? (
        <section className="mt-8 rounded-2xl border border-[#1E294B] bg-[#131C31] p-6 text-center">
          <ShieldCheck className="mx-auto w-10 h-10 text-sky-300" />
          <h2 className="mt-3 text-xl font-extrabold">Founder login only</h2>
          <p className="mt-2 text-sm text-slate-300">Sign in with Google <b>{FOUNDER}</b> to see the CRM.</p>
          {user && !user.isAnonymous && <p className="mt-2 text-xs text-amber-300">Signed in as {user.email || 'another account'} — please switch to the founder account.</p>}
          {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
          <button
            disabled={signingIn}
            className="mt-5 min-h-[52px] w-full sm:w-auto rounded-xl bg-[#2563EB] px-6 font-extrabold cursor-pointer disabled:opacity-60"
            onClick={async () => {
              setError(''); setSigningIn(true);
              try {
                if (user && !user.isAnonymous && (user.email || '').toLowerCase() !== FOUNDER) await logout();
                await loginWithGoogle({ returnPath: '/crm', loginHint: FOUNDER });
              } catch (e) { setError(googleSignInErrorMessage(e)); setSigningIn(false); }
            }}
          >{signingIn ? 'Opening Google… choose alsamy36@gmail.com' : 'Continue with Google'}</button>
          <p className="mt-3 text-xs text-slate-400">On mobile Google opens in this same tab, then returns to this CRM page automatically.</p>
        </section>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button onClick={() => void load()} disabled={busy}
              className="flex items-center gap-2 min-h-[44px] rounded-xl bg-[#B45309] px-4 font-extrabold disabled:opacity-50 cursor-pointer">
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <a href="/admin/feedback" className="min-h-[44px] flex items-center rounded-xl border border-[#1E294B] bg-[#131C31] px-4 font-bold text-sky-300">Question Feedback</a>
            {data && <span className="text-xs text-slate-400">Activity data starts {data.dataStarts}. Earlier history is not backfilled.</span>}
          </div>
          {error && <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
          {!data && !error && <p className="mt-8 text-slate-300">Loading CRM…</p>}
          {a && t && (
            <>
              <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Card title="Visitors today" value={a.visitorsToday} sub={`${a.newVisitorsToday} new · ${a.returningVisitorsToday} returning`} />
                <Card title="Page views today" value={a.pageViewsToday} sub={`${a.visitors7d} visitors · 7 days`} />
                <Card title="Registered users" value={t.registeredUsers} sub={`${a.activeDevices30d} active devices · 30 days`} />
                <Card title="Quiz rounds" value={a.counts.challenge_complete || 0} sub={`${t.quizRoundsSaved} saved rounds total`} />
                <Card title="Daily Board 20" value={a.counts.daily_board_view || 0} sub={`${a.counts.daily_board_select || 0} class/subject selections`} />
                <Card title="Case-Study Speed" value={a.counts.case_study_view || 0} sub={`${a.counts.case_study_complete || 0} completed`} />
                <Card title="Classroom challenges" value={t.classroomChallenges} sub={`${t.classroomResults} student results (count only)`} />
                <Card title="Feedback" value={t.feedbackReports} sub={`${t.feedbackRatings} ratings${t.avgRating ? ` · avg ${t.avgRating}★` : ''}`} />
                <Card title="Emails sent" value={t.emailSent} sub={`${t.emailOptOuts} unsubscribed`} />
                <Card title="Inactive devices" value={a.inactiveDevices30d} sub="No visit in 30 days" />
                <Card title="Guest starts" value={a.funnel.guestStart} sub={`${a.funnel.googleLoginSuccess} Google logins`} />
                <Card title="Challenge starts" value={a.funnel.challengeStart} sub={`${a.funnel.challengeComplete} completed`} />
              </div>

              <section className="mt-4 rounded-2xl border border-[#1E294B] bg-[#131C31] p-4">
                <h3 className="font-extrabold text-[#FCD34D]">Page views · last 14 days</h3>
                <div className="mt-4 flex items-end gap-1.5 h-28">
                  {a.chart14d.map(d => (
                    <div key={d.day} className="flex-1 flex flex-col items-center gap-1" title={`${d.day}: ${d.views}`}>
                      <span className="text-[10px] text-sky-300 font-bold">{d.views || ''}</span>
                      <div className="w-full rounded-t bg-gradient-to-t from-[#2563EB] to-[#38BDF8]" style={{ height: `${Math.max(4, (d.views / maxViews) * 76)}px` }} />
                      <span className="text-[9px] text-slate-500">{d.day.slice(8)}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="mt-4 rounded-2xl border border-[#1E294B] bg-[#131C31] p-4">
                <h3 className="font-extrabold text-[#FCD34D]">Guest → Login funnel</h3>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  {[
                    ['Guest start', a.funnel.guestStart], ['Google click', a.funnel.googleLoginClick],
                    ['Google login', a.funnel.googleLoginSuccess], ['Challenge start', a.funnel.challengeStart],
                    ['Challenge complete', a.funnel.challengeComplete],
                  ].map(([label, v]) => (
                    <div key={String(label)} className="rounded-xl bg-[#0B0F19] border border-[#1E294B] p-3">
                      <div className="text-2xl font-black text-sky-300">{v}</div>
                      <div className="text-[11px] text-slate-400 font-bold">{label}</div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <List title="Top pages" rows={a.topPages} empty="No page views yet today." />
                <List title="Top tools" rows={a.topTools} empty="Tool usage starts now." />
                <List title="Top topics" rows={a.topTopics} empty="No topic activity yet." />
                <List title="Top subjects" rows={a.topSubjects} empty="No subject activity yet." />
                <List title="Searches / topic choices" rows={a.searches} empty="No searches recorded yet." />
                <List title="Failed searches / 404" rows={a.failedSearches} empty="No failed searches. Good." />
              </div>
              <p className="mt-4 text-xs text-slate-500">{data.privacy}</p>
            </>
          )}
        </>
      )}
    </div>
  );
};
