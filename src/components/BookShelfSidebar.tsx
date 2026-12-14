import React, { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Pencil,
  Rocket,
  UserRound,
} from 'lucide-react';
import type {
  AcademicTerm,
  ChapterData,
  ResolvedRoutineItem,
  StudentMemory,
  SubjectData,
  SubjectId,
} from '../types/tutor';

interface BookShelfSidebarProps {
  subjects: SubjectData[];
  resolvedRoutine: ResolvedRoutineItem[];
  routineCycle: number;
  activeTerm: AcademicTerm;
  selectedSubjectId: SubjectId;
  selectedChapterId: string;
  memory: StudentMemory;
  onSelectChapter: (subjectId: SubjectId, chapter: ChapterData) => void;
  onSelectRoutineStep: (item: ResolvedRoutineItem) => void;
  onToggleRoutineStepDone: (item: ResolvedRoutineItem) => void;
  onToggleChapterComplete: (chapterId: string) => void;
  onUpdateStudentName: (name: string) => void;
}

export const BookShelfSidebar: React.FC<BookShelfSidebarProps> = ({
  subjects,
  resolvedRoutine,
  routineCycle,
  activeTerm,
  selectedSubjectId,
  selectedChapterId,
  memory,
  onSelectChapter,
  onSelectRoutineStep,
  onToggleRoutineStepDone,
  onToggleChapterComplete,
  onUpdateStudentName,
}) => {
  const [expandedSubject, setExpandedSubject] = useState<SubjectId | null>(selectedSubjectId);
  const [showRoutine, setShowRoutine] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(memory.studentName);

  const schoolBooks = subjects.filter((s) => !s.isFutureSkill);
  const futureSkills = subjects.filter((s) => s.isFutureSkill);

  const totalChapters = subjects.reduce((sum, s) => sum + s.chapters.length, 0);
  const doneCount = memory.completedChapterIds.length;
  const routineDoneCount = resolvedRoutine.filter((r) => r.isDoneInCycle).length;

  const saveName = () => {
    onUpdateStudentName(nameDraft.trim());
    setEditingName(false);
  };

  const handleRoutineClick = (item: ResolvedRoutineItem) => {
    setExpandedSubject(item.subjectId);
    onSelectRoutineStep(item);
  };

  const renderSubjectGroup = (list: SubjectData[]) =>
    list.map((subj) => {
      const termChapters = subj.chapters.filter((ch) => ch.term === activeTerm);
      const visibleChapters = termChapters.length > 0 ? termChapters : subj.chapters;
      const isOpen = expandedSubject === subj.id;
      const isCurrentSubj = selectedSubjectId === subj.id;
      const subjDone = visibleChapters.filter((ch) =>
        memory.completedChapterIds.includes(ch.id)
      ).length;

      return (
        <div
          key={subj.id}
          className="rounded-2xl overflow-hidden transition-all"
          style={{
            backgroundColor: isOpen ? subj.pastelBg : '#F6F9FD',
            border: isCurrentSubj ? `2px solid ${subj.accentHex}` : '1px solid #FFFFFF',
          }}
        >
          <button
            type="button"
            onClick={() => setExpandedSubject(isOpen ? null : subj.id)}
            className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: subj.accentHex }}
              />
              <div className="min-w-0">
                <p
                  className="font-display text-sm font-bold truncate"
                  style={{ color: subj.pastelText }}
                >
                  {subj.bengaliName}
                </p>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  {subj.name} · {subjDone}/{visibleChapters.length}
                </p>
              </div>
            </div>
            {isOpen ? (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>

          {isOpen && (
            <div className="px-2 pb-2 space-y-1.5">
              {visibleChapters.map((ch) => {
                const active = selectedChapterId === ch.id;
                const isDone = memory.completedChapterIds.includes(ch.id);

                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl px-2.5 py-2 flex items-start gap-2 transition-all ${
                      active
                        ? 'bg-white shadow-sm ring-1 ring-sky-300'
                        : 'bg-white/75 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleChapterComplete(ch.id)}
                      aria-label={`Mark ${ch.title} complete`}
                      className={`mt-0.5 shrink-0 cursor-pointer ${
                        isDone ? 'text-emerald-600' : 'text-slate-300 hover:text-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectChapter(subj.id, ch)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-bold text-slate-900 leading-snug">
                        {subj.isFutureSkill ? `Level ${ch.number}: ` : `Ch ${ch.number}: `}
                        {ch.bengaliTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {ch.title}
                      </p>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    });

  return (
    <aside
      aria-label="Smart Daily Routine, Class 5 Books and Future Skills"
      className="space-y-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto"
    >
      {/* Student Profile & Memory Card */}
      <div className="neu-card rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <UserRound className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            {editingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveName();
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Your name…"
                  autoFocus
                  className="neu-inset rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-800 w-28 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  type="submit"
                  aria-label="Save name"
                  className="p-1.5 rounded-xl bg-emerald-500 text-white cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(memory.studentName);
                  setEditingName(true);
                }}
                className="text-left group cursor-pointer"
              >
                <p className="font-display text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                  {memory.studentName ? memory.studentName : 'Set Your Name'}
                  <Pencil className="w-3 h-3 text-slate-400 group-hover:text-sky-600" />
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  Class 5 Star · {doneCount}/{totalChapters} lessons
                </p>
              </button>
            )}
          </div>
        </div>
        <div className="neu-inset h-2 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500 transition-all duration-500"
            style={{
              width: `${Math.max(5, Math.round((doneCount / Math.max(1, totalChapters)) * 100))}%`,
            }}
          />
        </div>
      </div>

      {/* Smart Resumable Routine (Always resumes where you stopped & auto-advances after completion!) */}
      <div className="neu-card rounded-3xl p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => setShowRoutine((v) => !v)}
          className="w-full flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="text-left">
            <h2 className="font-display text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-violet-600" />
              Smart Routine · Day {routineCycle}
            </h2>
            <p className="text-[10px] font-semibold text-indigo-600 mt-0.5">
              {routineDoneCount}/{resolvedRoutine.length} done · Auto-resumes from last step
            </p>
          </div>
          {showRoutine ? (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showRoutine && (
          <div className="space-y-1.5">
            {resolvedRoutine.map((item) => {
              const isDone = item.isDoneInCycle;
              const isActive =
                selectedSubjectId === item.subjectId && selectedChapterId === item.targetChapter.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl px-2.5 py-2 flex items-start gap-2 transition-all ${
                    isActive
                      ? 'bg-white shadow-sm ring-2 ring-violet-400'
                      : item.isNextUp
                      ? 'bg-amber-50/90 ring-1 ring-amber-300'
                      : item.isFutureSkill
                      ? 'bg-gradient-to-r from-violet-50 to-sky-50 hover:from-violet-100 hover:to-sky-100'
                      : 'bg-white/70 hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleRoutineStepDone(item)}
                    aria-label={`Mark ${item.title} done`}
                    title={isDone ? 'Completed! Click to undo' : 'Mark step done & move to next'}
                    className={`mt-0.5 shrink-0 cursor-pointer ${
                      isDone ? 'text-emerald-600' : 'text-slate-300 hover:text-emerald-500'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoutineClick(item)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p
                      className={`text-xs font-bold leading-snug ${
                        isDone ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {item.bengaliTitle}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-600 truncate mt-0.5">
                      {item.isFutureSkill
                        ? `Level ${item.targetChapter.number}`
                        : `Ch ${item.targetChapter.number}`}
                      : {item.targetChapter.bengaliTitle}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500 mt-0.5">
                      {item.timeLabel} · {item.durationLabel}
                      {item.isNextUp && !isDone ? ' · Continue here →' : ''}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Future-Ready Beyond-Book Skills (Money, Psychology, AI/Science, Spoken English) */}
      <div className="neu-card rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Rocket className="w-4 h-4 text-rose-500" />
            Future Skills
          </h2>
          <span className="text-[11px] font-semibold text-rose-600">Beyond Books</span>
        </div>
        <div className="space-y-2">{renderSubjectGroup(futureSkills)}</div>
      </div>

      {/* Official WBBSE Class 5 School Books (Jan–Dec) */}
      <div className="neu-card rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-sky-600" />
            Class 5 Books
          </h2>
          <span className="text-[11px] font-semibold text-indigo-600">
            {activeTerm === 1 ? 'Jan–Apr' : activeTerm === 2 ? 'May–Aug' : 'Sep–Dec'}
          </span>
        </div>
        <div className="space-y-2">{renderSubjectGroup(schoolBooks)}</div>
      </div>
    </aside>
  );
};
