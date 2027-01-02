import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  BookOpen, Sparkles, Rocket, Trophy, Play, CheckCircle, 
  ChevronRight, Volume2, VolumeX, Shield, ArrowLeft, Plus, 
  Trash2, Eye, Award, Clock, GraduationCap, Monitor, FileText,
  User, ShieldCheck, HelpCircle, Laptop, Smartphone, Lightbulb, Users,
  ListRestart, Check, X, SignalLow, SignalMedium, SignalHigh,
  Settings, LogOut, Info, RefreshCw, Mic, MicOff, Download, Printer,
  Zap, ArrowRight, Share2, Copy, Menu, MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  QuestionType, StudyFocus, TestRecord, StudyMaterial,
  UserProfile, QuizQuestion, QuizSession, DifficultyLevel,
  Group, ClassroomSession, AppScreen, MissedQuestionRecord, TopicAccuracyStat
} from './types';
import { Button } from './components/Button';
import { PlayableSampleQuestionCard, getSpeedAccuracyFeedback } from './components/PlayableSampleQuestionCard';
import { SeoPilotPage, LegalPage, NotFoundPage } from './components/PhaseOnePages';
import { ClassroomChallengePage } from './components/ClassroomChallenge';
import { CaseStudySpeedPage } from './components/CaseStudySpeed';
import { DailyBoard20Page } from './components/DailyBoard20';
import { ReportQuestionButton, RoundRating, AdminFeedbackPage } from './components/FeedbackWidgets';
import { FounderCrmPage } from './components/FounderCrm';
import { trackActivity } from './services/activity';
import { getSeoPageByPath, hasNonIndexableQuery, NOT_FOUND_META, SITE_ORIGIN } from './lib/seoPages.js';
import { db, auth, loginWithGoogle, completeGoogleRedirectSignIn, consumeAuthReturnPath, googleSignInErrorMessage, loginAnonymously, logout, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { generateQuizQuestions, speakTextLocal, generateOfflineQuizQuestions, QuizGenerationError, lastGenerationMeta } from './services/geminiService';
import * as pdfjsLib from 'pdfjs-dist';
import { get as get_idb, set as set_idb } from 'idb-keyval';

// Configure pdfjs worker source via jsDelivr CDN
const pdfjsVersion = pdfjsLib.version || '5.6.205';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs`;

// --- Progressive Level & Bloom's Taxonomy Difficulty Evaluator Helper ---
export const getLevelDifficultyInfo = (lvl: number) => {
  const levelNum = Math.max(1, lvl || 1);
  if (levelNum === 1) {
    return {
      name: 'Foundational',
      bloomStage: 'Recall & Comprehension',
      difficulty: DifficultyLevel.LOW,
      badgeColor: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
      description: 'Bloom Lv 1-2: Core definitions, formulas, units & direct conceptual recall'
    };
  } else if (levelNum === 2) {
    return {
      name: 'Intermediate',
      bloomStage: 'Conceptual Understanding',
      difficulty: DifficultyLevel.MEDIUM,
      badgeColor: 'bg-blue-500/15 text-blue-700 border-blue-500/30',
      description: 'Bloom Lv 2-3: Conceptual understanding, unit checks & two-step application'
    };
  } else if (levelNum === 3) {
    return {
      name: 'Board Rigor',
      bloomStage: 'Multi-step Application',
      difficulty: DifficultyLevel.HIGH,
      badgeColor: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
      description: 'Bloom Lv 3-4: Multi-step application, case-based & assertion-reasoning rigor'
    };
  } else if (levelNum === 4) {
    return {
      name: 'Advanced HOTS',
      bloomStage: 'Analysis & Synthesis',
      difficulty: DifficultyLevel.HIGH,
      badgeColor: 'bg-purple-500/15 text-purple-700 border-purple-500/30',
      description: 'Bloom Lv 4-5: Higher-Order Thinking Skills (HOTS) & multi-concept analysis'
    };
  } else {
    return {
      name: `Mastery Lv ${levelNum}`,
      bloomStage: 'Evaluation & HOTS',
      difficulty: DifficultyLevel.HIGH,
      badgeColor: 'bg-rose-500/15 text-rose-700 border-rose-500/30',
      description: 'Bloom Lv 5-6: Inverse problem solving, evaluation & exemplar HOTS depth'
    };
  }
};

const SCHOOL_BOARD_OPTIONS = [
  'CBSE',
  'ICSE',
  'State Board',
  'IB',
  'Cambridge',
  'Other / Not sure'
] as const;

const SCHOOL_CLASS_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

const STATE_BOARD_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Other State'
] as const;

const COLLEGE_YEAR_OPTIONS = [
  'First Year',
  'Second Year',
  'Third Year',
  'Fourth Year',
  'Postgraduate / Other'
] as const;

const COMPETITIVE_EXAM_OPTIONS = [
  'UPSC',
  'JEE',
  'NEET',
  'TNPSC',
  'SSC',
  'GATE',
  'CAT',
  'Other'
] as const;

type AudienceLevel = 'School' | 'College' | 'Competitive' | 'Personal';

const normalizeAudience = (value?: string | null): AudienceLevel | undefined => {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return undefined;
  if (v === 'school' || v.includes('k-12') || v.includes('school')) return 'School';
  if (v === 'college' || v.includes('degree') || v.includes('university')) return 'College';
  if (v === 'competitive' || v.includes('exam') || v.includes('entrance')) return 'Competitive';
  if (v === 'personal' || v.includes('self')) return 'Personal';
  return undefined;
};

const normalizeSchoolBoard = (value?: string | null): string => {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^igcse$/i.test(v) || /^cambridge(\s+igcse)?$/i.test(v)) return 'Cambridge';
  if (/^other(\s*\/\s*not\s*sure)?$/i.test(v) || /^not\s*sure$/i.test(v)) return 'Other / Not sure';
  const matched = SCHOOL_BOARD_OPTIONS.find(opt => opt.toLowerCase() === v.toLowerCase());
  return matched || v;
};

const normalizeSchoolClass = (value?: string | null): string => {
  const v = String(value || '').trim();
  if (!v) return '';
  const stripped = v.replace(/^(class|grade|std\.?|standard)\s*/i, '').trim();
  if (/^(1[0-2]|[1-9])$/.test(stripped)) return stripped;
  return '';
};

const normalizeStateBoardState = (value?: string | null): string => {
  const v = String(value || '').trim();
  if (!v) return '';
  const matched = STATE_BOARD_STATES.find(opt => opt.toLowerCase() === v.toLowerCase());
  return matched || 'Other State';
};

// --- Browser-Native Audio Feedback Synthesizer ---
let audioCtx: AudioContext | null = null;

const playAudioFeedback = (isCorrect: boolean) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    } else if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    if (isCorrect) {
      // Pleasant rising bright two-tone chime (Interval of major third / perfect fifth)
      // Note A: C5 (523.25 Hz)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.08); // slide cleanly up to E5
      
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      
      osc1.start(now);
      osc1.stop(now + 0.25);

      // Note B: E5 (659.25 Hz) -> A5 (880.00 Hz)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      
      const delay = 0.08;
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + delay);
      osc2.frequency.exponentialRampToValueAtTime(880.00, now + delay + 0.12);
      
      gain2.gain.setValueAtTime(0.001, now + delay);
      gain2.gain.linearRampToValueAtTime(0.15, now + delay + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.35);
      
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      
      osc2.start(now + delay);
      osc2.stop(now + delay + 0.35);
    } else {
      // Soft low-passed descending buzz tone (Triangle wave filters out harsh harmonics, pleasant design)
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150.00, now);
      osc.frequency.linearRampToValueAtTime(110.00, now + 0.3);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (error) {
    console.warn("Native audio synthesizer blocked or unsupported:", error);
  }
};

// --- Sub-Component: MotivationalPopup ---
interface MotivationalPopupProps {
  show: boolean;
  label?: string;
  onClose: () => void;
}
const MotivationalPopup: React.FC<MotivationalPopupProps> = ({ show, label = "Spectacular!", onClose }) => {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(onClose, 2500);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: -50 }}
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-secondary text-on-secondary px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-3 font-headline font-extrabold text-sm uppercase italic tracking-widest neon-glow-secondary"
        >
          <Sparkles className="w-5 h-5 text-white animate-spin" />
          <span>{label}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// --- Sub-Component: MaterialManager ---
interface MaterialManagerProps {
  isOpen: boolean;
  onClose: () => void;
  materials: StudyMaterial[];
  onAdd: (title: string, content: string) => void;
  onDelete: (id: string) => void;
  onToggleSelect: (id: string) => void;
  selectedIds: string[];
  onClearSelection?: () => void;
  onStartDiagnosticFromSelected?: () => void;
  onStartClassroomFromSelected?: () => void;
}
const MaterialManager: React.FC<MaterialManagerProps> = ({
  isOpen, onClose, materials, onAdd, onDelete, onToggleSelect, selectedIds,
  onClearSelection, onStartDiagnosticFromSelected, onStartClassroomFromSelected
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'pdf'>('text');

  // Manual text tab state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  // PDF Book tab state
  const [pdfParsing, setPdfParsing] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });
  const [dragActive, setDragActive] = useState(false);

  const [error, setError] = useState('');
  const pdfInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please fill in both title and contents.');
      return;
    }
    onAdd(title.trim(), content.trim());
    setTitle('');
    setContent('');
    setError('');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handlePdfFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handlePdfFile(e.target.files[0]);
    }
  };

  const handlePdfFile = async (file: File) => {
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith('.pdf')) {
      setError("Please select a valid PDF file (.pdf format).");
      return;
    }

    setPdfParsing(true);
    setError("");
    setPdfProgress({ current: 0, total: 0 });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;
      setPdfProgress({ current: 0, total: totalPages });

      let fullText = "";

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        setPdfProgress({ current: pageNum, total: totalPages });
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        const pageText = textContent.items
          .map((item: any) => item.str || '')
          .join(' ');

        fullText += `--- Page ${pageNum} ---\n` + pageText + '\n\n';
      }

      const trimmedText = fullText.trim();
      if (!trimmedText || trimmedText.length < 15) {
        throw new Error("Could not extract any extractable text from this digital book. Ensure it is not an image-only scan or completely blank.");
      }

      // Format readable title by omitting extension & spacing symbols
      const displayTitle = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[_-]/g, " ")
        .trim();

      onAdd(displayTitle, trimmedText);
      setPdfParsing(false);
      setPdfProgress({ current: 0, total: 0 });
    } catch (err: any) {
      console.error("PDF Parsing exception:", err);
      setError(err?.message || "Failure parsing full book contents. Try another PDF or paste text chapters.");
      setPdfParsing(false);
      setPdfProgress({ current: 0, total: 0 });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-surface border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-6 border-b border-white/10 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-primary" />
            <h3 className="text-xl font-headline font-extrabold text-on-surface tracking-tighter">Study Material Hub</h3>
          </div>
          <button 
            onClick={onClose} 
            disabled={pdfParsing}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-full bg-white/5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto no-scrollbar space-y-6 flex-1">
          {error && <p className="text-xs text-error font-body font-bold">{error}</p>}

          {/* Interactive Navigation Tabs switcher */}
          <div className="flex gap-2 p-1.5 bg-white/5 rounded-2xl border border-white/5">
            <button
              onClick={() => { if (!pdfParsing) setActiveTab('text'); }}
              disabled={pdfParsing}
              type="button"
              className={`flex-1 py-2 rounded-xl text-xs font-headline font-extrabold transition-all cursor-pointer ${activeTab === 'text' ? 'bg-primary text-on-primary shadow-lg' : 'text-on-surface-variant hover:text-on-surface opacity-70'} disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              Paste Reading Text
            </button>
            <button
              onClick={() => { if (!pdfParsing) setActiveTab('pdf'); }}
              disabled={pdfParsing}
              type="button"
              className={`flex-1 py-2 rounded-xl text-xs font-headline font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${activeTab === 'pdf' ? 'bg-primary text-on-primary shadow-lg' : 'text-on-surface-variant hover:text-on-surface opacity-70'} disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <FileText className="w-3.5 h-3.5" /> Book Uploader (.PDF)
            </button>
          </div>

          {activeTab === 'text' ? (
            <form onSubmit={handleSubmit} className="space-y-4 bg-white/5 p-5 rounded-2xl border border-white/5">
              <p className="text-xs font-headline font-extrabold uppercase text-primary tracking-wider italic">Add Curriculum Text</p>
              <input 
                type="text" 
                placeholder="Material Title (e.g. NCERT Science Chapter 12)" 
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-surface-container border border-white/5 text-sm font-body font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <textarea 
                placeholder="Paste official textbook reading segments, curriculum syllabus points, or study notes here..." 
                value={content}
                rows={4}
                onChange={e => setContent(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-surface-container border border-white/5 text-sm font-body font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <Button type="submit" className="py-2.5">Ingest Material</Button>
            </form>
          ) : (
            <div className="space-y-4 bg-white/5 p-5 rounded-2xl border border-white/5">
              <div className="flex justify-between items-center">
                <p className="text-xs font-headline font-extrabold uppercase text-primary tracking-wider italic">Upload Entire Textbook Book</p>
                <span className="text-[10px] font-mono font-bold bg-primary/15 text-primary px-2 py-0.5 rounded-full">Offline Storage Only</span>
              </div>

              {pdfParsing ? (
                <div className="border border-primary/20 bg-primary/5 rounded-2xl p-6 text-center space-y-4">
                  <div className="flex justify-center">
                    <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-headline font-extrabold text-on-surface">Extracting Full Study Companion</p>
                    <p className="text-xs text-on-surface-variant">Page {pdfProgress.current} of {pdfProgress.total || 'estimating...'}</p>
                  </div>
                  
                  {/* Visual Progress Bar */}
                  <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden border border-white/5">
                    <div 
                      className="bg-primary h-full rounded-full transition-all duration-150" 
                      style={{ width: `${pdfProgress.total ? (pdfProgress.current / pdfProgress.total) * 100 : 0}%` }}
                    />
                  </div>
                  <p className="text-[9px] text-primary/80 font-mono tracking-widest uppercase">Converting Digital Layout Offline...</p>
                </div>
              ) : (
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => pdfInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${dragActive ? 'border-primary bg-primary/10' : 'border-white/10 hover:border-primary/45 hover:bg-white/5'}`}
                >
                  <input 
                    ref={pdfInputRef}
                    type="file" 
                    accept="application/pdf"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="flex flex-col items-center gap-3">
                    <FileText className="w-10 h-10 text-primary/70" />
                    <div className="space-y-1.5">
                      <p className="text-sm font-headline font-extrabold text-on-surface">Drag &amp; Drop textbook book file here</p>
                      <p className="text-xs text-on-surface-variant">or <span className="text-primary hover:underline font-bold">browse local files (.pdf)</span></p>
                    </div>
                    <p className="text-[10px] uppercase text-on-surface-variant/40 font-mono tracking-wider">IndexedDB client side cache handles entire files safely offline</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-headline font-extrabold uppercase text-on-surface-variant tracking-wider">
                Your Source Library ({materials.length}) {selectedIds.length > 0 ? `• ${selectedIds.length} Selected` : ''}
              </p>
              {selectedIds.length > 0 && onClearSelection && (
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="text-[10px] font-headline font-bold text-primary hover:underline uppercase tracking-wider"
                >
                  Clear Selected
                </button>
              )}
            </div>
            {materials.length === 0 ? (
              <p className="text-xs text-on-surface-variant/70 italic text-center py-6">No custom reading materials added yet. The AI Tutor is operating in default Curriculum mode.</p>
            ) : (
              <div className="space-y-2">
                {materials.map(m => {
                  const isChecked = selectedIds.includes(m.id);
                  return (
                    <div key={m.id} className={`flex items-center justify-between p-4 rounded-xl border ${isChecked ? 'bg-primary/10 border-primary/40' : 'bg-surface-container-lowest border-white/5'} transition-all`}>
                      <button 
                        type="button"
                        onClick={() => onToggleSelect(m.id)}
                        disabled={pdfParsing}
                        className="flex-1 text-left disabled:opacity-50 disabled:cursor-not-allowed flex items-start gap-3"
                      >
                        <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-none transition-colors ${isChecked ? 'bg-primary border-primary text-on-primary' : 'border-white/30 bg-white/5'}`}>
                          {isChecked && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-headline font-extrabold text-on-surface truncate">
                            {m.title}
                          </p>
                          <p className="text-xs text-on-surface-variant line-clamp-1 mt-0.5">{m.content}</p>
                        </div>
                      </button>
                      <button 
                        type="button"
                        onClick={() => onDelete(m.id)}
                        disabled={pdfParsing}
                        className="text-error/70 hover:text-error p-2 hover:bg-white/5 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedIds.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {onStartDiagnosticFromSelected && (
                  <Button
                    type="button"
                    onClick={() => { onClose(); onStartDiagnosticFromSelected(); }}
                    className="py-2.5 text-[10px] font-headline font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <Rocket className="w-3.5 h-3.5" /> Start Diagnostic from Selected
                  </Button>
                )}
                {onStartClassroomFromSelected && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => { onClose(); onStartClassroomFromSelected(); }}
                    className="py-2.5 text-[10px] font-headline font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" /> Classroom Battle from Selected
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// --- Sub-Component: ClassroomSetupView ---
interface ClassroomSetupViewProps {
  onStart: (groups: Group[], timer: number) => void;
  onCancel: () => void;
  initialTimer?: number;
  selectedSourceTitles?: string[];
  onClearSources?: () => void;
}
const ClassroomSetupView: React.FC<ClassroomSetupViewProps> = ({
  onStart, onCancel, initialTimer = 45, selectedSourceTitles = [], onClearSources
}) => {
  const [groups, setGroups] = useState<Group[]>([
    { id: '1', name: 'Alpha Squad', score: 0, members: [] },
    { id: '2', name: 'Beta Brains', score: 0, members: [] },
    { id: '3', name: 'Gamma Giants', score: 0, members: [] },
    { id: '4', name: 'Delta Dynamos', score: 0, members: [] },
  ]);
  const [timer, setTimer] = useState<number>(initialTimer);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addGroup = () => {
    if (groups.length >= 5) return;
    const newId = Math.max(...groups.map(g => parseInt(g.id) || 0), 0) + 1;
    const idStr = newId.toString();
    setGroups([...groups, { id: idStr, name: `Group ${idStr}`, score: 0, members: [] }]);
  };

  const removeGroup = (id: string) => {
    if (groups.length <= 2) return;
    setGroups(groups.filter(g => g.id !== id));
  };

  const updateGroupName = (id: string, name: string) => {
    setGroups(groups.map(g => g.id === id ? { ...g, name } : g));
  };

  const updateGroupDifficulty = (id: string, difficulty: DifficultyLevel) => {
    setGroups(groups.map(g => g.id === id ? { ...g, difficulty } : g));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const names = text.split(/[\n,]/).map(n => n.trim()).filter(n => n !== "");
      const newGroups: Group[] = names.slice(0, 5).map((name, idx) => ({
        id: (idx + 1).toString(),
        name: name,
        score: 0,
        members: []
      }));
      if (newGroups.length >= 2) {
        setGroups(newGroups);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in pb-10 max-w-4xl mx-auto">
      <div className="bg-surface-container-lowest/80 glass-card p-6 md:p-10 rounded-[2rem] shadow-2xl border border-white/10 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl md:text-4xl font-headline font-extrabold text-on-surface tracking-tighter italic tv-text-shadow">Battle Setup</h2>
          <Button onClick={onCancel} variant="outline" className="rounded-full w-10 h-10 min-h-0 flex items-center justify-center border-white/10 p-0">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {selectedSourceTitles.length > 0 && (
          <div className="bg-primary/10 border border-primary/25 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-primary flex-none" />
              <div className="min-w-0">
                <p className="text-[10px] font-headline font-extrabold uppercase tracking-wider text-primary">
                  Active Study Library Notes ({selectedSourceTitles.length})
                </p>
                <p className="text-xs font-body font-bold text-on-surface truncate">
                  {selectedSourceTitles.join(' • ')}
                </p>
              </div>
            </div>
            {onClearSources && (
              <button
                type="button"
                onClick={onClearSources}
                className="text-[10px] font-headline font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-on-surface-variant"
              >
                Use Topic Instead
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-2">
          <h3 className="text-xs md:text-sm font-headline font-extrabold text-slate-200 uppercase tracking-widest italic">Group Configuration</h3>
          <div className="flex items-center gap-2">
             <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".txt,.csv" className="hidden" />
             <button 
               type="button"
               onClick={() => fileInputRef.current?.click()}
               className="text-[10px] font-headline font-extrabold text-sky-200 bg-sky-500/20 border border-sky-400/35 px-3 py-1.5 rounded-lg hover:bg-sky-500/30 transition-colors uppercase cursor-pointer"
             >
               Load TXT/CSV Lists
             </button>
             <span className="text-xs font-headline font-extrabold text-on-surface bg-surface-container border border-white/10 px-3 py-1.5 rounded-lg">{groups.length}/5</span>
          </div>
        </div>

        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.id} className="flex gap-3 items-center bg-white/5 p-4 rounded-xl border border-white/5">
              <div className="flex-1 space-y-2">
                <input 
                  type="text" 
                  value={group.name} 
                  onChange={e => updateGroupName(group.id, e.target.value)} 
                  className="w-full px-4 py-2 text-sm rounded-xl bg-surface border border-white/10 text-on-surface focus:outline-none focus:ring-1 focus:ring-primary font-body font-bold" 
                  placeholder={`Group ${group.id} Name`}
                />
                <div className="flex gap-1">
                  {Object.values(DifficultyLevel).filter(l => l !== DifficultyLevel.DEFAULT).map(level => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updateGroupDifficulty(group.id, level)}
                      className={`flex-1 py-1 rounded-lg text-[8px] font-headline font-extrabold uppercase border transition-all flex items-center justify-center gap-1 ${
                        (group.difficulty || DifficultyLevel.LOW) === level 
                          ? 'bg-primary text-on-primary border-primary' 
                          : 'bg-surface-container-lowest text-outline border-outline-variant/10 hover:border-primary-container'
                      }`}
                    >
                      {level === DifficultyLevel.LOW && <SignalLow className="w-2.5 h-2.5" />}
                      {level === DifficultyLevel.MEDIUM && <SignalMedium className="w-2.5 h-2.5" />}
                      {level === DifficultyLevel.HIGH && <SignalHigh className="w-2.5 h-2.5" />}
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <button 
                onClick={() => removeGroup(group.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-error-container/30 text-error hover:bg-error-container transition-all"
                disabled={groups.length <= 2}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {groups.length < 5 && (
          <button 
            onClick={addGroup}
            className="w-full py-3 rounded-xl border border-dashed border-white/10 text-on-surface-variant text-xs font-headline font-extrabold uppercase hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2 bg-white/5"
          >
            <Plus className="w-4 h-4" /> Add Team
          </button>
        )}

        <div className="pt-4 border-t border-white/5 flex justify-between items-center text-xs">
          <label className="font-headline font-extrabold text-on-surface-variant uppercase tracking-widest italic">Question Timer</label>
          <select 
            value={timer} 
            onChange={(e) => setTimer(Number(e.target.value))}
            className="bg-surface-container border border-white/5 rounded-lg px-3 py-1.5 font-body font-bold text-on-surface focus:outline-none text-xs"
          >
            <option value={0}>Practice (Untimed)</option>
            <option value={30}>30 Secs</option>
            <option value={45}>45 Secs (Rec)</option>
            <option value={60}>60 Secs</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3">
        <Button onClick={() => onStart(groups, timer)} className="h-16 rounded-[2rem] font-headline font-extrabold uppercase tracking-widest text-xs shadow-2xl shadow-primary/40 neon-glow-primary">
          Launch Classroom Battle
        </Button>
        <Button onClick={onCancel} variant="outline" className="h-12 rounded-[1.5rem] font-headline font-extrabold uppercase tracking-widest text-[9px] border-white/10 bg-surface-container-lowest/10">
          Cancel Setup
        </Button>
      </div>
    </div>
  );
};

// --- Sub-Component: StudyLibraryInlinePanel ---
const StudyLibraryInlinePanel: React.FC<{
  materials: StudyMaterial[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onClearSelection: () => void;
  onAdd: (title: string, content: string) => void;
  onDelete: (id: string) => void;
  onStartDiagnosticFromSelected: () => void;
  onStartClassroomFromSelected: () => void;
}> = ({
  materials, selectedIds, onToggleSelect, onClearSelection,
  onAdd, onDelete, onStartDiagnosticFromSelected, onStartClassroomFromSelected
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'pdf'>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [pdfParsing, setPdfParsing] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Fill in both title and contents.');
      return;
    }
    onAdd(title.trim(), content.trim());
    setTitle('');
    setContent('');
    setError('');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handlePdfFile(e.dataTransfer.files[0]);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) handlePdfFile(e.target.files[0]);
  };

  const handlePdfFile = async (file: File) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith('.pdf')) {
      setError("Please select a valid PDF file.");
      return;
    }
    setPdfParsing(true); setError(""); setPdfProgress({ current: 0, total: 0 });
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;
      setPdfProgress({ current: 0, total: totalPages });
      let fullText = "";
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        setPdfProgress({ current: pageNum, total: totalPages });
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str || '').join(' ');
        fullText += `--- Page ${pageNum} ---\n` + pageText + '\n\n';
      }
      const trimmedText = fullText.trim();
      if (!trimmedText || trimmedText.length < 15) throw new Error("Could not extract any text.");
      const displayTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ").trim();
      onAdd(displayTitle, trimmedText);
      setPdfParsing(false);
    } catch (err: any) {
      setError(err?.message || "Failure parsing PDF.");
      setPdfParsing(false);
    }
  };

  return (
    <div className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] shadow-xl rounded-[2rem] p-5 space-y-4 relative overflow-hidden border-t-[10px] border-[#b45309] h-full flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#e4dcc4] pb-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4.5 h-4.5 text-[#b45309]" />
            <div>
              <h3 className="text-sm font-headline font-black text-[#1e3a8a] tracking-tight">Study Library</h3>
              <p className="text-[8px] text-[#7c755d] uppercase tracking-wider font-extrabold mt-0.5">Select Notes or Syllabus for Direct Question Generation</p>
            </div>
          </div>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-none">
              <span className="text-[9px] font-headline font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md">
                {selectedIds.length} Checked
              </span>
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[9px] font-headline font-bold uppercase text-[#7c755d] hover:text-[#1e3a8a] underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {error && <p className="text-[10px] text-red-600 font-bold bg-red-50 p-2 rounded-xl border border-red-100">{error}</p>}

        <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-0.5 no-scrollbar">
          {materials.length === 0 ? (
            <p className="text-[10px] text-[#7c755d]/80 italic text-center py-4 bg-[#f5efe0]/40 rounded-xl border border-dashed border-[#e4dcc4]">No custom syllabus text added. Evaluating using standard curriculum standards.</p>
          ) : (
            materials.map(m => {
              const isChecked = selectedIds.includes(m.id);
              return (
                <div 
                  key={m.id} 
                  className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                    isChecked
                      ? 'bg-[#1e3a8a]/10 border-[#1e3a8a]/40 shadow-sm' 
                      : 'bg-[#fcfaf4] border-[#e4dcc4] hover:bg-[#f5efe0]'
                  }`}
                >
                  <button 
                    type="button"
                    onClick={() => onToggleSelect(m.id)}
                    disabled={pdfParsing}
                    className="flex-1 text-left min-w-0 flex items-start gap-2"
                    aria-pressed={isChecked}
                  >
                    <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-none transition-colors ${
                      isChecked
                        ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                        : 'bg-white border-[#94a3b8]'
                    }`}>
                      {isChecked && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-headline font-extrabold text-[#1e3a8a] block truncate">
                        {m.title}
                      </span>
                      <span className="text-[9px] font-body text-[#64748b] block truncate">
                        {m.content}
                      </span>
                    </div>
                  </button>
                  <button 
                    type="button"
                    onClick={() => onDelete(m.id)}
                    disabled={pdfParsing}
                    className="text-red-700 hover:text-red-900 p-1 hover:bg-red-50 rounded-lg transition-colors ml-1 flex-none"
                    title="Remove material"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Direct Launch Controls when 1 or more Study Library items are selected */}
        {selectedIds.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              data-testid="library-start-diagnostic-btn"
              onClick={onStartDiagnosticFromSelected}
              className="py-2.5 px-3 rounded-xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-headline font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5 text-amber-300" />
              <span>Start Diagnostic from Selected</span>
            </button>
            <button
              type="button"
              data-testid="library-classroom-battle-btn"
              onClick={onStartClassroomFromSelected}
              className="py-2.5 px-3 rounded-xl bg-[#b45309] hover:bg-[#92400e] text-white font-headline font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Classroom Battle from Selected</span>
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-3 border-t border-[#e4dcc4]">
        {/* Toggle options */}
        <div className="flex gap-1 p-0.5 bg-[#f5efe0] rounded-lg border border-[#e4dcc4]">
          <button
            onClick={() => { if (!pdfParsing) setActiveTab('text'); }}
            disabled={pdfParsing}
            className={`flex-1 py-1 rounded-md text-[9px] font-headline font-extrabold transition-all uppercase tracking-wider ${
              activeTab === 'text' ? 'bg-[#1e3a8a] text-white shadow-sm' : 'text-[#7c755d] hover:text-[#1e3a8a]'
            }`}
          >
            Paste Text
          </button>
          <button
            onClick={() => { if (!pdfParsing) setActiveTab('pdf'); }}
            disabled={pdfParsing}
            className={`flex-1 py-1 rounded-md text-[9px] font-headline font-extrabold transition-all uppercase tracking-wider flex items-center justify-center gap-0.5 ${
              activeTab === 'pdf' ? 'bg-[#1e3a8a] text-white shadow-sm' : 'text-[#7c755d] hover:text-[#1e3a8a]'
            }`}
          >
            <FileText className="w-3 h-3" /> PDF Book
          </button>
        </div>

        {activeTab === 'text' ? (
          <form onSubmit={handleSubmit} className="space-y-1.5">
            <input 
              type="text" 
              placeholder="Title (e.g. Science Ch 5)" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-[10px] rounded-lg bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-[#1e3a8a] font-bold"
            />
            <textarea 
              placeholder="Paste reading texts..." 
              value={content}
              rows={2}
              onChange={e => setContent(e.target.value)}
              className="w-full px-2.5 py-1.5 text-[10px] rounded-lg bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-[#1e3a8a] font-bold"
            />
            <button 
              type="submit" 
              className="w-full py-1.5 bg-[#b45309] hover:bg-[#92400e] text-white font-headline font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-colors shadow-sm"
            >
              Ingest Notes
            </button>
          </form>
        ) : (
          <div className="space-y-1">
            {pdfParsing ? (
              <div className="bg-[#1e3a8a]/5 border border-[#1e3a8a]/10 rounded-lg p-2.5 text-center space-y-1">
                <RefreshCw className="w-4 h-4 text-[#1e3a8a] animate-spin mx-auto" />
                <p className="text-[10px] font-bold text-[#1e293b]">Extracting Book...</p>
                <div className="w-full bg-[#cbd5e1] rounded-full h-1 overflow-hidden">
                  <div className="bg-[#1e3a8a] h-full transition-all" style={{ width: `${pdfProgress.total ? (pdfProgress.current / pdfProgress.total) * 100 : 0}%` }} />
                </div>
              </div>
            ) : (
              <div 
                onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}
                onClick={() => pdfInputRef.current?.click()}
                className={`border border-dashed rounded-lg p-3 text-center cursor-pointer transition-all ${
                  dragActive ? 'border-[#1e3a8a] bg-[#1e3a8a]/5' : 'border-[#cbd5e1] hover:border-[#1e3a8a]'
                }`}
              >
                <input ref={pdfInputRef} type="file" accept="application/pdf" onChange={handleFileInputChange} className="hidden" />
                <FileText className="w-4 h-4 text-[#cbd5e1] mx-auto mb-0.5" />
                <p className="text-[9px] font-bold text-[#1e293b]">Drag or Click PDF Book</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// --- Sub-Component: ProgressScreen ---
const ProgressScreen: React.FC<{
  user: UserProfile;
  onBack: () => void;
  onRetryMistakes: () => void;
  onClearMistakes: () => void;
}> = ({ user, onBack, onRetryMistakes, onClearMistakes }) => {
  const history = user.testHistory || [];
  const masteryLevel = Math.max(user.highestLevel || 1, user.level || 1);
  const missedList = user.missedQuestions || [];
  const topicAccuracyList = Object.values(user.topicStats || {}).sort((a, b) => b.total - a.total);

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in pb-10 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Award className="w-6 h-6 text-primary" />
          <h2 className="text-xl md:text-2xl font-headline font-extrabold text-on-surface tracking-tighter">My Diagnostics Record</h2>
        </div>
        <Button onClick={onBack} variant="outline" className="h-9 px-4 w-auto text-[9px] font-headline font-extrabold uppercase tracking-widest">Back</Button>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="bg-primary/10 border border-primary/20 p-5 rounded-2xl text-on-surface shadow-md">
          <p className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-primary italic">Total Accumulated Points</p>
          <p className="text-2xl font-headline font-extrabold tracking-tighter mt-1">{user.totalPoints.toLocaleString() || 0} pts</p>
        </div>
        <div className="bg-secondary/10 border border-secondary/20 p-5 rounded-2xl text-on-surface shadow-md">
          <p className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-secondary italic">Highest Mastery Level</p>
          <p className="text-2xl font-headline font-extrabold tracking-tighter mt-1">Level {masteryLevel}</p>
          
          {/* Rank Progress Bar */}
          <div className="mt-4 pt-3 border-t border-secondary/20">
            {masteryLevel < 5 ? (
              <>
                <div className="flex justify-between items-center text-[9px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                  <span>Next: Scholar</span>
                  <span>{Math.max(0, 5 - masteryLevel)} levels to go</span>
                </div>
                <div className="h-2 w-full bg-secondary/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-secondary transition-all duration-1000 ease-out"
                    style={{ width: `${(masteryLevel / 5) * 100}%` }}
                  />
                </div>
              </>
            ) : masteryLevel < 10 ? (
              <>
                <div className="flex justify-between items-center text-[9px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                  <span>Next: Elite</span>
                  <span>{Math.max(0, 10 - masteryLevel)} levels to go</span>
                </div>
                <div className="h-2 w-full bg-secondary/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-secondary transition-all duration-1000 ease-out"
                    style={{ width: `${((masteryLevel - 5) / 5) * 100}%` }}
                  />
                </div>
              </>
            ) : (
               <div className="flex justify-between items-center text-[9px] font-bold text-secondary uppercase tracking-wider">
                  <span>Rank: Elite</span>
                  <span>Max Level Reached!</span>
               </div>
            )}
          </div>
        </div>
      </div>

      {/* Topic-Wise Accuracy Summary */}
      <div className="bg-surface-container-lowest border border-white/10 p-5 rounded-2xl space-y-3">
        <p className="text-xs font-headline font-extrabold uppercase tracking-wider text-on-surface-variant">
          Topic-Wise Accuracy Summary ({topicAccuracyList.length})
        </p>
        {topicAccuracyList.length === 0 ? (
          <p className="text-xs text-on-surface-variant/70 italic text-center py-4">
            Answer diagnostic questions to build your topic-wise accuracy profile.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {topicAccuracyList.map(stat => {
              const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
              const barColor = pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-500';
              return (
                <div key={stat.topic} className="p-3.5 rounded-xl bg-surface border border-white/5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-headline font-extrabold text-on-surface truncate">{stat.topic}</span>
                    <span className="text-xs font-mono font-black text-primary flex-none">{pct}% ({stat.correct}/{stat.total})</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mistake Ledger */}
      <div className="bg-surface-container-lowest border border-rose-500/20 p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-headline font-extrabold uppercase tracking-wider text-rose-400">
              Mistake Ledger ({missedList.length})
            </p>
            <p className="text-[11px] text-on-surface-variant font-body mt-0.5">
              Missed questions are saved for targeted revision. Retry and answer correctly to master and clear them.
            </p>
          </div>
          {missedList.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRetryMistakes}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-headline font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <ListRestart className="w-3.5 h-3.5" />
                <span>Review &amp; Retry Missed Questions</span>
              </button>
              <button
                type="button"
                onClick={onClearMistakes}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-on-surface-variant font-headline font-bold text-[10px] uppercase tracking-wider cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {missedList.length === 0 ? (
          <p className="text-xs text-on-surface-variant/70 italic text-center py-4">
            No missed questions logged right now. Keep practicing!
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[38vh] overflow-y-auto no-scrollbar">
            {missedList.map(item => (
              <div key={item.id} className="p-3.5 rounded-xl bg-surface border border-white/10 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/20">
                    {item.chapterTag || item.topic}
                  </span>
                  <span className="text-[10px] text-on-surface-variant font-body">
                    Missed {item.attempts}x • {item.missedAt}
                  </span>
                </div>
                <p className="text-xs font-body font-bold text-on-surface leading-snug">
                  {item.question.text || item.question.question}
                </p>
                <p className="text-[11px] font-body text-emerald-400">
                  Correct Answer: {item.question.options?.[item.question.correctIndex]}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-surface-container-lowest border border-white/10 p-5 rounded-2xl space-y-4">
        <p className="text-xs font-headline font-extrabold uppercase tracking-wider text-on-surface-variant">Diagnostics History ({history.length})</p>
        
        {history.length === 0 ? (
          <p className="text-xs text-on-surface-variant/70 italic text-center py-8">No tests taken yet. Perform adaptive quizzes to begin logging diagnostic milestones.</p>
        ) : (
          <div className="space-y-3 overflow-y-auto max-h-[50vh] no-scrollbar">
            {history.map((record, i) => (
              <div key={i} className="p-4 rounded-xl bg-surface border border-white/5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-headline font-extrabold text-on-surface flex items-center gap-1.5 uppercase tracking-wide">
                    {record.topic}
                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${record.type === 'classroom' ? 'bg-secondary/20 text-secondary' : 'bg-primary/20 text-primary'}`}>
                      {record.type}
                    </span>
                  </p>
                  <p className="text-[10px] text-on-surface-variant/80 mt-1 font-body font-bold">{record.date} • {record.subject} • Grade {record.grade || 'N/A'} • {record.score * 10} pts</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-headline font-extrabold text-on-surface">{record.score}/{record.total || 5}</p>
                  <p className="text-[8px] font-bold uppercase tracking-wider text-primary">Points Earned</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// --- MAIN SCREEN ENTRY EXPORT ---
export default function App() {
  // --- Firebase Synchronization & Auth States ---
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    trackActivity('google_login_click');
    setAuthError(null);
    try {
      await loginWithGoogle();
      trackActivity('google_login_success');
    } catch (err: any) {
      console.warn("Google Sign-In caught error:", err?.code || err);
      setAuthError(googleSignInErrorMessage(err));
    }
  };

  // Finish redirect sign-in (used when the popup was blocked, e.g. mobile).
  useEffect(() => {
    completeGoogleRedirectSignIn().catch((err: any) => {
      console.warn("Google redirect sign-in error:", err?.code || err);
      setAuthError(googleSignInErrorMessage(err));
    });
  }, []);

  // If redirect result was lost but Firebase restored the signed-in user,
  // still return to the page where login started (e.g. /crm).
  useEffect(() => {
    if (authLoading || !currentUser || currentUser.isAnonymous) return;
    const safe = consumeAuthReturnPath();
    const current = window.location.pathname + window.location.search;
    if (safe && safe !== current) window.location.replace(safe);
  }, [authLoading, currentUser]);

  const handleAnonymousLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await loginAnonymously();
    } catch (err: any) {
      console.error("Anonymous Sign-In failed:", err);
      setAuthError("Failed to sign in as guest: " + (err.message || err));
    } finally {
      setAuthLoading(false);
    }
  };

  // --- Core Domain State ---
  const MISTAKE_LEDGER_STORAGE_KEY = 'scholarearn_mistake_ledger';

  const loadLocalMissedQuestions = (): MissedQuestionRecord[] => {
    try {
      const raw = localStorage.getItem(MISTAKE_LEDGER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore malformed mistake ledger cache
    }
    return [];
  };

  const sanitizeLoadedProfile = (raw: Partial<UserProfile>, forceLevelOne = true): UserProfile => {
    const computedHighest = Math.max(Number(raw.highestLevel) || 1, Number(raw.level) || 1);
    const rawMissed = Array.isArray(raw.missedQuestions) && raw.missedQuestions.length > 0
      ? raw.missedQuestions
      : loadLocalMissedQuestions();
    const hasSavedTopic = Boolean(raw.topic && raw.topic.trim());
    const educationLevel: AudienceLevel =
      normalizeAudience(raw.educationLevel) || (hasSavedTopic ? 'School' : 'Personal');

    let board = 'Advanced Masterclass';
    let boardState = '';
    let gradeLevel = 'Self-Paced';

    if (educationLevel === 'School') {
      board = raw.board !== undefined ? normalizeSchoolBoard(raw.board) : (hasSavedTopic ? 'CBSE' : '');
      boardState = board === 'State Board' && raw.boardState ? normalizeStateBoardState(raw.boardState) : '';
      gradeLevel = raw.gradeLevel !== undefined ? normalizeSchoolClass(raw.gradeLevel) : '10';
    } else if (educationLevel === 'College') {
      board = typeof raw.board === 'string' ? raw.board : 'Computer Science';
      gradeLevel = typeof raw.gradeLevel === 'string' ? raw.gradeLevel.trim() : 'Third Year';
    } else if (educationLevel === 'Competitive') {
      board = typeof raw.board === 'string' ? raw.board : 'UPSC';
      gradeLevel = typeof raw.gradeLevel === 'string' ? raw.gradeLevel.trim() : '';
    } else {
      board = typeof raw.board === 'string' && raw.board.trim() ? raw.board : 'Advanced Masterclass';
      gradeLevel = typeof raw.gradeLevel === 'string' && raw.gradeLevel.trim() ? raw.gradeLevel.trim() : 'Self-Paced';
    }

    return {
      name: (raw.name || '').trim() || 'Scholar Student',
      gradeLevel,
      section: raw.section,
      board,
      boardState,
      boardPattern: raw.boardPattern || 'Mixed Board Pattern',
      subject: typeof raw.subject === 'string' ? raw.subject : (hasSavedTopic ? 'Science' : 'Creative Writing'),
      focus: raw.focus || StudyFocus.SYLLABUS,
      topic: raw.topic || 'Plot Structure and Narrative',
      level: forceLevelOne ? 1 : Math.max(1, Number(raw.level) || 1),
      highestLevel: computedHighest,
      totalQuizzes: Math.max(0, Number(raw.totalQuizzes) || 0),
      totalPoints: Math.max(0, Number(raw.totalPoints) || 0),
      testHistory: Array.isArray(raw.testHistory) ? raw.testHistory : [],
      missedQuestions: rawMissed,
      topicStats: raw.topicStats && typeof raw.topicStats === 'object' ? raw.topicStats : {},
      progressMap: raw.progressMap || {},
      role: raw.role,
      isGuest: raw.isGuest,
      educationLevel
    };
  };

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const cached = localStorage.getItem('scholar_earn_user');
      if (cached) {
        return sanitizeLoadedProfile(JSON.parse(cached), true);
      }
    } catch {
      // Ignore invalid localStorage cache
    }
    return sanitizeLoadedProfile({}, true);
  });

  const [currentScreen, setCurrentScreen] = useState<AppScreen>(() => {
    if (typeof window === 'undefined') return AppScreen.ENTRY;
    const normalized = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    switch (normalized) {
      case '/':
        return AppScreen.ENTRY;
      case '/topics/plot-structure-and-narrative':
        return AppScreen.SEO_PILOT;
      case '/about':
        return AppScreen.LEGAL_ABOUT;
      case '/privacy':
        return AppScreen.LEGAL_PRIVACY;
      case '/terms':
        return AppScreen.LEGAL_TERMS;
      case '/rewards':
        return AppScreen.LEGAL_REWARDS;
      case '/admin/feedback':
        return AppScreen.FEEDBACK_ADMIN;
      case '/crm':
      case '/admin/crm':
        return AppScreen.FOUNDER_CRM;
      case '/case-study':
        return AppScreen.CASE_STUDY;
      case '/daily-board-20':
        return AppScreen.DAILY_BOARD_20;
      default:
        if (normalized === '/classroom' || normalized.startsWith('/classroom/')) return AppScreen.CLASSROOM_LINK;
        // /topics and every board topic page are real indexable SEO pages,
        // not 404s. Mapping them to NOT_FOUND made React set noindex and
        // remove the canonical after hydration (Search Console flagged it).
        return getSeoPageByPath(normalized) ? AppScreen.SEO_PILOT : AppScreen.NOT_FOUND;
    }
  });
  const [entryMobileTab, setEntryMobileTab] = useState<'profile' | 'library' | 'records'>('profile');
  const [currentQuestions, setCurrentQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<QuizSession | null>(null);
  const [feedback, setFeedback] = useState<{ selected: number; isCorrect: boolean } | null>(null);
  const [isQuizGenerating, setIsQuizGenerating] = useState<boolean>(false);
  const [quizError, setQuizError] = useState<{
    message: string;
    code: string;
    pendingLevel: number;
    isClassroom?: boolean;
    groups?: Group[];
    timerDuration?: number;
  } | null>(null);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState<boolean>(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState<boolean>(false);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);
  const [locationTick, setLocationTick] = useState<number>(0);
  const generationAbortRef = useRef<AbortController | null>(null);
  const sessionAskedQuestionsRef = useRef<string[]>([]);
  const answerTimesRef = useRef<(number | null)[]>([]);
  const questionStartTimeRef = useRef<number>(Date.now());

  const tipOfTheDay = useMemo(() => {
    const tips = [
      "Active recall is more effective than passive reading. Test yourself!",
      "Break your study sessions into 25-minute intervals (Pomodoro technique).",
      "Teach what you've learned to someone else to solidify your understanding.",
      "Get enough sleep before exams; consolidation of memory happens during sleep.",
      "Hydration is key. Drink water while studying to keep your brain focused.",
      "Use mnemonic devices to remember complex lists or sequences.",
      "Review your notes within 24 hours of taking them to retain more information."
    ];
    return tips[new Date().getDay() % tips.length];
  }, []);

  // --- Adaptive Visuals HUD Modes ---
  const [fontSizeMode, setFontSizeMode] = useState<'normal' | 'large' | 'tv'>('normal');
  const [screenViewMode, setScreenViewMode] = useState<'standard' | 'presentation' | 'mobile'>('standard');

  // --- Timing HUD and Clock positioning ---
  const [timeLeft, setTimeLeft] = useState<number>(45);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [individualTimer, setIndividualTimer] = useState<number>(45);
  const [dragOffset, setDragOffset] = useState<{ x: number, y: number }>({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const originalPos = useRef({ x: 0, y: 0 });

  // --- Reading Aloud Audio state ---
  const [isReadingAloud, setIsReadingAloud] = useState<boolean>(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(true);

  // --- Voice Answer Recorder Web Speech API states ---
  const [isRecordingAnswer, setIsRecordingAnswer] = useState<boolean>(false);
  const [spokenAnswerText, setSpokenAnswerText] = useState<string>("");
  const [speechError, setSpeechError] = useState<string>("");
  const recognitionRef = useRef<any>(null);
  const autoAdvanceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const matchSpokenTextToOption = (spoken: string, options: string[]): number => {
    const text = spoken.toLowerCase().trim();
    const words = text.split(/\s+/);
    
    // 1. Spoken letters map (A, B, C, D)
    const letterMap: Record<string, number> = {
      'a': 0, 'alpha': 0, 'apple': 0, 'awesome': 0, 'first': 0,
      'b': 1, 'bee': 1, 'be': 1, 'beta': 1, 'boy': 1, 'second': 1,
      'c': 2, 'see': 2, 'sea': 2, 'charlie': 2, 'cat': 2, 'third': 2,
      'd': 3, 'dee': 3, 'delta': 3, 'dog': 3, 'the': 3, 'four': 3, 'fourth': 3
    };

    for (const word of words) {
      const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
      if (letterMap[cleanWord] !== undefined) {
        return letterMap[cleanWord];
      }
    }

    for (const letter of ['a', 'b', 'c', 'd']) {
      if (text.includes(`option ${letter}`) || text.includes(`choice ${letter}`) || text.includes(`select ${letter}`) || text.includes(`answer ${letter}`)) {
        return letter.charCodeAt(0) - 97;
      }
    }

    // 2. Numeric indices map
    const numberMap: Record<string, number> = {
      '1': 0, 'one': 0,
      '2': 1, 'two': 1, 'to': 1, 'too': 1,
      '3': 2, 'three': 2,
      '4': 3, 'four': 3, 'for': 3
    };

    for (const word of words) {
      const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
      if (numberMap[cleanWord] !== undefined) {
        return numberMap[cleanWord];
      }
    }

    // 3. Exact or loose options content matching
    let bestMatchIndex = -1;
    let bestMatchScore = 0;

    options.forEach((option, idx) => {
      const optText = option.toLowerCase().trim();
      if (text === optText) {
        bestMatchIndex = idx;
        bestMatchScore = 100;
      } else if (text.includes(optText) && optText.length > 3 && optText.length > bestMatchScore) {
        bestMatchIndex = idx;
        bestMatchScore = optText.length;
      } else if (optText.includes(text) && text.length > 3 && text.length > bestMatchScore) {
        bestMatchIndex = idx;
        bestMatchScore = text.length;
      }
    });

    if (bestMatchIndex !== -1) {
      return bestMatchIndex;
    }

    // 4. Overlap fallback
    let maxOverlap = 0;
    options.forEach((option, idx) => {
      const optWords = option.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").split(/\s+/).filter(w => w.length > 2);
      const spokenWords = text.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").split(/\s+/).filter(w => w.length > 2);
      const overlap = optWords.filter(w => spokenWords.includes(w)).length;
      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        bestMatchIndex = idx;
      }
    });

    if (maxOverlap > 0) {
      return bestMatchIndex;
    }

    return -1;
  };

  const startRecordingAnswer = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setIsReadingAloud(false);
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError("Speech recognition not supported in this browser. Please use Chrome, Edge, or Safari.");
      setTimeout(() => setSpeechError(""), 4000);
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsRecordingAnswer(true);
        setSpokenAnswerText("");
        setSpeechError("");
      };

      rec.onresult = (event: any) => {
        if (event.results && event.results[0] && event.results[0][0]) {
          const result = event.results[0][0].transcript;
          setSpokenAnswerText(result);
          
          const currentQ = currentQuestions[currentQuestionIndex];
          if (currentQ) {
            const matchedIdx = matchSpokenTextToOption(result, currentQ.options);
            if (matchedIdx !== -1) {
              handleOptionClick(matchedIdx);
            } else {
              setSpeechError(`Could not match voice input: "${result}". Speak an option letter (e.g., "Option A") or opt text.`);
              setTimeout(() => setSpeechError(""), 5000);
            }
          }
        }
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        if (event.error === 'not-allowed') {
          setSpeechError("Microphone access denied. Please allow microphone permission in your browser.");
        } else if (event.error === 'no-speech') {
          setSpeechError("No speech detected. Please speak louder or closer to the microphone.");
        } else if (event.error === 'network') {
          setSpeechError("Network error occurred. The browser's speech recognition service is temporarily unreachable. Please check your internet or retry.");
        } else {
          setSpeechError(`Speech recognition error: ${event.error}`);
        }
        setIsRecordingAnswer(false);
        setTimeout(() => setSpeechError(""), 6000);
      };

      rec.onend = () => {
        setIsRecordingAnswer(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      console.error(err);
      setSpeechError("Failed to initialize speech recognition.");
      setIsRecordingAnswer(false);
      setTimeout(() => setSpeechError(""), 4000);
    }
  };

  const stopRecordingAnswer = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
    }
    setIsRecordingAnswer(false);
  };

  const toggleRecordingAnswer = () => {
    if (isRecordingAnswer) {
      stopRecordingAnswer();
    } else {
      startRecordingAnswer();
    }
  };

  // --- Classroom Multiplayer Battle stats ---
  const [classroomSession, setClassroomSession] = useState<ClassroomSession | null>(null);

  // Refs to prevent stale closures in auto-advance timers & async streams
  const userRef = useRef(user);
  const currentQuestionsRef = useRef(currentQuestions);
  const currentQuestionIndexRef = useRef(currentQuestionIndex);
  const userAnswersRef = useRef(userAnswers);
  const activeQuizRef = useRef(activeQuiz);
  const classroomSessionRef = useRef(classroomSession);

  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { currentQuestionsRef.current = currentQuestions; }, [currentQuestions]);
  useEffect(() => { currentQuestionIndexRef.current = currentQuestionIndex; }, [currentQuestionIndex]);
  useEffect(() => { userAnswersRef.current = userAnswers; }, [userAnswers]);
  useEffect(() => { activeQuizRef.current = activeQuiz; }, [activeQuiz]);
  useEffect(() => { classroomSessionRef.current = classroomSession; }, [classroomSession]);

  // --- Source Ingest Materials Storage ---
  const [materials, setMaterials] = useState<StudyMaterial[]>([
    { id: '1', title: 'CBSE Physics Ch-1 Syllabus Guideline', content: 'Reflection of light by curved surfaces; Images formed by spherical mirrors, centre of curvature, principal axis, principal focus, focal length, mirror formula, magnification, Refraction; Laws of refraction, refractive index.', timestamp: Date.now() }
  ]);
  const materialsRef = useRef<StudyMaterial[]>(materials);
  useEffect(() => { materialsRef.current = materials; }, [materials]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
  const selectedMaterialIdsRef = useRef<string[]>([]);
  useEffect(() => { selectedMaterialIdsRef.current = selectedMaterialIds; }, [selectedMaterialIds]);
  const [isMaterialManagerOpen, setIsMaterialManagerOpen] = useState<boolean>(false);

  const selectedMaterials = useMemo(
    () => materials.filter(m => selectedMaterialIds.includes(m.id)),
    [materials, selectedMaterialIds]
  );

  const toggleMaterialSelection = (id: string) => {
    setSelectedMaterialIds(prev => {
      const next = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      selectedMaterialIdsRef.current = next;
      return next;
    });
  };

  const clearMaterialSelection = () => {
    selectedMaterialIdsRef.current = [];
    setSelectedMaterialIds([]);
  };

  const getActiveStudyMaterials = () => {
    const activeIds = selectedMaterialIdsRef.current;
    const activeList = materialsRef.current.filter(m => activeIds.includes(m.id));
    const sourceTitles = activeList.map(m => m.title.trim()).filter(Boolean);
    const MAX_TOTAL_SOURCE_CHARS = 45000;
    const perNoteLimit = activeList.length > 0
      ? Math.max(2000, Math.floor(MAX_TOTAL_SOURCE_CHARS / activeList.length))
      : MAX_TOTAL_SOURCE_CHARS;
    const sourceMaterial = activeList.length > 0
      ? activeList
          .map((m, idx) => {
            const cleanContent = (m.content || '').trim();
            const clipped = cleanContent.length > perNoteLimit
              ? `${cleanContent.slice(0, perNoteLimit)}\n[Excerpt trimmed for length]`
              : cleanContent;
            return `=== STUDY LIBRARY SOURCE ${idx + 1}: ${m.title} ===\n${clipped}`;
          })
          .join('\n\n')
          .slice(0, MAX_TOTAL_SOURCE_CHARS)
      : undefined;
    return { activeList, sourceTitles, sourceMaterial };
  };

  // Load study materials from IndexedDB on startup (stays in browser, complies with offline local mandate)
  useEffect(() => {
    const loadIndexedDbMaterials = async () => {
      try {
        const stored = await get_idb<StudyMaterial[]>('scholarearn_custom_materials');
        if (stored && stored.length > 0) {
          materialsRef.current = stored;
          setMaterials(stored);
        }
      } catch (err) {
        console.warn("Could not retrieve custom study materials from browser cache:", err);
      }
    };
    loadIndexedDbMaterials();
  }, []);

  // Helper to persist materials to IndexedDB
  const saveMaterialsToIndexedDb = async (updated: StudyMaterial[]) => {
    materialsRef.current = updated;
    setMaterials(updated);
    try {
      await set_idb('scholarearn_custom_materials', updated);
    } catch (err) {
      console.warn("Could not persist custom study materials in browser cache:", err);
    }
  };

  // --- Diagnosis Synthesizer Loaders ---
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [loadingMessage, setLoadingMessage] = useState<string>('Mobilizing Diagnostic Assets...');

  // --- Micro Visual Feedbacks ---
  const [showMotivationalPopup, setShowMotivationalPopup] = useState<boolean>(false);
  const [motivationText, setMotivationText] = useState<string>('Extraordinary!');

  const buildFirestoreUserPayload = (uid: string, profile: UserProfile) => {
    const safeName = ((profile.name || '').trim() || 'Scholar Student').slice(0, 50);
    const safeGrade = ((profile.gradeLevel || '10').trim() || '10').slice(0, 10);
    return {
      uid,
      name: safeName,
      gradeLevel: safeGrade,
      ...(profile.section ? { section: String(profile.section).slice(0, 10) } : {}),
      subject: String(profile.subject || 'Science').slice(0, 50),
      board: String(profile.board ?? '').slice(0, 60),
      ...(profile.educationLevel === 'School' && profile.board === 'State Board' && profile.boardState
        ? { boardState: String(profile.boardState).trim().slice(0, 50) }
        : {}),
      boardPattern: String(profile.boardPattern || 'Mixed Board Pattern').slice(0, 60),
      educationLevel: profile.educationLevel || 'School',
      focus: String(profile.focus || StudyFocus.SYLLABUS).slice(0, 50),
      topic: String(profile.topic || 'Light - Reflection and Refraction').slice(0, 100),
      level: Math.max(1, Number(profile.level) || 1),
      highestLevel: Math.max(1, Number(profile.highestLevel) || 1, Number(profile.level) || 1),
      totalQuizzes: Math.max(0, Number(profile.totalQuizzes) || 0),
      totalPoints: Math.max(0, Number(profile.totalPoints) || 0),
      progressMap: profile.progressMap || {},
      testHistory: Array.isArray(profile.testHistory) ? profile.testHistory.slice(0, 50) : [],
      missedQuestions: Array.isArray(profile.missedQuestions) ? profile.missedQuestions.slice(0, 20) : [],
      topicStats: profile.topicStats && typeof profile.topicStats === 'object' ? profile.topicStats : {}
    };
  };

  // --- Auth state change listener ---
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setCurrentUser(fbUser);
      if (fbUser) {
        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userSnap = await getDoc(userDocRef);
          const localCached = (() => {
            try {
              const raw = localStorage.getItem('scholar_earn_user');
              return raw ? (JSON.parse(raw) as Partial<UserProfile>) : null;
            } catch {
              return null;
            }
          })();
          const localMistakes = loadLocalMissedQuestions();

          if (userSnap.exists()) {
            const cloudUser = userSnap.data() as UserProfile;
            // Merge local guest mistakes cleanly if upgrading to Google Join
            const cloudMissed = Array.isArray(cloudUser.missedQuestions) ? cloudUser.missedQuestions : [];
            const seenMissedIds = new Set(cloudMissed.map(m => m.id));
            const mergedMissed = !fbUser.isAnonymous
              ? [...cloudMissed, ...localMistakes.filter(m => !seenMissedIds.has(m.id))].slice(0, 40)
              : cloudMissed;
            const mergedStats = cloudUser.topicStats && Object.keys(cloudUser.topicStats).length > 0
              ? cloudUser.topicStats
              : (localCached?.topicStats || {});

            const guestLocalPrefs = fbUser.isAnonymous && localCached
              ? {
                  educationLevel: localCached.educationLevel ?? cloudUser.educationLevel,
                  board: localCached.board ?? cloudUser.board,
                  boardState: localCached.boardState ?? cloudUser.boardState,
                  gradeLevel: localCached.gradeLevel ?? cloudUser.gradeLevel,
                  subject: localCached.subject ?? cloudUser.subject,
                  topic: localCached.topic ?? cloudUser.topic
                }
              : {};

            const sessionReady = sanitizeLoadedProfile({
              ...cloudUser,
              ...guestLocalPrefs,
              missedQuestions: mergedMissed,
              topicStats: mergedStats
            }, true);
            setUser(sessionReady);
            userRef.current = sessionReady;
            localStorage.setItem('scholar_earn_user', JSON.stringify(sessionReady));
            localStorage.setItem(MISTAKE_LEDGER_STORAGE_KEY, JSON.stringify(sessionReady.missedQuestions || []));
          } else {
            const activeDraft = userRef.current;
            const hasActiveChallengeParams = hasNonIndexableQuery(window.location.search || '');
            const guestDraftOverride = fbUser.isAnonymous && activeDraft
              ? {
                  educationLevel: activeDraft.educationLevel,
                  board: activeDraft.board,
                  boardState: activeDraft.boardState,
                  gradeLevel: activeDraft.gradeLevel,
                  subject: activeDraft.subject,
                  topic: activeDraft.topic,
                  level: activeDraft.level,
                  highestLevel: activeDraft.highestLevel
                }
              : {};
            const initialUser = sanitizeLoadedProfile({
              ...(localCached && !fbUser.isAnonymous ? localCached : {}),
              ...guestDraftOverride,
              name: fbUser.displayName || localCached?.name || 'Scholar Student',
              missedQuestions: !fbUser.isAnonymous ? localMistakes : [],
              isGuest: fbUser.isAnonymous
            }, !(fbUser.isAnonymous || hasActiveChallengeParams));
            await setDoc(userDocRef, buildFirestoreUserPayload(fbUser.uid, initialUser));
            setUser(initialUser);
            userRef.current = initialUser;
            localStorage.setItem('scholar_earn_user', JSON.stringify(initialUser));
            localStorage.setItem(MISTAKE_LEDGER_STORAGE_KEY, JSON.stringify(initialUser.missedQuestions || []));
          }
        } catch (e) {
          console.warn("Failed to load/initialize user document:", e);
        }
      } else {
        const cached = localStorage.getItem('scholar_earn_user');
        if (cached) {
          try {
            const sessionReady = sanitizeLoadedProfile(JSON.parse(cached), true);
            setUser(sessionReady);
            userRef.current = sessionReady;
          } catch {
            // Ignore malformed local cache
          }
        }
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // --- Trigger Profile Offline Cache Sync ---
  const syncLocalUserProfile = (updated: UserProfile) => {
    const cleanBoardState =
      updated.educationLevel === 'School' && updated.board === 'State Board' && updated.boardState
        ? normalizeStateBoardState(updated.boardState)
        : '';
    const normalized: UserProfile = {
      ...updated,
      boardState: cleanBoardState,
      level: Math.max(1, Number(updated.level) || 1),
      highestLevel: Math.max(Number(updated.highestLevel) || 1, Number(updated.level) || 1),
      missedQuestions: Array.isArray(updated.missedQuestions) ? updated.missedQuestions.slice(0, 40) : [],
      topicStats: updated.topicStats && typeof updated.topicStats === 'object' ? updated.topicStats : {}
    };
    setUser(normalized);
    userRef.current = normalized;
    localStorage.setItem('scholar_earn_user', JSON.stringify(normalized));
    localStorage.setItem(MISTAKE_LEDGER_STORAGE_KEY, JSON.stringify(normalized.missedQuestions || []));
    if (currentUser) {
      setDoc(doc(db, 'users', currentUser.uid), buildFirestoreUserPayload(currentUser.uid, normalized)).catch(err => {
        console.warn("Firestore sync warning:", err?.message || err);
      });
    }
  };

  // --- Record question accuracy and manage Mistake Ledger ---
  const recordQuestionOutcome = (
    questionObj: QuizQuestion,
    selectedIdx: number | null,
    isCorrect: boolean,
    topicLabel: string,
    subjectLabel: string,
    gradeLabel?: string,
    isRetryMode = false
  ) => {
    const latest = userRef.current;
    const cleanTopic = (topicLabel || questionObj.topicTag || latest.topic || 'General').trim();
    const statKey = cleanTopic.slice(0, 80);

    const prevStats = { ...(latest.topicStats || {}) };
    const existingStat: TopicAccuracyStat = prevStats[statKey] || { topic: cleanTopic, correct: 0, total: 0 };
    prevStats[statKey] = {
      topic: cleanTopic,
      correct: existingStat.correct + (isCorrect ? 1 : 0),
      total: existingStat.total + 1
    };

    const qStem = (questionObj.text || questionObj.question || '').trim();
    const mistakeId = `${cleanTopic.toLowerCase()}::${qStem.toLowerCase().slice(0, 120)}`;
    const prevMistakes = Array.isArray(latest.missedQuestions) ? [...latest.missedQuestions] : [];
    let nextMistakes = prevMistakes;

    if (isCorrect && isRetryMode) {
      nextMistakes = prevMistakes.filter(m => m.id !== mistakeId);
    } else if (!isCorrect && qStem) {
      const existingIdx = prevMistakes.findIndex(m => m.id === mistakeId);
      const dateLabel = new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const updatedRecord: MissedQuestionRecord = {
        id: mistakeId,
        question: questionObj,
        selectedOptionIndex: selectedIdx,
        topic: cleanTopic,
        subject: subjectLabel || latest.subject || 'General',
        gradeLevel: gradeLabel || latest.gradeLevel,
        chapterTag: questionObj.chapterTag || questionObj.topicTag || cleanTopic,
        missedAt: dateLabel,
        attempts: existingIdx !== -1 ? prevMistakes[existingIdx].attempts + 1 : 1
      };
      if (existingIdx !== -1) {
        prevMistakes.splice(existingIdx, 1);
      }
      nextMistakes = [updatedRecord, ...prevMistakes].slice(0, 40);
    }

    syncLocalUserProfile({
      ...latest,
      topicStats: prevStats,
      missedQuestions: nextMistakes
    });
  };

  const launchMistakeRetryQuiz = () => {
    const missed = userRef.current.missedQuestions || [];
    if (missed.length === 0) return;
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
      generationAbortRef.current = null;
    }
    const retryQuestions: QuizQuestion[] = missed.slice(0, 10).map((m, idx) => ({
      ...m.question,
      id: idx + 1,
      text: m.question.text || m.question.question || '',
      question: m.question.question || m.question.text || '',
      chapterTag: m.chapterTag || m.question.chapterTag || m.topic
    }));
    const emptyAnswers = new Array(retryQuestions.length).fill(null);
    const retryProfile: UserProfile = {
      ...userRef.current,
      topic: 'Mistake Ledger Review'
    };
    const retrySession: QuizSession = {
      profile: retryProfile,
      questions: retryQuestions,
      userAnswers: emptyAnswers,
      score: 0,
      questionTimer: individualTimer,
      isMistakeRetry: true
    };
    setClassroomSession(null);
    classroomSessionRef.current = null;
    setQuizError(null);
    setIsQuizGenerating(false);
    setShowExitConfirmModal(false);
    setCurrentQuestions(retryQuestions);
    currentQuestionsRef.current = retryQuestions;
    setCurrentQuestionIndex(0);
    currentQuestionIndexRef.current = 0;
    setUserAnswers(emptyAnswers);
    userAnswersRef.current = emptyAnswers;
    answerTimesRef.current = new Array(retryQuestions.length).fill(null);
    questionStartTimeRef.current = Date.now();
    setFeedback(null);
    setActiveQuiz(retrySession);
    activeQuizRef.current = retrySession;
    setTimeLeft(individualTimer);
    setIsTimerRunning(individualTimer > 0);
    setCurrentScreen(AppScreen.QUIZ);
  };

  const clearMistakeLedger = () => {
    syncLocalUserProfile({
      ...userRef.current,
      missedQuestions: []
    });
  };

  const updateAcademicConfig = (patch: Partial<UserProfile>) => {
    // Switching topic, subject, grade, board, stream, or board pattern always resets the session back to Level 1
    setFormValidationError(null);
    sessionAskedQuestionsRef.current = [];
    syncLocalUserProfile({
      ...userRef.current,
      ...patch,
      level: 1
    });
  };

  const validateChallengeConfig = (profileSnap: UserProfile, hasLibrarySources: boolean): string | null => {
    if (hasLibrarySources) return null;
    if ((profileSnap.educationLevel || 'Personal') === 'School') {
      if (!profileSnap.board || !profileSnap.board.trim()) {
        return 'Please select your Board (for example, CBSE, ICSE, or State Board) before starting.';
      }
      if (profileSnap.board === 'State Board' && (!profileSnap.boardState || !profileSnap.boardState.trim())) {
        return 'Please select your State for the State Board syllabus before starting.';
      }
      if (!profileSnap.gradeLevel || !normalizeSchoolClass(profileSnap.gradeLevel)) {
        return 'Please select your Class (Class 1 to Class 12) before starting.';
      }
    }
    return null;
  };

  // --- Countdown Clock Hook ---
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (isTimerRunning && timeLeft === 0) {
      handleTimeOut();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timeLeft]);

  // --- TimeOut Auto Handler ---
  const handleTimeOut = () => {
    setIsTimerRunning(false);
    if (classroomSession) {
      // Advance classroom group next
      const nextIdx = (classroomSession.currentGroupIndex + 1) % classroomSession.groups.length;
      setClassroomSession({
        ...classroomSession,
        currentGroupIndex: nextIdx
      });
      setMotivationText("Clock ran out! Pass to Next Group.");
      setShowMotivationalPopup(true);
      // Re-trigger timer
      setTimeout(() => {
        setTimeLeft(classroomSession.questionTimer || 45);
        setIsTimerRunning(classroomSession.questionTimer ? classroomSession.questionTimer > 0 : false);
      }, 2500);
    } else {
      // Standard practice mode: auto submit incorrect & log to mistake ledger
      const qIdx = currentQuestionIndexRef.current;
      const currentQ = currentQuestionsRef.current[qIdx];
      const activeQuizSnap = activeQuizRef.current;
      if (currentQ && feedback === null) {
        const limit = activeQuizSnap?.questionTimer ?? individualTimer ?? 45;
        const nextTimes = [...answerTimesRef.current];
        nextTimes[qIdx] = limit > 0 ? limit : Math.max(1, Math.round((Date.now() - questionStartTimeRef.current) / 1000));
        answerTimesRef.current = nextTimes;
        if (activeQuizSnap) {
          const updatedQuiz = { ...activeQuizSnap, answerTimes: nextTimes };
          activeQuizRef.current = updatedQuiz;
          setActiveQuiz(updatedQuiz);
        }
        recordQuestionOutcome(
          currentQ,
          null,
          false,
          activeQuizSnap?.profile.topic || userRef.current.topic,
          activeQuizSnap?.profile.subject || userRef.current.subject,
          activeQuizSnap?.profile.gradeLevel || userRef.current.gradeLevel,
          Boolean(activeQuizSnap?.isMistakeRetry)
        );
      }
      setFeedback({ selected: -1, isCorrect: false });
    }
  };

  // --- Spoken Text local reader with stops ---
  const handleReadAloud = async () => {
    if (isReadingAloud) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setIsReadingAloud(false);
      return;
    }

    const currentQ = currentQuestions[currentQuestionIndex];
    if (!currentQ) return;

    let textToSpeak = currentQ.text;
    if (currentQ.contextMaterial) {
      textToSpeak = `${currentQ.contextMaterial}. Question: ${currentQ.text}`;
    }

    setIsReadingAloud(true);
    await speakTextLocal(textToSpeak, 
      () => {}, 
      () => { setIsReadingAloud(false); }
    );
  };

  // --- Launch Explicit Offline Practice Mode ---
  const launchOfflinePractice = (targetLevel: number, isClassroom = false, groupsList?: Group[], timerDuration?: number) => {
    const latestUser = userRef.current;
    const { sourceTitles, sourceMaterial } = getActiveStudyMaterials();
    const fallbackTopic = latestUser.topic?.trim() || (isClassroom ? 'General Science Diagnostic' : 'Light - Reflection and Refraction');
    const activeTopic = sourceTitles.length > 0 ? sourceTitles.join(' • ') : fallbackTopic;

    const activeUserProfile: UserProfile = {
      ...latestUser,
      name: latestUser.name?.trim() || 'Scholar Student',
      topic: activeTopic,
      level: Math.max(1, targetLevel || 1)
    };
    const offlineQuestions = generateOfflineQuizQuestions(activeUserProfile, activeTopic, sourceMaterial);

    if (offlineQuestions.length === 0) {
      // Topic-lock: no offline bank matches this subject/topic. Show an
      // honest retry message instead of unrelated questions.
      setIsQuizGenerating(false);
      setLoadingProgress(0);
      setQuizError({ message: `No offline practice set exists for ${activeUserProfile.subject || 'this subject'} — ${activeTopic} yet. Please retry Live AI; unrelated questions will not be substituted.`, code: 'NO_MATCHED_OFFLINE_BANK', pendingLevel: targetLevel, isClassroom });
      return;
    }

    setIsQuizGenerating(false);
    setLoadingProgress(100);
    setQuizError(null);
    setCurrentQuestions(offlineQuestions);
    currentQuestionsRef.current = offlineQuestions;
    setCurrentQuestionIndex(0);
    currentQuestionIndexRef.current = 0;
    const emptyAnswers = new Array(offlineQuestions.length).fill(null);
    setUserAnswers(emptyAnswers);
    userAnswersRef.current = emptyAnswers;
    answerTimesRef.current = new Array(offlineQuestions.length).fill(null);
    questionStartTimeRef.current = Date.now();
    setFeedback(null);

    if (isClassroom && groupsList) {
      const duration = timerDuration ?? 45;
      const sessionObj: ClassroomSession = {
        id: 'arena_' + Date.now(),
        groups: groupsList.map(g => ({ ...g, score: 0 })),
        currentGroupIndex: 0,
        subject: activeUserProfile.subject,
        gradeLevel: activeUserProfile.gradeLevel,
        section: activeUserProfile.section || 'A',
        topic: activeTopic,
        sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined,
        isStarted: true,
        questionTimer: duration
      };
      setClassroomSession(sessionObj);
      classroomSessionRef.current = sessionObj;
      setTimeLeft(duration);
      setIsTimerRunning(duration > 0);
    } else {
      setClassroomSession(null);
      classroomSessionRef.current = null;
      const quizObj: QuizSession = {
        profile: activeUserProfile,
        questions: offlineQuestions,
        userAnswers: emptyAnswers,
        score: 0,
        questionTimer: individualTimer,
        sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined
      };
      setActiveQuiz(quizObj);
      activeQuizRef.current = quizObj;
      setTimeLeft(individualTimer);
      setIsTimerRunning(individualTimer > 0);
    }
    setCurrentScreen(AppScreen.QUIZ);
  };

  // --- Load and synthesize questions ---
  const initiateDiagnosis = async (targetLevel?: number) => {
    if (isQuizGenerating) return;

    const latestUser = userRef.current;
    const { sourceTitles, sourceMaterial } = getActiveStudyMaterials();
    const validationErr = validateChallengeConfig(latestUser, sourceTitles.length > 0);
    if (validationErr) {
      setFormValidationError(validationErr);
      setEntryMobileTab('profile');
      setCurrentScreen(AppScreen.ENTRY);
      setTimeout(() => {
        document.getElementById('challenge-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    setFormValidationError(null);

    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }

    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
    }
    const controller = new AbortController();
    generationAbortRef.current = controller;

    const currentLevel = Math.max(1, targetLevel !== undefined ? targetLevel : (latestUser.level || 1));
    if (currentLevel === 1) {
      sessionAskedQuestionsRef.current = [];
    }

    const difficultyInfo = getLevelDifficultyInfo(currentLevel);
    const studentName = latestUser.name?.trim() || 'Scholar Student';
    const activeTopic = sourceTitles.length > 0
      ? sourceTitles.join(' • ')
      : (latestUser.topic?.trim() || 'Light - Reflection and Refraction');

    // Keep user's saved Mastery Configurator topic intact when Study Library overrides it
    syncLocalUserProfile({
      ...latestUser,
      name: studentName,
      level: currentLevel
    });

    const activeUserProfile: UserProfile = {
      ...latestUser,
      name: studentName,
      topic: activeTopic,
      level: currentLevel
    };

    const testTimer = individualTimer;
    const initAnswers = new Array(5).fill(null);
    const initialQuizSession: QuizSession = {
      profile: activeUserProfile,
      questions: [],
      userAnswers: initAnswers,
      score: 0,
      questionTimer: testTimer,
      sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined
    };

    setClassroomSession(null);
    classroomSessionRef.current = null;
    setQuizError(null);
    setShowExitConfirmModal(false);

    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn("Speech synthesis cancel ignored:", e);
      }
    }
    setIsReadingAloud(false);

    setLoadingProgress(15);
    setLoadingMessage(`Synthesizing Level ${currentLevel} (${difficultyInfo.name}) Diagnostic Assessments...`);

    setCurrentQuestions([]);
    currentQuestionsRef.current = [];
    setCurrentQuestionIndex(0);
    currentQuestionIndexRef.current = 0;
    setUserAnswers(initAnswers);
    userAnswersRef.current = initAnswers;
    answerTimesRef.current = new Array(5).fill(null);
    questionStartTimeRef.current = Date.now();
    setFeedback(null);
    setActiveQuiz(initialQuizSession);
    activeQuizRef.current = initialQuizSession;
    setTimeLeft(testTimer);
    setIsTimerRunning(false);
    setIsQuizGenerating(true);
    // Use non-blocking inline Quiz workspace banner across K-12 & all modes (never full-screen dim)
    setCurrentScreen(AppScreen.QUIZ);

    let timerStarted = false;

    const handleQuestionGenerated = (newQuestion: QuizQuestion) => {
      if (controller.signal.aborted) return;
      const normNew = (newQuestion.text || newQuestion.question || '').trim().toLowerCase();
      if (!normNew || currentQuestionsRef.current.some(q => (q.text || q.question || '').trim().toLowerCase() === normNew)) {
        return;
      }

      const updated = [...currentQuestionsRef.current, newQuestion];
      currentQuestionsRef.current = updated;
      setCurrentQuestions(updated);
      setLoadingProgress(Math.min(100, Math.round((updated.length / 5) * 100)));

      if (!sessionAskedQuestionsRef.current.includes(newQuestion.text)) {
        sessionAskedQuestionsRef.current = [...sessionAskedQuestionsRef.current, newQuestion.text].slice(-30);
      }

      const prevQuiz = activeQuizRef.current;
      const nextQuiz: QuizSession = prevQuiz
        ? {
            ...prevQuiz,
            profile: activeUserProfile,
            questions: updated,
            sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined
          }
        : {
            profile: activeUserProfile,
            questions: updated,
            userAnswers: new Array(5).fill(null),
            score: 0,
            questionTimer: testTimer,
            sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined
          };
      activeQuizRef.current = nextQuiz;
      setActiveQuiz(nextQuiz);

      if (!timerStarted) {
        timerStarted = true;
        questionStartTimeRef.current = Date.now();
        setTimeLeft(testTimer);
        setIsTimerRunning(testTimer > 0);
      }
    };

    try {
      const questionsFetched = await generateQuizQuestions(
        activeUserProfile,
        false,
        undefined,
        activeTopic,
        difficultyInfo.difficulty,
        0,
        undefined,
        sourceMaterial,
        handleQuestionGenerated,
        sessionAskedQuestionsRef.current,
        sourceTitles,
        controller.signal,
        testTimer
      );

      if (controller.signal.aborted) return;

      if (questionsFetched && questionsFetched.length > 0) {
        currentQuestionsRef.current = questionsFetched;
        setCurrentQuestions(questionsFetched);
        setLoadingProgress(100);
        const syncedAnswers =
          userAnswersRef.current.length === questionsFetched.length
            ? userAnswersRef.current
            : questionsFetched.map((_, idx) => userAnswersRef.current[idx] ?? null);
        userAnswersRef.current = syncedAnswers;
        setUserAnswers(syncedAnswers);

        const currentActiveQuiz = activeQuizRef.current as QuizSession | null;
        const nextQuiz: QuizSession = {
          profile: activeUserProfile,
          questions: questionsFetched,
          userAnswers: syncedAnswers,
          score: currentActiveQuiz?.score || 0,
          questionTimer: testTimer,
          sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined
        };
        activeQuizRef.current = nextQuiz;
        setActiveQuiz(nextQuiz);

        if (!timerStarted) {
          timerStarted = true;
          setTimeLeft(testTimer);
          setIsTimerRunning(testTimer > 0);
        }
      } else {
        setIsTimerRunning(false);
        setQuizError({
          message: 'No questions were returned by the AI service. Please tap Retry, or use the Offline Practice Set.',
          code: 'EMPTY_RESPONSE',
          pendingLevel: currentLevel,
          isClassroom: false
        });
      }
    } catch (error: any) {
      if (controller.signal.aborted || error?.code === 'CANCELLED') {
        return;
      }
      if (error instanceof QuizGenerationError) {
        console.info("Quiz generation notice:", error.code, error.message);
      } else {
        console.warn("Quiz synthesis issue:", error);
      }
      setIsTimerRunning(false);
      setIsQuizGenerating(false);
      const msg =
        error instanceof QuizGenerationError
          ? error.message
          : error?.message || "Could not connect to the AI question generator.";
      const code = error instanceof QuizGenerationError ? error.code : "GENERATION_FAILED";
      setQuizError({
        message: msg,
        code,
        pendingLevel: currentLevel,
        isClassroom: false
      });
    } finally {
      if (generationAbortRef.current === controller) {
        generationAbortRef.current = null;
      }
      setIsQuizGenerating(false);
    }
  };

  // --- Launch Classroom Battles ---
  const launchClassroomBattleSetup = () => {
    setCurrentScreen(AppScreen.CLASSROOM_SETUP);
  };

  // --- Trigger Classroom Battle ---
  const startClassroomSession = async (groupsList: Group[], timerDuration: number) => {
    if (isQuizGenerating) return;

    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }

    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
    }
    const controller = new AbortController();
    generationAbortRef.current = controller;

    const latestUser = userRef.current;
    const { sourceTitles, sourceMaterial } = getActiveStudyMaterials();
    const activeTopic = sourceTitles.length > 0
      ? sourceTitles.join(' • ')
      : (latestUser.topic?.trim() || 'General Science Diagnostic');

    const activeUserProfile: UserProfile = {
      ...latestUser,
      topic: activeTopic
    };

    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn("Speech synthesis cancel ignored:", e);
      }
    }
    setIsReadingAloud(false);
    setQuizError(null);
    setShowExitConfirmModal(false);

    setLoadingProgress(15);
    setLoadingMessage("Fortifying Classroom Arena...");

    const initialClassSession: ClassroomSession = {
      id: 'arena_' + Date.now(),
      groups: groupsList.map(g => ({ ...g, score: 0 })),
      currentGroupIndex: 0,
      subject: activeUserProfile.subject,
      gradeLevel: activeUserProfile.gradeLevel,
      section: activeUserProfile.section || 'A',
      topic: activeTopic,
      sourceTitles: sourceTitles.length > 0 ? sourceTitles : undefined,
      isStarted: true,
      questionTimer: timerDuration
    };
    classroomSessionRef.current = initialClassSession;
    setClassroomSession(initialClassSession);
    setActiveQuiz(null);
    activeQuizRef.current = null;

    setCurrentQuestions([]);
    currentQuestionsRef.current = [];
    setCurrentQuestionIndex(0);
    currentQuestionIndexRef.current = 0;
    const initAnswers = new Array(5).fill(null);
    setUserAnswers(initAnswers);
    userAnswersRef.current = initAnswers;
    setFeedback(null);
    setTimeLeft(timerDuration);
    setIsTimerRunning(false);
    setIsQuizGenerating(true);
    setCurrentScreen(AppScreen.QUIZ);

    let timerStarted = false;

    const handleQuestionGenerated = (newQuestion: QuizQuestion) => {
      if (controller.signal.aborted) return;
      const normNew = (newQuestion.text || newQuestion.question || '').trim().toLowerCase();
      if (!normNew || currentQuestionsRef.current.some(q => (q.text || q.question || '').trim().toLowerCase() === normNew)) {
        return;
      }
      const updated = [...currentQuestionsRef.current, newQuestion];
      currentQuestionsRef.current = updated;
      setCurrentQuestions(updated);
      setLoadingProgress(Math.min(100, Math.round((updated.length / 5) * 100)));

      if (!sessionAskedQuestionsRef.current.includes(newQuestion.text)) {
        sessionAskedQuestionsRef.current = [...sessionAskedQuestionsRef.current, newQuestion.text].slice(-30);
      }

      if (!timerStarted) {
        timerStarted = true;
        setTimeLeft(timerDuration);
        setIsTimerRunning(timerDuration > 0);
      }
    };

    try {
      const questionsFetched = await generateQuizQuestions(
        activeUserProfile,
        false,
        'Multi-Team Arena',
        activeTopic,
        DifficultyLevel.DEFAULT,
        0,
        undefined,
        sourceMaterial,
        handleQuestionGenerated,
        sessionAskedQuestionsRef.current,
        sourceTitles,
        controller.signal,
        timerDuration
      );

      if (controller.signal.aborted) return;

      if (questionsFetched && questionsFetched.length > 0) {
        currentQuestionsRef.current = questionsFetched;
        setCurrentQuestions(questionsFetched);
        setLoadingProgress(100);
        if (!timerStarted) {
          timerStarted = true;
          setTimeLeft(timerDuration);
          setIsTimerRunning(timerDuration > 0);
        }
      } else {
        setIsTimerRunning(false);
        setQuizError({
          message: 'No classroom battle questions were returned. Please tap Retry, or use the Offline Practice Set.',
          code: 'EMPTY_RESPONSE',
          pendingLevel: activeUserProfile.level || 1,
          isClassroom: true,
          groups: groupsList,
          timerDuration
        });
      }
    } catch (e: any) {
      if (controller.signal.aborted || e?.code === 'CANCELLED') {
        return;
      }
      if (e instanceof QuizGenerationError) {
        console.info("Classroom quiz notice:", e.code, e.message);
      } else {
        console.warn("Classroom session question generation issue:", e);
      }
      setIsTimerRunning(false);
      setIsQuizGenerating(false);
      setQuizError({
        message: e?.message || "Could not generate classroom battle questions.",
        code: e?.code || "GENERATION_FAILED",
        pendingLevel: activeUserProfile.level || 1,
        isClassroom: true,
        groups: groupsList,
        timerDuration
      });
    } finally {
      if (generationAbortRef.current === controller) {
        generationAbortRef.current = null;
      }
      setIsQuizGenerating(false);
    }
  };

  // --- Option click evaluator with ref synchronization ---
  const handleOptionClick = (optionIdx: number) => {
    if (feedback !== null) return;
    setIsTimerRunning(false);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setIsReadingAloud(false);

    const qIdx = currentQuestionIndexRef.current;
    const currentQ = currentQuestionsRef.current[qIdx];
    if (!currentQ) return;

    const correct = optionIdx === currentQ.correctIndex;
    setFeedback({
      selected: optionIdx,
      isCorrect: correct
    });

    if (soundEffectsEnabled) {
      playAudioFeedback(correct);
    }

    const nextAnswers = [...userAnswersRef.current];
    nextAnswers[qIdx] = optionIdx;
    userAnswersRef.current = nextAnswers;
    setUserAnswers(nextAnswers);

    const activeClassSession = classroomSessionRef.current;
    const activeQuizSnap = activeQuizRef.current;
    const timerLimit = activeClassSession ? (activeClassSession.questionTimer ?? 45) : (activeQuizSnap?.questionTimer ?? individualTimer);
    const rawElapsed = Math.max(1, Math.round((Date.now() - questionStartTimeRef.current) / 1000));
    const boundedElapsed = timerLimit > 0 ? Math.min(timerLimit, rawElapsed) : rawElapsed;
    const nextTimes = [...answerTimesRef.current];
    nextTimes[qIdx] = boundedElapsed;
    answerTimesRef.current = nextTimes;

    if (activeClassSession) {
      if (correct) {
        const updatedGroups = activeClassSession.groups.map((g, idx) =>
          idx === activeClassSession.currentGroupIndex ? { ...g, score: g.score + 1 } : g
        );
        const nextClassSession = {
          ...activeClassSession,
          groups: updatedGroups
        };
        classroomSessionRef.current = nextClassSession;
        setClassroomSession(nextClassSession);
      }
    } else if (activeQuizSnap) {
      const computedScore = nextAnswers.reduce<number>(
        (acc, ans, idx) => acc + (ans !== null && ans === currentQuestionsRef.current[idx]?.correctIndex ? 1 : 0),
        0
      );
      const nextQuizObj: QuizSession = {
        ...activeQuizSnap,
        score: computedScore,
        userAnswers: nextAnswers,
        answerTimes: nextTimes
      };
      activeQuizRef.current = nextQuizObj;
      setActiveQuiz(nextQuizObj);

      recordQuestionOutcome(
        currentQ,
        optionIdx,
        correct,
        activeQuizSnap.profile.topic || userRef.current.topic,
        activeQuizSnap.profile.subject || userRef.current.subject,
        activeQuizSnap.profile.gradeLevel || userRef.current.gradeLevel,
        Boolean(activeQuizSnap.isMistakeRetry)
      );
    }

    if (correct) {
      const niceWords = activeQuizSnap?.isMistakeRetry
        ? ['Mistake Mastered!', 'Concept Cleared!', 'Great Recovery!', 'Locked In!']
        : ['Excellent!', 'Outstanding!', 'Phenomenal!', 'Impeccable!', 'Strategic Mind!', 'Elite Master!', 'Brilliant!', 'Perfect!'];
      setMotivationText(niceWords[Math.floor(Math.random() * niceWords.length)]);
      setShowMotivationalPopup(true);

      if (autoAdvanceTimeoutRef.current) {
        clearTimeout(autoAdvanceTimeoutRef.current);
      }
      autoAdvanceTimeoutRef.current = setTimeout(() => {
        handleNextQuizQuestion();
      }, 6500);
    }
  };

  // --- Advance inside Quiz (reads latest refs so auto-advance never drops final question score) ---
  const handleNextQuizQuestion = () => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }

    setSpokenAnswerText("");
    setSpeechError("");

    const qIdx = currentQuestionIndexRef.current;
    const questionsList = currentQuestionsRef.current;
    const activeClassSession = classroomSessionRef.current;
    const activeQuizSnap = activeQuizRef.current;
    const latestUser = userRef.current;

    if (qIdx + 1 < questionsList.length) {
      const nextIdx = qIdx + 1;
      currentQuestionIndexRef.current = nextIdx;
      setCurrentQuestionIndex(nextIdx);
      setFeedback(null);

      const nextTimer = activeClassSession ? (activeClassSession.questionTimer ?? 45) : individualTimer;
      questionStartTimeRef.current = Date.now();
      setTimeLeft(nextTimer);
      setIsTimerRunning(nextTimer > 0);

      if (activeClassSession) {
        const nextGroupIdx = (activeClassSession.currentGroupIndex + 1) % activeClassSession.groups.length;
        const rotated = {
          ...activeClassSession,
          currentGroupIndex: nextGroupIdx
        };
        classroomSessionRef.current = rotated;
        setClassroomSession(rotated);
      }
    } else {
      setIsTimerRunning(false);
      const totalQ = questionsList.length || 5;

      if (activeClassSession) {
        const parsedTime = new Date().toLocaleDateString('en-IN', { hour: '2-digit', minute: '2-digit' });
        const record: TestRecord = {
          topic: activeClassSession.topic,
          score: Math.max(...activeClassSession.groups.map(g => g.score)),
          total: totalQ,
          date: parsedTime,
          type: 'classroom',
          subject: activeClassSession.subject,
          grade: activeClassSession.gradeLevel
        };

        const updatedUser: UserProfile = {
          ...latestUser,
          totalPoints: latestUser.totalPoints + 30,
          totalQuizzes: latestUser.totalQuizzes + 1,
          testHistory: [record, ...(latestUser.testHistory || [])]
        };

        syncLocalUserProfile(updatedUser);
        setCurrentScreen(AppScreen.LEADERBOARD);
      } else if (activeQuizSnap) {
        const latestAnswers = userAnswersRef.current;
        const finalScore = latestAnswers.reduce<number>(
          (acc, ans, idx) => acc + (ans !== null && ans === questionsList[idx]?.correctIndex ? 1 : 0),
          0
        );
        const rewardPoints = finalScore * 10;
        const parsedTime = new Date().toLocaleDateString('en-IN', { hour: '2-digit', minute: '2-digit' });
        const completedLevel = activeQuizSnap.profile.level || latestUser.level || 1;
        const passThreshold = Math.max(1, Math.ceil(totalQ * 0.6));
        const nextProgressiveLevel = activeQuizSnap.isMistakeRetry
          ? (latestUser.level || 1)
          : (finalScore >= passThreshold ? completedLevel + 1 : completedLevel);

        const record: TestRecord = {
          topic: activeQuizSnap.profile.topic || latestUser.topic,
          score: finalScore,
          total: totalQ,
          date: parsedTime,
          type: 'individual',
          subject: activeQuizSnap.profile.subject || latestUser.subject,
          grade: activeQuizSnap.profile.gradeLevel || latestUser.gradeLevel
        };

        const updatedUser: UserProfile = {
          ...latestUser,
          level: nextProgressiveLevel,
          highestLevel: Math.max(latestUser.highestLevel || 1, nextProgressiveLevel),
          totalPoints: latestUser.totalPoints + rewardPoints,
          totalQuizzes: latestUser.totalQuizzes + 1,
          testHistory: [record, ...(latestUser.testHistory || [])]
        };

        syncLocalUserProfile(updatedUser);
        const recordedTimes = questionsList.map((_, idx) => answerTimesRef.current[idx] ?? null);
        const validTimes = recordedTimes.filter((t): t is number => typeof t === 'number' && t >= 0);
        const avgSeconds = validTimes.length > 0
          ? Math.round(validTimes.reduce((sum, t) => sum + t, 0) / validTimes.length)
          : 0;

        const finalizedQuiz: QuizSession = {
          ...activeQuizSnap,
          questions: questionsList,
          userAnswers: latestAnswers,
          answerTimes: recordedTimes,
          score: finalScore
        };
        activeQuizRef.current = finalizedQuiz;
        setActiveQuiz(finalizedQuiz);
        setCopiedShareLink(false);
        const passedRound = finalScore >= passThreshold;
        trackAnalyticsEvent('challenge_complete', {
          topic: record.topic,
          level: completedLevel,
          score: finalScore,
          total: totalQ,
          avg_seconds: avgSeconds,
          passed: passedRound
        });
        if (passedRound && !activeQuizSnap.isMistakeRetry) {
          trackAnalyticsEvent('level_cleared', {
            topic: record.topic,
            level: completedLevel,
            next_level: completedLevel + 1,
            score: finalScore,
            total: totalQ,
            avg_seconds: avgSeconds
          });
        }
        setShowMotivationalPopup(false);
        setCurrentScreen(AppScreen.RESULTS);
      }
    }
  };

  // --- Export / Download Report Card Handlers ---
  const downloadTextReport = () => {
    if (!activeQuiz) return;
    const dateStr = new Date().toLocaleDateString();
    const percentage = Math.round((activeQuiz.score / activeQuiz.questions.length) * 100);
    
    let content = `======================================================================\n`;
    content += `               SCHOLAR EARN — DIAGNOSTIC REPORT CARD                  \n`;
    content += `======================================================================\n\n`;
    content += `STUDENT INTELLIGENCE PROFILE:\n`;
    content += `---------------------\n`;
    content += `Student Name   : ${activeQuiz.profile.name}\n`;
    content += `Grade Level    : Grade ${activeQuiz.profile.gradeLevel}\n`;
    content += `Subject Focus  : ${activeQuiz.profile.subject}\n`;
    content += `Topic Focus    : ${activeQuiz.profile.topic}\n`;
    content += `Syllabus Focus : ${activeQuiz.profile.focus}\n`;
    content += `Date Evaluated : ${dateStr}\n\n`;
    
    content += `DIAGNOSTIC SCORE ACQUISITION:\n`;
    content += `---------------------\n`;
    content += `Score Accrued  : ${activeQuiz.score} / ${activeQuiz.questions.length} (${percentage}% Accuracy)\n`;
    content += `Points Earned  : +${activeQuiz.score * 10} pts\n`;
    content += `Level Status   : Progressive Level ${activeQuiz.profile.level}\n\n`;
    
    content += `EXPERT EVALUATOR RECOMMENDATION:\n`;
    content += `--------------------------------\n`;
    const recommendation = activeQuiz.score === 5 
      ? "Flawless score! Your conceptual foundation is rock-solid. You are authorized to step up layout progressive level challenges." 
      : activeQuiz.score >= 3 
        ? "Competent coverage! Focus on explanations mapped in wrong choices to reinforce board diagnostics." 
        : "Requires review. Ingest related source textbook readings inside the Library to ground future diagnostics.";
    content += `${recommendation}\n\n`;
    
    content += `ITEMIZED QUESTION PERFORMANCE EVALUATION:\n`;
    content += `======================================================================\n\n`;
    
    activeQuiz.questions.forEach((q, idx) => {
      const userAnsIdx = activeQuiz.userAnswers[idx];
      const isCorrect = userAnsIdx === q.correctIndex;
      const userSelection = userAnsIdx !== null ? q.options[userAnsIdx] : "Unanswered/Timeout";
      const correctSelection = q.options[q.correctIndex];
      
      content += `QUESTION ${idx + 1}: ${q.text}\n`;
      if (q.contextMaterial) {
        content += `[Context Detail]: ${q.contextMaterial}\n`;
      }
      content += `----------------------------------------------------------------------\n`;
      q.options.forEach((opt, oIdx) => {
        const optionPrefix = String.fromCharCode(65 + oIdx);
        let marker = "   ";
        if (oIdx === q.correctIndex) marker = "[✓]";
        if (oIdx === userAnsIdx && !isCorrect) marker = "[✗]";
        content += `  ${marker} ${optionPrefix}. ${opt}\n`;
      });
      content += `\n`;
      content += `  Your Answer   : ${userAnsIdx !== null ? String.fromCharCode(65 + userAnsIdx) : "None"} (${userSelection})\n`;
      content += `  Correct Answer: ${String.fromCharCode(65 + q.correctIndex)} (${correctSelection})\n`;
      content += `  Evaluation    : ${isCorrect ? "CORRECT" : "INCORRECT"}\n`;
      content += `  Explanation   : ${q.explanation}\n`;
      if (q.inquiryPrompt) {
        content += `  Inquiry Drift : ${q.inquiryPrompt}\n`;
      }
      content += `======================================================================\n\n`;
    });
    
    content += `Generated dynamically via Scholar Earn Intelligent Adaptive Sandbox.\n`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeQuiz.profile.name.replace(/\s+/g, '_')}_ScholarEarn_ReportCard.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadHtmlReport = () => {
    if (!activeQuiz) return;
    const dateStr = new Date().toLocaleDateString();
    const percentage = Math.round((activeQuiz.score / activeQuiz.questions.length) * 100);
    const recommendation = activeQuiz.score === 5 
      ? "Flawless score! Your conceptual foundation is rock-solid. You are authorized to step up progressive level challenges." 
      : activeQuiz.score >= 3 
        ? "Competent coverage! Focus on explanations mapped in wrong choices to reinforce board diagnostics." 
        : "Requires review. Ingest related source textbook readings inside the Library to ground future diagnostics.";

    let content = "";
    content += "<!DOCTYPE html>\n";
    content += "<html lang=\"en\">\n";
    content += "<head>\n";
    content += "    <meta charset=\"UTF-8\">\n";
    content += "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n";
    content += "    <title>Scholar Earn Diagnostic Report Card - " + activeQuiz.profile.name + "</title>\n";
    content += "    <style>\n";
    content += "        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');\n";
    content += "        \n";
    content += "        :root {\n";
    content += "            --primary: #4f46e5;\n";
    content += "            --primary-light: #e0e7ff;\n";
    content += "            --tertiary: #0d9488;\n";
    content += "            --tertiary-light: #ccfbf1;\n";
    content += "            --danger: #e11d48;\n";
    content += "            --danger-light: #ffe4e6;\n";
    content += "            --surface: #f8fafc;\n";
    content += "            --text-main: #0f172a;\n";
    content += "            --text-muted: #475569;\n";
    content += "            --border: #e2e8f0;\n";
    content += "        }\n";
    content += "\n";
    content += "        body {\n";
    content += "            font-family: 'Inter', sans-serif;\n";
    content += "            background-color: #f1f5f9;\n";
    content += "            color: var(--text-main);\n";
    content += "            margin: 0;\n";
    content += "            padding: 40px 20px;\n";
    content += "            display: flex;\n";
    content += "            justify-content: center;\n";
    content += "        }\n";
    content += "\n";
    content += "        .report-card {\n";
    content += "            background: white;\n";
    content += "            max-width: 850px;\n";
    content += "            width: 100%;\n";
    content += "            border-radius: 24px;\n";
    content += "            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.05);\n";
    content += "            border: 1px solid var(--border);\n";
    content += "            padding: 40px;\n";
    content += "            box-sizing: border-box;\n";
    content += "            position: relative;\n";
    content += "            overflow: hidden;\n";
    content += "        }\n";
    content += "\n";
    content += "        .report-card::before {\n";
    content += "            content: '';\n";
    content += "            position: absolute;\n";
    content += "            top: 0;\n";
    content += "            left: 0;\n";
    content += "            right: 0;\n";
    content += "            height: 8px;\n";
    content += "            background: linear-gradient(90deg, var(--primary), var(--tertiary));\n";
    content += "        }\n";
    content += "\n";
    content += "        .header-section {\n";
    content += "            display: flex;\n";
    content += "            justify-content: space-between;\n";
    content += "            align-items: center;\n";
    content += "            border-bottom: 2px solid var(--border);\n";
    content += "            padding-bottom: 24px;\n";
    content += "            margin-bottom: 30px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .branding h1 {\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            font-weight: 700;\n";
    content += "            font-size: 28px;\n";
    content += "            color: var(--primary);\n";
    content += "            margin: 0;\n";
    content += "            letter-spacing: -0.5px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .branding p {\n";
    content += "            font-size: 11px;\n";
    content += "            text-transform: uppercase;\n";
    content += "            font-weight: 700;\n";
    content += "            letter-spacing: 2px;\n";
    content += "            color: var(--text-muted);\n";
    content += "            margin: 4px 0 0 0;\n";
    content += "        }\n";
    content += "\n";
    content += "        .metadata-badge {\n";
    content += "            text-align: right;\n";
    content += "            font-size: 13px;\n";
    content += "            color: var(--text-muted);\n";
    content += "        }\n";
    content += "\n";
    content += "        .metadata-badge .code {\n";
    content += "            font-family: 'JetBrains Mono', monospace;\n";
    content += "            font-weight: 600;\n";
    content += "            color: var(--text-main);\n";
    content += "        }\n";
    content += "\n";
    content += "        .profile-grid {\n";
    content += "            display: grid;\n";
    content += "            grid-template-cols: repeat(auto-fit, minmax(200px, 1fr));\n";
    content += "            gap: 20px;\n";
    content += "            margin-bottom: 35px;\n";
    content += "            background: var(--surface);\n";
    content += "            padding: 24px;\n";
    content += "            border-radius: 16px;\n";
    content += "            border: 1px solid var(--border);\n";
    content += "        }\n";
    content += "\n";
    content += "        .profile-item {\n";
    content += "            display: flex;\n";
    content += "            flex-direction: column;\n";
    content += "        }\n";
    content += "\n";
    content += "        .profile-item .label {\n";
    content += "            font-size: 11px;\n";
    content += "            text-transform: uppercase;\n";
    content += "            font-weight: 600;\n";
    content += "            color: var(--text-muted);\n";
    content += "            margin-bottom: 4px;\n";
    content += "            letter-spacing: 0.5px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .profile-item .val {\n";
    content += "            font-size: 15px;\n";
    content += "            font-weight: 700;\n";
    content += "            color: var(--text-main);\n";
    content += "        }\n";
    content += "\n";
    content += "        .metrics-container {\n";
    content += "            display: grid;\n";
    content += "            grid-template-cols: repeat(auto-fit, minmax(240px, 1fr));\n";
    content += "            gap: 20px;\n";
    content += "            margin-bottom: 35px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box {\n";
    content += "            border-radius: 16px;\n";
    content += "            padding: 24px;\n";
    content += "            text-align: center;\n";
    content += "            display: flex;\n";
    content += "            flex-direction: column;\n";
    content += "            justify-content: center;\n";
    content += "            align-items: center;\n";
    content += "            border: 1px solid transparent;\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box.score {\n";
    content += "            background-color: var(--primary-light);\n";
    content += "            color: var(--primary);\n";
    content += "            border-color: rgba(79, 70, 229, 0.2);\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box.points {\n";
    content += "            background-color: var(--tertiary-light);\n";
    content += "            color: var(--tertiary);\n";
    content += "            border-color: rgba(13, 148, 136, 0.2);\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box .title {\n";
    content += "            font-size: 11px;\n";
    content += "            text-transform: uppercase;\n";
    content += "            font-weight: 700;\n";
    content += "            letter-spacing: 1.5px;\n";
    content += "            margin-bottom: 8px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box .value {\n";
    content += "            font-size: 42px;\n";
    content += "            font-weight: 800;\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            line-height: 1;\n";
    content += "            margin: 0;\n";
    content += "        }\n";
    content += "\n";
    content += "        .metric-box .subtext {\n";
    content += "            font-size: 12px;\n";
    content += "            margin-top: 6px;\n";
    content += "            font-weight: 500;\n";
    content += "            opacity: 0.8;\n";
    content += "        }\n";
    content += "\n";
    content += "        .recommendation-box {\n";
    content += "            background: linear-gradient(135deg, #faf5ff, #f3e8ff);\n";
    content += "            border: 1px solid #e9d5ff;\n";
    content += "            border-radius: 16px;\n";
    content += "            padding: 24px;\n";
    content += "            margin-bottom: 40px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .recommendation-box h3 {\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            margin: 0 0 8px 0;\n";
    content += "            color: #7e22ce;\n";
    content += "            font-size: 16px;\n";
    content += "            font-weight: 700;\n";
    content += "            text-transform: uppercase;\n";
    content += "            letter-spacing: 0.5px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .recommendation-box p {\n";
    content += "            margin: 0;\n";
    content += "            font-size: 14px;\n";
    content += "            line-height: 1.6;\n";
    content += "            color: #581c87;\n";
    content += "            font-weight: 500;\n";
    content += "        }\n";
    content += "\n";
    content += "        .solution-section h3 {\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            color: var(--text-main);\n";
    content += "            font-size: 18px;\n";
    content += "            font-weight: 700;\n";
    content += "            margin: 0 0 20px 0;\n";
    content += "            border-left: 4px solid var(--primary);\n";
    content += "            padding-left: 12px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .solution-item {\n";
    content += "            background: white;\n";
    content += "            border: 1px solid var(--border);\n";
    content += "            border-radius: 16px;\n";
    content += "            padding: 24px;\n";
    content += "            margin-bottom: 20px;\n";
    content += "            transition: all 0.2s ease;\n";
    content += "        }\n";
    content += "\n";
    content += "        .solution-item.correct {\n";
    content += "            border-left: 5px solid var(--tertiary);\n";
    content += "        }\n";
    content += "\n";
    content += "        .solution-item.incorrect {\n";
    content += "            border-left: 5px solid var(--danger);\n";
    content += "        }\n";
    content += "\n";
    content += "        .solution-header {\n";
    content += "            display: flex;\n";
    content += "            justify-content: space-between;\n";
    content += "            align-items: flex-start;\n";
    content += "            margin-bottom: 15px;\n";
    content += "            gap: 15px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .question-num {\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            font-weight: 700;\n";
    content += "            font-size: 13px;\n";
    content += "            text-transform: uppercase;\n";
    content += "            letter-spacing: 1px;\n";
    content += "            padding: 4px 10px;\n";
    content += "            border-radius: 8px;\n";
    content += "            white-space: nowrap;\n";
    content += "        }\n";
    content += "\n";
    content += "        .correct .question-num {\n";
    content += "            background-color: var(--tertiary-light);\n";
    content += "            color: var(--tertiary);\n";
    content += "        }\n";
    content += "\n";
    content += "        .incorrect .question-num {\n";
    content += "            background-color: var(--danger-light);\n";
    content += "            color: var(--danger);\n";
    content += "        }\n";
    content += "\n";
    content += "        .question-text {\n";
    content += "            font-size: 15px;\n";
    content += "            font-weight: 600;\n";
    content += "            line-height: 1.5;\n";
    content += "            color: var(--text-main);\n";
    content += "            margin: 0;\n";
    content += "            flex-grow: 1;\n";
    content += "        }\n";
    content += "\n";
    content += "        .context-box {\n";
    content += "            font-family: 'JetBrains Mono', monospace;\n";
    content += "            background: #f8fafc;\n";
    content += "            border: 1px solid var(--border);\n";
    content += "            padding: 12px 16px;\n";
    content += "            border-radius: 10px;\n";
    content += "            font-size: 12px;\n";
    content += "            color: var(--text-muted);\n";
    content += "            margin: 10px 0 15px 0;\n";
    content += "            line-height: 1.5;\n";
    content += "        }\n";
    content += "\n";
    content += "        .options-list {\n";
    content += "            display: grid;\n";
    content += "            grid-template-cols: 1fr;\n";
    content += "            gap: 10px;\n";
    content += "            margin-bottom: 20px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .option-val {\n";
    content += "            font-size: 13px;\n";
    content += "            padding: 10px 14px;\n";
    content += "            border-radius: 10px;\n";
    content += "            border: 1px solid var(--border);\n";
    content += "            display: flex;\n";
    content += "            align-items: center;\n";
    content += "            gap: 10px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .option-val.correct-choice {\n";
    content += "            background-color: #f0fdf4;\n";
    content += "            border-color: #bbf7d0;\n";
    content += "            color: #166534;\n";
    content += "            font-weight: 600;\n";
    content += "        }\n";
    content += "\n";
    content += "        .option-val.user-wrong-choice {\n";
    content += "            background-color: #fef2f2;\n";
    content += "            border-color: #fecaca;\n";
    content += "            color: #991b1b;\n";
    content += "            font-weight: 600;\n";
    content += "        }\n";
    content += "\n";
    content += "        .badge-marker {\n";
    content += "            width: 20px;\n";
    content += "            height: 20px;\n";
    content += "            border-radius: 50%;\n";
    content += "            display: inline-flex;\n";
    content += "            align-items: center;\n";
    content += "            justify-content: center;\n";
    content += "            font-size: 10px;\n";
    content += "            font-weight: 700;\n";
    content += "        }\n";
    content += "\n";
    content += "        .correct-choice .badge-marker {\n";
    content += "            background-color: #15803d;\n";
    content += "            color: white;\n";
    content += "        }\n";
    content += "\n";
    content += "        .user-wrong-choice .badge-marker {\n";
    content += "            background-color: var(--danger);\n";
    content += "            color: white;\n";
    content += "        }\n";
    content += "\n";
    content += "        .explanation-block {\n";
    content += "            background-color: var(--surface);\n";
    content += "            border-radius: 12px;\n";
    content += "            padding: 16px;\n";
    content += "            border: 1px solid var(--border);\n";
    content += "        }\n";
    content += "        \n";
    content += "        .explanation-block .label-title {\n";
    content += "            font-size: 11px;\n";
    content += "            text-transform: uppercase;\n";
    content += "            font-weight: 700;\n";
    content += "            color: var(--text-muted);\n";
    content += "            margin-bottom: 6px;\n";
    content += "            letter-spacing: 0.5px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .explanation-block .explanation-text {\n";
    content += "            font-size: 13px;\n";
    content += "            line-height: 1.6;\n";
    content += "            color: var(--text-muted);\n";
    content += "            margin: 0;\n";
    content += "        }\n";
    content += "\n";
    content += "        .inquiry-drift {\n";
    content += "            margin-top: 10px;\n";
    content += "            font-size: 12px;\n";
    content += "            font-style: italic;\n";
    content += "            color: var(--primary);\n";
    content += "            font-weight: 500;\n";
    content += "        }\n";
    content += "\n";
    content += "        .footer {\n";
    content += "            margin-top: 50px;\n";
    content += "            border-top: 1px dashed var(--border);\n";
    content += "            padding-top: 20px;\n";
    content += "            text-align: center;\n";
    content += "            font-size: 11px;\n";
    content += "            color: var(--text-muted);\n";
    content += "        }\n";
    content += "\n";
    content += "        .print-btn-float {\n";
    content += "            position: fixed;\n";
    content += "            bottom: 30px;\n";
    content += "            right: 30px;\n";
    content += "            background: var(--primary);\n";
    content += "            color: white;\n";
    content += "            border: none;\n";
    content += "            padding: 14px 24px;\n";
    content += "            border-radius: 50px;\n";
    content += "            font-family: 'Space Grotesk', sans-serif;\n";
    content += "            font-weight: 700;\n";
    content += "            font-size: 14px;\n";
    content += "            box-shadow: 0 10px 15px -3px rgba(79, 70, 229, 0.4);\n";
    content += "            cursor: pointer;\n";
    content += "            transition: all 0.2s ease;\n";
    content += "            display: flex;\n";
    content += "            align-items: center;\n";
    content += "            gap: 10px;\n";
    content += "        }\n";
    content += "\n";
    content += "        .print-btn-float:hover {\n";
    content += "            transform: translateY(-2px);\n";
    content += "            box-shadow: 0 12px 20px -3px rgba(79, 70, 229, 0.5);\n";
    content += "        }\n";
    content += "        \n";
    content += "        @media (max-width: 600px) {\n";
    content += "            body {\n";
    content += "                padding: 10px;\n";
    content += "            }\n";
    content += "            .report-card {\n";
    content += "                padding: 20px;\n";
    content += "            }\n";
    content += "            .header-section {\n";
    content += "                flex-direction: column;\n";
    content += "                align-items: flex-start;\n";
    content += "                gap: 15px;\n";
    content += "            }\n";
    content += "            .metadata-badge {\n";
    content += "                text-align: left;\n";
    content += "            }\n";
    content += "        }\n";
    content += "\n";
    content += "        @media print {\n";
    content += "            body {\n";
    content += "                background: white;\n";
    content += "                padding: 0;\n";
    content += "                color: black;\n";
    content += "            }\n";
    content += "            .report-card {\n";
    content += "                box-shadow: none;\n";
    content += "                border: none;\n";
    content += "                padding: 0;\n";
    content += "                width: 100%;\n";
    content += "                max-width: 100%;\n";
    content += "            }\n";
    content += "            .print-btn-float {\n";
    content += "                display: none;\n";
    content += "            }\n";
    content += "            .solution-item {\n";
    content += "                break-inside: avoid;\n";
    content += "            }\n";
    content += "        }\n";
    content += "    </style>\n";
    content += "</head>\n";
    content += "<body>\n";
    content += "\n";
    content += "    <div class=\"report-card\">\n";
    content += "        <div class=\"header-section\">\n";
    content += "            <div class=\"branding\">\n";
    content += "                <h1>Scholar Earn</h1>\n";
    content += "                <p>Intelligent Adaptive Sandbox Report</p>\n";
    content += "            </div>\n";
    content += "            <div class=\"metadata-badge\">\n";
    content += "                Registered Diagnostic Code:<br>\n";
    content += "                <span class=\"code\">SEQ-" + Math.floor(Math.random() * 900000 + 100000) + "</span><br>\n";
    content += "                Issued on " + dateStr + "\n";
    content += "            </div>\n";
    content += "        </div>\n";
    content += "\n";
    content += "        <div class=\"profile-grid\">\n";
    content += "            <div class=\"profile-item\">\n";
    content += "                <span class=\"label\">Student Name</span>\n";
    content += "                <span class=\"val\">" + activeQuiz.profile.name + "</span>\n";
    content += "            </div>\n";
    content += "            <div class=\"profile-item\">\n";
    content += "                <span class=\"label\">Academic Target</span>\n";
    content += "                <span class=\"val\">Grade " + activeQuiz.profile.gradeLevel + "</span>\n";
    content += "            </div>\n";
    content += "            <div class=\"profile-item\">\n";
    content += "                <span class=\"label\">Syllabus Track</span>\n";
    content += "                <span class=\"val\">" + activeQuiz.profile.focus + "</span>\n";
    content += "            </div>\n";
    content += "            <div class=\"profile-item\">\n";
    content += "                <span class=\"label\">Diagnostic Category</span>\n";
    content += "                <span class=\"val\">" + activeQuiz.profile.subject + "</span>\n";
    content += "            </div>\n";
    content += "            <div class=\"profile-item\">\n";
    content += "                <span class=\"label\">Challenge Topic</span>\n";
    content += "                <span class=\"val\">" + activeQuiz.profile.topic + "</span>\n";
    content += "            </div>\n";
    content += "        </div>\n";
    content += "\n";
    content += "        <div class=\"metrics-container\">\n";
    content += "            <div class=\"metric-box score\">\n";
    content += "                <span class=\"title\">Evaluative Accuracy</span>\n";
    content += "                <p class=\"value\">" + activeQuiz.score + "/" + activeQuiz.questions.length + "</p>\n";
    content += "                <span class=\"subtext\">" + percentage + "% Complete Mastery</span>\n";
    content += "            </div>\n";
    content += "            <div class=\"metric-box points\">\n";
    content += "                <span class=\"title\">Skill Accumulation</span>\n";
    content += "                <p class=\"value\">+" + (activeQuiz.score * 10) + " pts</p>\n";
    content += "                <span class=\"subtext\">Progressive Level Level " + activeQuiz.profile.level + " Reached</span>\n";
    content += "            </div>\n";
    content += "        </div>\n";
    content += "\n";
    content += "        <div class=\"recommendation-box\">\n";
    content += "            <h3>Expert Evaluator Recommendation</h3>\n";
    content += "            <p>" + recommendation + "</p>\n";
    content += "        </div>\n";
    content += "\n";
    content += "        <div class=\"solution-section\">\n";
    content += "            <h3>Itemized Challenge Mastery Review</h3>\n";

    activeQuiz.questions.forEach((q, idx) => {
      const userAnsIdx = activeQuiz.userAnswers[idx];
      const isCorrect = userAnsIdx === q.correctIndex;
      const isUnanswered = userAnsIdx === null;
      
      content += "\n";
      content += "            <div class=\"solution-item " + (isCorrect ? "correct" : "incorrect") + "\">\n";
      content += "                <div class=\"solution-header\">\n";
      content += "                    <span class=\"question-num\">Q" + (idx + 1) + " &mdash; " + (isCorrect ? "Correct" : isUnanswered ? "Unanswered" : "Incorrect") + "</span>\n";
      content += "                    <p class=\"question-text\">" + q.text.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</p>\n";
      content += "                </div>\n";
      
      if (q.contextMaterial) {
        content += "                <div class=\"context-box\">\n";
        content += "                    <strong>Reference Context:</strong><br>\n";
        content += "                    " + q.contextMaterial.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "\n";
        content += "                </div>\n";
      }

      content += "                <div class=\"options-list\">\n";

      q.options.forEach((opt, oIdx) => {
        const optionLetter = String.fromCharCode(65 + oIdx);
        let specialClass = "";
        let markerText = "<span>" + optionLetter + ".</span> ";
        
        if (oIdx === q.correctIndex) {
          specialClass = "correct-choice";
          markerText = "<span class=\"badge-marker\">✓</span> ";
        } else if (oIdx === userAnsIdx && !isCorrect) {
          specialClass = "user-wrong-choice";
          markerText = "<span class=\"badge-marker\">✗</span> ";
        }
        
        content += "                    <div class=\"option-val " + specialClass + "\">\n";
        content += "                        " + markerText + " " + opt.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "\n";
        content += "                    </div>\n";
      });

      content += "                </div>\n";
      content += "\n";
      content += "                <div class=\"explanation-block\">\n";
      content += "                    <p class=\"label-title\">Explanatory Feed</p>\n";
      content += "                    <p class=\"explanation-text\">" + q.explanation.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</p>\n";
      if (q.inquiryPrompt) {
        content += "                    <p class=\"inquiry-drift\">💡 Explore Further: " + q.inquiryPrompt.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</p>\n";
      }
      content += "                </div>\n";
      content += "            </div>\n";
    });

    content += "        </div>\n";
    content += "\n";
    content += "        <div class=\"footer\">\n";
    content += "            Generated via Scholar Earn Intelligent Adaptive Sandbox. Powered by Gemini AI Experts.\n";
    content += "        </div>\n";
    content += "    </div>\n";
    content += "\n";
    content += "    <button class=\"print-btn-float\" onclick=\"window.print()\">\n";
    content += "        <svg style=\"width:20px;height:20px\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n";
    content += "            <polyline points=\"6 9 6 2 18 2 18 9\"></polyline>\n";
    content += "            <path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"></path>\n";
    content += "            <rect x=\"6\" y=\"14\" width=\"12\" height=\"8\"></rect>\n";
    content += "        </svg>\n";
    content += "        Print / Save PDF\n";
    content += "    </button>\n";
    content += "\n";
    content += "</body>\n";
    content += "</html>";

    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeQuiz.profile.name.replace(/\s+/g, '_')}_ScholarEarn_ReportCard.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // --- Custom Material Handlers ---
  const handleAddNewMaterial = (title: string, content: string) => {
    const newItem: StudyMaterial = {
      id: Math.random().toString(36).substring(7),
      title,
      content,
      timestamp: Date.now()
    };
    const updated = [...materials, newItem];
    saveMaterialsToIndexedDb(updated);
    setSelectedMaterialIds(prev => {
      const next = prev.includes(newItem.id) ? prev : [...prev, newItem.id];
      selectedMaterialIdsRef.current = next;
      return next;
    });
    setIsMaterialManagerOpen(false);
  };

  const handleDeleteMaterial = (id: string) => {
    const updated = materials.filter(m => m.id !== id);
    saveMaterialsToIndexedDb(updated);
    setSelectedMaterialIds(prev => {
      const next = prev.filter(item => item !== id);
      selectedMaterialIdsRef.current = next;
      return next;
    });
  };

  // --- Clock HUD Draggable Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    originalPos.current = { x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    setDragOffset({
      x: e.clientX - originalPos.current.x,
      y: e.clientY - originalPos.current.y
    });
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // --- Reset to profile launch (always resets active session back to Level 1) ---
  const handleResetToMenu = () => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    if (generationAbortRef.current) {
      generationAbortRef.current.abort();
      generationAbortRef.current = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    stopRecordingAnswer();
    setIsReadingAloud(false);
    setIsTimerRunning(false);
    setIsQuizGenerating(false);
    setShowExitConfirmModal(false);
    sessionAskedQuestionsRef.current = [];
    setQuizError(null);
    setCurrentScreen(AppScreen.ENTRY);
    setCurrentQuestions([]);
    currentQuestionsRef.current = [];
    setCurrentQuestionIndex(0);
    currentQuestionIndexRef.current = 0;
    setFeedback(null);
    setClassroomSession(null);
    classroomSessionRef.current = null;
    setActiveQuiz(null);
    activeQuizRef.current = null;
    setMenuOpen(false);
    try {
      if (window.location.pathname !== '/' || window.location.search !== '') {
        window.history.replaceState({}, '', '/');
        setLocationTick(t => t + 1);
      }
    } catch { /* ignore history errors */ }
    syncLocalUserProfile({
      ...userRef.current,
      level: 1
    });
  };

  // --- Phase 1 Analytics, Routing, Share Loop & Deep-Link Helpers ---
  const copiedShareTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingChallengeLinkRef = useRef<{
    topic: string;
    subject?: string;
    audience?: AudienceLevel;
    board?: string;
    state?: string;
    classLevel?: string;
    level?: number;
    timer?: number;
  } | null>(null);

  const trackAnalyticsEvent = useCallback(
    (eventName: string, params?: Record<string, string | number | boolean | undefined>) => {
      try {
        const win = window as Window & { gtag?: (...args: unknown[]) => void };
        const safeParams: Record<string, string | number | boolean> = {};
        const piiKeyPattern = /name|email|phone|uid|user_id|student|address|score/i;
        if (params) {
          for (const [key, value] of Object.entries(params)) {
            if (value === undefined || piiKeyPattern.test(key)) continue;
            safeParams[key] = typeof value === 'string' ? value.slice(0, 160) : value;
          }
        }
        if (typeof win.gtag === 'function') win.gtag('event', eventName, safeParams);
        trackActivity(eventName, Object.fromEntries(Object.entries(safeParams).filter(([, v]) => typeof v !== 'boolean')) as Record<string, string | number>);
      } catch { /* ignore analytics errors */ }
    },
    []
  );

  const trackChallengeStart = useCallback(
    (
      profileSnap: UserProfile,
      level: number,
      options?: { source?: string; topicOverride?: string; timerOverride?: number }
    ) => {
      const audience = profileSnap.educationLevel || 'Personal';
      const board = audience === 'Personal' ? '' : (profileSnap.board || '');
      const state =
        audience === 'School' && profileSnap.board === 'State Board' && profileSnap.boardState
          ? profileSnap.boardState
          : undefined;
      const normalizedClass =
        audience === 'School'
          ? normalizeSchoolClass(profileSnap.gradeLevel)
          : '';
      const classLabel =
        audience === 'School' && normalizedClass
          ? `Class ${normalizedClass}`
          : audience === 'Personal'
            ? ''
            : (profileSnap.gradeLevel || '');
      trackAnalyticsEvent('challenge_start', {
        audience,
        board,
        ...(state ? { state } : {}),
        class: classLabel,
        subject: profileSnap.subject || '',
        topic: options?.topicOverride ?? profileSnap.topic ?? '',
        level: Math.max(1, Number(level) || 1),
        timer_seconds: options?.timerOverride ?? individualTimer ?? 45,
        ...(options?.source ? { source: options.source } : {})
      });
    },
    [trackAnalyticsEvent, individualTimer]
  );

  const handleSampleStarted = useCallback(() => {
    trackAnalyticsEvent('demo_question_started', {
      topic: 'Plot Structure and Narrative',
      level: 1,
      timer_seconds: 30
    });
  }, [trackAnalyticsEvent]);

  const handleSampleAnswered = useCallback(
    (payload: { isCorrect: boolean; elapsedSeconds: number; timedOut: boolean; label: string }) => {
      trackAnalyticsEvent('demo_question_answered', payload);
    },
    [trackAnalyticsEvent]
  );

  const resolveScreenFromPath = useCallback((pathname: string): AppScreen => {
    const normalized = (pathname || '/').replace(/\/+$/, '') || '/';
    switch (normalized) {
      case '/':
        return AppScreen.ENTRY;
      case '/topics/plot-structure-and-narrative':
        return AppScreen.SEO_PILOT;
      case '/about':
        return AppScreen.LEGAL_ABOUT;
      case '/privacy':
        return AppScreen.LEGAL_PRIVACY;
      case '/terms':
        return AppScreen.LEGAL_TERMS;
      case '/rewards':
        return AppScreen.LEGAL_REWARDS;
      case '/admin/feedback':
        return AppScreen.FEEDBACK_ADMIN;
      case '/crm':
      case '/admin/crm':
        return AppScreen.FOUNDER_CRM;
      case '/case-study':
        return AppScreen.CASE_STUDY;
      case '/daily-board-20':
        return AppScreen.DAILY_BOARD_20;
      default:
        if (normalized === '/classroom' || normalized.startsWith('/classroom/')) return AppScreen.CLASSROOM_LINK;
        return getSeoPageByPath(normalized) ? AppScreen.SEO_PILOT : AppScreen.NOT_FOUND;
    }
  }, []);

  const navigateToScreen = useCallback((screen: AppScreen, path?: string) => {
    setMenuOpen(false);
    setQuizError(null);
    setCurrentScreen(screen);
    if (path) {
      try {
        const currentFull = `${window.location.pathname}${window.location.search}`;
        if (currentFull !== path) {
          window.history.pushState({}, '', path);
          setLocationTick(t => t + 1);
        }
      } catch { /* ignore history errors */ }
    }
    if (screen !== AppScreen.ENTRY) {
      try {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } catch { /* ignore scroll errors */ }
    }
  }, []);

  const lastPageViewRef = useRef('');
  useEffect(() => {
    const path = window.location.pathname || '/';
    const key = `${path}|${currentScreen}`;
    if (lastPageViewRef.current === key) return;
    lastPageViewRef.current = key;
    trackActivity('page_view', { tool: currentScreen });
    if (path.startsWith('/topics')) trackActivity('topic_view', { topic: path.replace('/topics/', '').replace(/-/g, ' ') });
    if (path.startsWith('/board/')) trackActivity('topic_view', { topic: path.replace('/board/', '').replace(/-/g, ' ') });
    if (currentScreen === AppScreen.NOT_FOUND) trackActivity('search_failed', { path });
  }, [currentScreen, locationTick]);

  const handleStartPilotChallenge = (level = 1) => {
    const safeLevel = Math.max(1, Math.round(level));
    setMenuOpen(false);
    setFormValidationError(null);
    setSelectedMaterialIds([]);
    selectedMaterialIdsRef.current = [];
    const pilotProfile: UserProfile = {
      ...userRef.current,
      educationLevel: 'Personal',
      board: 'Advanced Masterclass',
      boardState: '',
      gradeLevel: 'Self-Paced',
      subject: 'Creative Writing',
      topic: 'Plot Structure and Narrative',
      level: safeLevel
    };
    syncLocalUserProfile(pilotProfile);
    try {
      if (window.location.pathname !== '/' || window.location.search !== '') {
        window.history.replaceState({}, '', '/');
        setLocationTick(t => t + 1);
      }
    } catch { /* ignore history errors */ }
    trackChallengeStart(pilotProfile, safeLevel, { source: 'seo_pilot' });
    void initiateDiagnosis(safeLevel);
  };

  const buildChallengeShareUrl = (session: QuizSession): string => {
    const origin =
      typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://scholarearn.com';
    const url = new URL('/', origin);
    const audience = session.profile.educationLevel || 'Personal';
    url.searchParams.set('audience', audience);
    if (audience !== 'Personal' && session.profile.board) {
      url.searchParams.set('board', session.profile.board);
    }
    if (audience === 'School' && session.profile.board === 'State Board' && session.profile.boardState) {
      url.searchParams.set('state', session.profile.boardState);
    }
    if (audience !== 'Personal' && session.profile.gradeLevel) {
      const classParam = audience === 'School'
        ? (normalizeSchoolClass(session.profile.gradeLevel) || session.profile.gradeLevel)
        : session.profile.gradeLevel;
      url.searchParams.set('class', classParam);
    }
    if (session.profile.subject) {
      url.searchParams.set('subject', session.profile.subject);
    }
    url.searchParams.set('topic', session.profile.topic || 'Plot Structure and Narrative');
    url.searchParams.set('level', String(session.profile.level || 1));
    url.searchParams.set('timer', String(session.questionTimer ?? individualTimer ?? 45));
    return url.toString();
  };

  const handleCopyShareLink = async (session: QuizSession, shareMessage: string) => {
    const shareUrl = buildChallengeShareUrl(session);
    const payload = `${shareMessage} ${shareUrl}`;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(payload);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = payload;
        textarea.setAttribute('readonly', '');
        textarea.className = 'fixed -top-[9999px] -left-[9999px] opacity-0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        copied = true;
      } catch {
        copied = false;
      }
    }
    trackAnalyticsEvent('share_click', {
      method: 'copy_link',
      topic: session.profile.topic,
      level: session.profile.level || 1,
      score: session.score
    });
    if (copied) {
      setCopiedShareLink(true);
      if (copiedShareTimeoutRef.current) {
        clearTimeout(copiedShareTimeoutRef.current);
      }
      copiedShareTimeoutRef.current = setTimeout(() => {
        setCopiedShareLink(false);
      }, 3500);
    }
  };

  useEffect(() => {
    const initialPath = window.location.pathname || '/';
    const initialScreen = resolveScreenFromPath(initialPath);
    if (initialScreen !== AppScreen.ENTRY) {
      setCurrentScreen(initialScreen);
    }
    trackAnalyticsEvent('landing_view', { path: initialPath });

    try {
      const params = new URLSearchParams(window.location.search);
      const rawTopic = params.get('topic')?.trim().slice(0, 160);
      if (rawTopic) {
        const rawSubject = params.get('subject')?.trim().slice(0, 100) || undefined;
        const parsedAudience = normalizeAudience(params.get('audience'));
        const rawBoard = params.get('board')?.trim().slice(0, 80) || undefined;
        const rawState = params.get('state')?.trim().slice(0, 60) || undefined;
        const rawClass = (params.get('class') || params.get('grade'))?.trim().slice(0, 40) || undefined;
        const inferredSchool =
          !parsedAudience &&
          Boolean(
            (rawBoard && SCHOOL_BOARD_OPTIONS.some(opt => opt.toLowerCase() === normalizeSchoolBoard(rawBoard).toLowerCase())) ||
              (rawClass && normalizeSchoolClass(rawClass))
          );
        const safeAudience: AudienceLevel | undefined = parsedAudience || (inferredSchool ? 'School' : undefined);
        const safeBoard = safeAudience === 'School' && rawBoard ? normalizeSchoolBoard(rawBoard) : rawBoard;
        const safeState =
          safeAudience === 'School' && safeBoard === 'State Board' && rawState
            ? normalizeStateBoardState(rawState)
            : undefined;
        const safeClass = safeAudience === 'School' && rawClass ? normalizeSchoolClass(rawClass) : rawClass;

        const parsedLevel = Number(params.get('level'));
        const safeLevel =
          Number.isFinite(parsedLevel) && parsedLevel >= 1
            ? Math.min(20, Math.round(parsedLevel))
            : undefined;
        const rawTimer = params.get('timer');
        const allowedTimers = [0, 30, 45, 60];
        let safeTimer: number | undefined;
        if (rawTimer !== null && rawTimer !== '') {
          const parsedTimer = Number(rawTimer);
          if (allowedTimers.includes(parsedTimer)) {
            safeTimer = parsedTimer;
          }
        }
        pendingChallengeLinkRef.current = {
          topic: rawTopic,
          subject: rawSubject,
          audience: safeAudience,
          board: safeBoard,
          state: safeState,
          classLevel: safeClass,
          level: safeLevel,
          timer: safeTimer
        };
        if (safeTimer !== undefined) {
          setIndividualTimer(safeTimer);
        }
        trackAnalyticsEvent('friend_challenge_open', {
          ...(safeAudience ? { audience: safeAudience } : {}),
          ...(safeBoard ? { board: safeBoard } : {}),
          ...(safeState ? { state: safeState } : {}),
          ...(safeClass ? { class: safeAudience === 'School' ? `Class ${safeClass}` : safeClass } : {}),
          ...(rawSubject ? { subject: rawSubject } : {}),
          topic: rawTopic,
          level: safeLevel || 1,
          timer: safeTimer ?? 45
        });
      }
    } catch { /* ignore query parsing errors */ }

    const handlePopState = () => {
      setMenuOpen(false);
      setCurrentScreen(resolveScreenFromPath(window.location.pathname || '/'));
      setLocationTick(t => t + 1);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (copiedShareTimeoutRef.current) {
        clearTimeout(copiedShareTimeoutRef.current);
      }
    };
  }, [resolveScreenFromPath, trackAnalyticsEvent]);

  useEffect(() => {
    if (authLoading || !pendingChallengeLinkRef.current) return;
    const pending = pendingChallengeLinkRef.current;
    pendingChallengeLinkRef.current = null;
    setSelectedMaterialIds([]);
    selectedMaterialIdsRef.current = [];
    setFormValidationError(null);

    const currentProfile = userRef.current;
    const nextAudience: AudienceLevel = pending.audience || currentProfile.educationLevel || 'Personal';
    const nextBoard =
      pending.board !== undefined
        ? pending.board
        : nextAudience === currentProfile.educationLevel
          ? currentProfile.board
          : nextAudience === 'Personal'
            ? 'Advanced Masterclass'
            : '';
    const nextBoardState =
      nextAudience === 'School' && nextBoard === 'State Board'
        ? (pending.state ?? (currentProfile.board === 'State Board' ? currentProfile.boardState : ''))
        : '';
    const nextGrade =
      pending.classLevel !== undefined
        ? pending.classLevel
        : nextAudience === currentProfile.educationLevel
          ? currentProfile.gradeLevel
          : nextAudience === 'Personal'
            ? 'Self-Paced'
            : '';

    syncLocalUserProfile({
      ...currentProfile,
      educationLevel: nextAudience,
      board: nextBoard,
      boardState: nextBoardState,
      gradeLevel: nextGrade,
      topic: pending.topic,
      ...(pending.subject ? { subject: pending.subject } : {}),
      ...(pending.level ? { level: pending.level } : {})
    });
    if (pending.timer !== undefined) {
      setIndividualTimer(pending.timer);
    }
    if (pending.timer !== undefined || (pending.level && pending.level > 1)) {
      setShowAdvancedOptions(true);
    }
    setEntryMobileTab('profile');
    setTimeout(() => {
      document.getElementById('challenge-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, [authLoading]);

  useEffect(() => {
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    if (currentScreen === AppScreen.NOT_FOUND) {
      document.title = NOT_FOUND_META.title;
      setMeta('meta[name="description"]', 'name', 'description', NOT_FOUND_META.description);
      setMeta('meta[name="robots"]', 'name', 'robots', 'noindex, follow');
      setMeta('meta[property="og:title"]', 'property', 'og:title', NOT_FOUND_META.title);
      setMeta('meta[property="og:description"]', 'property', 'og:description', NOT_FOUND_META.description);
      setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', NOT_FOUND_META.title);
      setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', NOT_FOUND_META.description);
      const existingCanonical = document.querySelector('link[rel="canonical"]');
      if (existingCanonical && existingCanonical.parentNode) {
        existingCanonical.parentNode.removeChild(existingCanonical);
      }
      return;
    }

    const screenPathMap: Partial<Record<AppScreen, string>> = {
      [AppScreen.ENTRY]: '/',
      [AppScreen.SEO_PILOT]: '/topics/plot-structure-and-narrative',
      [AppScreen.LEGAL_ABOUT]: '/about',
      [AppScreen.LEGAL_PRIVACY]: '/privacy',
      [AppScreen.LEGAL_TERMS]: '/terms',
      [AppScreen.LEGAL_REWARDS]: '/rewards',
      [AppScreen.CASE_STUDY]: '/case-study',
      [AppScreen.DAILY_BOARD_20]: '/daily-board-20'
    };
    const currentPath = window.location.pathname || '/';
    const mappedPath =
      currentScreen === AppScreen.SEO_PILOT
        ? getSeoPageByPath(currentPath)?.path || screenPathMap[currentScreen]
        : screenPathMap[currentScreen];
    const seoPage = getSeoPageByPath(mappedPath || '/') || getSeoPageByPath('/')!;
    const currentSearch = window.location.search || '';
    const isKnownCanonicalPath = Boolean(getSeoPageByPath(currentPath));
    const isPublicScreen = Boolean(mappedPath);
    const shouldIndex = isPublicScreen && isKnownCanonicalPath && !hasNonIndexableQuery(currentSearch);
    const canonicalUrl = `${SITE_ORIGIN}${seoPage.path}`;
    const robotsValue = shouldIndex ? 'index, follow' : 'noindex, follow';

    document.title = seoPage.title;
    setMeta('meta[name="description"]', 'name', 'description', seoPage.description);
    setMeta('meta[name="robots"]', 'name', 'robots', robotsValue);
    setMeta('meta[property="og:title"]', 'property', 'og:title', seoPage.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', seoPage.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seoPage.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seoPage.description);
    setMeta('meta[name="twitter:url"]', 'name', 'twitter:url', canonicalUrl);

    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);
  }, [currentScreen, locationTick]);



  return (
    <div className="min-h-screen text-on-background flex flex-col antialiased select-none pb-8 select-text">
      {/* Dynamic Background Overlays */}
      <div className="absolute inset-0 pointer-events-none z-[-1] overflow-hidden">
        <div className="absolute top-[10%] left-[25%] w-[350px] h-[350px] bg-primary/15 rounded-full blur-[100px]" />
        <div className="absolute bottom-[10%] right-[25%] w-[450px] h-[450px] bg-secondary/15 rounded-full blur-[120px]" />
      </div>

      {/* Unified Global Header Controls */}
      <header className="border-b border-white/10 px-3 md:px-6 py-2 md:py-3 flex flex-wrap justify-between items-center bg-surface/85 backdrop-blur-md sticky top-0 z-40 gap-x-2 gap-y-1.5">
        <a
          href="/"
          className="flex items-center gap-1.5 md:gap-2.5 min-w-0 cursor-pointer text-left no-underline"
          onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.ENTRY, '/'); setEntryMobileTab('profile'); }}
        >
          <GraduationCap className="w-6 h-6 md:w-8 md:h-8 text-sky-400 flex-none" />
          <span className="text-base md:text-2xl font-headline font-extrabold text-on-surface tracking-tighter italic truncate">ScholarEarn</span>
        </a>

        {/* Global Navigation & Menu */}
        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 md:gap-2 flex-wrap justify-end">
          <div className="flex items-center gap-0.5 sm:gap-1 bg-white/5 border border-white/15 rounded-xl p-0.5 sm:p-1">
            <button
              type="button"
              onClick={() => {
                navigateToScreen(AppScreen.ENTRY, '/');
                setEntryMobileTab('library');
                setTimeout(() => document.getElementById('challenge-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
              }}
              className="px-2 sm:px-2.5 md:px-3 py-1.5 rounded-lg text-[9.5px] sm:text-[10px] font-headline font-extrabold uppercase whitespace-nowrap transition-all text-on-surface hover:bg-white/10 cursor-pointer"
            >
              Topics
            </button>
            <button
              type="button"
              onClick={() => {
                navigateToScreen(AppScreen.ENTRY, '/');
                setEntryMobileTab('records');
                setTimeout(() => document.getElementById('challenge-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
              }}
              className="px-2 sm:px-2.5 md:px-3 py-1.5 rounded-lg text-[9.5px] sm:text-[10px] font-headline font-extrabold uppercase whitespace-nowrap transition-all text-on-surface hover:bg-white/10 cursor-pointer"
            >
              My Progress
            </button>
            <div className="relative">
              <button
                type="button"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
                className="px-2 sm:px-2.5 md:px-3 py-1.5 rounded-lg text-[9.5px] sm:text-[10px] font-headline font-extrabold uppercase whitespace-nowrap transition-all bg-transparent text-slate-200 hover:bg-white/10 hover:text-white border border-white/25 flex items-center gap-1 cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5" />
                <span>Menu</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#131c31] border border-white/20 rounded-2xl shadow-2xl p-3.5 z-50 space-y-3 text-xs text-left">
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase font-headline font-bold text-slate-300 tracking-wider">Text Size</p>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setFontSizeMode('normal')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${fontSizeMode === 'normal' ? 'bg-primary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>Std</button>
                      <button type="button" onClick={() => setFontSizeMode('large')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${fontSizeMode === 'large' ? 'bg-primary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>Large</button>
                      <button type="button" onClick={() => setFontSizeMode('tv')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${fontSizeMode === 'tv' ? 'bg-primary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>TV</button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase font-headline font-bold text-slate-300 tracking-wider">Device Display</p>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setScreenViewMode('mobile')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${screenViewMode === 'mobile' ? 'bg-secondary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>Mobile</button>
                      <button type="button" onClick={() => setScreenViewMode('standard')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${screenViewMode === 'standard' ? 'bg-secondary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>Standard</button>
                      <button type="button" onClick={() => setScreenViewMode('presentation')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${screenViewMode === 'presentation' ? 'bg-secondary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}>TV Mode</button>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <p className="text-[10px] uppercase font-headline font-bold text-slate-400 tracking-wider pb-0.5">Teachers &amp; Classroom</p>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); setScreenViewMode('presentation'); launchClassroomBattleSetup(); }}
                      className="w-full text-left py-1.5 px-2 rounded-lg text-amber-300 hover:bg-white/10 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" /> Classroom TV Mode / Battle
                    </button>
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <a href="/topics/plot-structure-and-narrative" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.SEO_PILOT, '/topics/plot-structure-and-narrative'); }} className="block w-full text-left py-1 px-2 rounded-lg text-sky-300 hover:bg-white/10 font-bold cursor-pointer">Pilot Topic Guide</a>
                    <a href="/about" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_ABOUT, '/about'); }} className="block w-full text-left py-1 px-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer">About ScholarEarn</a>
                    <a href="/rewards" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_REWARDS, '/rewards'); }} className="block w-full text-left py-1 px-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer">Rewards Rules</a>
                    <a href="/privacy" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_PRIVACY, '/privacy'); }} className="block w-full text-left py-1 px-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer">Privacy Policy</a>
                    <a href="/terms" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_TERMS, '/terms'); }} className="block w-full text-left py-1 px-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer">Terms of Use</a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Firebase Authentication HUD Button */}
          {authLoading ? (
            <RefreshCw className="w-4 h-4 text-slate-300 animate-spin" />
          ) : currentUser ? (
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/15 px-2 py-1 rounded-xl text-xs">
              <span className="text-on-surface font-body font-bold text-[11px] max-w-[110px] truncate">
                {currentUser.isAnonymous ? 'Guest' : (currentUser.displayName || currentUser.email)}
              </span>
              {!currentUser.isAnonymous && (currentUser.email || '').toLowerCase() === 'alsamy36@gmail.com' && (
                <a href="/crm" className="px-2.5 py-1.5 min-h-[32px] flex items-center bg-amber-400 text-slate-950 rounded-lg font-headline font-extrabold text-[10px] uppercase tracking-wider">CRM</a>
              )}
              {currentUser.isAnonymous && (
                <button
                  onClick={handleGoogleLogin}
                  type="button"
                  className="px-2 py-1 bg-sky-500/20 border border-sky-400/30 hover:bg-sky-500/30 text-sky-200 rounded-lg font-headline font-extrabold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  title="Sign in with Google to save levels"
                >
                  Save
                </button>
              )}
              <button 
                type="button"
                onClick={async () => {
                  await logout();
                  navigateToScreen(AppScreen.ENTRY, '/');
                }} 
                className="text-rose-300 hover:text-rose-200 p-1 rounded-lg cursor-pointer"
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : null}
        </nav>
      </header>

      {/* Subtle Guest Mode Notice */}
      {!authLoading && currentUser?.isAnonymous && currentScreen !== AppScreen.QUIZ && (
        <div className="max-w-4xl mx-auto w-full px-4 md:px-6 pt-3">
          <div className="bg-white/5 border border-white/15 px-4 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              <Info className="w-4 h-4 text-sky-400 flex-none" />
              <span className="font-body text-xs leading-snug">
                Free to try. Login only to save progress. Progress is saved locally in this browser.
              </span>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="px-3 py-1.5 bg-sky-500/20 border border-sky-400/30 hover:bg-sky-500/30 text-sky-200 rounded-xl font-headline font-extrabold text-[10px] uppercase tracking-wider transition-colors flex-none cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        </div>
      )}

      {authError && (
        <div className="max-w-4xl mx-auto w-full px-4 md:px-6 pt-3">
          <div className="bg-amber-500/15 border border-amber-400/35 px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-100">
            <span className="font-body leading-snug">{authError}</span>
            <button type="button" onClick={() => setAuthError(null)} className="text-amber-200 hover:text-white cursor-pointer" aria-label="Dismiss notice">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Adaptive Screen Margins */}
      <main className={`flex-1 flex flex-col justify-start transition-all duration-300 ${
        screenViewMode === 'standard' 
          ? 'max-w-4xl mx-auto w-full px-3.5 md:px-6 pt-3 md:pt-6' 
          : screenViewMode === 'presentation'
            ? 'max-w-7xl mx-auto w-full px-6 pt-4'
            : 'max-w-md mx-auto w-full px-3.5 pt-4'
      }`}>
        <AnimatePresence mode="wait">
          
          {/* PROFILE CONFIG / LAUNCHPAD SCREEN */}
          {currentScreen === AppScreen.ENTRY && (
            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full space-y-4 md:space-y-7 flex flex-col items-center pb-12"
            >
              {/* LANDING HERO SECTION */}
              <div className="text-center space-y-2.5 md:space-y-4 max-w-2xl mx-auto py-1 md:py-4">
                <p className="text-[11px] md:text-xs font-headline font-black uppercase tracking-[0.2em] text-amber-300">
                  TIMED TOPIC CHALLENGES
                </p>
                <h1 className="text-[1.65rem] leading-[1.12] sm:text-3xl md:text-5xl font-headline font-extrabold text-on-surface tracking-tight tv-text-shadow">
                  Know it? Answer it faster in the exam.
                </h1>
                <p className="text-[13px] md:text-base font-body text-slate-200 leading-snug md:leading-relaxed max-w-xl mx-auto">
                  For Classes 6-12: pick your board, class and topic. Beat the timer, clear Levels 1-5, and earn badges - not cash. Train accuracy and speed together, so known answers do not cost you exam time.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 md:gap-3 pt-1 md:pt-2">
                  <Button
                    type="button"
                    onClick={() => {
                      trackAnalyticsEvent('guest_start');
                      if (!currentUser) {
                        void handleAnonymousLogin();
                      }
                      setEntryMobileTab('profile');
                      const scrollToForm = () => {
                        document.getElementById('challenge-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      };
                      scrollToForm();
                      setTimeout(scrollToForm, 250);
                    }}
                    className="w-full sm:w-auto px-6 py-2.5 md:py-3.5 rounded-xl font-headline font-black tracking-wide text-xs bg-[#2563eb] hover:bg-[#1d4ed8] text-white shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Rocket className="w-4 h-4 text-amber-300" /> Play as Guest
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void handleGoogleLogin();
                    }}
                    className="w-full sm:w-auto px-6 py-2.5 md:py-3.5 rounded-xl font-headline font-extrabold tracking-wide text-xs border-white/25 bg-white/5 hover:bg-white/15 hover:text-white text-slate-100 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-sky-300" /> Continue with Google to save levels
                  </Button>
                </div>


                <button
                  type="button"
                  onClick={() => navigateToScreen(AppScreen.CLASSROOM_LINK, '/classroom')}
                  className="mt-2 text-[12px] md:text-sm font-headline font-extrabold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                >
                  Teacher? Create a Classroom Challenge Link for your class
                </button>
                <button
                  type="button"
                  onClick={() => navigateToScreen(AppScreen.CASE_STUDY, '/case-study')}
                  className="mt-1 text-[12px] md:text-sm font-headline font-extrabold text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer"
                >
                  Case-Study Speed Mode: 4 marks, 6-minute timer
                </button>
                <button
                  type="button"
                  onClick={() => navigateToScreen(AppScreen.DAILY_BOARD_20, '/daily-board-20')}
                  className="mt-1 text-[12px] md:text-sm font-headline font-extrabold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                >
                  Daily Board 20: Class 10 + 12 all streams, 20 important questions per subject daily
                </button>
                <p className="text-[11px] md:text-xs font-mono text-slate-300 tracking-wide">
                  Instant score • Weak topics • Next level
                </p>
                <div className="space-y-0.5 text-[11px] font-body text-slate-300/95 leading-snug">
                  <p>Free to try. Login only to save progress.</p>
                  <p className="text-amber-200/95 font-semibold">Rewards are badges and points inside the app. No cash payment.</p>
                </div>
              </div>

              {/* PLAYABLE SAMPLE QUESTION ("Try One Now") */}
              <div className="w-full max-w-2xl">
                <PlayableSampleQuestionCard
                  onStarted={handleSampleStarted}
                  onAnswered={handleSampleAnswered}
                  onChooseTopic={() => {
                    setEntryMobileTab('profile');
                    const el = document.getElementById('challenge-form');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </div>

              {/* Primary Navigation Tab Bar (Topics, Play, My Progress) */}
              <div id="challenge-form" className={`flex gap-1 p-1 bg-white/5 border border-white/10 rounded-2xl w-full max-w-2xl backdrop-blur-md scroll-mt-24`}>
                <button
                  onClick={() => setEntryMobileTab('library')}
                  type="button"
                  className={`flex-1 py-2.5 rounded-xl text-[10px] uppercase font-headline font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    entryMobileTab === 'library' 
                      ? 'bg-[#b45309] text-white shadow-md' 
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Topics</span>
                </button>
                <button
                  onClick={() => setEntryMobileTab('profile')}
                  type="button"
                  className={`flex-1 py-2.5 rounded-xl text-[10px] uppercase font-headline font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    entryMobileTab === 'profile' 
                      ? 'bg-[#1e3a8a] text-white shadow-md' 
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Rocket className="w-3.5 h-3.5 animate-pulse" />
                  <span>Play</span>
                </button>
                <button
                  onClick={() => setEntryMobileTab('records')}
                  type="button"
                  className={`flex-1 py-2.5 rounded-xl text-[10px] uppercase font-headline font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    entryMobileTab === 'records' 
                      ? 'bg-[#047857] text-white shadow-md' 
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>My Progress</span>
                </button>
              </div>

              {/* Focused Main Content Container */}
              <div className={`w-full max-w-2xl`}>
                
                {/* Column 1: Study Material Library (Topics) */}
                <div className={`${entryMobileTab === 'library' ? 'block' : 'hidden'} h-full w-full`}>
                  <StudyLibraryInlinePanel 
                    materials={materials}
                    selectedIds={selectedMaterialIds}
                    onToggleSelect={toggleMaterialSelection}
                    onClearSelection={clearMaterialSelection}
                    onAdd={handleAddNewMaterial}
                    onDelete={handleDeleteMaterial}
                    onStartDiagnosticFromSelected={() => {
                      trackChallengeStart(userRef.current, user.level || 1, { source: 'study_library', topicOverride: 'study_library' });
                      initiateDiagnosis(user.level || 1);
                    }}
                    onStartClassroomFromSelected={launchClassroomBattleSetup}
                  />
                </div>

                {/* Column 2: Choose Your Challenge (Play) */}
                <div className={`${entryMobileTab === 'profile' ? 'block' : 'hidden'} w-full`}>
                  <div className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] shadow-xl rounded-[2rem] p-5 md:p-7 space-y-5 relative overflow-x-clip border-t-[10px] border-[#1e3a8a]">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-[#1e3a8a]/5 rounded-tr-[1.35rem] rounded-bl-[3rem] flex items-center justify-center border-l border-b border-[#e4dcc4]">
                      <Sparkles className="w-6 h-6 text-[#1e3a8a] animate-pulse" />
                    </div>

                    <div className="flex items-center gap-2 border-b border-[#e4dcc4] pb-3 pr-16">
                      <GraduationCap className="w-6 h-6 text-[#1e3a8a] flex-none" />
                      <div>
                        <h2 className="text-base font-headline font-black text-[#1e3a8a] tracking-tight">Choose Your Challenge</h2>
                        <p className="text-[9px] text-[#7c755d] uppercase tracking-wider font-extrabold mt-0.5">Step 1 of 2: Select Audience, Details, Subject &amp; Topic</p>
                      </div>
                    </div>

                    {selectedMaterials.length > 0 && (
                      <div className="bg-[#1e3a8a]/10 border border-[#1e3a8a]/30 rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <BookOpen className="w-3.5 h-3.5 text-[#1e3a8a] flex-none" />
                          <p className="text-[10px] font-headline font-extrabold text-[#1e3a8a] truncate">
                            Library Source Active: {selectedMaterials.map(m => m.title).join(' • ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearMaterialSelection}
                          className="text-[9px] font-headline font-bold uppercase text-[#b45309] hover:underline flex-none cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    {/* Visible Fields: Audience, Audience-Specific Details, Subject, Topic */}
                    <div className="space-y-4">
                      {/* I am preparing for (Educational Stream Level) */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-[#1e3a8a]" /> I am preparing for
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { id: 'School', label: 'School (Classes 6-12)', icon: BookOpen },
                            { id: 'Personal', label: 'Personal Study', icon: Sparkles },
                            { id: 'College', label: 'College Degree', icon: GraduationCap },
                            { id: 'Competitive', label: 'Competitive Exam', icon: Trophy }
                          ].map(tab => {
                            const Icon = tab.icon;
                            const isSelected = (user.educationLevel || 'Personal') === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                data-testid={`audience-tab-${tab.id}`}
                                aria-pressed={isSelected}
                                onClick={() => {
                                  if (isSelected) return;
                                  let defaultBoard = 'Advanced Masterclass';
                                  let defaultGrade = 'Self-Paced';
                                  let defaultSubject = 'Creative Writing';
                                  let defaultTopic = 'Plot Structure and Narrative';
                                  if (tab.id === 'School') {
                                    defaultBoard = 'CBSE';
                                    defaultGrade = '10';
                                    defaultSubject = 'Science';
                                    defaultTopic = 'Light - Reflection and Refraction';
                                  } else if (tab.id === 'College') {
                                    defaultBoard = 'Computer Science';
                                    defaultGrade = 'Third Year';
                                    defaultSubject = 'Artificial Intelligence';
                                    defaultTopic = 'Neural Networks and Deep Learning';
                                  } else if (tab.id === 'Competitive') {
                                    defaultBoard = 'UPSC';
                                    defaultGrade = '';
                                    defaultSubject = 'Indian Polity';
                                    defaultTopic = 'Fundamental Rights';
                                  }
                                  updateAcademicConfig({
                                    educationLevel: tab.id as AudienceLevel,
                                    board: defaultBoard,
                                    boardState: '',
                                    gradeLevel: defaultGrade,
                                    subject: defaultSubject,
                                    topic: defaultTopic
                                  });
                                }}
                                className={`flex items-center gap-1.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                                  isSelected 
                                    ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white shadow-md' 
                                    : 'bg-[#fcfaf4] border-[#e4dcc4] text-[#7c755d] hover:bg-[#f5efe0]'
                                }`}
                              >
                                <Icon className="w-4 h-4 flex-shrink-0" />
                                <span className="text-[10px] font-headline font-extrabold truncate">{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Audience-Specific Fields (Visibly before Subject & Topic) */}
                      {(user.educationLevel || 'Personal') === 'School' && (
                        <div className="space-y-3" data-testid="school-fields">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="space-y-1 min-w-0">
                              <label htmlFor="challenge-board-select" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                                <span>Board</span>
                                <span className="text-rose-700" aria-hidden="true">*</span>
                              </label>
                              <select
                                id="challenge-board-select"
                                data-testid="board-select"
                                required
                                value={user.board || ''}
                                onChange={e => {
                                  const nextBoard = e.target.value;
                                  updateAcademicConfig({
                                    board: nextBoard,
                                    boardState: nextBoard === 'State Board' ? (user.boardState || '') : ''
                                  });
                                }}
                                className="w-full min-w-0 px-3 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                              >
                                <option value="">Select Board</option>
                                {SCHOOL_BOARD_OPTIONS.map(opt => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1 min-w-0">
                              <label htmlFor="challenge-class-select" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                                <span>Class</span>
                                <span className="text-rose-700" aria-hidden="true">*</span>
                              </label>
                              <select
                                id="challenge-class-select"
                                data-testid="class-select"
                                required
                                value={normalizeSchoolClass(user.gradeLevel)}
                                onChange={e => updateAcademicConfig({ gradeLevel: e.target.value })}
                                className="w-full min-w-0 px-3 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                              >
                                <option value="">Select Class</option>
                                {SCHOOL_CLASS_OPTIONS.map(cls => (
                                  <option key={cls} value={String(cls)}>Class {cls}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {user.board === 'State Board' && (
                            <div className="space-y-1 min-w-0">
                              <label htmlFor="challenge-state-select" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                                <span>State</span>
                                <span className="text-rose-700" aria-hidden="true">*</span>
                              </label>
                              <select
                                id="challenge-state-select"
                                data-testid="state-select"
                                required
                                value={user.boardState || ''}
                                onChange={e => updateAcademicConfig({ boardState: e.target.value })}
                                className="w-full min-w-0 px-3 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                              >
                                <option value="">Select State</option>
                                {STATE_BOARD_STATES.map(st => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      )}

                      {(user.educationLevel || 'Personal') === 'College' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="college-fields">
                          <div className="space-y-1 min-w-0">
                            <label htmlFor="challenge-course-input" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                              <span>Course</span>
                            </label>
                            <input
                              id="challenge-course-input"
                              data-testid="college-course-input"
                              type="text"
                              value={user.board || ''}
                              onChange={e => updateAcademicConfig({ board: e.target.value })}
                              className="w-full min-w-0 px-3.5 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                              placeholder="e.g. Computer Science, B.Com"
                            />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <label htmlFor="challenge-year-select" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                              <span>Year</span>
                            </label>
                            <select
                              id="challenge-year-select"
                              data-testid="college-year-select"
                              value={COLLEGE_YEAR_OPTIONS.includes((user.gradeLevel || '') as typeof COLLEGE_YEAR_OPTIONS[number]) ? user.gradeLevel : ''}
                              onChange={e => updateAcademicConfig({ gradeLevel: e.target.value })}
                              className="w-full min-w-0 px-3 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                            >
                              <option value="">Select Year</option>
                              {COLLEGE_YEAR_OPTIONS.map(yr => (
                                <option key={yr} value={yr}>{yr}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      {(user.educationLevel || 'Personal') === 'Competitive' && (
                        <div className="space-y-1 min-w-0" data-testid="competitive-fields">
                          <label htmlFor="challenge-exam-input" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                            <span>Exam</span>
                          </label>
                          <input
                            id="challenge-exam-input"
                            data-testid="competitive-exam-input"
                            type="text"
                            list="competitive-exam-options"
                            value={user.board || ''}
                            onChange={e => updateAcademicConfig({ board: e.target.value })}
                            className="w-full min-w-0 px-3.5 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                            placeholder="Select or type exam (e.g. UPSC, JEE, NEET, TNPSC)"
                          />
                          <datalist id="competitive-exam-options">
                            {COMPETITIVE_EXAM_OPTIONS.map(ex => (
                              <option key={ex} value={ex} />
                            ))}
                          </datalist>
                        </div>
                      )}

                      {(user.educationLevel || 'Personal') === 'Personal' && (
                        <p data-testid="personal-optional-note" className="text-[11px] font-body font-medium text-[#5c5643] bg-[#f5efe0] border border-[#e4dcc4] rounded-xl px-3.5 py-2">
                          Board and Class are <span className="font-bold text-[#1e293b]">optional</span> for Personal Study. Enter any subject and topic below.
                        </p>
                      )}

                      {/* Subject & Topic Full Width on Mobile */}
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label htmlFor="challenge-subject-input" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5" /> Subject
                          </label>
                          <input 
                            id="challenge-subject-input"
                            data-testid="subject-input"
                            type="text" 
                            value={user.subject}
                            onChange={e => updateAcademicConfig({ subject: e.target.value })}
                            className="w-full min-w-0 px-4 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                            placeholder={(user.educationLevel || 'Personal') === 'School' ? 'Subject (e.g. Science, Maths)' : 'Subject (e.g. Creative Writing)'}
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="challenge-topic-input" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> Topic
                          </label>
                          <input 
                            id="challenge-topic-input"
                            data-testid="topic-input"
                            type="text" 
                            value={user.topic}
                            onChange={e => updateAcademicConfig({ topic: e.target.value })}
                            className="w-full min-w-0 px-4 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                            placeholder={(user.educationLevel || 'Personal') === 'School' ? 'Topic (e.g. Photosynthesis, Fractions)' : 'Topic (e.g. Plot Structure and Narrative)'}
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="challenge-student-name-input" className="text-[10px] font-headline font-extrabold uppercase tracking-widest text-[#7c755d] flex items-center gap-1">
                            <User className="w-3.5 h-3.5" /> Student Name (Optional)
                          </label>
                          <input 
                            id="challenge-student-name-input"
                            type="text" 
                            value={user.name}
                            onChange={e => syncLocalUserProfile({ ...user, name: e.target.value })}
                            className="w-full min-w-0 px-4 py-3 text-xs md:text-sm rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] font-bold"
                            placeholder="Enter your name or nickname"
                          />
                        </div>
                      </div>

                      {/* Advanced Options Collapsed Accordion (Timer and Start Level only) */}
                      <div className="pt-2 border-t border-[#e4dcc4]">
                        <button
                          type="button"
                          data-testid="advanced-options-toggle"
                          aria-expanded={showAdvancedOptions}
                          onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                          className="text-[10px] font-headline font-extrabold uppercase tracking-wider text-[#1e3a8a] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>{showAdvancedOptions ? '▲ Hide Advanced Options (Timer, Start Level)' : '▼ Show Advanced Options (Timer, Start Level)'}</span>
                        </button>

                        {showAdvancedOptions && (
                          <motion.div
                            data-testid="advanced-options-panel"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="space-y-3 pt-3"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1 min-w-0">
                                <label htmlFor="challenge-timer-select" className="text-[9px] font-headline font-extrabold uppercase text-[#7c755d]">Time per question</label>
                                <select
                                  id="challenge-timer-select"
                                  data-testid="timer-select"
                                  value={individualTimer}
                                  onChange={e => setIndividualTimer(Number(e.target.value))}
                                  className="w-full min-w-0 px-3 py-2 text-xs rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] font-bold"
                                >
                                  <option value={45}>45 Seconds</option>
                                  <option value={30}>30 Seconds</option>
                                  <option value={60}>60 Seconds</option>
                                  <option value={0}>Untimed Practice</option>
                                </select>
                              </div>
                              <div className="space-y-1 min-w-0">
                                <label htmlFor="challenge-start-level-select" className="text-[9px] font-headline font-extrabold uppercase text-[#7c755d]">Start level</label>
                                <select
                                  id="challenge-start-level-select"
                                  data-testid="start-level-select"
                                  value={user.level || 1}
                                  onChange={e => syncLocalUserProfile({ ...user, level: Number(e.target.value) || 1 })}
                                  className="w-full min-w-0 px-3 py-2 text-xs rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] text-[#1e293b] font-bold"
                                >
                                  {[1, 2, 3, 4, 5].map(lvl => (
                                    <option key={lvl} value={lvl}>Level {lvl} ({getLevelDifficultyInfo(lvl).name})</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </div>

                      {/* Level Journey (Your Level Journey) */}
                      <div className="space-y-2 pt-3 border-t border-[#e4dcc4]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Award className="w-4 h-4 text-[#b45309]" />
                            <h3 className="text-[10px] font-headline font-black text-[#b45309] uppercase tracking-widest">Your Level Journey</h3>
                          </div>
                          <span className="text-[9px] font-mono font-bold text-[#7c755d]">Pass threshold: 3/5 correct to unlock next level</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[1, 2, 3, 4, 5].map(lvl => {
                            const isUnlocked = lvl <= Math.max(user.highestLevel || 1, user.level || 1);
                            const isCurrent = lvl === (user.level || 1);
                            return (
                              <div
                                key={lvl}
                                onClick={() => syncLocalUserProfile({ ...user, level: lvl })}
                                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                                  isCurrent
                                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-md ring-2 ring-[#1e3a8a]/30'
                                    : isUnlocked
                                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                                      : 'bg-slate-100 border-slate-200 text-slate-400 opacity-70'
                                }`}
                              >
                                <p className="text-[9px] font-headline font-black uppercase">Lv {lvl}</p>
                                <p className="text-[7px] font-bold mt-0.5 truncate">{isUnlocked ? (isCurrent ? 'Active' : 'Unlocked') : 'Locked'}</p>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-[8px] text-[#7c755d] italic">Earn badges and points inside the app. Unearned badges remain locked until level completion.</p>
                      </div>

                      {/* Sticky Bottom Start Button */}
                      <div
                        data-testid="sticky-start-bar"
                        className="sticky bottom-0 z-20 -mx-5 md:-mx-7 px-5 md:px-7 pt-3 pb-3 -mb-5 md:-mb-7 rounded-b-[2rem] border-t border-[#e4dcc4] bg-[#faf6eb]/95 backdrop-blur-sm"
                      >
                        {formValidationError && (
                          <div
                            data-testid="form-validation-error"
                            role="alert"
                            className="mb-2.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-[11px] font-body font-bold flex items-start gap-2"
                          >
                            <Info className="w-3.5 h-3.5 text-rose-700 flex-none mt-0.5" />
                            <span>{formValidationError}</span>
                          </div>
                        )}
                        <button 
                          type="button"
                          data-testid="play-challenge-button"
                          onClick={() => {
                            const latest = userRef.current;
                            const validationErr = validateChallengeConfig(latest, selectedMaterialIdsRef.current.length > 0);
                            if (validationErr) {
                              setFormValidationError(validationErr);
                              return;
                            }
                            setFormValidationError(null);
                            const startLevel = latest.level || 1;
                            trackChallengeStart(latest, startLevel, { source: 'form' });
                            initiateDiagnosis(startLevel);
                          }}
                          className="w-full h-14 px-4 rounded-2xl text-[11px] sm:text-xs font-headline font-black uppercase tracking-wider bg-[#1e3a8a] hover:bg-[#172554] text-white flex items-center justify-center gap-2 transition-all shadow-xl shadow-[#1e3a8a]/30 cursor-pointer"
                        >
                          <Rocket className="w-4 h-4 animate-bounce text-amber-300 flex-none" />
                          <span className="sm:hidden">Play Challenge · Level {user.level || 1}</span>
                          <span className="hidden sm:inline truncate">Play Challenge (Level {user.level || 1} • {getLevelDifficultyInfo(user.level || 1).name})</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 3: Performance, Stats & History Logs (My Progress) */}
                <div className={`${entryMobileTab === 'records' ? 'block' : 'hidden'} h-full w-full`}>
                  <div className="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] shadow-xl rounded-[2rem] p-5 space-y-4 relative overflow-hidden border-t-[10px] border-[#047857] h-full flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2 border-b border-[#e4dcc4] pb-2">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4.5 h-4.5 text-[#047857]" />
                          <div>
                            <h2 className="text-sm font-headline font-black text-[#047857] tracking-tight">My Progress</h2>
                            <p className="text-[8px] text-[#7c755d] uppercase tracking-wider font-extrabold mt-0.5">Accuracy, Mistake Ledger &amp; History</p>
                          </div>
                        </div>
                        {(user.missedQuestions?.length || 0) > 0 && (
                          <span className="text-[9px] font-headline font-black uppercase bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-md">
                            {user.missedQuestions?.length} Missed
                          </span>
                        )}
                      </div>

                      {/* Rank credentials stats */}
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200">
                          <p className="text-[8px] uppercase font-black text-amber-800 tracking-wider">Best Level</p>
                          <p className="text-base font-headline font-black text-[#b45309] mt-0.5">Lv {Math.max(user.highestLevel || 1, user.level || 1)}</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/50 border border-indigo-200">
                          <p className="text-[8px] uppercase font-black text-indigo-800 tracking-wider">Total Score</p>
                          <p className="text-base font-headline font-black text-[#1e3a8a] mt-0.5">{user.totalPoints} pts</p>
                        </div>
                      </div>

                      {/* Topic-Wise Accuracy Summary */}
                      <div className="space-y-1.5">
                        <p className="text-[9px] uppercase font-headline font-extrabold text-[#7c755d] tracking-widest">
                          Topic-Wise Accuracy ({Object.keys(user.topicStats || {}).length})
                        </p>
                        {Object.keys(user.topicStats || {}).length > 0 ? (
                          <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-0.5 no-scrollbar">
                            {Object.values(user.topicStats || {})
                              .sort((a, b) => b.total - a.total)
                              .map(stat => {
                                const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                                return (
                                  <div key={stat.topic} className="p-2 rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-headline font-extrabold text-[#1e3a8a] truncate">{stat.topic}</span>
                                      <span className="text-[10px] font-mono font-black text-[#047857] flex-none">{pct}% ({stat.correct}/{stat.total})</span>
                                    </div>
                                    <div className="w-full h-1 bg-[#e4dcc4] rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${pct >= 75 ? 'bg-emerald-600' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        ) : (
                          <p className="text-[9px] text-[#7c755d]/80 italic text-center py-2.5 bg-[#f5efe0]/30 rounded-xl border border-dashed border-[#e4dcc4]">
                            Complete questions to track topic-wise accuracy.
                          </p>
                        )}
                      </div>

                      {/* Mistake Ledger */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[9px] uppercase font-headline font-extrabold text-rose-700 tracking-widest">
                            Mistake Ledger ({user.missedQuestions?.length || 0})
                          </p>
                          {(user.missedQuestions?.length || 0) > 0 && (
                            <button
                              type="button"
                              onClick={clearMistakeLedger}
                              className="text-[8px] font-headline font-bold uppercase text-[#7c755d] hover:text-rose-700 underline cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        {user.missedQuestions && user.missedQuestions.length > 0 ? (
                          <div className="space-y-2">
                            <div className="space-y-1.5 max-h-[115px] overflow-y-auto pr-0.5 no-scrollbar">
                              {user.missedQuestions.slice(0, 5).map(m => (
                                <div key={m.id} className="p-2 rounded-xl bg-rose-50/70 border border-rose-200 text-left space-y-0.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[8px] font-mono font-bold text-rose-700 truncate">{m.chapterTag || m.topic}</span>
                                    <span className="text-[8px] font-bold text-rose-600 flex-none">Missed {m.attempts}x</span>
                                  </div>
                                  <p className="text-[10px] font-body font-bold text-[#1e293b] line-clamp-1">
                                    {m.question.text || m.question.question}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={launchMistakeRetryQuiz}
                              className="w-full py-2 px-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-headline font-black text-[9px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                            >
                              <ListRestart className="w-3.5 h-3.5" />
                              <span>Review &amp; Retry Missed Questions</span>
                            </button>
                          </div>
                        ) : (
                          <p className="text-[9px] text-[#7c755d]/80 italic text-center py-2.5 bg-[#f5efe0]/30 rounded-xl border border-dashed border-[#e4dcc4]">
                            No missed questions saved yet. Incorrect answers appear here for targeted retry.
                          </p>
                        )}
                      </div>

                      {/* Diagnostic Run History Log */}
                      <div className="space-y-2">
                        <p className="text-[9px] uppercase font-headline font-extrabold text-[#7c755d] tracking-widest">Diagnostic logs ({user.testHistory?.length || 0})</p>
                        <div className="space-y-2 max-h-[140px] overflow-y-auto pr-0.5 no-scrollbar">
                          {user.testHistory && user.testHistory.length > 0 ? (
                            user.testHistory.map((record, i) => (
                              <div key={i} className="p-2.5 rounded-xl bg-[#fcfaf4] border border-[#e4dcc4] flex items-center justify-between transition-all hover:bg-[#f5efe0]">
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-headline font-extrabold text-[#1e3a8a] truncate uppercase tracking-tight">
                                    {record.topic}
                                  </p>
                                  <p className="text-[8px] text-[#7c755d] mt-0.5 truncate font-bold uppercase tracking-wider">
                                    {record.date} • {record.subject}
                                  </p>
                                </div>
                                <div className="text-right flex-shrink-0 ml-2">
                                  <span className="font-headline font-black text-xs text-[#047857]">{record.score}/{record.total || 5}</span>
                                  <p className="text-[7px] text-[#7c755d] font-bold uppercase tracking-tight">Score</p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-[9px] text-[#7c755d]/80 italic text-center py-4 bg-[#f5efe0]/30 rounded-xl border border-dashed border-[#e4dcc4]">No milestone records. Launch a diagnostic test above to begin your ledger.</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => setCurrentScreen(AppScreen.PROGRESS)}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-[#1e293b] border border-slate-200 font-headline font-extrabold text-[9px] uppercase tracking-wider rounded-xl transition-all shadow-sm mt-4 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#1e293b]" /> Full Score Ledger
                    </button>
                  </div>
                </div>

              </div>

              {/* Footer with Legal Links & Pilot Page Link */}
              <footer className="pt-6 border-t border-white/10 w-full max-w-2xl text-center space-y-2 pb-4">
                <nav aria-label="Footer navigation" className="flex flex-wrap justify-center gap-4 text-xs font-headline font-bold text-slate-300">
                  <a href="/topics/plot-structure-and-narrative" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.SEO_PILOT, '/topics/plot-structure-and-narrative'); }} className="hover:text-sky-300 transition-colors cursor-pointer">Pilot Topic Guide</a>
                  <a href="/about" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_ABOUT, '/about'); }} className="hover:text-sky-300 transition-colors cursor-pointer">About</a>
                  <a href="/privacy" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_PRIVACY, '/privacy'); }} className="hover:text-sky-300 transition-colors cursor-pointer">Privacy</a>
                  <a href="/terms" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_TERMS, '/terms'); }} className="hover:text-sky-300 transition-colors cursor-pointer">Terms</a>
                  <a href="/rewards" onClick={(e) => { e.preventDefault(); navigateToScreen(AppScreen.LEGAL_REWARDS, '/rewards'); }} className="hover:text-sky-300 transition-colors cursor-pointer">Rewards Rules</a>
                </nav>
                <p className="text-[11px] text-slate-400">
                  © 2026 ScholarEarn. Know it? Answer it faster in the exam. <a href="mailto:support@scholarearn.com" className="text-sky-300 hover:underline">support@scholarearn.com</a>
                </p>
              </footer>
            </motion.div>
          )}

          {/* CLASSROOM CONFIGURE WINDOWS */}
          {currentScreen === AppScreen.CLASSROOM_SETUP && (
            <motion.div key="classroom_config" className="w-full">
              <ClassroomSetupView 
                onStart={startClassroomSession}
                onCancel={handleResetToMenu}
                selectedSourceTitles={selectedMaterials.map(m => m.title)}
                onClearSources={clearMaterialSelection}
              />
            </motion.div>
          )}

          {/* PROGRESS LOGGING HISTORIES */}
          {currentScreen === AppScreen.PROGRESS && (
            <motion.div key="user_progress" className="w-full">
              <ProgressScreen 
                user={user}
                onBack={handleResetToMenu}
                onRetryMistakes={launchMistakeRetryQuiz}
                onClearMistakes={clearMistakeLedger}
              />
            </motion.div>
          )}

          {/* ACTIVE ADAPTIVE QUIZ WORKSPACE */}
          {currentScreen === AppScreen.QUIZ && (() => {
            const activeSourceTitles = classroomSession?.sourceTitles || activeQuiz?.sourceTitles || selectedMaterials.map(m => m.title);
            const activeTopicDisplay = classroomSession?.topic || activeQuiz?.profile.topic || user.topic;
            const activeLevelDisplay = activeQuiz?.profile.level || user.level || 1;
            const completedPct = isQuizGenerating
              ? Math.max(15, Math.min(95, Math.round((currentQuestions.length / 5) * 100)))
              : 100;

            return (
            <motion.div 
              key="active_diagnose"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col gap-5"
            >
              {/* Non-overlapping Active Diagnostic Control Strip */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-headline font-extrabold text-sky-300 uppercase tracking-widest italic flex items-center gap-1.5">
                      {classroomSession ? (
                        <>
                          <Users className="w-4 h-4 text-amber-300" />
                          <span>Classroom Battle Arena</span>
                        </>
                      ) : (
                        <>
                          <Rocket className="w-4 h-4 text-sky-300" />
                          <span>Active Diagnostic Level {activeLevelDisplay}</span>
                        </>
                      )}
                    </h3>
                    <span className="text-[9px] px-2 py-0.5 rounded-full font-mono font-bold bg-sky-500/20 text-sky-200 border border-sky-400/35">
                      {getLevelDifficultyInfo(activeLevelDisplay).name} Difficulty
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[10px] text-on-surface-variant font-body font-bold uppercase truncate max-w-full">
                      Topic: {activeTopicDisplay}
                    </p>
                    {activeSourceTitles.length > 0 && (
                      <span
                        data-testid="active-library-badge"
                        className="inline-flex items-center gap-1 text-[9px] px-2.5 py-0.5 rounded-lg font-headline font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      >
                        <BookOpen className="w-3 h-3 text-amber-400 flex-none" />
                        <span>Study Library: {activeSourceTitles.join(' • ')}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-none">
                  {timeLeft > 0 && isTimerRunning && (
                    <div
                      data-testid="active-timer-badge"
                      className="bg-[#991b1b] border-2 border-[#d97706] rounded-xl px-3 py-1.5 shadow-md flex items-center gap-1.5 font-headline font-extrabold text-xs uppercase italic tracking-wider text-white"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span className="text-[#fef08a]">
                        Time Left: <span className="text-white font-black">{timeLeft}s</span>
                      </span>
                    </div>
                  )}
                  {classroomSession && (
                    <div className="bg-secondary/10 border border-secondary/20 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                      <span className="text-[10px] font-headline font-bold text-secondary uppercase italic">Team Turn:</span>
                      <span className="text-xs font-headline font-extrabold text-on-surface">{classroomSession.groups[classroomSession.currentGroupIndex].name}</span>
                    </div>
                  )}
                  <span className="text-xs font-headline font-extrabold text-on-surface bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                    Question {currentQuestionIndex + 1}/{Math.max(currentQuestions.length, 5)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExitConfirmModal(true)}
                    className="px-3 py-1.5 rounded-xl border border-error/40 bg-error/15 hover:bg-error/25 text-error font-headline font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit Test</span>
                  </button>
                </div>
              </div>

              {/* Unified Non-Blocking Progress Banner (Same across K-12 & Classroom Battle) */}
              {isQuizGenerating && (
                <div
                  data-testid="generation-progress-banner"
                  className="bg-amber-500/10 border border-amber-500/25 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 text-amber-300">
                    <RefreshCw className="w-4 h-4 animate-spin flex-none text-amber-400" />
                    <span className="text-xs font-headline font-extrabold uppercase tracking-wider">
                      Incoming questions loading ({currentQuestions.length}/5)
                    </span>
                  </div>
                  <div className="flex items-center gap-3 sm:w-56">
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300 rounded-full"
                        style={{ width: `${completedPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono font-extrabold text-amber-300 flex-none">
                      {completedPct}% COMPLETED
                    </span>
                  </div>
                </div>
              )}

              {/* Non-Blocking Error Recovery Banner */}
              {quizError && (
                <div
                  data-testid="generation-error-banner"
                  className="bg-error/10 border border-error/35 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-error/20 border border-error/30 flex-none">
                      <Info className="w-5 h-5 text-error" />
                    </div>
                    <div className="space-y-1 text-left">
                      <h4 className="text-sm font-headline font-extrabold text-on-surface">
                        Live Question Generation Unavailable
                      </h4>
                      <p className="text-xs font-body text-on-surface-variant leading-relaxed">
                        {quizError.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 flex-none">
                    <button
                      type="button"
                      onClick={() =>
                        quizError.isClassroom && quizError.groups
                          ? startClassroomSession(quizError.groups, quizError.timerDuration ?? 45)
                          : initiateDiagnosis(quizError.pendingLevel)
                      }
                      className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-headline font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        launchOfflinePractice(
                          quizError.pendingLevel,
                          quizError.isClassroom,
                          quizError.groups,
                          quizError.timerDuration
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-on-surface font-headline font-extrabold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      Use Offline Practice Set
                    </button>
                    <button
                      type="button"
                      onClick={handleResetToMenu}
                      className="px-3 py-2 rounded-xl text-on-surface-variant hover:text-on-surface font-headline font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      Choose Another Topic
                    </button>
                  </div>
                </div>
              )}

              {currentQuestions[currentQuestionIndex] ? (
                /* 2-Column Responsive Layout: Question & Speech Controls on Left, Options & Feedback on Right */
                <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start transition-all duration-300">
                  
                  {/* LEFT COLUMN: Question Text, Audio & Speech Controls, Reference Context */}
                  <div className="lg:col-span-5 flex flex-col gap-4 w-full">
                    
                    {/* Main Question Text Card */}
                    <div className="bg-surface-container-lowest/80 glass-card p-6 md:p-7 rounded-2xl border border-white/10 relative overflow-hidden flex flex-col justify-between gap-5 shadow-xl">
                      <div className={`absolute left-0 top-0 h-full w-2 ${currentQuestions[currentQuestionIndex].type === QuestionType.WORD_PROBLEM ? 'bg-tertiary' : 'bg-sky-500'}`} />
                      
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[10px] font-headline font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md ${
                            currentQuestions[currentQuestionIndex].type === QuestionType.WORD_PROBLEM ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35' : 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                          }`}>
                            {currentQuestions[currentQuestionIndex].type || 'Question'}
                          </span>
                          {(currentQuestions[currentQuestionIndex].chapterTag || currentQuestions[currentQuestionIndex].topicTag) && (
                            <span
                              data-testid="syllabus-chapter-tag"
                              className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/35"
                            >
                              {currentQuestions[currentQuestionIndex].chapterTag || currentQuestions[currentQuestionIndex].topicTag}
                            </span>
                          )}
                          {currentQuestions[currentQuestionIndex].topicTag &&
                           currentQuestions[currentQuestionIndex].chapterTag &&
                           currentQuestions[currentQuestionIndex].topicTag !== currentQuestions[currentQuestionIndex].chapterTag && (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-white/5 text-on-surface-variant border border-white/10">
                              {currentQuestions[currentQuestionIndex].topicTag}
                            </span>
                          )}
                        </div>

                        {/* Audio action controller bar */}
                        <div className="flex gap-2 flex-none items-center">
                          {/* Speech Speak Aloud Toggles */}
                          <button 
                            onClick={handleReadAloud}
                            type="button"
                            className={`p-2.5 rounded-xl border flex-none ${isReadingAloud ? 'bg-primary text-on-primary border-primary animate-pulse' : 'bg-surface text-primary border-primary/20 hover:bg-primary/10'} transition-all`}
                            title={isReadingAloud ? "Stop speech synthesizer" : "Speak question aloud"}
                          >
                            {isReadingAloud ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                          </button>

                          {/* Interactive Sound Effects Toggle */}
                          <button 
                            onClick={() => setSoundEffectsEnabled(!soundEffectsEnabled)}
                            type="button"
                            className={`p-2.5 rounded-xl border flex-none bg-surface transition-all relative ${soundEffectsEnabled ? 'border-primary/20 hover:bg-primary/10 text-primary' : 'border-white/5 opacity-50 text-on-surface-variant'}`}
                            title={soundEffectsEnabled ? "Mute interactive sound effects" : "Unmute interactive sound effects"}
                          >
                            <div className="relative">
                              {soundEffectsEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-on-surface-variant/40" />}
                              <span className="absolute -top-1.5 -right-2 text-[7px] font-extrabold uppercase text-primary font-mono tracking-tight bg-surface px-0.5 rounded">
                                {soundEffectsEnabled ? "FX" : "—"}
                              </span>
                            </div>
                          </button>

                          {/* Web Speech Record Answer Button */}
                          <button 
                            onClick={toggleRecordingAnswer}
                            type="button"
                            disabled={!!feedback}
                            className={`p-2.5 rounded-xl border flex-none relative transition-all ${
                              isRecordingAnswer 
                                ? 'bg-error text-white border-error animate-pulse shadow-error/30 shadow-lg' 
                                : 'bg-surface text-secondary border-secondary/20 hover:bg-secondary/10'
                            } ${!!feedback ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
                            title={isRecordingAnswer ? "Stop speech transcription" : "Speak to record and submit your answer"}
                          >
                            {isRecordingAnswer ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                            {isRecordingAnswer && (
                              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
                              </span>
                            )}
                          </button>
                        </div>
                      </div>

                      <h2 className={`font-body font-black text-on-surface leading-snug tv-text-shadow transition-all duration-300 ${
                        fontSizeMode === 'normal' 
                          ? 'text-base md:text-lg lg:text-xl' 
                          : fontSizeMode === 'large' 
                            ? 'text-lg md:text-xl lg:text-2xl' 
                            : 'text-xl md:text-2xl lg:text-3xl leading-relaxed'
                      }`}>
                        {currentQuestions[currentQuestionIndex].text}
                      </h2>
                    </div>

                    {/* Web Speech Feedback Notification Area */}
                    <div className="space-y-2">
                      {isRecordingAnswer && (
                        <motion.div 
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-[11px] font-body bg-error/15 border border-error/20 p-3 rounded-2xl flex items-center justify-between gap-3 text-error"
                        >
                          <div className="flex items-center gap-2 text-left">
                            <span className="flex h-2.5 w-2.5 relative flex-none animate-bounce">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error"></span>
                            </span>
                            <p className="font-headline font-bold uppercase tracking-wider animate-pulse">Microphone active: Say option label (e.g., "Option A") or answer text now...</p>
                          </div>
                          <div className="flex gap-0.5 items-center flex-none">
                            <span className="w-0.5 h-3 bg-error animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <span className="w-0.5 h-4.5 bg-error animate-bounce" style={{ animationDelay: '0.2s' }} />
                            <span className="w-0.5 h-2.5 bg-error animate-bounce" style={{ animationDelay: '0.3s' }} />
                            <span className="w-0.5 h-4 bg-error animate-bounce" style={{ animationDelay: '0.4s' }} />
                          </div>
                        </motion.div>
                      )}

                      {spokenAnswerText && (
                        <motion.div 
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs font-body bg-secondary/15 border border-secondary/20 p-3 rounded-2xl text-on-surface flex items-center gap-2.5"
                        >
                          <Mic className="w-4 h-4 text-secondary flex-none animate-pulse" />
                          <p className="font-bold text-left">
                            Transcribed Answer: <span className="text-secondary italic font-extrabold font-headline">"{spokenAnswerText}"</span>
                          </p>
                        </motion.div>
                      )}

                      {speechError && (
                        <motion.div 
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs font-body bg-error/15 border border-error/20 p-3 rounded-2xl text-error flex items-center gap-2.5"
                        >
                          <Info className="w-4 h-4 text-error flex-none" />
                          <p className="font-bold text-left">{speechError}</p>
                        </motion.div>
                      )}
                    </div>

                    {/* Reference Study Material Panel */}
                    {currentQuestions[currentQuestionIndex].contextMaterial && (
                      <div className="p-5 rounded-2xl bg-surface border border-white/10 space-y-3 shadow-lg">
                        <div className="flex items-center gap-2 opacity-80 text-secondary">
                          <Eye className="w-4 h-4 text-secondary" />
                          <span className="text-[10px] font-headline font-extrabold uppercase tracking-widest italic">Reference Study Material</span>
                        </div>
                        <p className={`text-on-surface font-body font-bold leading-relaxed italic opacity-90 transition-all duration-300 ${
                          fontSizeMode === 'normal' 
                            ? 'text-xs md:text-sm max-h-[30vh] overflow-y-auto no-scrollbar' 
                            : fontSizeMode === 'large' 
                              ? 'text-sm md:text-base max-h-[40vh] overflow-y-auto no-scrollbar' 
                              : 'text-base md:text-lg max-h-[50vh] overflow-y-auto no-scrollbar'
                        }`}>
                          {currentQuestions[currentQuestionIndex].contextMaterial}
                        </p>
                      </div>
                    )}

                  </div>

                  {/* RIGHT COLUMN: Options Matrix & Feedback Explanation */}
                  <div className="lg:col-span-7 space-y-4 flex flex-col w-full">
                    
                    {/* Options Matrix Selection List */}
                    <div className="grid grid-cols-1 gap-3">
                      {currentQuestions[currentQuestionIndex].options.map((opt, i) => {
                        let btnStyle = "bg-surface-container-lowest/60 border-white/5 text-on-surface hover:border-primary/50 hover:bg-primary/5";
                        if (feedback) {
                          if (i === currentQuestions[currentQuestionIndex].correctIndex) {
                            btnStyle = "bg-secondary/20 border-secondary text-on-surface ring-2 ring-secondary/20 neon-glow-secondary";
                          } else if (i === feedback.selected && !feedback.isCorrect) {
                            btnStyle = "bg-error/20 border-error text-on-surface ring-2 ring-error/20 neon-glow-error";
                          } else {
                            btnStyle = "opacity-30 grayscale pointer-events-none";
                          }
                        }

                        return (
                          <button
                            key={i}
                            disabled={!!feedback}
                            onClick={() => handleOptionClick(i)}
                            type="button"
                            className={`w-full text-left rounded-2xl border-2 transition-all flex items-center group shadow-md ${
                              fontSizeMode === 'normal' 
                                ? 'p-3.5 gap-3.5 min-h-[52px] text-xs md:text-sm' 
                                : fontSizeMode === 'large' 
                                  ? 'p-4 gap-4 min-h-[62px] text-sm md:text-base' 
                                  : 'p-5 gap-5 min-h-[75px] text-base md:text-[1.35rem]'
                            } ${btnStyle} active:scale-[0.98]`}
                          >
                            <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-headline font-black transition-all flex-none ${
                              feedback && i === currentQuestions[currentQuestionIndex].correctIndex 
                                ? 'bg-secondary text-on-secondary shadow-md' 
                                : 'bg-surface-container text-outline group-hover:bg-primary/20 group-hover:text-primary'
                            }`}>
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="font-body font-bold text-on-surface flex-1 leading-snug">{opt}</span>
                            {feedback && feedback.isCorrect && i === currentQuestions[currentQuestionIndex].correctIndex && (
                              <span className="ml-auto bg-tertiary text-on-tertiary text-[10px] font-headline font-extrabold uppercase tracking-widest px-3 py-1 rounded-full animate-bounce shadow-md flex items-center gap-1.5 flex-none">
                                <Check className="w-3.5 h-3.5 text-white" /> Excellent!
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Feedback description dialog */}
                    <AnimatePresence mode="wait">
                      {feedback && (
                        <motion.div 
                          key={`feedback_${currentQuestionIndex}`}
                          initial={{ opacity: 0, y: 28, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -16, scale: 0.98 }}
                          transition={{ 
                            type: "spring", 
                            stiffness: 350, 
                            damping: 26, 
                            mass: 0.8 
                          }}
                          className={`p-5 bg-surface rounded-2xl border space-y-3 shadow-2xl mt-1.5 overflow-hidden ${
                            feedback.isCorrect 
                              ? 'border-emerald-500/30 bg-emerald-950/20 shadow-emerald-950/30' 
                              : 'border-rose-500/30 bg-rose-950/20 shadow-rose-950/30'
                          }`}
                        >
                          <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                            <div className="flex items-center gap-2">
                              {feedback.isCorrect ? (
                                <span className="flex items-center gap-1.5 text-[10px] font-headline font-black uppercase text-emerald-400 tracking-wider">
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Correct Evaluation (+10 pts)
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 text-[10px] font-headline font-black uppercase text-rose-400 tracking-wider">
                                  <X className="w-3.5 h-3.5 text-rose-400" /> Solution & Conceptual Breakdown
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] font-headline font-extrabold uppercase text-secondary tracking-widest italic opacity-80">
                              DIAGNOSTIC EXPLANATION
                            </span>
                          </div>
                          
                          <p className={`font-body font-bold text-on-surface leading-relaxed transition-all duration-300 ${
                            fontSizeMode === 'normal' ? 'text-xs md:text-sm' : fontSizeMode === 'large' ? 'text-sm md:text-base' : 'text-base md:text-[1.3rem]'
                          }`}>
                            {currentQuestions[currentQuestionIndex].explanation}
                          </p>

                          {/* Step-by-Step Solution Breakdown */}
                          {currentQuestions[currentQuestionIndex].stepByStepSolution && (
                            <div
                              data-testid="step-by-step-solution"
                              className="p-3.5 bg-white/5 rounded-xl border border-white/10 space-y-1.5 text-left"
                            >
                              <p className="text-[9px] font-headline font-extrabold uppercase text-secondary tracking-wider flex items-center gap-1.5 italic">
                                <CheckCircle className="w-3.5 h-3.5 text-secondary" /> Step-by-Step Solution
                              </p>
                              <p className={`font-body text-on-surface/95 whitespace-pre-line leading-relaxed ${
                                fontSizeMode === 'normal' ? 'text-xs' : fontSizeMode === 'large' ? 'text-sm' : 'text-base'
                              }`}>
                                {currentQuestions[currentQuestionIndex].stepByStepSolution}
                              </p>
                            </div>
                          )}

                          {/* Why Wrong Options Are Tempting / Common Mistake Note */}
                          {currentQuestions[currentQuestionIndex].commonMistakeNote && (
                            <div
                              data-testid="common-mistake-note"
                              className="p-3.5 bg-amber-500/10 rounded-xl border border-amber-500/25 space-y-1.5 text-left"
                            >
                              <p className="text-[9px] font-headline font-extrabold uppercase text-amber-400 tracking-wider flex items-center gap-1.5 italic">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> Why Wrong Options Tempt &amp; Common Mistake
                              </p>
                              <p className={`font-body text-amber-100/90 leading-relaxed ${
                                fontSizeMode === 'normal' ? 'text-xs' : fontSizeMode === 'large' ? 'text-sm' : 'text-base'
                              }`}>
                                {currentQuestions[currentQuestionIndex].commonMistakeNote}
                              </p>
                            </div>
                          )}

                          {currentQuestions[currentQuestionIndex].inquiryPrompt && (
                            <div className="mt-2 p-3.5 bg-primary/10 rounded-xl border border-primary/20 space-y-1">
                              <p className="text-[9px] font-headline font-extrabold uppercase text-primary tracking-wider flex items-center gap-1.5 italic">
                                <Sparkles className="w-3.5 h-3.5 text-primary" /> Future Diagnostic Exploration
                              </p>
                              <p className="text-xs font-body font-bold text-on-surface italic">
                                {currentQuestions[currentQuestionIndex].inquiryPrompt}
                              </p>
                            </div>
                          )}

                          <ReportQuestionButton
                            question={currentQuestions[currentQuestionIndex]}
                            ctx={{
                              board: activeQuiz?.profile.board || user.board,
                              gradeLevel: activeQuiz?.profile.gradeLevel || user.gradeLevel,
                              subject: activeQuiz?.profile.subject || user.subject,
                              topic: activeQuiz?.profile.topic || user.topic,
                              level: activeQuiz?.profile.level || user.level,
                              source: lastGenerationMeta.provider === 'unknown' ? 'offline' : 'ai',
                              provider: lastGenerationMeta.provider
                            }}
                          />
                          <Button onClick={handleNextQuizQuestion} className="h-14 rounded-2xl text-[10px] font-headline font-extrabold uppercase tracking-widest shadow-2xl shadow-primary/30 neon-glow-primary flex items-center justify-center gap-2">
                            <span>{currentQuestionIndex < currentQuestions.length - 1 ? "Next Challenge" : "Complete Diagnostic"}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>

                </div>
              ) : isQuizGenerating ? (
                /* Non-blocking placeholder card while first question is streaming */
                <div className="bg-surface-container-lowest/80 glass-card p-8 md:p-10 rounded-3xl border border-white/10 text-center space-y-5 flex flex-col items-center justify-center my-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-sky-500/20 border-t-sky-400 rounded-full animate-spin" />
                    <Sparkles className="w-7 h-7 text-sky-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-bounce" />
                  </div>
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-lg font-headline font-black text-on-surface italic">Generating Question {currentQuestionIndex + 1}...</h3>
                    <p className="text-xs text-slate-300 font-body">
                      Synthesizing Question {currentQuestionIndex + 1} for {activeTopicDisplay}. It will become interactive as soon as it loads.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-headline font-extrabold uppercase text-sky-200 bg-sky-500/10 border border-sky-400/25 px-3 py-1.5 rounded-xl">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-300" />
                    <span>{currentQuestions.length} of 5 Questions Ready</span>
                  </div>
                </div>
              ) : !quizError ? (
                <div
                  data-testid="quiz-empty-fallback"
                  className="bg-surface-container-lowest/80 glass-card p-8 rounded-3xl border border-white/15 text-center space-y-4 flex flex-col items-center justify-center my-4"
                >
                  <h3 className="text-lg font-headline font-extrabold text-on-surface">Unable to Load Questions</h3>
                  <p className="text-xs font-body text-slate-300 max-w-md">
                    No question is currently available. Please tap Retry to generate a fresh set, or pick another topic.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => initiateDiagnosis(activeQuiz?.profile.level || user.level || 1)}
                      className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-headline font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                    <button
                      type="button"
                      onClick={handleResetToMenu}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-headline font-extrabold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      Choose Another Topic
                    </button>
                  </div>
                </div>
              ) : null}
            </motion.div>
            );
          })()}

          {/* RESULTS CARD FOR SINGLE PARTICIPANTS */}
          {currentScreen === AppScreen.RESULTS && activeQuiz && (() => {
            const totalQ = Math.max(1, activeQuiz.questions.length);
            const accuracyPct = Math.round((activeQuiz.score / totalQ) * 100);
            const passThreshold = Math.max(1, Math.ceil(totalQ * 0.6));
            const passedLevel = activeQuiz.score >= passThreshold;
            const completedLevel = activeQuiz.profile.level || 1;
            const timerLimit = activeQuiz.questionTimer ?? individualTimer ?? 45;
            const validTimes = (activeQuiz.answerTimes || []).filter((t): t is number => typeof t === 'number' && t >= 0);
            const avgTimeSec = validTimes.length > 0
              ? Math.round(validTimes.reduce((sum, t) => sum + t, 0) / validTimes.length)
              : 0;
            const speedFeedback = getSpeedAccuracyFeedback(passedLevel, avgTimeSec || (timerLimit || 30), timerLimit);
            const speedBadgeClasses: Record<typeof speedFeedback.tone, string> = {
              emerald: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
              amber: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
              sky: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
              rose: 'bg-rose-500/20 text-rose-200 border-rose-400/40'
            };

            const weakTopics = Array.from(
              new Set(
                activeQuiz.questions
                  .filter((q, idx) => activeQuiz.userAnswers[idx] !== q.correctIndex)
                  .map(q => q.topicTag || q.chapterTag || activeQuiz.profile.topic)
                  .filter(Boolean)
              )
            );

            const shareUrl = buildChallengeShareUrl(activeQuiz);
            const shareMessage = `I scored ${activeQuiz.score}/${totalQ} (${speedFeedback.label}) on "${activeQuiz.profile.topic}" Level ${completedLevel} in ScholarEarn. Can you beat my speed?`;
            const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${shareUrl}`)}`;
            const schoolBoardLabel = activeQuiz.profile.board
              ? activeQuiz.profile.board === 'State Board' && activeQuiz.profile.boardState
                ? `State Board (${activeQuiz.profile.boardState})`
                : activeQuiz.profile.board
              : '';
            const subtitle = activeQuiz.profile.educationLevel === 'School'
              ? [
                  schoolBoardLabel,
                  activeQuiz.profile.gradeLevel ? `Class ${normalizeSchoolClass(activeQuiz.profile.gradeLevel) || activeQuiz.profile.gradeLevel}` : '',
                  activeQuiz.profile.subject,
                  activeQuiz.profile.topic
                ].filter(Boolean).join(' · ')
              : `${activeQuiz.profile.subject} · ${activeQuiz.profile.topic}`;

            return (
            <motion.div 
              key="quiz_outcome"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-2xl mx-auto text-center space-y-6 py-4"
            >
              <div className="space-y-2">
                <p className="text-[11px] uppercase font-headline font-bold text-sky-300 tracking-widest">
                  {subtitle} · Level {completedLevel}
                </p>
                <h1 className="text-3xl md:text-4xl font-headline font-extrabold text-on-surface tracking-tight tv-text-shadow">
                  {passedLevel ? 'Level Cleared' : 'Almost There'}
                </h1>
                {!passedLevel && !activeQuiz.isMistakeRetry && (
                  <p className="text-sm font-body font-semibold text-amber-200">
                    Score {passThreshold}/{totalQ} to unlock next level.
                  </p>
                )}
                <div className="pt-1 flex justify-center">
                  <span
                    data-testid="speed-accuracy-label"
                    className={`inline-flex items-center gap-1.5 text-xs font-headline font-black uppercase tracking-wider px-3.5 py-1.5 rounded-xl border ${speedBadgeClasses[speedFeedback.tone]}`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{speedFeedback.label}</span>
                  </span>
                </div>
              </div>

              <div className="bg-surface-container-lowest/85 glass-card p-6 md:p-8 rounded-3xl shadow-2xl border border-white/15 space-y-5">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white/5 border border-white/15 rounded-2xl p-3.5 md:p-4 text-center">
                    <p className="text-[10px] font-headline font-extrabold uppercase tracking-wider text-sky-300">Score</p>
                    <p className="text-2xl md:text-4xl font-headline font-extrabold text-on-surface mt-1">
                      {activeQuiz.score}<span className="text-sm text-slate-400">/{totalQ}</span>
                    </p>
                    <p className="text-[10px] font-mono text-slate-300 mt-0.5">{accuracyPct}% accuracy</p>
                  </div>
                  <div className="bg-white/5 border border-white/15 rounded-2xl p-3.5 md:p-4 text-center">
                    <p className="text-[10px] font-headline font-extrabold uppercase tracking-wider text-amber-300">Avg Speed</p>
                    <p className="text-2xl md:text-4xl font-headline font-extrabold text-on-surface mt-1">
                      {validTimes.length > 0 ? `${avgTimeSec}s` : '—'}
                    </p>
                    <p className="text-[10px] font-mono text-slate-300 mt-0.5">
                      {timerLimit > 0 ? `of ${timerLimit}s limit` : 'untimed'}
                    </p>
                  </div>
                  <div className="bg-white/5 border border-white/15 rounded-2xl p-3.5 md:p-4 text-center">
                    <p className="text-[10px] font-headline font-extrabold uppercase tracking-wider text-emerald-300">Points</p>
                    <p className="text-2xl md:text-4xl font-headline font-extrabold text-on-surface mt-1">+{activeQuiz.score * 10}</p>
                    <p className="text-[10px] font-mono text-slate-300 mt-0.5">in-app only</p>
                  </div>
                </div>

                {/* Speed & Unlock Status */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-left space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-headline font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Trophy className="w-4 h-4" />
                      {activeQuiz.isMistakeRetry
                        ? 'Mistake Review Finished'
                        : passedLevel
                          ? `Level ${completedLevel + 1} Unlocked`
                          : `Score ${passThreshold}/${totalQ} to unlock next level.`}
                    </p>
                    <span className="text-[10px] font-mono font-bold text-slate-300">
                      Pass rule: {passThreshold}/{totalQ} correct
                    </span>
                  </div>
                  <p className="text-xs md:text-sm font-body text-slate-200 leading-relaxed">
                    {speedFeedback.note}
                  </p>
                </div>

                {/* Weak Topics */}
                {weakTopics.length > 0 && (
                  <div className="p-4 bg-rose-500/10 border border-rose-400/25 rounded-2xl text-left space-y-2">
                    <p className="text-xs font-headline font-extrabold text-rose-200 uppercase tracking-wider">
                      Weak Topics to Review
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {weakTopics.map(wt => (
                        <span key={wt} className="text-[11px] font-body font-bold px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-400/30 text-rose-100">
                          {wt}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <RoundRating ctx={{
                  board: activeQuiz.profile.board,
                  gradeLevel: activeQuiz.profile.gradeLevel,
                  subject: activeQuiz.profile.subject,
                  topic: activeQuiz.profile.topic,
                  level: completedLevel,
                  score: activeQuiz.score,
                  total: totalQ,
                  source: lastGenerationMeta.provider === 'unknown' ? 'offline' : 'ai',
                  provider: lastGenerationMeta.provider
                }} />

                {/* Challenge a Friend Share Loop */}
                <div className="p-4 bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl space-y-3 text-left">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-[#1e3a8a]" />
                    <div>
                      <h2 className="font-headline font-black text-[#1e3a8a] text-xs uppercase tracking-wide">Challenge a Friend</h2>
                      <p className="text-[11px] text-[#475569] font-body">Send this exact topic, level, and timer to compare scores and speed.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackAnalyticsEvent('share_click', {
                        method: 'whatsapp',
                        topic: activeQuiz.profile.topic,
                        level: completedLevel,
                        score: activeQuiz.score
                      })}
                      className="flex items-center justify-center gap-2 px-4 py-3 bg-[#047857] hover:bg-[#065f46] text-white rounded-xl font-headline font-extrabold text-[11px] uppercase tracking-wider transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Share on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyShareLink(activeQuiz, shareMessage)}
                      className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1e3a8a] hover:bg-[#172554] text-white rounded-xl font-headline font-extrabold text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      {copiedShareLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedShareLink ? 'Link Copied!' : 'Copy Challenge Link'}</span>
                    </button>
                  </div>
                </div>

                {/* PDF & TXT Dynamic Exporters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    onClick={downloadHtmlReport}
                    type="button"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-on-surface rounded-xl font-headline font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-300" />
                    Print / Save PDF
                  </button>
                  <button
                    onClick={downloadTextReport}
                    type="button"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-on-surface rounded-xl font-headline font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-300" />
                    Download Text Report
                  </button>
                </div>

                <p className="text-[10px] font-body text-slate-400">
                  Rewards are badges and points inside the app. No cash payment.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2.5">
                <div className={`grid grid-cols-1 ${passedLevel ? 'sm:grid-cols-2' : ''} gap-3 w-full`}>
                  {passedLevel ? (
                    <>
                      <Button 
                        onClick={() => {
                          trackAnalyticsEvent('next_level_start', {
                            topic: activeQuiz.profile.topic,
                            from_level: completedLevel,
                            level: completedLevel + 1
                          });
                          trackChallengeStart(activeQuiz.profile, completedLevel + 1, { source: 'next_level' });
                          initiateDiagnosis(completedLevel + 1);
                        }} 
                        className="h-13 rounded-xl font-headline font-extrabold uppercase tracking-wider text-xs bg-[#2563eb] hover:bg-[#1d4ed8] text-white shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Zap className="w-4 h-4 text-amber-300" />
                        <span>Start Level {completedLevel + 1}</span>
                      </Button>
                      <Button 
                        onClick={() => {
                          trackChallengeStart(activeQuiz.profile, completedLevel, { source: 'replay' });
                          initiateDiagnosis(completedLevel);
                        }} 
                        variant="outline" 
                        className="h-13 rounded-xl font-headline font-extrabold uppercase tracking-wider text-xs border-white/25 bg-white/5 hover:bg-white/15 text-slate-100 hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-1" /> Replay Level {completedLevel}
                      </Button>
                    </>
                  ) : (
                    <Button 
                      onClick={() => {
                        trackChallengeStart(activeQuiz.profile, completedLevel, { source: 'retry' });
                        initiateDiagnosis(completedLevel);
                      }} 
                      className="h-13 rounded-xl font-headline font-extrabold uppercase tracking-wider text-xs bg-[#2563eb] hover:bg-[#1d4ed8] text-white shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Retry Level {completedLevel}</span>
                    </Button>
                  )}
                </div>
                {(user.missedQuestions?.length || 0) > 0 && weakTopics.length > 0 && (
                  <button
                    type="button"
                    onClick={launchMistakeRetryQuiz}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-700/80 hover:bg-rose-700 text-white font-headline font-extrabold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ListRestart className="w-3.5 h-3.5" />
                    <span>Review &amp; Retry Missed Questions</span>
                  </button>
                )}
                <div className="w-full flex justify-center pt-1">
                  <button 
                    type="button"
                    onClick={handleResetToMenu} 
                    className="text-xs font-headline font-bold text-slate-300 hover:text-white uppercase tracking-wider py-1.5 px-4 hover:bg-white/10 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Choose Another Topic
                  </button>
                </div>
              </div>
            </motion.div>
            );
          })()}

          {/* LEADERBOARDS PODIUM FOR CLASSROOM BATTLES */}
          {currentScreen === AppScreen.LEADERBOARD && classroomSession && (
            <motion.div 
              key="multi_ladder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full text-center space-y-6 py-6"
            >
              <div className="space-y-1.5">
                <Trophy className="w-16 h-16 text-tertiary mx-auto neon-glow-tertiary animate-bounce" />
                <h2 className="text-2xl md:text-4xl font-headline font-extrabold text-on-surface tracking-tighter italic tv-text-shadow">Battle Grid Overlord</h2>
                <p className="text-[10px] font-headline font-extrabold tracking-widest uppercase text-secondary">Classroom multiplayer arena standings</p>
              </div>

              <div className="bg-surface-container-lowest/80 glass-card p-6 md:p-10 rounded-[2.5rem] shadow-2xl border border-white/10 space-y-6">
                <div className="space-y-3">
                  {classroomSession.groups
                    .slice()
                    .sort((a,b) => b.score - a.score)
                    .map((group, i) => (
                      <div 
                        key={group.id} 
                        className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                          i === 0 
                            ? 'bg-tertiary/15 border-tertiary/50 text-on-surface ring-2 ring-tertiary/20' 
                            : i === 1 
                              ? 'bg-secondary/15 border-secondary/30 text-on-surface' 
                              : 'bg-white/5 border-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-headline font-black ${
                            i === 0 ? 'bg-tertiary text-on-tertiary' : i === 1 ? 'bg-secondary text-on-secondary' : 'bg-surface-container text-outline'
                          }`}>
                            {i + 1}
                          </span>
                          <span className="text-sm font-headline font-extrabold uppercase italic tracking-wide">{group.name}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-headline font-extrabold">{group.score}/5</p>
                          <p className="text-[8px] uppercase tracking-wide text-on-surface-variant font-bold">Tallied Solutions</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button 
                  onClick={() => startClassroomSession(classroomSession.groups, classroomSession.questionTimer || 45)}
                  className="h-14 rounded-2xl font-headline font-extrabold text-xs uppercase tracking-widest hover:scale-[1.01] transition-transform shadow-2xl shadow-primary/30 col-span-2"
                >
                  Relaunch Arena
                </Button>
                <Button onClick={handleResetToMenu} variant="outline" className="h-14 rounded-2xl font-headline font-extrabold text-[10px] uppercase tracking-widest">
                  Main Entrance
                </Button>
              </div>
            </motion.div>
          )}

          {/* SEO PILOT TOPIC PAGE */}
          {currentScreen === AppScreen.SEO_PILOT && (() => {
            const seoPath = typeof window !== 'undefined' ? window.location.pathname : '/topics/plot-structure-and-narrative';
            const seoPage = getSeoPageByPath(seoPath);
            const isPilot = !seoPage || seoPage.path === '/topics/plot-structure-and-narrative';
            return (
            <motion.div key={`seo_${seoPage?.path || 'pilot'}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              {isPilot ? (
                <SeoPilotPage
                  onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
                  onStartPilotChallenge={handleStartPilotChallenge}
                />
              ) : (
                // Own static prerender content (escaped at generation time in
                // lib/seoPages.js); rendering it keeps hydrated DOM identical
                // to the prerendered HTML Google indexes.
                <div dangerouslySetInnerHTML={{ __html: seoPage.bodyHtml }} />
              )}
            </motion.div>
            );
          })()}

          {/* LEGAL & REWARDS RULES PAGES */}
          {(currentScreen === AppScreen.LEGAL_ABOUT ||
            currentScreen === AppScreen.LEGAL_PRIVACY ||
            currentScreen === AppScreen.LEGAL_TERMS ||
            currentScreen === AppScreen.LEGAL_REWARDS) && (
            <motion.div key={currentScreen} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              <LegalPage
                screen={currentScreen}
                onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
              />
            </motion.div>
          )}

          {/* CLASSROOM CHALLENGE LINK (teacher create / student guest play) */}
          {currentScreen === AppScreen.CLASSROOM_LINK && (
            <motion.div key="classroom_link" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              <ClassroomChallengePage
                token={(() => {
                  const parts = (window.location.pathname || '').split('/').filter(Boolean);
                  return parts[0] === 'classroom' && parts[1] ? decodeURIComponent(parts[1]) : undefined;
                })()}
                currentUser={currentUser}
                authLoading={authLoading}
                profile={user}
                onGoogleLogin={() => void handleGoogleLogin()}
                onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
                onOpenChallenge={(id) => navigateToScreen(AppScreen.CLASSROOM_LINK, `/classroom/${id}`)}
              />
            </motion.div>
          )}

          {/* CASE-STUDY SPEED MODE */}
          {currentScreen === AppScreen.CASE_STUDY && (
            <motion.div key="case_study" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              <CaseStudySpeedPage
                initialTopicSlug={(() => {
                  try {
                    return new URLSearchParams(window.location.search).get('topic') || undefined;
                  } catch { return undefined; }
                })()}
                onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
                onOpenTopic={(slug) => navigateToScreen(AppScreen.SEO_PILOT, `/topics/${slug}`)}
              />
            </motion.div>
          )}

          {/* DAILY BOARD 20 */}
          {currentScreen === AppScreen.DAILY_BOARD_20 && (
            <motion.div key="daily_board_20" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              <DailyBoard20Page
                onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
                onOpenTopic={(slug) => navigateToScreen(AppScreen.SEO_PILOT, `/topics/${slug}`)}
              />
            </motion.div>
          )}

          {/* 404 NOT FOUND PAGE */}
          {currentScreen === AppScreen.FEEDBACK_ADMIN && (
            <AdminFeedbackPage onBack={() => navigateToScreen(AppScreen.ENTRY, '/')} />
          )}

          {currentScreen === AppScreen.FOUNDER_CRM && (
            <FounderCrmPage onBack={() => navigateToScreen(AppScreen.ENTRY, '/')} />
          )}

          {currentScreen === AppScreen.NOT_FOUND && (
            <motion.div key="not_found" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="w-full">
              <NotFoundPage
                requestedPath={typeof window !== 'undefined' ? window.location.pathname : '/404'}
                onBack={() => navigateToScreen(AppScreen.ENTRY, '/')}
                onOpenPilot={() => navigateToScreen(AppScreen.SEO_PILOT, '/topics/plot-structure-and-narrative')}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Floatable study resource hub dialog popups */}
      <AnimatePresence>
        {isMaterialManagerOpen && (
          <MaterialManager 
            isOpen={isMaterialManagerOpen}
            onClose={() => setIsMaterialManagerOpen(false)}
            materials={materials}
            onAdd={handleAddNewMaterial}
            onDelete={handleDeleteMaterial}
            onToggleSelect={toggleMaterialSelection}
            selectedIds={selectedMaterialIds}
            onClearSelection={clearMaterialSelection}
            onStartDiagnosticFromSelected={() => {
              trackChallengeStart(userRef.current, user.level || 1, { source: 'study_library', topicOverride: 'study_library' });
              initiateDiagnosis(user.level || 1);
            }}
            onStartClassroomFromSelected={launchClassroomBattleSetup}
          />
        )}
      </AnimatePresence>

      {/* Exit Test Confirmation Modal */}
      <AnimatePresence>
        {showExitConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-confirm-title"
              className="bg-surface border border-white/15 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-5"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-2xl bg-error/15 border border-error/30 flex-none">
                  <LogOut className="w-5 h-5 text-error" />
                </div>
                <div className="space-y-1">
                  <h3 id="exit-confirm-title" className="text-base font-headline font-extrabold text-on-surface">
                    Exit Active Diagnostic
                  </h3>
                  <p className="text-xs font-body text-on-surface-variant leading-relaxed">
                    End current diagnostic and return to configurator?
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowExitConfirmModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-on-surface font-headline font-extrabold text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  onClick={handleResetToMenu}
                  className="px-4 py-2 rounded-xl bg-error hover:bg-error/90 text-white font-headline font-extrabold text-[10px] uppercase tracking-wider cursor-pointer shadow-md"
                >
                  End Diagnostic
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Nice success sound effect notification popup overlay */}
      <MotivationalPopup 
        show={showMotivationalPopup && currentScreen === AppScreen.QUIZ}
        label={motivationText}
        onClose={() => setShowMotivationalPopup(false)}
      />
    </div>
  );
}
