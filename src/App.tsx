import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Radio, Sparkles } from 'lucide-react';
import { BookShelfSidebar } from './components/BookShelfSidebar';
import { FloatingRobotCompanion } from './components/FloatingRobotCompanion';
import { LiveStudyBoard } from './components/LiveStudyBoard';
import { RobotAvatar } from './components/RobotAvatar';
import { VoiceMatchModal } from './components/VoiceMatchModal';
import {
  ACADEMIC_TERMS,
  getSubjectById,
  LANGUAGE_OPTIONS,
  resolveSmartRoutine,
  SMART_DAILY_ROUTINE,
  WBBSE_CLASS_5_SUBJECTS,
} from './data/wbbseCurriculum';
import { useGeminiLiveTutor, type LiveSessionConfig } from './hooks/useGeminiLiveTutor';
import { useTutorVoice } from './hooks/useTutorVoice';
import type {
  AcademicTerm,
  AvatarMood,
  ChapterData,
  ChatMessage,
  QuizQuestion,
  ResolvedRoutineItem,
  StudentMemory,
  StudentMood,
  SubjectId,
  UploadedBookPage,
  VisualReference,
  VoiceName,
} from './types/tutor';
import {
  loadChatHistory,
  loadMemory,
  loadPrefs,
  saveBookPage,
  saveChatHistory,
  saveMemory,
  savePrefs,
} from './utils/storage';

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

function buildInitialWelcome(studentName: string, resumeText?: string): ChatMessage {
  const name = studentName ? ` ${studentName}` : '';
  return {
    id: 'welcome-live-v3',
    role: 'tutor',
    language: 'bilingual',
    timestamp: Date.now(),
    text: `নমস্কার${name}! আমি আলো — তোমার ক্লাস ৫ (WBBSE) ও ফিউচার স্কিলস লাইভ টিউটর!\n\n${
      resumeText ||
      'বাঁদিকের স্মার্ট রুটিন থেকে আমরা ধাপে ধাপে স্কুলের সব বই আর টাকা-পয়সার বুদ্ধি, মন ও সাইকোলজি, স্মার্ট স্পোকেন ইংলিশ এবং ভবিষ্যতের বিজ্ঞান ও এআই শিখব!'
    }`,
  };
}

interface InitialSessionState {
  normalizedMemory: StudentMemory;
  initialSubjectId: SubjectId;
  initialChapterId: string;
  initialTerm: AcademicTerm;
  resumingFromPrevious: boolean;
}

function computeInitialSessionState(): InitialSessionState {
  const loaded = loadMemory();
  let normalizedMemory = loaded;

  // If the previous routine cycle was 100% completed, automatically start the NEXT routine cycle with fresh next chapters!
  if (loaded.completedRoutineStepIds.length >= SMART_DAILY_ROUTINE.length) {
    normalizedMemory = {
      ...loaded,
      routineCycle: (loaded.routineCycle || 1) + 1,
      completedRoutineStepIds: [],
      lastRoutineStepId: undefined,
    };
  }

  const resolved = resolveSmartRoutine(
    normalizedMemory.completedChapterIds,
    normalizedMemory.completedRoutineStepIds
  );

  // If the child stopped mid-routine earlier, resume right from their last incomplete routine step (or first incomplete step!)
  const lastStep = normalizedMemory.lastRoutineStepId
    ? resolved.find((r) => r.id === normalizedMemory.lastRoutineStepId && !r.isDoneInCycle)
    : undefined;
  const nextIncomplete = lastStep ?? resolved.find((r) => !r.isDoneInCycle) ?? resolved[0];

  const resumingFromPrevious =
    normalizedMemory.completedRoutineStepIds.length > 0 ||
    normalizedMemory.completedChapterIds.length > 0 ||
    Boolean(normalizedMemory.lastChapterId);

  return {
    normalizedMemory,
    initialSubjectId: nextIncomplete.subjectId,
    initialChapterId: nextIncomplete.targetChapter.id,
    initialTerm: nextIncomplete.targetChapter.term,
    resumingFromPrevious,
  };
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const initialSession = useMemo(() => computeInitialSessionState(), []);

  // Auto-resumes from where the student left off (or advances cleanly to next routine cycle!)
  const [activeTerm, setActiveTerm] = useState<AcademicTerm>(initialSession.initialTerm);
  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId>(
    initialSession.initialSubjectId
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    initialSession.initialChapterId
  );

  // Persistent Student Memory + Routine Cycle Progress
  const [memory, setMemory] = useState<StudentMemory>(initialSession.normalizedMemory);
  const [wakeNameInput, setWakeNameInput] = useState<string>(
    initialSession.normalizedMemory.studentName
  );

  // Language & Custom Matched Voice preferences
  const [languageId, setLanguageId] = useState<string>(initialPrefs.languageId);
  const [customLanguage] = useState<string>(initialPrefs.customLanguage);
  const [voiceName, setVoiceName] = useState<VoiceName>(initialPrefs.voiceName);
  const [voiceDisplayName, setVoiceDisplayName] = useState<string | undefined>(
    initialPrefs.voiceDisplayName
  );
  const [voiceStyleInstruction, setVoiceStyleInstruction] = useState<string | undefined>(
    initialPrefs.voiceStyleInstruction
  );
  const [voiceAnalysis, setVoiceAnalysis] = useState<string | undefined>(
    initialPrefs.voiceAnalysis
  );

  // Modals / Overlays — don't keep flashing full-screen wake modal on installed standalone app relaunches
  const [showWakeOverlay, setShowWakeOverlay] = useState(() => {
    try {
      const dismissed = sessionStorage.getItem('aalo_wake_dismissed') === '1';
      return !dismissed;
    } catch {
      return true;
    }
  });
  const [showVoiceStudio, setShowVoiceStudio] = useState(false);
  const lastToggleAtRef = useRef<number>(0);

  // Dynamically resolved Smart Routine (each slot points to next uncompleted chapter!)
  const resolvedRoutine = useMemo(
    () => resolveSmartRoutine(memory.completedChapterIds, memory.completedRoutineStepIds),
    [memory.completedChapterIds, memory.completedRoutineStepIds]
  );

  // Derived active book & chapter
  const selectedSubject = useMemo(() => getSubjectById(selectedSubjectId), [selectedSubjectId]);
  const selectedChapter = useMemo(
    () =>
      selectedSubject.chapters.find((c) => c.id === selectedChapterId) ??
      selectedSubject.chapters[0],
    [selectedSubject, selectedChapterId]
  );

  const activeRoutineIndex = useMemo(() => {
    const idx = resolvedRoutine.findIndex((r) => r.subjectId === selectedSubjectId);
    return idx >= 0 ? idx : 0;
  }, [resolvedRoutine, selectedSubjectId]);

  const activeRoutineStep = resolvedRoutine[activeRoutineIndex] ?? resolvedRoutine[0];

  const routineStepLabel = useMemo(() => {
    const doneSteps = resolvedRoutine.filter((r) => r.isDoneInCycle).length;
    return `Routine Day ${memory.routineCycle} · Step ${activeRoutineIndex + 1}/${resolvedRoutine.length} (${doneSteps} done)`;
  }, [memory.routineCycle, activeRoutineIndex, resolvedRoutine]);

  // Live Captions, Chat History, Visuals, Inline Quiz & Uploaded Book Page
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadChatHistory();
    if (saved) return saved;
    const resumeSummary = initialSession.resumingFromPrevious
      ? `আগের দিন যেখানে শেষ হয়েছিল, সেখান থেকেই আবার শুরু করছি — রুটিন ডে ${initialSession.normalizedMemory.routineCycle}!`
      : undefined;
    return [buildInitialWelcome(initialSession.normalizedMemory.studentName, resumeSummary)];
  });
  const [liveUserCaption, setLiveUserCaption] = useState('');
  const [liveTutorCaption, setLiveTutorCaption] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [careBanner, setCareBanner] = useState<string | null>(null);
  const [featuredVisual, setFeaturedVisual] = useState<VisualReference | null>(null);
  const [attachedBookPage, setAttachedBookPage] = useState<UploadedBookPage | null>(null);

  // Inline Quiz state
  const [quizOpen, setQuizOpen] = useState(false);
  const [customQuizQuestions, setCustomQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  const activeLanguage = useMemo(() => {
    const found = LANGUAGE_OPTIONS.find((l) => l.id === languageId) ?? LANGUAGE_OPTIONS[0];
    if (found.id === 'custom') {
      const name = customLanguage.trim() || 'English';
      return {
        ...found,
        label: name,
        greeting: 'Hello!',
        instruction: `Speak warmly in simple, friendly ${name} suited for a Class 5 WBBSE student.`,
      };
    }
    return found;
  }, [languageId, customLanguage]);

  const activeTermObj = useMemo(
    () => ACADEMIC_TERMS.find((t) => t.id === activeTerm) ?? ACADEMIC_TERMS[0],
    [activeTerm]
  );

  const triggerCelebration = useCallback(() => {
    setIsCelebrating(true);
    window.setTimeout(() => setIsCelebrating(false), 2600);
  }, []);

  // Refs for stable access inside live tool callbacks
  const latestStateRef = useRef({
    selectedSubject,
    selectedChapter,
    activeRoutineStep,
    resolvedRoutine,
    memory,
  });
  useEffect(() => {
    latestStateRef.current = {
      selectedSubject,
      selectedChapter,
      activeRoutineStep,
      resolvedRoutine,
      memory,
    };
  }, [selectedSubject, selectedChapter, activeRoutineStep, resolvedRoutine, memory]);

  // Fallback TTS hook (for quiz feedback or clicking "Listen again" when Live Tutor is paused)
  const {
    isSpeaking: isFallbackSpeaking,
    audioLevel: fallbackAudioLevel,
    speak: speakFallback,
    stopSpeaking: stopFallbackSpeaking,
  } = useTutorVoice({
    voiceName,
    languageLabel: activeLanguage.label,
    bcp47: activeLanguage.bcp47,
  });

  // Forward ref to trigger routine auto-advance cleanly from Live Tool Call
  const advanceRoutineRef = useRef<(summary?: string) => void>(() => {});

  // Real-Time Gemini Live Bidirectional Voice Tutor (`gemini-4-live`)
  const liveTutor = useGeminiLiveTutor({
    onUserTranscript: (text, isFinal) => {
      if (isFinal) {
        setLiveUserCaption('');
        if (text.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: `u_${Date.now()}`,
              role: 'user',
              text: text.trim(),
              language: activeLanguage.label,
              timestamp: Date.now(),
              isLive: true,
            },
          ]);
        }
      } else {
        setLiveUserCaption(text);
      }
    },
    onTutorTranscript: (text, isFinal) => {
      if (isFinal) {
        setLiveTutorCaption('');
        if (text.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: `t_${Date.now()}`,
              role: 'tutor',
              text: text.trim(),
              spokenSummary: text.trim(),
              language: activeLanguage.label,
              timestamp: Date.now(),
              isLive: true,
            },
          ]);
        }
      } else {
        setLiveTutorCaption(text);
      }
    },
    onVisualsReceived: (visuals) => {
      if (visuals[0]) setFeaturedVisual(visuals[0]);
      setMessages((prev) => [
        ...prev,
        {
          id: `v_${Date.now()}`,
          role: 'tutor',
          text: `Look at this real picture to help you see "${visuals[0]?.title || 'this topic'}" clearly!`,
          language: activeLanguage.label,
          timestamp: Date.now(),
          visuals,
          isLive: true,
        },
      ]);
    },
    onMemoryUpdate: (name, note) => {
      setMemory((prev) => {
        const nextName = name || prev.studentName;
        const nextNotes =
          note && !prev.memoryNotes.includes(note)
            ? [...prev.memoryNotes, note].slice(-20)
            : prev.memoryNotes;
        return {
          ...prev,
          studentName: nextName,
          memoryNotes: nextNotes,
          lastTopicNote: note || prev.lastTopicNote,
          lastActiveDate: new Date().toISOString().slice(0, 10),
        };
      });
      if (name) {
        setWakeNameInput(name);
        triggerCelebration();
      }
    },
    onChapterDone: (summary) => {
      advanceRoutineRef.current(summary);
    },
  });

  // Build rich Live Session configuration with exact syllabus key points & routine resume info
  const buildLiveConfig = useCallback(
    (overrides?: {
      subject?: typeof selectedSubject;
      chapter?: ChapterData;
      mood?: StudentMood;
      name?: string;
      voiceId?: string;
      voiceStyle?: string;
      routineCycle?: number;
      routineProgressLabel?: string;
      nextRoutineStepLabel?: string;
      resumingFromPrevious?: boolean;
    }): LiveSessionConfig => {
      const subj = overrides?.subject ?? selectedSubject;
      const ch = overrides?.chapter ?? selectedChapter;
      const completedLabels = WBBSE_CLASS_5_SUBJECTS.flatMap((s) =>
        s.chapters
          .filter((c) => memory.completedChapterIds.includes(c.id))
          .map((c) => `${s.name} Ch.${c.number}`)
      );

      const nextIncompleteStep = resolvedRoutine.find(
        (r) => !r.isDoneInCycle && r.subjectId !== subj.id
      );
      const nextLabel =
        overrides?.nextRoutineStepLabel ??
        (nextIncompleteStep
          ? `${nextIncompleteStep.bengaliTitle} (${nextIncompleteStep.targetChapter.bengaliTitle})`
          : `Routine Day ${memory.routineCycle + 1} (Next chapters!)`);

      return {
        studentName: overrides?.name ?? memory.studentName,
        studentMood: overrides?.mood ?? memory.studentMood ?? 'happy',
        languageLabel: activeLanguage.label,
        languageInstruction: activeLanguage.instruction,
        voiceName: overrides?.voiceId ?? voiceName,
        voiceStyleInstruction: overrides?.voiceStyle ?? voiceStyleInstruction,
        subjectName: `${subj.bengaliName} (${subj.name})`,
        chapterTitle: `${subj.isFutureSkill ? 'Level' : 'Chapter'} ${ch.number}: ${ch.bengaliTitle} (${ch.title})`,
        chapterOverview: ch.overview,
        chapterKeyPoints: ch.keyPoints,
        termLabel: `${activeTermObj.label} (${activeTermObj.months})`,
        routineCycle: overrides?.routineCycle ?? memory.routineCycle,
        routineProgressLabel: overrides?.routineProgressLabel ?? routineStepLabel,
        nextRoutineStepLabel: nextLabel,
        resumingFromPrevious:
          overrides?.resumingFromPrevious ?? initialSession.resumingFromPrevious,
        completedChapters: completedLabels,
        memoryNotes: memory.memoryNotes,
        timeOfDay: getTimeOfDay(),
      };
    },
    [
      selectedSubject,
      selectedChapter,
      memory.studentName,
      memory.studentMood,
      memory.completedChapterIds,
      memory.memoryNotes,
      memory.routineCycle,
      resolvedRoutine,
      routineStepLabel,
      initialSession.resumingFromPrevious,
      activeLanguage.label,
      activeLanguage.instruction,
      voiceName,
      voiceStyleInstruction,
      activeTermObj.label,
      activeTermObj.months,
    ]
  );

  // Smoothly update context then send a prompt 150ms later so Gemini Live never stutters
  const sendContextAndPromptSmoothly = useCallback(
    (config: LiveSessionConfig, promptText?: string) => {
      if (!liveTutor.isLive) return;
      liveTutor.updateLiveContext(config);
      if (promptText) {
        window.setTimeout(() => {
          liveTutor.sendLiveText(promptText);
        }, 150);
      }
    },
    [liveTutor]
  );

  // Complete current step/chapter and automatically move to the next incomplete routine step (or next cycle!)
  const completeStepAndAdvance = useCallback(
    (explicitItem?: ResolvedRoutineItem, toolSummary?: string) => {
      const {
        selectedChapter: curCh,
        selectedSubject: curSubj,
        memory: curMem,
      } = latestStateRef.current;

      const targetSubjId = explicitItem ? explicitItem.subjectId : curSubj.id;
      const targetChapter = explicitItem ? explicitItem.targetChapter : curCh;
      const matchingSlot =
        explicitItem ?? SMART_DAILY_ROUTINE.find((r) => r.subjectId === targetSubjId);

      const nextCompletedChapters = curMem.completedChapterIds.includes(targetChapter.id)
        ? curMem.completedChapterIds
        : [...curMem.completedChapterIds, targetChapter.id];

      let nextCompletedSteps = curMem.completedRoutineStepIds;
      if (matchingSlot && !nextCompletedSteps.includes(matchingSlot.id)) {
        nextCompletedSteps = [...nextCompletedSteps, matchingSlot.id];
      }

      let nextCycle = curMem.routineCycle || 1;
      let cycleJustCompleted = false;

      // If EVERY step in today's routine is now complete, celebrate and advance to next cycle!
      if (nextCompletedSteps.length >= SMART_DAILY_ROUTINE.length) {
        cycleJustCompleted = true;
        nextCycle += 1;
        nextCompletedSteps = [];
      }

      const nextResolved = resolveSmartRoutine(nextCompletedChapters, nextCompletedSteps);
      const nextStepToOpen = nextResolved.find((r) => !r.isDoneInCycle) ?? nextResolved[0];
      const nextSubj = getSubjectById(nextStepToOpen.subjectId);
      const nextCh = nextStepToOpen.targetChapter;

      const updatedNotes = toolSummary
        ? [...curMem.memoryNotes, `Done: ${targetChapter.bengaliTitle} — ${toolSummary}`].slice(-20)
        : curMem.memoryNotes;

      setMemory({
        ...curMem,
        completedChapterIds: nextCompletedChapters,
        completedRoutineStepIds: nextCompletedSteps,
        routineCycle: nextCycle,
        lastRoutineStepId: nextStepToOpen.id,
        lastSubjectId: nextSubj.id,
        lastChapterId: nextCh.id,
        lastTopicNote: `Resuming Routine Day ${nextCycle}: ${nextCh.bengaliTitle}`,
        memoryNotes: updatedNotes,
        lastActiveDate: new Date().toISOString().slice(0, 10),
      });

      setSelectedSubjectId(nextSubj.id);
      setSelectedChapterId(nextCh.id);
      setActiveTerm(nextCh.term);
      setCustomQuizQuestions(null);
      setQuizOpen(false);
      triggerCelebration();

      const nextProgressLabel = `Routine Day ${nextCycle} · Step ${
        nextResolved.findIndex((r) => r.id === nextStepToOpen.id) + 1
      }/${nextResolved.length}`;

      const studentLabel = curMem.studentName ? curMem.studentName : 'বন্ধু';
      const systemBannerText = cycleJustCompleted
        ? `দারুণ ${studentLabel}! Routine Day ${nextCycle - 1} পুরোপুরি শেষ হয়েছে! এখন Routine Day ${nextCycle} শুরু হলো নতুন অধ্যায় দিয়ে: ${nextSubj.bengaliName} — ${nextCh.bengaliTitle}!`
        : `দারুণ ${studentLabel}! "${targetChapter.bengaliTitle}" শেষ! এবার রুটিনের পরের ধাপ: ${nextSubj.bengaliName} — ${nextCh.bengaliTitle}।`;

      setMessages((prev) => [
        ...prev,
        {
          id: `prog_${Date.now()}`,
          role: 'tutor',
          text: systemBannerText,
          language: activeLanguage.label,
          timestamp: Date.now(),
        },
      ]);

      if (liveTutor.isLive) {
        const nextCfg = buildLiveConfig({
          subject: nextSubj,
          chapter: nextCh,
          routineCycle: nextCycle,
          routineProgressLabel: nextProgressLabel,
          resumingFromPrevious: false,
        });
        const liveCue = cycleJustCompleted
          ? `Celebrate ${studentLabel} by name for completing ALL steps of Routine Day ${nextCycle - 1}! Now warmly start Routine Day ${nextCycle} with the next chapter: ${nextSubj.bengaliName} — ${nextCh.bengaliTitle} (${nextCh.title}). Teach its first key idea clearly!`
          : `Praise ${studentLabel} warmly by name for finishing ${targetChapter.bengaliTitle}, and now smoothly introduce and teach the next routine step: ${nextSubj.bengaliName} — ${nextCh.bengaliTitle} (${nextCh.title})!`;
        sendContextAndPromptSmoothly(nextCfg, liveCue);
      }
    },
    [
      activeLanguage.label,
      buildLiveConfig,
      liveTutor.isLive,
      sendContextAndPromptSmoothly,
      triggerCelebration,
    ]
  );

  useEffect(() => {
    advanceRoutineRef.current = (summary?: string) => {
      completeStepAndAdvance(undefined, summary);
    };
  }, [completeStepAndAdvance]);

  // Persist prefs, memory, and chat history
  useEffect(() => {
    savePrefs({
      languageId,
      customLanguage,
      voiceName,
      voiceDisplayName,
      voiceStyleInstruction,
      voiceAnalysis,
    });
  }, [languageId, customLanguage, voiceName, voiceDisplayName, voiceStyleInstruction, voiceAnalysis]);

  useEffect(() => {
    saveMemory(memory);
  }, [memory]);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  // Automatically fetch a real Wikipedia picture whenever the active chapter changes
  useEffect(() => {
    if (!selectedChapter.visualQuery) return;
    fetch(`/api/tutor/visuals?q=${encodeURIComponent(selectedChapter.visualQuery)}`)
      .then((r) => (r.ok ? r.json() : { visuals: [] }))
      .then((data: { visuals?: VisualReference[] }) => {
        if (data.visuals?.[0]) setFeaturedVisual(data.visuals[0]);
      })
      .catch(() => {});
  }, [selectedChapter.id, selectedChapter.visualQuery]);

  // Automated 20-minute study care wellness nudge (uses student's real name, never "সোনা")
  useEffect(() => {
    const TWENTY_MIN = 20 * 60 * 1000;
    const id = window.setInterval(() => {
      const name = memory.studentName ? ` ${memory.studentName}` : '';
      const msg =
        languageId === 'english'
          ? `Care break${name}! Sip some water, blink and rest your eyes for 20 seconds, and stretch!`
          : `ছোট্ট কেয়ার ব্রেক${name}! একটু জল খাও, চোখ দুটো ২০ সেকেন্ড বিশ্রাম দাও আর হাত টানটান করো!`;
      setCareBanner(msg);
    }, TWENTY_MIN);
    return () => window.clearInterval(id);
  }, [memory.studentName, languageId]);

  const dismissWakeOverlay = useCallback(() => {
    try {
      sessionStorage.setItem('aalo_wake_dismissed', '1');
    } catch {
      // ignore
    }
    setShowWakeOverlay(false);
  }, []);

  // Wake Up Aalo Live Tutor (debounced so rapid taps never toggle ON then OFF!)
  const handleWakeUpLiveTutor = async () => {
    const now = Date.now();
    if (now - lastToggleAtRef.current < 800) return;
    lastToggleAtRef.current = now;

    const cleanName = wakeNameInput.trim();
    if (cleanName && cleanName !== memory.studentName) {
      setMemory((prev) => ({
        ...prev,
        studentName: cleanName,
        lastActiveDate: new Date().toISOString().slice(0, 10),
      }));
    }
    dismissWakeOverlay();
    stopFallbackSpeaking();
    await liveTutor.connect(buildLiveConfig({ name: cleanName || memory.studentName }));
  };

  const handleToggleLive = async () => {
    const now = Date.now();
    if (now - lastToggleAtRef.current < 800) return;
    lastToggleAtRef.current = now;

    if (liveTutor.isLive || liveTutor.isConnecting || liveTutor.isReconnecting) {
      liveTutor.disconnect();
    } else {
      dismissWakeOverlay();
      stopFallbackSpeaking();
      await liveTutor.connect(buildLiveConfig());
    }
  };

  // Switch Academic Term (Jan–Apr / May–Aug / Sep–Dec)
  const handleSelectTerm = (term: AcademicTerm) => {
    setActiveTerm(term);
    const firstChInTerm =
      selectedSubject.chapters.find((c) => c.term === term) ?? selectedSubject.chapters[0];
    setSelectedChapterId(firstChInTerm.id);
    setCustomQuizQuestions(null);
    setQuizOpen(false);
    setMemory((prev) => ({
      ...prev,
      lastSubjectId: selectedSubjectId,
      lastChapterId: firstChInTerm.id,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }));
    if (liveTutor.isLive) {
      liveTutor.updateLiveContext(buildLiveConfig({ chapter: firstChInTerm }));
    }
  };

  // Select any Chapter or Future Skill -> persists last position & smoothly teaches live!
  const handleSelectChapter = (subjectId: SubjectId, chapter: ChapterData) => {
    const subj = getSubjectById(subjectId);
    const matchingRoutine = resolvedRoutine.find((r) => r.subjectId === subjectId);
    setSelectedSubjectId(subjectId);
    setSelectedChapterId(chapter.id);
    setActiveTerm(chapter.term);
    setCustomQuizQuestions(null);
    setQuizOpen(false);

    setMemory((prev) => ({
      ...prev,
      lastSubjectId: subjectId,
      lastChapterId: chapter.id,
      lastRoutineStepId: matchingRoutine?.id ?? prev.lastRoutineStepId,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }));

    if (liveTutor.isLive) {
      sendContextAndPromptSmoothly(
        buildLiveConfig({ subject: subj, chapter }),
        `I just opened ${subj.bengaliName} (${subj.name}) — ${chapter.bengaliTitle} (${chapter.title}). Teach me the exact key ideas step by step with a real-life example and a real picture if helpful!`
      );
    }
  };

  // Select a Routine Step directly
  const handleSelectRoutineStep = (item: ResolvedRoutineItem) => {
    const subj = getSubjectById(item.subjectId);
    setSelectedSubjectId(item.subjectId);
    setSelectedChapterId(item.targetChapter.id);
    setActiveTerm(item.targetChapter.term);
    setCustomQuizQuestions(null);
    setQuizOpen(false);

    setMemory((prev) => ({
      ...prev,
      lastRoutineStepId: item.id,
      lastSubjectId: item.subjectId,
      lastChapterId: item.targetChapter.id,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }));

    if (liveTutor.isLive) {
      sendContextAndPromptSmoothly(
        buildLiveConfig({ subject: subj, chapter: item.targetChapter }),
        `Let us do routine step "${item.bengaliTitle}" — ${item.targetChapter.bengaliTitle} (${item.targetChapter.title}). Teach the exact key concepts clearly step by step!`
      );
    }
  };

  // Toggle a routine step checkbox (checking marks done & advances; unchecking undoes it)
  const handleToggleRoutineStepDone = (item: ResolvedRoutineItem) => {
    if (item.isDoneInCycle) {
      setMemory((prev) => ({
        ...prev,
        completedRoutineStepIds: prev.completedRoutineStepIds.filter((id) => id !== item.id),
        lastRoutineStepId: item.id,
        lastActiveDate: new Date().toISOString().slice(0, 10),
      }));
    } else {
      completeStepAndAdvance(item);
    }
  };

  // Teach Current Chapter / Future Skill Live
  const handleTeachCurrentChapter = async () => {
    const prompt = `Please teach me ${selectedSubject.bengaliName} (${selectedSubject.name}) — ${selectedChapter.bengaliTitle} (${selectedChapter.title}) accurately step by step covering the key points, with a fun real-life example and a real picture!`;
    if (liveTutor.isLive) {
      liveTutor.sendLiveText(prompt);
    } else {
      setShowWakeOverlay(false);
      await liveTutor.connect(buildLiveConfig());
    }
  };

  // Apply Custom Matched Voice from Voice Studio
  const handleApplyMatchedVoice = async (res: {
    matchedVoiceId: string;
    matchedVoiceName: string;
    voiceAnalysis: string;
    voiceStyleInstruction: string;
  }) => {
    setVoiceName(res.matchedVoiceId);
    setVoiceDisplayName(res.matchedVoiceName);
    setVoiceAnalysis(res.voiceAnalysis);
    setVoiceStyleInstruction(res.voiceStyleInstruction);
    triggerCelebration();

    setShowWakeOverlay(false);
    await liveTutor.connect(
      buildLiveConfig({
        voiceId: res.matchedVoiceId,
        voiceStyle: res.voiceStyleInstruction,
      })
    );
  };

  const handleToggleChapterComplete = (chapterId: string) => {
    setMemory((prev) => {
      const exists = prev.completedChapterIds.includes(chapterId);
      const nextIds = exists
        ? prev.completedChapterIds.filter((id) => id !== chapterId)
        : [...prev.completedChapterIds, chapterId];
      if (!exists) triggerCelebration();
      return {
        ...prev,
        completedChapterIds: nextIds,
        lastActiveDate: new Date().toISOString().slice(0, 10),
      };
    });
  };

  const handleUpdateStudentName = (name: string) => {
    setWakeNameInput(name);
    setMemory((prev) => ({
      ...prev,
      studentName: name,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }));
    if (name) {
      triggerCelebration();
      if (liveTutor.isLive) {
        sendContextAndPromptSmoothly(
          buildLiveConfig({ name }),
          `My real name is ${name}! From now on always call me ${name} (never say "সোনা") and say a warm hello!`
        );
      }
    }
  };

  const handleSelectStudentMood = async (mood: StudentMood) => {
    setMemory((prev) => ({
      ...prev,
      studentMood: mood,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    }));
    if (mood === 'happy' || mood === 'motivated') triggerCelebration();

    const moodPrompts: Record<StudentMood, string> = {
      happy: 'I am feeling happy and ready to learn today!',
      tired: 'I am feeling a little tired right now. Please be extra gentle with me.',
      confused: 'I feel a little stuck and confused. Please comfort me and explain very simply.',
      motivated: 'Boost me up! Give me a cheerful pep talk to become a future champion!',
    };

    if (liveTutor.isLive) {
      sendContextAndPromptSmoothly(buildLiveConfig({ mood }), moodPrompts[mood]);
    } else {
      handleSendMessage(moodPrompts[mood]);
    }
  };

  const handleSelectLanguage = (id: string) => {
    setLanguageId(id);
    const nextLang = LANGUAGE_OPTIONS.find((l) => l.id === id) ?? LANGUAGE_OPTIONS[0];
    if (liveTutor.isLive) {
      sendContextAndPromptSmoothly(
        {
          ...buildLiveConfig(),
          languageLabel: nextLang.label,
          languageInstruction: nextLang.instruction,
        },
        `From now on, please talk to me in ${nextLang.label}!`
      );
    }
  };

  const handleUploadBookFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const page: UploadedBookPage = {
        id: `book_${Date.now()}`,
        subjectId: selectedSubjectId,
        title: file.name.replace(/\.[^.]+$/, ''),
        chapterNote: `Ch ${selectedChapter.number}: ${selectedChapter.title}`,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        uploadedAt: Date.now(),
      };
      await saveBookPage(page).catch(() => {});
      setAttachedBookPage(page);

      const prompt = `I uploaded my textbook page "${page.title}". Please read it and explain it to me step by step!`;
      if (liveTutor.isLive && file.type.startsWith('image/')) {
        setMessages((prev) => [
          ...prev,
          {
            id: `u_${Date.now()}`,
            role: 'user',
            text: prompt,
            bookPageName: page.title,
            language: activeLanguage.label,
            timestamp: Date.now(),
          },
        ]);
        liveTutor.sendLiveText(prompt, dataUrl);
        setAttachedBookPage(null);
      } else {
        handleSendMessage(prompt, page);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async (
    overrideText?: string,
    overridePage?: UploadedBookPage | null
  ) => {
    const text = (overrideText ?? inputValue).trim();
    const pageToUse = overridePage !== undefined ? overridePage : attachedBookPage;
    if (!text && !pageToUse) return;

    if (!overrideText) setInputValue('');
    if (pageToUse) setAttachedBookPage(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: text || `Explain my textbook page: ${pageToUse?.title}`,
      language: activeLanguage.label,
      timestamp: Date.now(),
      bookPageName: pageToUse?.title,
    };
    setMessages((prev) => [...prev, userMsg]);

    if (liveTutor.isLive && (!pageToUse || pageToUse.mimeType.startsWith('image/'))) {
      liveTutor.sendLiveText(userMsg.text, pageToUse?.dataUrl);
      return;
    }

    setIsThinking(true);
    try {
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          subjectName: `${selectedSubject.bengaliName} (${selectedSubject.name})`,
          chapterTitle: `${selectedChapter.bengaliTitle} (${selectedChapter.title})`,
          chapterOverview: selectedChapter.overview,
          chapterKeyPoints: selectedChapter.keyPoints,
          routineProgressLabel: routineStepLabel,
          languageLabel: activeLanguage.label,
          languageInstruction: activeLanguage.instruction,
          bookPageDataUrl: pageToUse?.dataUrl,
          bookPageTitle: pageToUse?.title,
          studentName: memory.studentName,
          studentMood: memory.studentMood,
          timeOfDay: getTimeOfDay(),
          memoryNotes: memory.memoryNotes,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        spokenSummary?: string;
        visuals?: VisualReference[];
        extractedStudentName?: string;
        newMemoryNote?: string;
        error?: string;
      };
      if (!res.ok || data.error) throw new Error(data.error || 'Could not reach Aalo.');

      if (data.extractedStudentName || data.newMemoryNote) {
        setMemory((prev) => ({
          ...prev,
          studentName: data.extractedStudentName || prev.studentName,
          memoryNotes:
            data.newMemoryNote && !prev.memoryNotes.includes(data.newMemoryNote)
              ? [...prev.memoryNotes, data.newMemoryNote].slice(-20)
              : prev.memoryNotes,
        }));
      }

      const visuals = data.visuals ?? [];
      if (visuals[0]) setFeaturedVisual(visuals[0]);

      const tutorMsg: ChatMessage = {
        id: `t_${Date.now()}`,
        role: 'tutor',
        text: data.reply || 'Let us learn together!',
        spokenSummary: data.spokenSummary || data.reply,
        language: activeLanguage.label,
        timestamp: Date.now(),
        visuals,
      };
      setMessages((prev) => [...prev, tutorMsg]);
      if (tutorMsg.spokenSummary) {
        speakFallback(tutorMsg.spokenSummary, { tone: 'caring' });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'tutor',
          text: err instanceof Error ? err.message : 'Something went wrong. Please try again!',
          language: activeLanguage.label,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleGenerateFreshQuiz = async () => {
    setIsGeneratingQuiz(true);
    try {
      const res = await fetch('/api/tutor/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: `${selectedSubject.bengaliName} (${selectedSubject.name})`,
          chapterTitle: `${selectedChapter.bengaliTitle} (${selectedChapter.title})`,
          languageLabel: activeLanguage.label,
          languageInstruction: activeLanguage.instruction,
          count: 4,
        }),
      });
      const data = (await res.json()) as { questions?: QuizQuestion[] };
      if (data.questions?.length) {
        setCustomQuizQuestions(data.questions);
      }
    } catch {
      // keep starter questions
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleCompleteQuiz = (score: number, total: number) => {
    completeStepAndAdvance(
      undefined,
      `Scored ${score}/${total} in ${selectedSubject.name} quiz`
    );
    if (!liveTutor.isLive) {
      const name = memory.studentName ? ` ${memory.studentName}` : '';
      speakFallback(`Bravo${name}! You scored ${score} out of ${total}!`, { tone: 'celebrating' });
    }
  };

  const isLiveSteady = liveTutor.isLive || liveTutor.isReconnecting;

  // Combined Avatar Mood & Real-Time Audio Level
  const avatarMood: AvatarMood =
    liveTutor.isConnecting || isThinking
      ? 'thinking'
      : liveTutor.isTutorSpeaking || isFallbackSpeaking
      ? 'speaking'
      : isCelebrating
      ? 'happy'
      : isLiveSteady && !liveTutor.isMicMuted
      ? 'listening'
      : 'idle';

  const activeAudioLevel = isLiveSteady ? liveTutor.audioLevel : fallbackAudioLevel;

  const bubbleText = liveTutor.isReconnecting
    ? 'Reconnecting…'
    : liveTutor.isConnecting
    ? 'Waking up…'
    : liveTutor.isTutorSpeaking || isFallbackSpeaking
    ? 'Speaking live…'
    : isThinking
    ? 'Thinking…'
    : isCelebrating
    ? 'Shabash!'
    : liveTutor.isLive
    ? liveTutor.isMicMuted
      ? 'Mic muted'
      : 'Listening live…'
    : activeLanguage.greeting;

  const activeQuizQuestions = customQuizQuestions ?? selectedChapter.starterQuiz;

  return (
    <div className="min-h-screen bg-[#EEF3F9] text-slate-800 flex flex-col">
      {/* Joyful 1-Tap Auto-Wake Overlay on Dashboard Open */}
      {showWakeOverlay && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card rounded-3xl max-w-md w-full p-6 text-center space-y-4 bg-[#EEF3F9]">
            <div className="max-w-[240px] mx-auto">
              <RobotAvatar
                mood="happy"
                audioLevel={0.25}
                bubbleText="নমস্কার! Hello!"
                studentName={wakeNameInput.trim() || memory.studentName}
                onAvatarClick={handleWakeUpLiveTutor}
              />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {memory.studentName
                  ? `Welcome back, ${memory.studentName}!`
                  : 'Meet Aalo — Your Floating Live Tutor!'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {initialSession.resumingFromPrevious
                  ? `Resuming right where we left off — Routine Day ${memory.routineCycle}: ${selectedSubject.bengaliName} (${selectedChapter.bengaliTitle})!`
                  : 'Tap once to wake me up — I will talk & listen live, remember your name, and guide you step-by-step through Class 5 books & Future Skills!'}
              </p>
            </div>

            {!memory.studentName && (
              <div className="text-left">
                <label
                  htmlFor="wake-student-name"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Student’s Name (so Aalo always calls them by name):
                </label>
                <input
                  id="wake-student-name"
                  type="text"
                  value={wakeNameInput}
                  onChange={(e) => setWakeNameInput(e.target.value)}
                  placeholder="Enter student name…"
                  className="neu-inset w-full rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleWakeUpLiveTutor}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 hover:from-violet-700 hover:to-sky-600 rounded-2xl shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                {initialSession.resumingFromPrevious
                  ? 'Continue Where We Left Off'
                  : 'Wake Up Aalo & Start Talking Live'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const cleanName = wakeNameInput.trim();
                  if (cleanName && cleanName !== memory.studentName) {
                    setMemory((prev) => ({ ...prev, studentName: cleanName }));
                  }
                  dismissWakeOverlay();
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Or open dashboard quietly first
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Parent/User Voice Match Studio Modal */}
      {showVoiceStudio && (
        <VoiceMatchModal
          currentVoiceId={voiceName}
          currentVoiceName={voiceDisplayName}
          currentVoiceAnalysis={voiceAnalysis}
          onApplyMatchedVoice={handleApplyMatchedVoice}
          onClose={() => setShowVoiceStudio(false)}
        />
      )}

      {/* Clean 3-Zone Top Bar (Brand · Jan–Dec Terms · Live Tutor CTA) */}
      <header className="sticky top-0 z-30 bg-[#EEF3F9]/92 backdrop-blur-md border-b border-white/80 shadow-[0_4px_18px_rgba(163,179,204,0.28)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
            <span className="font-display text-2xl font-bold tracking-tight bg-gradient-to-r from-sky-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
              Aalo
            </span>
            <span className="hidden md:inline text-xs font-semibold text-slate-500">
              Class 5 WBBSE + Future Skills
            </span>
          </div>

          {/* Zone 2: Simple 3-Term Academic Year Selector */}
          <nav
            aria-label="Class 5 Academic Session Terms"
            className="flex items-center gap-4 sm:gap-7 overflow-x-auto"
          >
            {ACADEMIC_TERMS.map((term) => {
              const active = activeTerm === term.id;
              return (
                <button
                  key={term.id}
                  type="button"
                  onClick={() => handleSelectTerm(term.id)}
                  className={`relative py-1 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {term.label} · {term.months}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[19px] h-[3px] rounded-full bg-gradient-to-r from-sky-500 to-violet-500"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleToggleLive}
              disabled={liveTutor.isConnecting && !liveTutor.isReconnecting}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75 ${
                isLiveSteady
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700'
                  : 'bg-gradient-to-r from-violet-600 to-sky-500 hover:from-violet-700 hover:to-sky-600'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isLiveSteady ? 'animate-pulse' : ''}`} />
              {liveTutor.isReconnecting
                ? 'Live · Syncing'
                : liveTutor.isConnecting
                ? 'Waking up…'
                : liveTutor.isLive
                ? 'Live ON'
                : 'Wake Up Aalo'}
            </button>
          </div>
        </div>
      </header>

      {/* Spacious 2-Column Study Area — Full Room for Books + Live Desk while Aalo Floats Freely Above! */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Smart Resumable Routine + Future Skills + Official Class 5 Books */}
          <div className="lg:col-span-3">
            <BookShelfSidebar
              subjects={WBBSE_CLASS_5_SUBJECTS}
              resolvedRoutine={resolvedRoutine}
              routineCycle={memory.routineCycle}
              activeTerm={activeTerm}
              selectedSubjectId={selectedSubjectId}
              selectedChapterId={selectedChapter.id}
              memory={memory}
              onSelectChapter={handleSelectChapter}
              onSelectRoutineStep={handleSelectRoutineStep}
              onToggleRoutineStepDone={handleToggleRoutineStepDone}
              onToggleChapterComplete={handleToggleChapterComplete}
              onUpdateStudentName={handleUpdateStudentName}
            />
          </div>

          {/* FULL-WIDTH MAIN DESK: Unified Live Study Desk + Real Wikipedia Pictures */}
          <div className="lg:col-span-9 min-w-0">
            <LiveStudyBoard
              subject={selectedSubject}
              chapter={selectedChapter}
              featuredVisual={featuredVisual}
              routineStepLabel={routineStepLabel}
              liveError={liveTutor.liveError}
              isLive={liveTutor.isLive}
              isConnecting={liveTutor.isConnecting}
              isThinking={isThinking}
              isTutorSpeaking={liveTutor.isTutorSpeaking}
              liveUserCaption={liveUserCaption}
              liveTutorCaption={liveTutorCaption}
              messages={messages}
              inputValue={inputValue}
              attachedBookPage={attachedBookPage}
              isChapterCompleted={memory.completedChapterIds.includes(selectedChapter.id)}
              quizOpen={quizOpen}
              quizQuestions={activeQuizQuestions}
              isGeneratingQuiz={isGeneratingQuiz}
              onChangeInput={setInputValue}
              onSendMessage={(override) => handleSendMessage(override)}
              onTeachCurrentChapter={handleTeachCurrentChapter}
              onCompleteAndNextRoutine={() => completeStepAndAdvance()}
              onReconnectLive={() => liveTutor.connect(buildLiveConfig())}
              onToggleQuiz={() => setQuizOpen((v) => !v)}
              onGenerateFreshQuiz={handleGenerateFreshQuiz}
              onCompleteQuiz={handleCompleteQuiz}
              onUploadBookFile={handleUploadBookFile}
              onClearAttachedPage={() => setAttachedBookPage(null)}
              onSelectVisualForStage={setFeaturedVisual}
              onSpeakText={(txt) => {
                if (!liveTutor.isLive) speakFallback(txt, { tone: 'caring' });
              }}
            />
          </div>
        </div>
      </main>

      {/* BIG, FLOATING, HOVERING, ROAMING & DRAGGABLE 3D ROBOT COMPANION */}
      {!showWakeOverlay && (
        <FloatingRobotCompanion
          mood={avatarMood}
          audioLevel={activeAudioLevel}
          bubbleText={bubbleText}
          studentName={memory.studentName}
          studentMood={memory.studentMood}
          isLive={isLiveSteady}
          isConnecting={liveTutor.isConnecting && !liveTutor.isReconnecting}
          isMicMuted={liveTutor.isMicMuted}
          micAvailable={liveTutor.micAvailable}
          languageId={languageId}
          voiceDisplayName={voiceDisplayName}
          careBanner={careBanner}
          onToggleLive={handleToggleLive}
          onToggleMicMute={liveTutor.toggleMicMute}
          onSelectLanguage={handleSelectLanguage}
          onSelectStudentMood={handleSelectStudentMood}
          onOpenVoiceStudio={() => setShowVoiceStudio(true)}
          onDismissCareBanner={() => setCareBanner(null)}
        />
      )}
    </div>
  );
}
