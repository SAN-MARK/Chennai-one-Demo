import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Dedicated module-scope clients configured with v1beta (SDK 3.x defaults to v1).
// Decisions API (/v1beta/decisions) and Live API (BidiGenerateContent) are v1beta-only.
const decisionsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasMapsKey: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
  });
});

// Server-side Geocoding REST proxy (avoids browser CORS trap CF1 and legacy JS Geocoder)
app.get('/api/maps/geocode', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid numeric lat and lng query params are required.' });
    return;
  }

  const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!mapsKey) {
    res.status(503).json({ error: 'Google Maps API key is not configured on the server.' });
    return;
  }

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('latlng', `${lat},${lng}`);
    url.searchParams.set('result_type', 'sublocality|neighborhood|locality');
    url.searchParams.set('language', 'en');
    url.searchParams.set('key', mapsKey);

    const apiRes = await fetch(url.toString());
    if (apiRes.status === 429) {
      res.status(429).json({ error: 'Google Maps quota exceeded', status: 'RESOURCE_EXHAUSTED' });
      return;
    }

    const data = (await apiRes.json()) as {
      status?: string;
      error_message?: string;
      results?: Array<{
        formatted_address?: string;
        address_components?: Array<{
          long_name?: string;
          types?: string[];
        }>;
      }>;
    };

    if (data.status === 'OVER_QUERY_LIMIT' || data.status === 'OVER_DAILY_LIMIT') {
      res.status(429).json({
        error: data.error_message || 'Google Maps quota exceeded',
        status: 'RESOURCE_EXHAUSTED',
      });
      return;
    }

    if (data.status !== 'OK' || !Array.isArray(data.results) || data.results.length === 0) {
      res.json({ areaName: null, formattedAddress: null, status: data.status || 'ZERO_RESULTS' });
      return;
    }

    const first = data.results[0];
    const components = first.address_components || [];
    const pickComponent = (type: string) =>
      components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.long_name;

    const areaName =
      pickComponent('sublocality_level_1') ||
      pickComponent('sublocality_level_2') ||
      pickComponent('neighborhood') ||
      pickComponent('sublocality') ||
      pickComponent('locality') ||
      first.formatted_address?.split(',')[0]?.trim() ||
      null;

    res.json({
      areaName,
      formattedAddress: first.formatted_address || null,
      status: data.status,
    });
  } catch (err) {
    console.error('Geocode proxy error:', err);
    res.status(502).json({ error: 'Failed to reach Google Geocoding service.' });
  }
});

// Decisions API endpoint (gemini-decision-2, v1beta, zero generated output tokens)
app.post('/api/decisions/evaluate', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const { mode = 'commute', text = '' } = req.body as {
    mode?: 'commute' | 'support';
    text?: string;
  };

  const trimmed = String(text || '').trim();
  if (trimmed.length < 4) {
    res.status(400).json({ error: 'Please enter a short trip description or issue note.' });
    return;
  }
  if (trimmed.length > 2000) {
    res.status(400).json({ error: 'Input text must be 2,000 characters or fewer.' });
    return;
  }

  try {
    if (mode === 'support') {
      const priorityCriteria = [
        'Low: general enquiry or routine feedback with no active trip impact.',
        'Moderate: minor inconvenience such as delayed timing or app confusion.',
        'High: active payment issue, double charge, or pass activation failure blocking commute.',
        'Critical: immediate safety concern, stranded passenger, or high-value lost item inside a moving bus.',
      ];

      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-2',
        input: [{ type: 'text', text: JSON.stringify({ commuter_report: trimmed }) }],
        questions: {
          department: {
            type: 'choice',
            instructions: 'Which MTC Chennai One support team should handle `commuter_report`?',
            criteria: {
              fare_refund: 'Ticket charge errors, double deductions, UPI or wallet refund issues.',
              pass_renewal: 'Monthly ₹1,000 pass activation, photo verification, validity, or renewal.',
              lost_item: 'Wallet, phone, keys, bag, or ID left behind on an MTC bus or at a stop.',
              route_timing: 'Bus frequency, late arrivals, stop skipping, route lookup, or diversion.',
              bus_safety: 'Rash driving, conductor behavior, overcrowding hazard, or emergency safety.',
              other: 'General feedback or topics outside these teams.',
            },
          },
          is_urgent: {
            type: 'noul',
            instructions:
              'Does `commuter_report` require same-day action (safety risk, lost valuables, or commuter currently unable to board/pay)?',
            criteria: {
              true_description: 'Active trip blocked, money lost, safety hazard, or item just lost.',
              false_description: 'Informational question, past feedback, or routine non-urgent request.',
            },
          },
          eligible_auto_ticket: {
            type: 'noul',
            instructions:
              'Can `commuter_report` be triaged automatically into a standard self-service queue without human safety review?',
          },
          priority_level: {
            type: 'score',
            instructions: 'Rate the operational urgency of `commuter_report` for MTC support triage.',
            criteria: priorityCriteria,
          },
        },
      });

      if (!result.answers) {
        res.status(400).json({
          error: 'The request could not be scored due to safety or content restrictions.',
          promptFeedback: result.prompt_feedback || null,
        });
        return;
      }

      res.json({
        mode: 'support',
        model: 'gemini-decision-2',
        answers: result.answers,
        rubricLength: priorityCriteria.length,
      });
      return;
    }

    // Default: 'commute' Smart MTC Bus Tier & Pass Advisor
    const comfortCriteria = [
      'Budget basic: shortest cheap hop where standing briefly on an Ordinary bus is fine.',
      'Balanced daily: regular commute suited for Express or standard city service.',
      'Comfort priority: longer ride, bags, heat, or rush-hour fatigue favouring Deluxe or AC.',
      'Maximum comfort: long IT corridor/airport trip or heavy stress strongly favouring Premium AC.',
    ];

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: [{ type: 'text', text: JSON.stringify({ trip_request: trimmed }) }],
      questions: {
        best_tier: {
          type: 'choice',
          instructions:
            'Which MTC Chennai bus service tier best matches `trip_request` considering budget, distance, comfort, luggage, heat, and urgency?',
          criteria: {
            ordinary: 'Lowest fare (₹5–₹15) for short local hops and budget-first riders.',
            express: 'Fewer stops, moderate fare (₹10–₹25), faster than ordinary for city corridors.',
            deluxe: 'Cushioned seats, moderate-higher fare, good for longer rides or comfort.',
            ac: 'Air-conditioned MTC bus (₹15–₹50) ideal for heat, OMR/IT parks, or tiring commutes.',
            premium_ac: 'Top comfort and speed for airport, long-distance, heavy luggage, or executive trips.',
          },
        },
        likely_crowded: {
          type: 'noul',
          instructions:
            'Does `trip_request` take place during peak rush hours (7:30–10:30 AM or 5:00–8:30 PM) or major crowded hubs (T. Nagar, Guindy, Tambaram, Koyambedu, Central, Medavakkam, Velachery, Sholinganallur)?',
          criteria: {
            true_description: 'Morning/evening office or school rush, or busy major Chennai transit hubs.',
            false_description: 'Off-peak midday, late night, or quiet short local hop.',
          },
        },
        recommend_monthly_pass: {
          type: 'noul',
          instructions:
            'Would the ₹1,000 unlimited monthly MTC pass likely save money or hassle for the commuter described in `trip_request`?',
          criteria: {
            true_description: 'Daily/regular commuter, college student, office worker, or multi-bus transfers.',
            false_description: 'One-off trip, occasional ride, airport-only travel, or short infrequent hop.',
          },
        },
        comfort_priority: {
          type: 'score',
          instructions:
            'Score how strongly `trip_request` prioritizes seating comfort, cooling, and low stress over minimum ticket fare.',
          criteria: comfortCriteria,
        },
      },
    });

    if (!result.answers) {
      res.status(400).json({
        error: 'The trip description could not be scored due to safety or content restrictions.',
        promptFeedback: result.prompt_feedback || null,
      });
      return;
    }

    res.json({
      mode: 'commute',
      model: 'gemini-decision-2',
      answers: result.answers,
      rubricLength: comfortCriteria.length,
    });
  } catch (err: unknown) {
    console.error('Decisions API error:', err);
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error ? err.message : 'Failed to evaluate request with Decisions API.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

// HTTP server + WebSocket bridge for Live Speech-to-Speech Translation (gemini-4-live-translate)
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/api/live-translate' });

const ALLOWED_LANGUAGES = new Set([
  'ta',
  'en',
  'hi',
  'te',
  'ml',
  'kn',
  'mr',
  'bn',
  'es',
  'fr',
  'de',
  'ja',
  'ar',
]);

wss.on('connection', (clientWs: WebSocket) => {
  let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let connecting = false;
  let closed = false;

  const safeSend = (payload: Record<string, unknown>) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  const cleanupSession = () => {
    if (session) {
      try {
        session.close();
      } catch {
        // Ignore already-closed errors
      }
      session = null;
    }
  };

  clientWs.on('message', async (raw) => {
    let msg: {
      type?: string;
      targetLanguageCode?: string;
      voiceName?: string;
      data?: string;
    };
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      safeSend({ type: 'error', message: 'Invalid message JSON.' });
      return;
    }

    if (msg.type === 'start') {
      if (session || connecting) return;
      if (!process.env.GEMINI_API_KEY) {
        safeSend({ type: 'error', message: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const rawLang = String(msg.targetLanguageCode || 'ta').toLowerCase().trim();
      const targetLanguageCode = ALLOWED_LANGUAGES.has(rawLang) ? rawLang : 'ta';
      const voiceName =
        typeof msg.voiceName === 'string' && msg.voiceName.trim().length > 0
          ? msg.voiceName.trim()
          : undefined;

      connecting = true;
      try {
        const liveSession = await liveAi.live.connect({
          model: 'gemini-4-live-translate',
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            translationConfig: {
              targetLanguageCode,
              echoTargetLanguage: false,
            },
            ...(voiceName
              ? {
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName },
                    },
                  },
                }
              : {}),
          },
          callbacks: {
            onopen: () => {
              if (!closed) {
                safeSend({ type: 'ready', targetLanguageCode });
              }
            },
            onmessage: (message: LiveServerMessage) => {
              if (closed) return;
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                });
              }
              if (content?.outputTranscription?.text) {
                safeSend({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                });
              }
              if (content?.interrupted) {
                safeSend({ type: 'interrupted' });
              }
              if (content?.turnComplete) {
                safeSend({ type: 'turnComplete' });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({
                    type: 'audio',
                    data: part.inlineData.data,
                  });
                }
              }
            },
            onerror: (err: unknown) => {
              console.error('Gemini Live translate session error:', err);
              safeSend({
                type: 'error',
                message:
                  err instanceof Error
                    ? err.message
                    : 'Live translation session encountered an error.',
              });
            },
            onclose: () => {
              session = null;
              safeSend({ type: 'closed' });
            },
          },
        });

        if (closed) {
          try {
            liveSession.close();
          } catch {
            // noop
          }
          return;
        }
        session = liveSession;
      } catch (err) {
        console.error('Failed to open live translation session:', err);
        safeSend({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Failed to connect to live translation service.',
        });
      } finally {
        connecting = false;
      }
      return;
    }

    if (msg.type === 'audio' && typeof msg.data === 'string' && session) {
      try {
        session.sendRealtimeInput({
          audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch (err) {
        console.error('sendRealtimeInput error:', err);
      }
      return;
    }

    if (msg.type === 'stop') {
      cleanupSession();
      safeSend({ type: 'closed' });
    }
  });

  clientWs.on('close', () => {
    closed = true;
    cleanupSession();
  });

  clientWs.on('error', () => {
    closed = true;
    cleanupSession();
  });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chennai One MTC server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
