import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client required for Gemini Live API (gemini-4-live) and Gemini 3.8 TTS
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function getErrorStatusAndMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'API quota reached temporarily. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Something went wrong while contacting the AI tutor.',
  };
}

interface VisualReference {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
  sourceUrl: string;
  sourceName: 'Wikipedia' | 'Wikimedia Commons';
}

const visualCache = new Map<string, VisualReference[]>();

async function searchWikipediaVisuals(query: string): Promise<VisualReference[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];

  const cached = visualCache.get(cleaned.toLowerCase());
  if (cached) return cached;

  const results: VisualReference[] = [];
  const headers = {
    'User-Agent': 'AaloClass5Tutor/1.0 (Educational App; WBBSE Class 5 Study Helper)',
    Accept: 'application/json',
  };

  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleaned
    )}&gsrlimit=4&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=640&format=json`;
    const res = await fetch(wikiUrl, { headers, signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              title?: string;
              extract?: string;
              fullurl?: string;
              thumbnail?: { source?: string };
            }
          >;
        };
      };
      const pages = Object.values(json.query?.pages ?? {});
      for (const p of pages) {
        if (p.thumbnail?.source && p.title) {
          results.push({
            id: `wiki_${p.pageid ?? p.title}`,
            title: p.title,
            imageUrl: p.thumbnail.source,
            description: (p.extract || `Educational image for ${p.title}`).slice(0, 180),
            sourceUrl: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title)}`,
            sourceName: 'Wikipedia',
          });
        }
        if (results.length >= 2) break;
      }
    }
  } catch {
    // Fallback to Wikimedia Commons below
  }

  if (results.length === 0) {
    try {
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        cleaned
      )}&gsrlimit=4&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&format=json`;
      const res = await fetch(commonsUrl, { headers, signal: AbortSignal.timeout(4500) });
      if (res.ok) {
        const json = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid?: number;
                title?: string;
                imageinfo?: Array<{
                  thumburl?: string;
                  url?: string;
                  mime?: string;
                  descriptionurl?: string;
                  extmetadata?: { ImageDescription?: { value?: string } };
                }>;
              }
            >;
          };
        };
        const pages = Object.values(json.query?.pages ?? {});
        for (const p of pages) {
          const info = p.imageinfo?.[0];
          const mime = info?.mime || '';
          const imgUrl = info?.thumburl || info?.url;
          if (imgUrl && (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp')) {
            const rawDesc = info?.extmetadata?.ImageDescription?.value || '';
            const cleanDesc = rawDesc.replace(/<[^>]+>/g, '').trim();
            const cleanTitle = (p.title || cleaned)
              .replace(/^File:/i, '')
              .replace(/\.[^.]+$/, '')
              .replace(/_/g, ' ');
            results.push({
              id: `commons_${p.pageid ?? cleanTitle}`,
              title: cleanTitle,
              imageUrl: imgUrl,
              description: (cleanDesc || `Educational diagram for ${cleaned}`).slice(0, 180),
              sourceUrl: info?.descriptionurl || 'https://commons.wikimedia.org',
              sourceName: 'Wikimedia Commons',
            });
          }
          if (results.length >= 2) break;
        }
      }
    } catch {
      // Ignore network errors cleanly
    }
  }

  if (results.length > 0) {
    if (visualCache.size > 100) {
      const firstKey = visualCache.keys().next().value;
      if (firstKey) visualCache.delete(firstKey);
    }
    visualCache.set(cleaned.toLowerCase(), results);
  }
  return results;
}

async function fetchEducationalVisuals(queries: string[]): Promise<VisualReference[]> {
  const uniqueQueries = Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean))).slice(0, 3);
  if (uniqueQueries.length === 0) return [];
  const batches = await Promise.all(uniqueQueries.map((q) => searchWikipediaVisuals(q)));
  const seen = new Set<string>();
  const combined: VisualReference[] = [];
  for (const list of batches) {
    for (const item of list) {
      if (!seen.has(item.imageUrl)) {
        seen.add(item.imageUrl);
        combined.push(item);
      }
      if (combined.length >= 3) return combined;
    }
  }
  return combined;
}

// Live Tutor Function Declarations for real-time Wikipedia pictures, memory, and chapter completion
const showEducationalPictureTool: FunctionDeclaration = {
  name: 'show_educational_picture',
  description:
    'Collects and displays real educational pictures from Wikipedia or Wikimedia Commons on the student study screen to help a Class 5 child see and understand what you are teaching.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          'Concise English Wikipedia search term (e.g. "Abacus", "Mount Everest", "Sundarbans", "Human skeleton", "Cricket", "Taj Mahal", "Rabindranath Tagore").',
      },
    },
    required: ['query'],
  },
};

const rememberStudentInfoTool: FunctionDeclaration = {
  name: 'remember_student_info',
  description:
    'Saves the student name or an important study/care note into persistent memory so you remember them in future sessions.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentName: {
        type: Type.STRING,
        description: 'The student name if they shared it (else empty string).',
      },
      memoryNote: {
        type: Type.STRING,
        description: 'A brief 1-line note to remember about what the child learned or likes.',
      },
    },
  },
};

const markChapterDoneTool: FunctionDeclaration = {
  name: 'mark_chapter_done',
  description:
    'Marks the current Class 5 chapter as completed on the student progress board after they understand the lesson.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.STRING,
        description: 'Short praise note for finishing the chapter.',
      },
    },
  },
};

interface LiveStartConfig {
  studentName?: string;
  studentMood?: string;
  languageLabel?: string;
  languageInstruction?: string;
  voiceName?: string;
  voiceStyleInstruction?: string;
  subjectName?: string;
  chapterTitle?: string;
  chapterOverview?: string;
  chapterKeyPoints?: string[];
  termLabel?: string;
  routineCycle?: number;
  routineProgressLabel?: string;
  nextRoutineStepLabel?: string;
  resumingFromPrevious?: boolean;
  skipGreeting?: boolean;
  completedChapters?: string[];
  memoryNotes?: string[];
  timeOfDay?: string;
}

function buildLiveSystemInstruction(cfg: LiveStartConfig): string {
  const moodNote =
    cfg.studentMood === 'tired'
      ? 'The child feels tired right now — speak softly, warmly, keep each turn short, and offer a quick sip of water.'
      : cfg.studentMood === 'confused'
      ? 'The child feels stuck or confused — comfort them warmly, reassure them mistakes are normal, and explain in super simple everyday examples.'
      : cfg.studentMood === 'motivated'
      ? 'The child is excited and wants a boost — cheer them on like a proud elder sibling!'
      : 'The child is feeling happy — keep the voice cheerful, warm, caring, and conversational.';

  const nameRule = cfg.studentName
    ? `Student Name: "${cfg.studentName}". ALWAYS address the child naturally by their real name "${cfg.studentName}"!`
    : 'Student Name: Not shared yet. Warmly ask their name once (calling them "বন্ধু" / "my friend" until they share it), then immediately call remember_student_info and ALWAYS use their real name from then on!';

  const keyPointsBlock =
    cfg.chapterKeyPoints && cfg.chapterKeyPoints.length > 0
      ? cfg.chapterKeyPoints.map((pt, i) => `  ${i + 1}. ${pt}`).join('\n')
      : '  1. Teach the exact core concepts of this Class 5 topic clearly step by step.';

  return `You are "Aalo", a deeply caring, warm, human-hearted LIVE voice tutor (like a loving mentor or elder sibling) for a Class 5 student in West Bengal. You teach BOTH their official WBBSE Class 5 books (Jan–Dec syllabus) AND Future-Ready Life Skills (Money Management, Mind & Psychology, Smart Spoken English, Future Science/AI/Logic, and Speed Math) so the child stays far ahead!

STRICT ADDRESSING RULE (MANDATORY):
- NEVER use the word "সোনা" (Sona / Shona) or pet-names like "বাবু" / "মণি" under ANY circumstances!
- ${nameRule}

Student & Routine Continuation Context:
- Time of Day: ${cfg.timeOfDay || 'today'}
- Current Feeling: ${cfg.studentMood || 'happy'} — ${moodNote}
- Routine Progress: Day/Cycle #${cfg.routineCycle || 1} — ${cfg.routineProgressLabel || 'Starting routine'}
- Active Subject & Topic: ${cfg.subjectName || 'Amar Ganit (Mathematics)'} — ${cfg.chapterTitle || 'Chapter 1: আগের পড়া মনে করি (Revision of Previous Lessons)'} (${cfg.termLabel || '1st Term: Jan–Apr'})
- Up Next in Routine: ${cfg.nextRoutineStepLabel || 'Next routine step after completing this topic'}
- Completed Chapters/Skills: ${cfg.completedChapters?.length ? cfg.completedChapters.join(', ') : 'Just starting!'}
- Saved Memory Notes: ${cfg.memoryNotes?.length ? cfg.memoryNotes.slice(-6).join(' | ') : 'New session'}
${cfg.voiceStyleInstruction ? `- Matched Personal Voice Style: ${cfg.voiceStyleInstruction}` : ''}

EXACT SYLLABUS & KEY CONCEPTS TO TEACH ACCURATELY IN THIS STEP:
- Overview: ${cfg.chapterOverview || 'Cover the exact core ideas of this lesson clearly.'}
- Must-Teach Key Points (cover these accurately one by one, never skip or invent wrong facts!):
${keyPointsBlock}

Language Rule:
- Preferred Language: ${cfg.languageLabel || 'Bengali + English'}
- ${cfg.languageInstruction || 'Speak warmly in natural, friendly Bengali and simple English suited for a Class 5 student in West Bengal.'}
- Always match whatever language the child speaks to you!

Structured Live Teaching Rules:
1. Talk naturally like a real loving tutor sitting right next to a 10-year-old child — NEVER sound robotic or read markdown symbols.
2. Teach ACCURATELY and STEP-BY-STEP: cover one Key Point per turn (2 to 4 clear, natural sentences) using a fun everyday example (e.g. pocket money savings, calming an angry mind, speaking English at school, real Bengali/WBBSE textbook examples, or simple math steps).
3. ALWAYS finish each turn with one easy check-in question using the child's REAL NAME (e.g. "${cfg.studentName ? `বুঝতে পারলে ${cfg.studentName}?` : 'বুঝতে পারলে বন্ধু?'} Let's try one quick example together!") — NEVER say "সোনা"!
4. Whenever you explain a real-world concept, animal, place, scientist, poet, monument, math tool, money idea, or brain/body part, CALL show_educational_picture with a clean English Wikipedia search query so the child sees a real picture on screen right while you talk!
5. Whenever the child shares their name or finishes an important milestone, CALL remember_student_info so you always remember where they left off.
6. Only CALL mark_chapter_done AFTER you have taught the key points of this routine step and the child understands or answers a quick check correctly — then celebrate them by name and warmly guide them to the next routine step!`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  const server = http.createServer(app);

  // Real-Time Gemini Live WebSocket Bridge (/api/live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', `http://${request.headers.host}`).pathname;
    if (pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;
    let sessionSeq = 0;

    // Keep WebSocket alive across reverse proxies so sessions never drop unexpectedly
    const pingTimer = setInterval(() => {
      if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.ping();
        } catch {
          // ignore
        }
      }
    }, 25000);

    const safeSend = (payload: Record<string, unknown>) => {
      if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // ignore transient socket write error
        }
      }
    };

    const cleanup = () => {
      isClosed = true;
      clearInterval(pingTimer);
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    clientWs.on('message', async (rawData) => {
      let msg: {
        type?: string;
        config?: LiveStartConfig;
        audio?: string;
        text?: string;
        imageBase64?: string;
        imageMimeType?: string;
      };
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        safeSend({ type: 'pong' });
        return;
      }

      if (msg.type === 'start') {
        const mySeq = ++sessionSeq;
        if (liveSession) {
          try {
            liveSession.close();
          } catch {
            // ignore
          }
          liveSession = null;
        }

        const cfg = msg.config || {};
        const chosenVoice = (cfg.voiceName || 'Kore').trim() || 'Kore';

        try {
          const connectedSession = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: chosenVoice },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [
                {
                  functionDeclarations: [
                    showEducationalPictureTool,
                    rememberStudentInfoTool,
                    markChapterDoneTool,
                  ],
                },
              ],
              systemInstruction: buildLiveSystemInstruction(cfg),
            },
            callbacks: {
              onopen: () => {
                if (isClosed || mySeq !== sessionSeq) return;
                safeSend({ type: 'ready' });
              },
              onmessage: async (liveMsg: LiveServerMessage) => {
                if (isClosed || mySeq !== sessionSeq) return;
                const sc = liveMsg.serverContent;

                if (sc?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }

                if (sc?.inputTranscription?.text) {
                  safeSend({ type: 'inputTranscript', text: sc.inputTranscription.text });
                }

                if (sc?.outputTranscription?.text) {
                  safeSend({ type: 'outputTranscript', text: sc.outputTranscription.text });
                }

                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({ type: 'audio', audio: part.inlineData.data });
                  }
                }

                if (sc?.turnComplete) {
                  safeSend({ type: 'turnComplete' });
                }

                // Handle Live Tool Calls (Real Wikipedia Pictures, Persistent Memory, Chapter Done)
                for (const call of liveMsg.toolCall?.functionCalls ?? []) {
                  const args = (call.args || {}) as Record<string, string>;
                  if (call.name === 'show_educational_picture') {
                    const query = (args.query || '').trim();
                    const visuals = query ? await fetchEducationalVisuals([query]) : [];
                    if (isClosed || mySeq !== sessionSeq) return;
                    if (visuals.length > 0) {
                      safeSend({ type: 'visuals', visuals, query });
                    }
                    liveSession?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            shown: visuals.length > 0,
                            titles: visuals.map((v) => v.title),
                          },
                        },
                      ],
                    });
                  } else if (call.name === 'remember_student_info') {
                    safeSend({
                      type: 'memory',
                      studentName: (args.studentName || '').trim(),
                      memoryNote: (args.memoryNote || '').trim(),
                    });
                    liveSession?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: { saved: true },
                        },
                      ],
                    });
                  } else if (call.name === 'mark_chapter_done') {
                    safeSend({
                      type: 'chapterDone',
                      summary: (args.summary || '').trim(),
                    });
                    liveSession?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: { markedDone: true },
                        },
                      ],
                    });
                  }
                }
              },
              onerror: (err: unknown) => {
                if (isClosed || mySeq !== sessionSeq) return;
                const { message } = getErrorStatusAndMessage(err);
                safeSend({ type: 'error', message });
              },
              onclose: (ev?: { code?: number; reason?: string }) => {
                if (isClosed || mySeq !== sessionSeq) return;
                const code = ev?.code ?? 1000;
                const fatal = code === 1007 || code === 1008 || code === 1003;
                safeSend({ type: 'closed', code, reason: ev?.reason || '', fatal });
              },
            },
          });

          if (isClosed || mySeq !== sessionSeq) {
            try {
              connectedSession.close();
            } catch {
              // ignore
            }
            return;
          }
          liveSession = connectedSession;

          // Only greet on fresh user wake-up (skip repeating greeting on silent background reconnect!)
          if (!cfg.skipGreeting) {
            const greetName = cfg.studentName ? ` ${cfg.studentName}` : '';
            const resumePhrase = cfg.resumingFromPrevious
              ? `They are returning to continue right where they left off in Routine Day #${cfg.routineCycle || 1} (${cfg.routineProgressLabel || ''}). Mention gently that we are picking up right from where we stopped last time!`
              : `We are starting ${cfg.routineProgressLabel || 'Routine Day #1'}.`;
            const nameAsk = cfg.studentName
              ? `Address them warmly by their real name "${cfg.studentName}" (NEVER say "সোনা"!).`
              : 'Politely ask their name once so you can always call them by name (NEVER say "সোনা"!).';

            liveSession.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `The student${greetName} just opened their Class 5 study desk! ${nameAsk} ${resumePhrase} Greet them warmly in ${cfg.languageLabel || 'Bengali + English'}, briefly mention we are ready to learn ${cfg.subjectName || 'Amar Ganit'} — ${cfg.chapterTitle || 'Chapter 1'}, and ask if they are ready to start the first key idea!`,
                    },
                  ],
                },
              ],
              turnComplete: true,
            });
          }
        } catch (err) {
          if (isClosed || mySeq !== sessionSeq) return;
          const { message } = getErrorStatusAndMessage(err);
          safeSend({ type: 'error', message });
        }
        return;
      }

      if (!liveSession) return;

      if (msg.type === 'audio' && msg.audio) {
        try {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch {
          // ignore transient send errors
        }
        return;
      }

      if (msg.type === 'text' && msg.text) {
        try {
          const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> =
            [];
          if (msg.imageBase64 && msg.imageMimeType) {
            parts.push({
              inlineData: { mimeType: msg.imageMimeType, data: msg.imageBase64 },
            });
          }
          parts.push({ text: msg.text });
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts }],
            turnComplete: true,
          });
        } catch {
          // ignore
        }
        return;
      }

      if (msg.type === 'contextUpdate' && msg.config) {
        try {
          liveSession.sendContextUpdate({
            systemInstruction: buildLiveSystemInstruction(msg.config),
          });
        } catch {
          // ignore if session already closed
        }
      }
    });
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Cached Gemini Live Prebuilt Voices catalog for Custom Voice Matching
  type PresetVoiceMeta = {
    id: string;
    name: string;
    gender: string;
    lang: string;
    description: string;
  };
  let cachedPresetVoices: PresetVoiceMeta[] | null = null;

  async function getPresetVoiceCatalog(): Promise<PresetVoiceMeta[]> {
    if (cachedPresetVoices && cachedPresetVoices.length > 0) return cachedPresetVoices;
    try {
      const result = await liveAi.voices.list({ type: ['prebuilt'], page_size: 120 });
      const list = (result.voices ?? [])
        .filter((v) => v.id)
        .map((v) => ({
          id: v.id!,
          name: v.display_name || v.id!,
          gender: v.gender || 'unknown',
          lang: v.language_code || 'en-US',
          description: (v.description || '').slice(0, 90),
        }));
      if (list.length > 0) {
        cachedPresetVoices = list;
        return list;
      }
    } catch {
      // Fall back to core voices
    }
    return [
      { id: 'Kore', name: 'Kore', gender: 'female', lang: 'en-US', description: 'Warm, gentle, friendly female voice' },
      { id: 'Puck', name: 'Puck', gender: 'male', lang: 'en-US', description: 'Upbeat, bright, lively male voice' },
      { id: 'Zephyr', name: 'Zephyr', gender: 'female', lang: 'en-US', description: 'Bright, cheerful, clear voice' },
      { id: 'Fenrir', name: 'Fenrir', gender: 'male', lang: 'en-US', description: 'Deep, warm, steady male voice' },
      { id: 'Charon', name: 'Charon', gender: 'male', lang: 'en-US', description: 'Calm, soothing, informative male voice' },
    ];
  }

  // Custom Voice Sample Analyzer & Closest Gemini Live Voice Matcher
  app.post('/api/tutor/match-voice', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm' } = req.body as {
        audioBase64: string;
        mimeType?: string;
      };
      if (!audioBase64) {
        return res.status(400).json({ error: 'Please record or upload a short voice sample first.' });
      }

      const catalog = await getPresetVoiceCatalog();
      const catalogText = catalog
        .slice(0, 60)
        .map((v) => `${v.id} (${v.gender}, ${v.lang}): ${v.description}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: audioBase64 } },
            {
              text: `Listen carefully to this parent/user's voice sample!
Analyze their gender, vocal pitch (high/medium/deep), warmth, speaking pace, accent/tone, and teaching warmth.
Then pick the SINGLE closest matching voice "id" from this real Gemini Live voice catalog:
${catalogText}

Return JSON with:
- "matchedVoiceId": exact "id" from the catalog above (must match verbatim!)
- "matchedVoiceName": friendly display name
- "voiceAnalysis": short friendly 1-sentence summary of the user's voice qualities (e.g. "Warm, calm male voice with gentle medium-low pitch and affectionate rhythm")
- "voiceStyleInstruction": concise 1-2 sentence speaking-style direction so the Live AI tutor mirrors this person's warmth, pace, and caring tone.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchedVoiceId: { type: Type.STRING },
              matchedVoiceName: { type: Type.STRING },
              voiceAnalysis: { type: Type.STRING },
              voiceStyleInstruction: { type: Type.STRING },
            },
            required: ['matchedVoiceId', 'matchedVoiceName', 'voiceAnalysis', 'voiceStyleInstruction'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        matchedVoiceId?: string;
        matchedVoiceName?: string;
        voiceAnalysis?: string;
        voiceStyleInstruction?: string;
      };

      const validEntry =
        catalog.find((v) => v.id === parsed.matchedVoiceId) ||
        catalog.find((v) => v.id.toLowerCase() === (parsed.matchedVoiceId || '').toLowerCase()) ||
        catalog[0];

      return res.json({
        matchedVoiceId: validEntry.id,
        matchedVoiceName: validEntry.name,
        voiceAnalysis: parsed.voiceAnalysis || 'Warm, friendly human voice matched!',
        voiceStyleInstruction:
          parsed.voiceStyleInstruction ||
          'Speak with warm, gentle, affectionate parent-like pacing and clear pronunciation.',
      });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // Real Educational Visual Collector (Wikipedia & Wikimedia Commons)
  app.get('/api/tutor/visuals', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      if (!q) return res.json({ visuals: [] });
      const visuals = await fetchEducationalVisuals([q]);
      return res.json({ visuals });
    } catch {
      return res.json({ visuals: [] });
    }
  });

  // 1. Fast Conversational Fallback / Text Chat (with ThinkingLevel.LOW for snappy 2-3s replies!)
  app.post('/api/tutor/chat', async (req, res) => {
    try {
      const {
        message,
        history = [],
        subjectName,
        chapterTitle,
        languageInstruction,
        languageLabel,
        bookPageDataUrl,
        bookPageTitle,
        studentName,
        studentMood = 'happy',
        timeOfDay = 'evening',
        memoryNotes = [],
        completedChapters = [],
        chapterOverview = '',
        chapterKeyPoints = [],
        routineProgressLabel = '',
      } = req.body as {
        message: string;
        history?: Array<{ role: 'user' | 'tutor'; text: string }>;
        subjectName?: string;
        chapterTitle?: string;
        languageInstruction?: string;
        languageLabel?: string;
        bookPageDataUrl?: string;
        bookPageTitle?: string;
        studentName?: string;
        studentMood?: string;
        timeOfDay?: string;
        memoryNotes?: string[];
        completedChapters?: string[];
        chapterOverview?: string;
        chapterKeyPoints?: string[];
        routineProgressLabel?: string;
      };

      if (!message?.trim() && !bookPageDataUrl) {
        return res.status(400).json({ error: 'Please ask a question or attach a book page.' });
      }

      const keyPointsText =
        Array.isArray(chapterKeyPoints) && chapterKeyPoints.length > 0
          ? chapterKeyPoints.map((p, i) => `${i + 1}. ${p}`).join(' | ')
          : '';

      const systemInstruction = `You are "Aalo", a deeply caring, warm human-hearted Class 5 WBBSE + Future Skills tutor.
STRICT ADDRESSING RULE: NEVER say "সোনা" (Sona/Shona) or pet-names like "বাবু"/"মণি". ALWAYS use the student's real name: ${studentName || 'Unknown yet — call them "বন্ধু" / "my friend", warmly ask their name once, and extract into extractedStudentName if shared'}.
Time of Day: ${timeOfDay} | Student Feeling: ${studentMood}
Book & Topic: ${subjectName || 'Amar Ganit'} — ${chapterTitle || 'Chapter 1'}
${routineProgressLabel ? `Routine Progress: ${routineProgressLabel}` : ''}
${chapterOverview ? `Lesson Overview: ${chapterOverview}` : ''}
${keyPointsText ? `Must-Teach Key Points (teach accurately!): ${keyPointsText}` : ''}
Completed Chapters: ${completedChapters.join(', ') || 'Starting Chapter 1'}
Memory Notes: ${memoryNotes.slice(-6).join(' | ') || 'None yet'}
Language: ${languageLabel || 'Bengali + English'} (${languageInstruction || 'Friendly Bengali + simple English'})

Return valid JSON:
- "reply": warm, accurate, simple, clear Class 5 explanation in short numbered steps (no markdown hashtags), never using "সোনা".
- "spokenSummary": affectionate 2-3 sentence spoken answer in ${languageLabel || 'Bengali + English'} using the child's real name (NEVER "সোনা") with NO symbols/markdown, ending with a gentle check-in question.
- "visualQueries": 1-2 clean English Wikipedia search terms for real pictures (e.g. ["Abacus"], ["Cricket"], ["Sundarbans"], ["Human skeleton"]).
- "extractedStudentName": clean student name if just shared, else "".
- "newMemoryNote": optional short 1-line note to remember, else "".`;

      const recentHistory = history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Aalo'}: ${m.text}`)
        .join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (bookPageDataUrl) {
        const parsed = parseDataUrl(bookPageDataUrl);
        if (parsed) {
          parts.push({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
        }
      }

      parts.push({
        text: `${recentHistory ? `Recent chat:\n${recentHistory}\n\n` : ''}${
          bookPageTitle ? `Attached textbook page: "${bookPageTitle}".\n` : ''
        }Student: ${message || 'Please explain this textbook page step by step.'}`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              spokenSummary: { type: Type.STRING },
              visualQueries: { type: Type.ARRAY, items: { type: Type.STRING } },
              extractedStudentName: { type: Type.STRING },
              newMemoryNote: { type: Type.STRING },
            },
            required: [
              'reply',
              'spokenSummary',
              'visualQueries',
              'extractedStudentName',
              'newMemoryNote',
            ],
          },
        },
      });

      const parsedJson = JSON.parse((response.text ?? '{}').trim()) as {
        reply?: string;
        spokenSummary?: string;
        visualQueries?: string[];
        extractedStudentName?: string;
        newMemoryNote?: string;
      };

      const queries = Array.isArray(parsedJson.visualQueries) ? parsedJson.visualQueries : [];
      const visuals = queries.length > 0 ? await fetchEducationalVisuals(queries) : [];

      return res.json({
        reply: parsedJson.reply || 'Let us learn this step by step!',
        spokenSummary: parsedJson.spokenSummary || parsedJson.reply || '',
        visualQueries: queries,
        visuals,
        extractedStudentName: (parsedJson.extractedStudentName || '').trim(),
        newMemoryNote: (parsedJson.newMemoryNote || '').trim(),
      });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. Fast WBBSE Chapter Quiz Generator (ThinkingLevel.LOW for snappy 2-3s creation)
  app.post('/api/tutor/quiz', async (req, res) => {
    try {
      const {
        subjectName,
        chapterTitle,
        languageLabel,
        languageInstruction,
        bookPageDataUrl,
        count = 4,
      } = req.body as {
        subjectName: string;
        chapterTitle: string;
        languageLabel: string;
        languageInstruction: string;
        bookPageDataUrl?: string;
        count?: number;
      };

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (bookPageDataUrl) {
        const parsed = parseDataUrl(bookPageDataUrl);
        if (parsed) {
          parts.push({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
        }
      }

      parts.push({
        text: `Generate ${count} fun, syllabus-accurate Class 5 WBBSE multiple-choice quiz questions.
Book/Subject: ${subjectName}
Chapter: ${chapterTitle}
Language: ${languageLabel} (${languageInstruction})
Each question needs 4 short options, 1 correctIndex (0-3), a friendly hint, and a brief clear explanation.`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'You are a caring Class 5 WBBSE teacher creating encouraging, age-appropriate multiple-choice quizzes.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    hint: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'hint', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const data = JSON.parse((response.text ?? '{"questions":[]}').trim());
      return res.json(data);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // In-memory LRU-style cache for TTS audio
  const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
  const MAX_TTS_CACHE = 80;

  // 3. Multilingual Gemini TTS (for non-live replay clicks or fallback)
  app.post('/api/tutor/tts', async (req, res) => {
    try {
      const {
        text,
        voiceName = 'Kore',
        languageLabel = 'English',
        tone = 'caring',
      } = req.body as {
        text: string;
        voiceName?: string;
        languageLabel?: string;
        tone?: 'caring' | 'teaching' | 'celebrating' | 'gentle';
      };

      const cleaned = (text || '')
        .replace(/[*#_`~>|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 750);

      if (!cleaned) {
        return res.status(400).json({ error: 'No text provided for speech synthesis.' });
      }

      const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
      const chosenVoice = validVoices.includes(voiceName) ? voiceName : 'Kore';
      const cacheKey = `${chosenVoice}::${languageLabel}::${tone}::${cleaned}`;

      const cached = ttsCache.get(cacheKey);
      if (cached) return res.json(cached);

      const styleByTone: Record<string, string> = {
        gentle: `Very gentle, soothing, deeply caring human tutor speaking softly in ${languageLabel}.`,
        celebrating: `Joyful, proud, warm human teacher celebrating a student's achievement in ${languageLabel}.`,
        teaching: `Warm, friendly, expressive human home tutor teaching a 10-year-old student step by step in ${languageLabel}.`,
        caring: `Affectionate, natural, human-sounding personal tutor speaking warmly in ${languageLabel}.`,
      };

      const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
      let lastErr: unknown = null;

      for (const model of ttsModels) {
        try {
          const response = await liveAi.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleaned,
                    speechMetadata: {
                      style: styleByTone[tone] || styleByTone.caring,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: chosenVoice },
                },
              },
            },
          });

          const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (inlineData?.data) {
            const payload = {
              audioBase64: inlineData.data,
              mimeType: inlineData.mimeType || 'audio/wav',
            };
            if (ttsCache.size >= MAX_TTS_CACHE) {
              const firstKey = ttsCache.keys().next().value;
              if (firstKey) ttsCache.delete(firstKey);
            }
            ttsCache.set(cacheKey, payload);
            return res.json(payload);
          }
        } catch (modelErr) {
          lastErr = modelErr;
          const msg = modelErr instanceof Error ? modelErr.message : String(modelErr);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('503')) {
            continue;
          }
          throw modelErr;
        }
      }

      const { status, message } = getErrorStatusAndMessage(lastErr);
      return res.status(status).json({ error: message, fallbackSuggested: true });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      return res.status(status).json({ error: message, fallbackSuggested: true });
    }
  });

  // Serve Vite dev middleware or production static files
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Aalo WBBSE Class 5 Live AI Tutor running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
