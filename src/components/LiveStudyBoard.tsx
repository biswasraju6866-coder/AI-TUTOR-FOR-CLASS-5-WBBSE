import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Gamepad2,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ChapterData,
  ChatMessage,
  QuizQuestion,
  SubjectData,
  UploadedBookPage,
  VisualReference,
} from '../types/tutor';
import { PlaceValueLab } from './PlaceValueLab';

interface LiveStudyBoardProps {
  subject: SubjectData;
  chapter: ChapterData;
  featuredVisual: VisualReference | null;
  routineStepLabel: string;
  liveError: string | null;
  isLive: boolean;
  isConnecting: boolean;
  isThinking: boolean;
  isTutorSpeaking: boolean;
  liveUserCaption: string;
  liveTutorCaption: string;
  messages: ChatMessage[];
  inputValue: string;
  attachedBookPage: UploadedBookPage | null;
  isChapterCompleted: boolean;
  quizOpen: boolean;
  quizQuestions: QuizQuestion[];
  isGeneratingQuiz: boolean;
  onChangeInput: (val: string) => void;
  onSendMessage: (override?: string) => void;
  onTeachCurrentChapter: () => void;
  onCompleteAndNextRoutine: () => void;
  onReconnectLive: () => void;
  onToggleQuiz: () => void;
  onGenerateFreshQuiz: () => void;
  onCompleteQuiz: (score: number, total: number) => void;
  onUploadBookFile: (file: File) => void;
  onClearAttachedPage: () => void;
  onSelectVisualForStage: (visual: VisualReference) => void;
  onSpeakText: (text: string) => void;
}

export const LiveStudyBoard: React.FC<LiveStudyBoardProps> = ({
  subject,
  chapter,
  featuredVisual,
  routineStepLabel,
  liveError,
  isLive,
  isConnecting,
  isThinking,
  isTutorSpeaking,
  liveUserCaption,
  liveTutorCaption,
  messages,
  inputValue,
  attachedBookPage,
  isChapterCompleted,
  quizOpen,
  quizQuestions,
  isGeneratingQuiz,
  onChangeInput,
  onSendMessage,
  onTeachCurrentChapter,
  onCompleteAndNextRoutine,
  onReconnectLive,
  onToggleQuiz,
  onGenerateFreshQuiz,
  onCompleteQuiz,
  onUploadBookFile,
  onClearAttachedPage,
  onSelectVisualForStage,
  onSpeakText,
}) => {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showLab, setShowLab] = useState(false);

  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setQuizDone(false);
  }, [chapter.id, quizQuestions]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, liveUserCaption, liveTutorCaption, isThinking]);

  const currentQ = quizQuestions[qIndex];

  const handleChooseOption = (idx: number) => {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(idx);
    const isCorrect = idx === currentQ.correctIndex;
    setScore((prev) => (isCorrect ? prev + 1 : prev));
    if (isCorrect) {
      onSpeakText(`Awesome! Correct answer! ${currentQ.explanation}`);
    } else {
      onSpeakText(`Good try! ${currentQ.explanation}`);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < quizQuestions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setQuizDone(true);
      onCompleteQuiz(score, quizQuestions.length);
    }
  };

  return (
    <section
      aria-label="Live Study Desk"
      className="neu-card rounded-3xl flex flex-col min-h-[640px] lg:h-[calc(100vh-108px)] overflow-hidden"
    >
      {/* Spacious Colorful Chapter Banner + Live Wikipedia Picture Spotlight side-by-side */}
      <div
        className="px-4 sm:px-6 py-4 border-b border-white/80 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
        style={{
          background: `linear-gradient(135deg, ${subject.pastelBg} 0%, #F4F8FD 72%)`,
        }}
      >
        <div className="md:col-span-8 space-y-2.5 min-w-0">
          <div>
            <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 flex-wrap">
              <span style={{ color: subject.pastelText }}>{subject.bookTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{routineStepLabel}</span>
              {isChapterCompleted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Completed
                  </span>
                </>
              )}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 leading-snug">
              {subject.isFutureSkill ? `Level ${chapter.number}: ` : `Ch ${chapter.number}: `}
              {chapter.bengaliTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">{chapter.title}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTeachCurrentChapter}
              disabled={isConnecting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Teach Live
            </button>

            <button
              type="button"
              onClick={onCompleteAndNextRoutine}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done & Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleQuiz}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quizOpen ? 'bg-emerald-600 text-white' : 'neu-btn text-emerald-800'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              {quizOpen ? 'Close Quiz' : 'Quick Quiz'}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="neu-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-violet-800 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-violet-600" />
              Upload Book
            </button>

            {chapter.hasPlaceValueLab && (
              <button
                type="button"
                onClick={() => setShowLab((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                  showLab ? 'bg-amber-500 text-white' : 'neu-btn text-amber-800'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                {showLab ? 'Hide Card Game' : 'Colored Card Game'}
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadBookFile(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Compact Live Wikipedia Visual Card right inside the wide header! */}
        <div className="md:col-span-4">
          {featuredVisual ? (
            <a
              href={featuredVisual.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3 rounded-2xl bg-white/90 hover:bg-white border border-white p-2 shadow-xs transition-all"
            >
              <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <img
                  src={featuredVisual.imageUrl}
                  alt={featuredVisual.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-violet-700 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 shrink-0" />
                  {featuredVisual.sourceName}
                </p>
                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                  {featuredVisual.title}
                </p>
                <p className="text-[10px] text-slate-500 line-clamp-2 leading-snug">
                  {featuredVisual.description}
                </p>
              </div>
            </a>
          ) : (
            <div className="neu-inset rounded-2xl p-3 text-center">
              <p className="text-[11px] font-semibold text-slate-500">
                Real Wikipedia pictures appear here automatically!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Clean Reconnect Strip only if Live Audio hiccups */}
      {liveError && !isLive && (
        <div className="px-4 sm:px-6 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-amber-900">{liveError}</p>
          <button
            type="button"
            onClick={onReconnectLive}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Reconnect
          </button>
        </div>
      )}

      {/* Inline Interactive Colored Card Game (Math Ch 1) */}
      {showLab && chapter.hasPlaceValueLab && (
        <div className="p-4 border-b border-white/80 bg-[#F4F8FD]">
          <PlaceValueLab
            onExplainNumber={(prompt) => {
              setShowLab(false);
              onSendMessage(prompt);
            }}
          />
        </div>
      )}

      {/* Inline Quick Quiz Drawer */}
      {quizOpen && (
        <div className="p-4 border-b border-white/80 bg-emerald-50/70 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-emerald-900">
              Fun Quiz · Question {Math.min(qIndex + 1, quizQuestions.length)}/{quizQuestions.length}
            </h2>
            <button
              type="button"
              onClick={onGenerateFreshQuiz}
              disabled={isGeneratingQuiz}
              className="neu-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-violet-700 rounded-xl whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isGeneratingQuiz ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              New AI Questions
            </button>
          </div>

          {quizDone ? (
            <div className="neu-card-sm rounded-2xl p-4 text-center space-y-2">
              <p className="font-display text-lg font-bold text-emerald-700">
                Awesome! You scored {score} / {quizQuestions.length}!
              </p>
              <button
                type="button"
                onClick={() => {
                  setQIndex(0);
                  setSelectedOpt(null);
                  setScore(0);
                  setQuizDone(false);
                }}
                className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-xl cursor-pointer"
              >
                Play Again
              </button>
            </div>
          ) : currentQ ? (
            <div className="neu-card-sm rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-slate-900">{currentQ.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentQ.options.map((opt, idx) => {
                  const chosen = selectedOpt === idx;
                  const right = idx === currentQ.correctIndex;
                  let cls = 'bg-white text-slate-800 hover:bg-sky-50 border border-slate-200';
                  if (selectedOpt !== null) {
                    if (right) cls = 'bg-emerald-500 text-white border border-emerald-600';
                    else if (chosen) cls = 'bg-rose-500 text-white border border-rose-600';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChooseOption(idx)}
                      disabled={selectedOpt !== null}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl text-left transition-all cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedOpt !== null && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-xs text-slate-700">{currentQ.explanation}</p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qIndex + 1 < quizQuestions.length ? 'Next' : 'Finish'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Main Live Conversation & Real Wikipedia Pictures Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 pr-6 sm:pr-10">
        <div className="neu-inset rounded-2xl p-3.5 space-y-1.5">
          <p className="text-xs font-bold text-indigo-800">
            Key Ideas · {chapter.bengaliTitle}
          </p>
          <ul className="space-y-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {chapter.keyPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-sky-600 font-bold">•</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm'
                    : 'bg-white text-slate-800 border border-slate-100 shadow-xs'
                }`}
              >
                {msg.bookPageName && (
                  <p
                    className={`text-[11px] font-semibold mb-1 ${
                      isUser ? 'text-sky-100' : 'text-violet-700'
                    }`}
                  >
                    Book Page: {msg.bookPageName}
                  </p>
                )}

                <p className="whitespace-pre-line">{msg.text}</p>

                {!isUser && msg.visuals && msg.visuals.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {msg.visuals.map((vis) => (
                      <div
                        key={vis.id}
                        className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectVisualForStage(vis)}
                          className="block w-full h-32 overflow-hidden bg-slate-200 cursor-pointer"
                        >
                          <img
                            src={vis.imageUrl}
                            alt={vis.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover hover:scale-105 transition-transform"
                          />
                        </button>
                        <div className="p-2.5 space-y-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{vis.title}</p>
                          <p className="text-[11px] text-slate-600 line-clamp-2">
                            {vis.description}
                          </p>
                          <a
                            href={vis.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                          >
                            {vis.sourceName}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!isUser && !isLive && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(msg.spokenSummary || msg.text)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-indigo-700 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen again
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {liveUserCaption && (
          <div className="flex justify-end">
            <div className="max-w-[82%] rounded-2xl px-4 py-2.5 text-sm bg-sky-500/85 text-white shadow-xs">
              <p className="text-[10px] font-semibold text-sky-100 mb-0.5">You are saying…</p>
              <p>{liveUserCaption}</p>
            </div>
          </div>
        )}

        {liveTutorCaption && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl px-4 py-3 text-sm bg-white border-2 border-violet-200 text-slate-800 shadow-xs">
              <p className="text-[11px] font-bold text-violet-700 mb-0.5 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                Aalo is speaking live…
              </p>
              <p className="leading-relaxed">{liveTutorCaption}</p>
            </div>
          </div>
        )}

        {(isThinking || (isLive && isTutorSpeaking && !liveTutorCaption)) && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-2.5 bg-white border border-slate-200 text-xs font-semibold text-slate-600 inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
              {isThinking ? 'Aalo is preparing your answer & picture…' : 'Aalo is speaking…'}
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Simple Bottom Input Bar */}
      <div className="px-4 sm:px-6 py-3 bg-[#EDF3FA] border-t border-white/80 space-y-2">
        {attachedBookPage && (
          <div className="flex items-center justify-between gap-2 bg-violet-100 text-violet-900 rounded-xl px-3 py-1.5 text-xs font-semibold">
            <span className="truncate flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 shrink-0" />
              Attached Book Page: {attachedBookPage.title}
            </span>
            <button
              type="button"
              onClick={onClearAttachedPage}
              aria-label="Remove book page"
              className="p-0.5 hover:text-rose-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => onChangeInput(e.target.value)}
            placeholder={
              isLive
                ? 'Just talk to floating Aalo — or type any question here…'
                : 'Type any Class 5 or Future Skill question in বাংলা or English…'
            }
            className="neu-inset flex-1 rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <button
            type="submit"
            disabled={isThinking || (!inputValue.trim() && !attachedBookPage)}
            aria-label="Send message"
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white font-semibold text-sm inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
};
