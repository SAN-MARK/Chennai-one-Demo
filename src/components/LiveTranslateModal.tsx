import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Languages, Mic, MicOff, Volume2, X } from 'lucide-react';

interface LiveTranslateModalProps {
  onClose: () => void;
}

const TARGET_LANGUAGES = [
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'ml', label: 'Malayalam (മലയാളം)' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ja', label: 'Japanese' },
];

const VOICE_OPTIONS = [
  { id: '', label: 'Mirror Speaker (Default)' },
  { id: 'Kore', label: 'Kore (Clear)' },
  { id: 'Puck', label: 'Puck (Warm)' },
  { id: 'Zephyr', label: 'Zephyr (Neutral)' },
  { id: 'Charon', label: 'Charon (Deep)' },
];

function float32ToInt16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToInt16Float32(b64: string): Float32Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

type SessionState = 'idle' | 'connecting' | 'live' | 'error';

export default function LiveTranslateModal({ onClose }: LiveTranslateModalProps) {
  const [targetLang, setTargetLang] = useState('ta');
  const [voiceName, setVoiceName] = useState('');
  const [status, setStatus] = useState<SessionState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inputLines, setInputLines] = useState<string[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isLiveRef = useRef<boolean>(false);

  const stopPlaybackQueue = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // noop
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  };

  const playPcm24kChunk = (b64: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const samples = base64ToInt16Float32(b64);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const teardown = () => {
    isLiveRef.current = false;
    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'stop' }));
        } catch {
          // noop
        }
      }
      ws.close();
    }
  };

  useEffect(() => {
    return () => {
      teardown();
    };
  }, []);

  const handleStart = async () => {
    teardown();
    setErrorMsg(null);
    setInputLines([]);
    setOutputLines([]);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-translate`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            targetLanguageCode: targetLang,
            ...(voiceName ? { voiceName } : {}),
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          isLiveRef.current = true;
          setStatus('live');

          // Start 16kHz PCM microphone streaming once Gemini Live session is ready
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (!isLiveRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
              return;
            }
            const channel = e.inputBuffer.getChannelData(0);
            const b64 = float32ToInt16Base64(channel);
            wsRef.current.send(JSON.stringify({ type: 'audio', data: b64 }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          playPcm24kChunk(msg.data);
          return;
        }

        if (msg.type === 'interrupted') {
          stopPlaybackQueue();
          return;
        }

        if (msg.type === 'inputTranscript' && msg.text) {
          setInputLines((prev) => [...prev.slice(-7), msg.text!]);
          return;
        }

        if (msg.type === 'outputTranscript' && msg.text) {
          setOutputLines((prev) => [...prev.slice(-7), msg.text!]);
          return;
        }

        if (msg.type === 'error') {
          setErrorMsg(msg.message || 'Live translation error.');
          setStatus('error');
          teardown();
          return;
        }

        if (msg.type === 'closed') {
          if (isLiveRef.current) {
            isLiveRef.current = false;
            setStatus('idle');
          }
        }
      };

      ws.onerror = () => {
        setErrorMsg('Unable to connect to the live translation bridge.');
        setStatus('error');
        teardown();
      };

      ws.onclose = () => {
        if (isLiveRef.current) {
          isLiveRef.current = false;
          setStatus('idle');
        }
      };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access is required for live translation.';
      setErrorMsg(msg);
      setStatus('error');
      teardown();
    }
  };

  const handleStop = () => {
    teardown();
    setStatus('idle');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end"
      onClick={() => {
        teardown();
        onClose();
      }}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[88%] bg-white rounded-t-[28px] flex flex-col overflow-hidden shadow-2xl text-slate-900"
      >
        {/* Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-slate-100 shrink-0">
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-rose-50 text-[#e11d48] flex items-center justify-center">
                <Languages className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-bold text-slate-900 leading-tight">
                  Live Voice Translator
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Real-time speech translation for MTC trips
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                teardown();
                onClose();
              }}
              aria-label="Close Live Translator"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4 pb-8">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Translate To
              </span>
              <select
                value={targetLang}
                disabled={status === 'live' || status === 'connecting'}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-semibold text-slate-900 focus:outline-none focus:border-rose-500 disabled:opacity-60"
              >
                {TARGET_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Voice
              </span>
              <select
                value={voiceName}
                disabled={status === 'live' || status === 'connecting'}
                onChange={(e) => setVoiceName(e.target.value)}
                className="w-full h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-semibold text-slate-900 focus:outline-none focus:border-rose-500 disabled:opacity-60"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id || 'mirror'} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Primary Mic Action */}
          <div className="flex flex-col items-center py-3 space-y-3">
            <button
              type="button"
              onClick={status === 'live' || status === 'connecting' ? handleStop : handleStart}
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all cursor-pointer ${
                status === 'live'
                  ? 'bg-rose-600 text-white ring-8 ring-rose-100'
                  : status === 'connecting'
                    ? 'bg-amber-500 text-white ring-8 ring-amber-100'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
              aria-label={status === 'live' ? 'Stop live translation' : 'Start live translation'}
            >
              {status === 'live' ? (
                <MicOff className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>
            <p className="text-[13px] font-semibold text-slate-700">
              {status === 'live'
                ? 'Listening & translating live — tap to stop'
                : status === 'connecting'
                  ? 'Connecting audio session...'
                  : 'Tap microphone and speak naturally'}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-800 text-[12.5px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <p className="leading-snug">{errorMsg}</p>
            </div>
          )}

          {/* Live Transcript Panels */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 min-h-[76px]">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Heard Speech
              </div>
              {inputLines.length > 0 ? (
                <p className="text-[13.5px] text-slate-800 leading-relaxed">
                  {inputLines.join(' ')}
                </p>
              ) : (
                <p className="text-[12px] text-slate-400">
                  Original spoken words appear here...
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-rose-50/60 border border-rose-100 p-3.5 min-h-[84px]">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700 mb-1.5 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                <span>
                  Translated Audio (
                  {TARGET_LANGUAGES.find((l) => l.code === targetLang)?.label || targetLang})
                </span>
              </div>
              {outputLines.length > 0 ? (
                <p className="text-[14px] font-semibold text-slate-900 leading-relaxed">
                  {outputLines.join(' ')}
                </p>
              ) : (
                <p className="text-[12px] text-rose-400">
                  Translated speech plays aloud and appears here...
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
