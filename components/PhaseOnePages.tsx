import React from 'react';
import { ArrowLeft, Rocket, Clock, Trophy, Award, CheckCircle, BookOpen, ShieldCheck, HelpCircle } from 'lucide-react';
import { AppScreen } from '../types';

interface SeoPilotPageProps {
  onBack: () => void;
  onStartPilotChallenge: (level?: number) => void;
}

export const SeoPilotPage: React.FC<SeoPilotPageProps> = ({ onBack, onStartPilotChallenge }) => {
  const stages = [
    {
      name: '1. Exposition',
      summary: 'Introduces the protagonist, setting, and ordinary world before disruption begins.'
    },
    {
      name: '2. Inciting Incident',
      summary: 'The catalyst that breaks the status quo and launches the central dramatic conflict.'
    },
    {
      name: '3. Rising Action & Midpoint',
      summary: 'Escalating obstacles and a midpoint shift that turns reaction into focused action.'
    },
    {
      name: '4. Climax',
      summary: 'The peak of tension where the protagonist confronts the core conflict decisively.'
    },
    {
      name: '5. Falling Action & Resolution',
      summary: 'Shows the immediate consequences of the climax and ties off the main arc.'
    }
  ];

  const faqs = [
    {
      q: 'Can I try Plot Structure and Narrative without signing up or paying?',
      a: 'Yes. Free to try. Login only to save progress. Guests can complete challenges right away, and progress is stored locally in your browser until you sign in with Google.'
    },
    {
      q: 'How many questions are in each level, and how do I unlock the next one?',
      a: 'Each challenge has 5 questions. Score at least 3/5 (60%) to unlock the next level, moving from Level 1 (Foundational) through Level 5 (Mastery).'
    },
    {
      q: 'How does the timer help with exam speed?',
      a: 'The quick home-page sample uses a 30-second timer. Full 5-question challenges default to 45 seconds per question (adjustable to 30s, 60s, or untimed in Advanced Options). Your result scores both accuracy and speed so you can see whether you were accurate and fast, accurate but slow, fast but inaccurate, or inaccurate and slow.'
    },
    {
      q: 'Are rewards paid in cash?',
      a: 'No. Rewards are badges and points inside the app. No cash payment.'
    }
  ];

  return (
    <article className="w-full max-w-2xl mx-auto space-y-6 pb-12 text-left">
      <a
        href="/"
        onClick={(e) => { e.preventDefault(); onBack(); }}
        className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </a>

      <header className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[10px] border-t-[#1e3a8a] rounded-3xl p-6 md:p-8 shadow-xl space-y-4">
        <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
          Personal Study · Creative Writing · Pilot Topic
        </p>
        <h1 className="text-2xl md:text-4xl font-headline font-extrabold text-[#1e3a8a] tracking-tight leading-tight">
          Plot Structure and Narrative Timed Practice
        </h1>
        <p className="text-sm md:text-base font-body text-[#334155] leading-relaxed">
          Know the answer? Answer it faster. Practice core narrative arc concepts—from exposition and the inciting incident to three-act pacing, midpoint reversals, foreshadowing, and climax—against a countdown timer.
        </p>

        <div className="grid grid-cols-3 gap-2.5 pt-1 text-center">
          <div className="p-3 rounded-xl bg-white border border-[#e4dcc4]">
            <Clock className="w-4 h-4 text-[#1e3a8a] mx-auto mb-1" />
            <p className="text-xs font-headline font-black text-[#0f172a]">45s Default</p>
            <p className="text-[10px] text-[#64748b] font-bold">Per question</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-[#e4dcc4]">
            <Trophy className="w-4 h-4 text-[#b45309] mx-auto mb-1" />
            <p className="text-xs font-headline font-black text-[#0f172a]">Levels 1–5</p>
            <p className="text-[10px] text-[#64748b] font-bold">3/5 to unlock</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-[#e4dcc4]">
            <Award className="w-4 h-4 text-[#047857] mx-auto mb-1" />
            <p className="text-xs font-headline font-black text-[#0f172a]">In-App Badges</p>
            <p className="text-[10px] text-[#64748b] font-bold">No cash payout</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStartPilotChallenge(1)}
          className="w-full py-4 px-5 rounded-2xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-headline font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
        >
          <Rocket className="w-4 h-4 text-amber-300" />
          <span>Start Level 1 Challenge</span>
        </button>
        <p className="text-[11px] text-center font-body text-[#475569]">
          Free to try. Login only to save progress. Rewards are badges and points inside the app. No cash payment.
        </p>
      </header>

      <section className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-headline font-black text-[#1e3a8a] flex items-center gap-2">
          <BookOpen className="w-5 h-5" /> Core Concepts Covered
        </h2>
        <div className="space-y-2.5">
          {stages.map(stage => (
            <div key={stage.name} className="p-3.5 rounded-xl bg-white border border-[#e4dcc4] flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-[#047857] mt-0.5 flex-none" />
              <div>
                <h3 className="text-sm font-headline font-extrabold text-[#0f172a]">{stage.name}</h3>
                <p className="text-xs font-body text-[#475569] leading-relaxed mt-0.5">{stage.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-headline font-black text-[#1e3a8a] flex items-center gap-2">
          <HelpCircle className="w-5 h-5" /> Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {faqs.map(item => (
            <div key={item.q} className="p-4 rounded-xl bg-white border border-[#e4dcc4] space-y-1">
              <h3 className="text-sm font-headline font-extrabold text-[#0f172a]">{item.q}</h3>
              <p className="text-xs font-body text-[#475569] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
};

interface LegalPageProps {
  screen:
    | AppScreen.LEGAL_ABOUT
    | AppScreen.LEGAL_PRIVACY
    | AppScreen.LEGAL_TERMS
    | AppScreen.LEGAL_REWARDS;
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ screen, onBack }) => {
  const content: Record<LegalPageProps['screen'], { title: string; eyebrow: string; sections: { heading: string; body: string }[] }> = {
    [AppScreen.LEGAL_ABOUT]: {
      eyebrow: 'About',
      title: 'About ScholarEarn',
      sections: [
        {
          heading: 'What ScholarEarn Is',
          body: 'ScholarEarn is a teacher-built timed topic challenge platform, created by L Samy, a teacher with 15+ years of experience. It is made first for Classes 6-12 students: choose your board, class, subject and topic, answer 5-question rounds against a timer, clear Levels 1-5, and earn badges and points inside the app. Earn badges, not cash - there is no cash payment.'
        },
        {
          heading: 'Why Speed and Accuracy Together',
          body: 'Many students know the topic but answer too slowly during exams. After each challenge, ScholarEarn shows instant accuracy, average response speed, and weak topics so you can focus your next round where it matters.'
        },
        {
          heading: 'Contact',
          body: 'Built by L Samy, teacher with 15+ years of experience. Questions, feedback, or data deletion requests can be sent to support@scholarearn.com.'
        }
      ]
    },
    [AppScreen.LEGAL_PRIVACY]: {
      eyebrow: 'Legal',
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Guest Mode & Local Storage',
          body: 'You can play as a guest without entering an email address. Guest scores, mistake ledger entries, and uploaded study notes are stored locally in your browser storage.'
        },
        {
          heading: 'Optional Google Sign-In',
          body: 'If you choose to continue with Google, your display name, email, and saved progress are synced using Firebase Authentication and Cloud Firestore so you can keep your unlocked levels across sessions.'
        },
        {
          heading: 'Question Generation & Analytics',
          body: 'Topics and any study notes you select for a challenge are sent to the server and to AI providers (Google Gemini, with Groq as a fallback) solely to generate quiz questions. Do not paste personal details, passwords, or another student\'s private information into study notes. Basic usage events (such as page views, tool use, challenge starts and completions, and topic choices) are measured with Google Analytics and a first-party founder activity log to improve the learning experience. The activity log stores only aggregate product usage with hashed random device/session IDs — no student names, scores or emails, no raw IP address, and classroom student link pages are not tracked. It is visible only to the founder, is not used for advertising or profiling children, and we do not sell personal data.'
        },
        {
          heading: 'Children, Parents and Schools',
          body: 'ScholarEarn is made for school students, mainly Classes 6-12. Students should use it with parent or school permission, as required under India\'s DPDP Act for children\'s data. Guest mode needs no email and keeps progress on the device, which is the minimum-data option. Schools and parents can ask us to delete a student\'s saved progress at any time.'
        },
        {
          heading: 'Classroom Challenge Links',
          body: 'When a teacher creates a classroom challenge link, students play as guests and enter only their name and class. The student name, class, score, time taken, and weak topics are stored in Cloud Firestore and are visible only to the teacher who created the challenge - there is no public ranking of children. Challenge links expire (1-30 days, chosen by the teacher), and the teacher can close or delete a challenge and its results at any time.'
        },
        {
          heading: 'Question Feedback and Ratings',
          body: 'If you report a question or rate a round, we store only the question, your reason or star rating, and the board/class/subject/topic context, with a pseudonymous guest ID to prevent misuse. No name or email is stored with feedback. Only the founder can view feedback, and it is used to fix wrong questions and improve quality.'
        },
        {
          heading: 'Update Emails',
          body: 'If you register with Google sign-in, we may occasionally email you about new ScholarEarn features and board-exam practice from support@scholarearn.com. Every update email has an unsubscribe link; unsubscribing stops update emails and does not delete your account or progress. We do not sell email addresses or send advertising for other companies.'
        },
        {
          heading: 'Retention, Deletion and Export',
          body: 'Guest data stays in your browser until you clear browser storage. Signed-in progress is kept while your account is active so your levels are not lost. To export or delete your saved data, email support@scholarearn.com from your sign-in email address and we will act on the request. Last updated: 1 January 2027.'
        }
      ]
    },
    [AppScreen.LEGAL_TERMS]: {
      eyebrow: 'Legal',
      title: 'Terms of Use',
      sections: [
        {
          heading: 'Educational Practice Only',
          body: 'ScholarEarn provides timed practice challenges and study explanations for self-paced learning and classroom review. It does not guarantee specific examination scores or admissions outcomes.'
        },
        {
          heading: 'Your Study Notes',
          body: 'Only upload or paste study material that you have permission to use for personal or classroom study.'
        },
        {
          heading: 'AI Questions Can Be Wrong',
          body: 'Questions and explanations are generated with AI help and can sometimes be wrong or incomplete. Always verify important answers with your textbook, teacher, or official syllabus before an exam. ScholarEarn is practice support, not an official board or exam authority.'
        },
        {
          heading: 'Students, Parents and Schools',
          body: 'Students, mainly Classes 6-12, should use ScholarEarn with parent or school permission. Rewards are badges and points inside the app only - no cash payment, prizes, or money can be earned or withdrawn.'
        },
        {
          heading: 'Fair Use & Availability',
          body: 'Please do not attempt to abuse automated generation endpoints. When live AI generation is temporarily unavailable, you can use the built-in Offline Practice Set. Last updated: 30 December 2026.'
        }
      ]
    },
    [AppScreen.LEGAL_REWARDS]: {
      eyebrow: 'Rewards Rules',
      title: 'Rewards Rules: In-App Badges and Points Only',
      sections: [
        {
          heading: 'No Cash Payment',
          body: 'Rewards are badges and points inside the app. No cash payment. Points and badges cannot be exchanged, redeemed, or transferred for money or monetary prizes.'
        },
        {
          heading: 'How Points Work',
          body: 'In individual timed challenges, each correct answer earns 10 points inside the app (up to 50 points per 5-question round). Classroom battle rounds award 30 participation points to the session record.'
        },
        {
          heading: 'How Levels and Badges Unlock',
          body: 'Score at least 3/5 correct answers (60%) in a challenge to unlock the next level. There are five levels in total - Level 1 through Level 5, and Level 5 is the highest level. Points and badges stay inside the app.'
        }
      ]
    }
  };

  const doc = content[screen];

  return (
    <article className="w-full max-w-2xl mx-auto space-y-6 pb-12 text-left">
      <a
        href="/"
        onClick={(e) => { e.preventDefault(); onBack(); }}
        className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </a>

      <div className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[10px] border-t-[#1e3a8a] rounded-3xl p-6 md:p-8 shadow-xl space-y-5">
        <div className="space-y-2 border-b border-[#e4dcc4] pb-4">
          <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> {doc.eyebrow}
          </p>
          <h1 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a] tracking-tight">
            {doc.title}
          </h1>
        </div>

        <div className="space-y-4">
          {doc.sections.map(sec => (
            <section key={sec.heading} className="space-y-1">
              <h2 className="text-sm md:text-base font-headline font-extrabold text-[#0f172a]">{sec.heading}</h2>
              <p className="text-xs md:text-sm font-body text-[#334155] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        <p className="text-[11px] font-body text-[#64748b] pt-3 border-t border-[#e4dcc4]">
          ScholarEarn · Contact: <a href="mailto:support@scholarearn.com" className="text-[#1e3a8a] font-bold hover:underline">support@scholarearn.com</a>
        </p>
      </div>
    </article>
  );
};

interface NotFoundPageProps {
  requestedPath: string;
  onBack: () => void;
  onOpenPilot: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ requestedPath, onBack, onOpenPilot }) => {
  return (
    <article className="w-full max-w-xl mx-auto py-8 pb-16 text-center">
      <div className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] border-t-[8px] border-t-[#b45309] rounded-3xl p-6 md:p-8 shadow-xl space-y-4">
        <p className="text-[11px] font-headline font-black uppercase tracking-widest text-[#b45309]">
          Error 404
        </p>
        <h1 className="text-2xl md:text-3xl font-headline font-extrabold text-[#1e3a8a] tracking-tight">
          Page Not Found
        </h1>
        <p className="text-sm font-body text-[#334155] leading-relaxed">
          We could not find{' '}
          <code className="font-mono text-xs bg-[#e4dcc4]/60 text-[#0f172a] px-1.5 py-0.5 rounded break-all">
            {requestedPath || '/404'}
          </code>{' '}
          on ScholarEarn.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); onBack(); }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-headline font-extrabold text-xs uppercase tracking-wider transition-colors no-underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </a>
          <a
            href="/topics/plot-structure-and-narrative"
            onClick={(e) => { e.preventDefault(); onOpenPilot(); }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#f5efe0] border border-[#1e3a8a] text-[#1e3a8a] font-headline font-extrabold text-xs uppercase tracking-wider transition-colors no-underline"
          >
            <BookOpen className="w-4 h-4" /> Pilot Topic Guide
          </a>
        </div>
      </div>
    </article>
  );
};
