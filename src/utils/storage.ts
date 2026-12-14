import type { ChatMessage, StudentMemory, UploadedBookPage, UserPrefs } from '../types/tutor';

const PREFS_KEY = 'aalo_wbbse_prefs_v2';
const MEMORY_KEY = 'aalo_wbbse_memory_v2';
const CHAT_KEY = 'aalo_wbbse_chat_v2';

const DB_NAME = 'aalo_wbbse_books_db';
const STORE_NAME = 'book_pages';

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPrefs>;
      return {
        languageId: parsed.languageId ?? 'bilingual',
        customLanguage: parsed.customLanguage ?? '',
        voiceName: parsed.voiceName ?? 'Kore',
        voiceDisplayName: parsed.voiceDisplayName,
        voiceStyleInstruction: parsed.voiceStyleInstruction,
        voiceAnalysis: parsed.voiceAnalysis,
      };
    }
  } catch {
    // ignore
  }
  return {
    languageId: 'bilingual',
    customLanguage: '',
    voiceName: 'Kore',
  };
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadMemory(): StudentMemory {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem(MEMORY_KEY) || localStorage.getItem('aalo_wbbse_memory_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudentMemory>;
      return {
        studentName: typeof parsed.studentName === 'string' ? parsed.studentName : '',
        studentMood: parsed.studentMood ?? 'happy',
        completedChapterIds: Array.isArray(parsed.completedChapterIds)
          ? parsed.completedChapterIds
          : [],
        memoryNotes: Array.isArray(parsed.memoryNotes) ? parsed.memoryNotes : [],
        lastActiveDate: parsed.lastActiveDate || today,
        routineCycle:
          typeof parsed.routineCycle === 'number' && parsed.routineCycle >= 1
            ? parsed.routineCycle
            : 1,
        completedRoutineStepIds: Array.isArray(parsed.completedRoutineStepIds)
          ? parsed.completedRoutineStepIds
          : [],
        lastRoutineStepId: parsed.lastRoutineStepId,
        lastSubjectId: parsed.lastSubjectId,
        lastChapterId: parsed.lastChapterId,
        lastTopicNote: parsed.lastTopicNote,
      };
    }
  } catch {
    // ignore
  }
  return {
    studentName: '',
    studentMood: 'happy',
    completedChapterIds: [],
    memoryNotes: [],
    lastActiveDate: today,
    routineCycle: 1,
    completedRoutineStepIds: [],
  };
}

export function saveMemory(memory: StudentMemory): void {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // ignore
  }
}

export function loadChatHistory(): ChatMessage[] | null {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // ignore
  }
}

function openBooksDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllBookPages(): Promise<UploadedBookPage[]> {
  try {
    const db = await openBooksDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (req.result as UploadedBookPage[]) || [];
        items.sort((a, b) => b.uploadedAt - a.uploadedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveBookPage(page: UploadedBookPage): Promise<void> {
  const db = await openBooksDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(page);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteBookPage(id: string): Promise<void> {
  const db = await openBooksDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
