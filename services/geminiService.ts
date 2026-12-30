import { QuizQuestion, UserProfile, QuestionType, DifficultyLevel } from '../types';
import { validateTopicLock } from '../lib/topicLock';
import { getOfflineBank, findBankByTopic } from '../lib/offlineBanks';

export { findBankByTopic };

export { validateTopicLock };

export class QuizGenerationError extends Error {
  code: string;
  constructor(message: string, code = 'GENERATION_FAILED') {
    super(message);
    this.name = 'QuizGenerationError';
    this.code = code;
  }
}

export interface GenerationMeta { provider: string; model: string; latencyMs: number }
export let lastGenerationMeta: GenerationMeta = { provider: 'unknown', model: '', latencyMs: 0 };

const getDeviceId = (): string => {
  try {
    let id = localStorage.getItem('scholarearn_device_id');
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem('scholarearn_device_id', id);
    }
    return id;
  } catch {
    return 'unknown-device';
  }
};

let currentAudioSource: AudioBufferSourceNode | null = null;
let audioContext: AudioContext | null = null;

export const stopAudio = () => {
  if (currentAudioSource) {
    try {
      currentAudioSource.stop();
    } catch {
      // Ignore stop error if already stopped
    }
    currentAudioSource = null;
  }
};

const shuffleQuestionOptions = (q: QuizQuestion): QuizQuestion => {
  const isAssertionReason =
    /assertion/i.test(String(q.type || '')) ||
    (/assertion\s*\(?a\)?/i.test(q.text) &&
      /reason\s*\(?r\)?/i.test(q.text) &&
      q.options.some(o => /both\s+(assertion|a)\s+and\s+(reason|r)/i.test(o)));

  if (isAssertionReason) return q;

  const mapped = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex
  }));

  for (let i = mapped.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = mapped[i];
    mapped[i] = mapped[j];
    mapped[j] = tmp;
  }

  return {
    ...q,
    options: mapped.map(m => m.text),
    correctIndex: Math.max(0, mapped.findIndex(m => m.isCorrect))
  };
};

export const generateOfflineQuizQuestions = (
  profile: UserProfile,
  topic: string,
  sourceMaterial?: string
): QuizQuestion[] => {
  const isAssertionMode = /assertion/i.test(profile.boardPattern || '');

  const enrichQuestion = (q: QuizQuestion): QuizQuestion => ({
    ...q,
    question: q.question || q.text,
    topicTag: q.topicTag || topic,
    chapterTag: q.chapterTag || `${profile.subject || 'Syllabus'} · ${topic}`,
    stepByStepSolution:
      q.stepByStepSolution ||
      `Step 1: Identify the key concept in ${topic}.\nStep 2: ${q.explanation}`,
    commonMistakeNote:
      q.commonMistakeNote ||
      'Other options swap signs, skip unit conversions, or confuse related textbook rules—verify against the core definition.'
  });

  // Topic-lock (all subjects): offline set ONLY from a bank matching this
  // class + subject + topic. No matched bank -> [] so the caller blocks
  // honestly instead of substituting unrelated questions. (Previously
  // Light/plot/Tamil generic banks could leak into other subjects, and
  // most subjects had no bank at all.)
  const bank = getOfflineBank({
    classLevel: profile.gradeLevel || '', subject: profile.subject || '', topic,
  });
  if (bank) {
    const questions = bank.questions.map((q, i) => enrichQuestion(shuffleQuestionOptions({
      ...q, id: i + 1, type: QuestionType.MCQ,
      chapterTag: `${bank.classLevel ? `Class ${bank.classLevel} ` : ''}${bank.subject} · ${bank.title}`,
    } as QuizQuestion)));
    if (isAssertionMode) {
      return questions.map((q, idx) => enrichQuestion({
        id: idx + 1,
        type: QuestionType.MCQ,
        text: `Assertion (A): ${q.explanation.split('.')[0]}.\nReason (R): ${q.text}`,
        options: [
          'Both Assertion (A) and Reason (R) are true and Reason (R) is the correct explanation of Assertion (A).',
          'Both Assertion (A) and Reason (R) are true but Reason (R) is NOT the correct explanation of Assertion (A).',
          'Assertion (A) is true but Reason (R) is false.',
          'Assertion (A) is false but Reason (R) is true.'
        ],
        correctIndex: 0,
        explanation: q.explanation,
        inquiryPrompt: q.inquiryPrompt
      } as QuizQuestion));
    }
    return questions;
  }

  // Extract meaningful excerpts from user-uploaded sourceMaterial if
  // provided: questions are built from the teacher's own material for
  // this exact topic, so they cannot drift to another subject.
  if (sourceMaterial && sourceMaterial.trim().length > 40) {
    const sentences = sourceMaterial
      .split(/[.!?\n]/)
      .map(s => s.trim())
      .filter(s => s.length > 30 && s.length < 220);

    if (sentences.length >= 3) {
      const extracted: QuizQuestion[] = sentences.slice(0, 5).map((sentence, idx) => enrichQuestion({
        id: idx + 1,
        type: idx === 2 ? QuestionType.CASE_STUDY : QuestionType.MCQ,
        contextMaterial: `Textbook Excerpt (${topic}): "${sentence}."`,
        text: isAssertionMode
          ? `Assertion (A): ${sentence}.\nReason (R): This statement directly describes a core principle of ${topic}.`
          : `Based on the textbook excerpt above for "${topic}", which interpretation is accurate?`,
        options: isAssertionMode
          ? [
              'Both Assertion (A) and Reason (R) are true and Reason (R) is the correct explanation of Assertion (A).',
              'Both Assertion (A) and Reason (R) are true but Reason (R) is NOT the correct explanation of Assertion (A).',
              'Assertion (A) is true but Reason (R) is false.',
              'Assertion (A) is false but Reason (R) is true.'
            ]
          : [
              `It accurately states a core principle or mechanism from "${topic}"`,
              `It contradicts the standard laws established in "${topic}"`,
              `It applies only outside the scope of Grade ${profile.gradeLevel || '10'} "${topic}"`,
              `It indicates that no measurable variables exist in "${topic}"`
            ],
        correctIndex: 0,
        explanation: `Derived directly from your uploaded material on "${topic}": "${sentence}."`,
        inquiryPrompt: `How does this excerpt connect to numerical or board problems in "${topic}"?`
      } as QuizQuestion));
      return isAssertionMode ? extracted : extracted.map(q => enrichQuestion(shuffleQuestionOptions(q)));
    }
  }

  return [];
};

export const PILOT_SAMPLE_QUESTION: QuizQuestion = {
  id: 1,
  type: QuestionType.MCQ,
  topicTag: 'Exposition & Inciting Incident',
  chapterTag: 'Creative Writing · Plot Structure',
  text: 'In classical narrative structure, which event directly disrupts the protagonist’s ordinary world and launches the central conflict?',
  options: [
    'The inciting incident',
    'The denouement',
    'The falling action',
    'The epilogue'
  ],
  correctIndex: 0,
  explanation: 'The inciting incident disturbs the status quo established in the exposition and launches the protagonist into the main conflict.',
  stepByStepSolution: 'Recall Freytag’s Pyramid: Exposition sets up the ordinary world, and the inciting incident breaks that balance to trigger the rising action.',
  commonMistakeNote: 'Falling action, denouement, and epilogue all occur after the climax to close the story, not at the beginning to start the conflict.'
};

// AI generation regularly needs >25s for a full 5-question set; the old
// 25s cap timed out mid-generation and dropped teachers into the offline
// fallback. Streaming still shows questions as they arrive.
const GENERATION_TIMEOUT_MS = 60000;

export const generateQuizQuestions = async (
  profile: UserProfile,
  isMockMode = false,
  groupName?: string,
  topicOverride?: string,
  difficulty?: DifficultyLevel,
  _retryCount = 0,
  seedOverride?: string,
  sourceMaterial?: string,
  onQuestionGenerated?: (question: QuizQuestion, index: number) => void,
  previousQuestions: string[] = [],
  sourceTitles: string[] = [],
  externalSignal?: AbortSignal,
  questionTimer?: number
): Promise<QuizQuestion[]> => {
  const controller = new AbortController();
  let timedOut = false;
  let cancelledByUser = false;

  const onExternalAbort = () => {
    cancelledByUser = true;
    controller.abort(new Error('Diagnostic cancelled by user'));
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      throw new QuizGenerationError('Diagnostic cancelled by user.', 'CANCELLED');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('Generation timed out after 60 seconds'));
      reject(
        new QuizGenerationError(
          'Live AI took too long to generate questions for this topic. Please tap Retry — no unrelated questions will be substituted.',
          'TIMEOUT'
        )
      );
    }, GENERATION_TIMEOUT_MS);
  });

  const delivered: QuizQuestion[] = [];
  const seenTexts = new Set<string>();
  let streamError: QuizGenerationError | null = null;

  const runStream = async (): Promise<QuizQuestion[]> => {
    const response = await fetch('/api/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': getDeviceId() },
      signal: controller.signal,
      body: JSON.stringify({
        profile,
        isMockMode,
        groupName,
        topicOverride,
        difficulty,
        seedOverride,
        sourceMaterial,
        sourceTitles,
        previousQuestions,
        questionTimer
      })
    });

    if (!response.ok || !response.body) {
      if (!response.ok && (response.status === 429 || response.status === 413 || response.status === 403)) {
        const data: any = await response.json().catch(() => null);
        throw new QuizGenerationError(
          data?.error || 'Too many rounds too fast. Please wait a little and try again, or use the Offline Practice Set.',
          data?.code || (response.status === 429 ? 'RATE_LIMITED' : 'GENERATION_FAILED')
        );
      }
      const msg = !response.ok
        ? response.status === 404
          ? 'The Live AI server endpoint (/api/generate-questions) was not found (HTTP 404). Make sure the app is running with its full-stack Node server, or use the Offline Practice Set below.'
          : `Unable to load live questions (HTTP ${response.status}). Please tap Retry, or use the Offline Practice Set.`
        : 'The server returned an empty question stream. Please tap Retry, or use the Offline Practice Set.';
      throw new QuizGenerationError(
        msg,
        !response.ok ? (response.status === 404 ? 'BACKEND_NOT_FOUND' : 'SERVER_HTTP_ERROR') : 'EMPTY_STREAM'
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const processSseLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) return;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) return;

      try {
        const evt = JSON.parse(jsonStr);
        if (evt.type === 'question' && evt.question) {
          const rawQ = evt.question;
          const q: QuizQuestion = {
            ...rawQ,
            text: rawQ.text || rawQ.question || '',
            question: rawQ.question || rawQ.text || '',
            chapterTag: rawQ.chapterTag || rawQ.topicTag || topicOverride || profile.topic,
            stepByStepSolution: rawQ.stepByStepSolution || rawQ.explanation || '',
            commonMistakeNote: rawQ.commonMistakeNote || ''
          };
          const norm = q.text.trim().toLowerCase();
          if (norm && !seenTexts.has(norm)) {
            seenTexts.add(norm);
            delivered.push(q);
            if (onQuestionGenerated) {
              onQuestionGenerated(q, delivered.length - 1);
            }
          }
        } else if (evt.type === 'done') {
          lastGenerationMeta = {
            provider: String(evt.provider || 'unknown'),
            model: String(evt.model || ''),
            latencyMs: Number(evt.latencyMs) || 0
          };
        } else if (evt.type === 'error') {
          streamError = new QuizGenerationError(
            evt.message || 'AI failed to generate questions.',
            evt.code || 'GENERATION_FAILED'
          );
        }
      } catch {
        // Ignore malformed SSE chunk line
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const rawLine of lines) {
          processSseLine(rawLine);
        }
        if (streamError && delivered.length === 0) {
          throw streamError;
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const rawLine of buffer.split('\n')) {
          processSseLine(rawLine);
        }
      }
    } finally {
      try {
        await reader.cancel();
      } catch {
        // Ignore stream cancel error
      }
    }

    if (delivered.length === 0) {
      if (streamError) throw streamError;
      throw new QuizGenerationError('No questions were returned by the AI service.', 'EMPTY_RESPONSE');
    }

    // Topic-lock: drop AI questions that do not match the requested
    // subject/topic. If too few remain, fail honestly so the caller can
    // retry or use a matched offline bank — never publish off-topic.
    const lockTopic = topicOverride || profile.topic || '';
    if (lockTopic && !sourceMaterial) {
      const lock = validateTopicLock(delivered, {
        subject: profile.subject || '', topic: lockTopic, gradeLevel: profile.gradeLevel || '',
      });
      if (lock.relevantCount < Math.min(3, delivered.length)) {
        throw new QuizGenerationError(
          `AI questions did not match ${lock.label}. Please generate again — off-topic questions were blocked.`,
          'TOPIC_MISMATCH'
        );
      }
      return lock.relevant;
    }

    return delivered;
  };

  try {
    return await Promise.race([runStream(), timeoutPromise]);
  } catch (err: any) {
    if (cancelledByUser) {
      throw new QuizGenerationError('Diagnostic cancelled by user.', 'CANCELLED');
    }
    if (timedOut) {
      if (delivered.length > 0) {
        return delivered;
      }
      throw new QuizGenerationError(
        'Live AI took too long to generate questions for this topic. Please tap Retry — no unrelated questions will be substituted.',
        'TIMEOUT'
      );
    }
    if (err instanceof QuizGenerationError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new QuizGenerationError(
        'Live AI took too long to generate questions for this topic. Please tap Retry — no unrelated questions will be substituted.',
        'TIMEOUT'
      );
    }
    throw new QuizGenerationError(
      err?.message || 'Unable to connect to the AI question generator. Please tap Retry.',
      'NETWORK_ERROR'
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
};

export const generateSpeech = async (text: string): Promise<ArrayBuffer> => {
  if (!text.trim()) return new ArrayBuffer(0);
  try {
    const resp = await fetch('/api/generate-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!resp.ok) return new ArrayBuffer(0);
    const data = await resp.json();
    const base64 = data?.audioBase64;
    if (!base64) return new ArrayBuffer(0);

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  } catch {
    return new ArrayBuffer(0);
  }
};

let currentUtterance: SpeechSynthesisUtterance | null = null;

export const speakTextLocal = (text: string, onStart?: () => void, onEnd?: () => void): Promise<void> => {
  return new Promise(resolve => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }

    window.speechSynthesis.cancel();

    const cleanedText = text.replace(/[*_`#]/g, '').trim();
    if (!cleanedText) {
      resolve();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    currentUtterance = utterance;

    const setVoiceAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();

      let chosenVoice = voices.find(
        v =>
          (v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en_in')) &&
          (v.name.toLowerCase().includes('male') ||
            v.name.toLowerCase().includes('ravi') ||
            v.name.toLowerCase().includes('dilip') ||
            v.name.toLowerCase().includes('guy') ||
            v.name.toLowerCase().includes('prakash'))
      );

      if (!chosenVoice) {
        chosenVoice = voices.find(v => v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en_in'));
      }
      if (!chosenVoice) {
        chosenVoice = voices.find(v => v.lang.toLowerCase().includes('hi-in') || v.lang.toLowerCase().includes('hi_in'));
      }
      if (!chosenVoice) {
        chosenVoice = voices.find(
          v =>
            v.lang.toLowerCase().startsWith('en') &&
            (v.name.toLowerCase().includes('male') ||
              v.name.toLowerCase().includes('guy') ||
              v.name.toLowerCase().includes('david') ||
              v.name.toLowerCase().includes('george'))
        );
      }
      if (!chosenVoice) {
        chosenVoice = voices.find(v => v.lang.toLowerCase().startsWith('en'));
      }

      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      utterance.pitch = 0.82;
      utterance.rate = 0.88;

      utterance.onstart = () => {
        if (onStart) onStart();
      };

      utterance.onend = () => {
        if (currentUtterance === utterance) {
          currentUtterance = null;
        }
        if (onEnd) onEnd();
        resolve();
      };

      utterance.onerror = err => {
        console.error('SpeechSynthesis error:', err);
        if (currentUtterance === utterance) {
          currentUtterance = null;
        }
        if (onEnd) onEnd();
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    };

    const initialVoices = window.speechSynthesis.getVoices();
    if (initialVoices.length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        setVoiceAndSpeak();
      };
      setTimeout(() => {
        setVoiceAndSpeak();
      }, 500);
    } else {
      setVoiceAndSpeak();
    }
  });
};

export const playAudio = async (buffer: ArrayBuffer) => {
  if (buffer.byteLength === 0) return;
  try {
    stopAudio();
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContext.state === 'suspended') await audioContext.resume();

    const data = new Int16Array(buffer);
    const audioBuffer = audioContext.createBuffer(1, data.length, 24000);
    const channel = audioBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) channel[i] = data[i] / 32768.0;

    currentAudioSource = audioContext.createBufferSource();
    currentAudioSource.buffer = audioBuffer;
    currentAudioSource.playbackRate.value = 1.35;
    currentAudioSource.connect(audioContext.destination);
    currentAudioSource.onended = () => {
      currentAudioSource = null;
    };
    currentAudioSource.start();
  } catch (e) {
    console.error('Audio Playback Error', e);
  }
};