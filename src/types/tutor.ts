export type SubjectId =
  | 'math'
  | 'bengali'
  | 'english'
  | 'science'
  | 'health'
  | 'money'
  | 'psychology'
  | 'future_tech'
  | 'spoken_english';

export type AcademicTerm = 1 | 2 | 3;

export type AvatarMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';

export type VoiceName = string;

export type StudentMood = 'happy' | 'tired' | 'confused' | 'motivated';

export interface LanguageOption {
  id: string;
  label: string;
  nativeLabel: string;
  greeting: string;
  bcp47: string;
  instruction: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface ChapterData {
  id: string;
  number: number;
  term: AcademicTerm;
  monthLabel: string;
  title: string;
  bengaliTitle: string;
  bookName: string;
  overview: string;
  visualQuery: string;
  keyPoints: string[];
  hasPlaceValueLab?: boolean;
  starterQuiz: QuizQuestion[];
}

export interface SubjectData {
  id: SubjectId;
  name: string;
  bengaliName: string;
  bookTitle: string;
  isFutureSkill?: boolean;
  accentHex: string;
  pastelBg: string;
  pastelText: string;
  chapters: ChapterData[];
}

export interface SmartRoutineItem {
  id: string;
  timeLabel: string;
  durationLabel: string;
  title: string;
  bengaliTitle: string;
  subjectId: SubjectId;
  chapterId: string;
  isFutureSkill?: boolean;
}

export interface ResolvedRoutineItem extends SmartRoutineItem {
  targetChapter: ChapterData;
  isDoneInCycle: boolean;
  isNextUp: boolean;
}

export interface VisualReference {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
  sourceUrl: string;
  sourceName: 'Wikipedia' | 'Wikimedia Commons';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  spokenSummary?: string;
  language: string;
  timestamp: number;
  bookPageName?: string;
  visuals?: VisualReference[];
  isLive?: boolean;
}

export interface UploadedBookPage {
  id: string;
  subjectId: SubjectId;
  title: string;
  chapterNote: string;
  mimeType: string;
  dataUrl: string;
  uploadedAt: number;
}

export interface StudentMemory {
  studentName: string;
  studentMood?: StudentMood;
  completedChapterIds: string[];
  memoryNotes: string[];
  lastActiveDate: string;
  routineCycle: number;
  completedRoutineStepIds: string[];
  lastRoutineStepId?: string;
  lastSubjectId?: SubjectId;
  lastChapterId?: string;
  lastTopicNote?: string;
}

export interface UserPrefs {
  languageId: string;
  customLanguage: string;
  voiceName: VoiceName;
  voiceDisplayName?: string;
  voiceStyleInstruction?: string;
  voiceAnalysis?: string;
}
