import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Gauge,
  Loader2,
  Scale,
  Sparkles,
  X,
} from 'lucide-react';

interface NoulAnswer {
  type: 'noul';
  noul: number;
  confidence: number;
}

interface ChoiceAnswer {
  type: 'choice';
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

interface ScoreAnswer {
  type: 'score';
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
}

interface EvaluateResponse {
  mode: 'commute' | 'support';
  model: string;
  rubricLength: number;
  answers: Record<string, NoulAnswer | ChoiceAnswer | ScoreAnswer | undefined>;
}

interface SmartCommuteScorerProps {
  onClose: () => void;
}

const COMMUTE_EXAMPLES = [
  'Daily office trip from Medavakkam to Siruseri IT Park at 8:30 AM with laptop bag in summer heat.',
  'Quick 2-stop hop from Sithalapakkam to Perumbakkam market in the afternoon, cheapest fare.',
  'Airport trip from Tambaram with two heavy suitcases during evening rush hour.',
];

const SUPPORT_EXAMPLES = [
  '₹19 was deducted twice via UPI for my 51B ticket ten minutes ago, still no refund.',
  'I left my black wallet on bus 99A near Gowrivakkam around 9:15 AM today.',
  'What time does the first bus 95 leave East Tambaram on Sundays?',
];

const LABEL_MAP: Record<string, string> = {
  ordinary: 'Ordinary Bus',
  express: 'Express Bus',
  deluxe: 'Deluxe Bus',
  ac: 'AC Bus',
  premium_ac: 'Premium AC',
  fare_refund: 'Fare & Refunds',
  pass_renewal: 'Pass Renewal Desk',
  lost_item: 'Lost & Found',
  route_timing: 'Routes & Timings',
  bus_safety: 'Safety Desk',
  other: 'General Help',
};

function formatLabel(key: string): string {
  return LABEL_MAP[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function pct(val: number): string {
  return `${Math.round(Math.max(0, Math.min(1, val)) * 100)}%`;
}

export default function SmartCommuteScorer({ onClose }: SmartCommuteScorerProps) {
  const [mode, setMode] = useState<'commute' | 'support'>('commute');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluateResponse | null>(null);

  const examples = mode === 'commute' ? COMMUTE_EXAMPLES : SUPPORT_EXAMPLES;

  const handleEvaluate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 4) {
      setError('Enter a short description (at least 4 characters).');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/decisions/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, text: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || `Request failed (${res.status}).`);
        return;
      }

      setResult(data as EvaluateResponse);
    } catch {
      setError('Network error while connecting to the scoring service.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: 'commute' | 'support') => {
    setMode(next);
    setText('');
    setResult(null);
    setError(null);
  };

  const choiceKey = mode === 'commute' ? 'best_tier' : 'department';
  const scoreKey = mode === 'commute' ? 'comfort_priority' : 'priority_level';
  const noulEntries =
    mode === 'commute'
      ? [
          { key: 'likely_crowded', label: 'Peak Rush / Crowded Route' },
          { key: 'recommend_monthly_pass', label: '₹1,000 Monthly Pass Recommended' },
        ]
      : [
          { key: 'is_urgent', label: 'Same-Day Urgent Action' },
          { key: 'eligible_auto_ticket', label: 'Auto-Ticket Eligible' },
        ];

  const choiceAnswer = result?.answers?.[choiceKey] as ChoiceAnswer | undefined;
  const scoreAnswer = result?.answers?.[scoreKey] as ScoreAnswer | undefined;

  const sortedProbs = choiceAnswer?.probabilities
    ? Object.entries(choiceAnswer.probabilities).sort(([, a], [, b]) => b - a)
    : [];

  const maxScoreIdx = Math.max(1, (result?.rubricLength || 4) - 1);
  const scoreNormalized = scoreAnswer ? scoreAnswer.score / maxScoreIdx : 0;
  const topScoreLevelKey = scoreAnswer?.probabilities
    ? Object.entries(scoreAnswer.probabilities).sort(([, a], [, b]) => b - a)[0]?.[0]
    : undefined;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end"
      onClick={onClose}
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
        <div className="px-5 pt-3 pb-3 border-b border-slate-100 shrink-0">
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Scale className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-bold text-slate-900 leading-tight">
                  Smart Sort &amp; Score
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Calibrated commute advice &amp; issue triage
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Smart Sort and Score"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mt-3">
            <button
              type="button"
              onClick={() => switchMode('commute')}
              className={`py-2 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
                mode === 'commute'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bus Tier Advisor
            </button>
            <button
              type="button"
              onClick={() => switchMode('support')}
              className={`py-2 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
                mode === 'support'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Issue Triage
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4 pb-8">
          <form onSubmit={handleEvaluate} className="space-y-3">
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'commute'
                  ? 'Describe your Chennai bus trip (origin, destination, time, bags, budget)...'
                  : 'Describe your MTC ticket, pass, lost item, or route issue...'
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white resize-none transition-colors"
            />

            {/* Quick Example Chips */}
            <div className="flex flex-wrap gap-1.5">
              {examples.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setText(ex);
                    setError(null);
                  }}
                  className="text-left text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg px-2.5 py-1.5 leading-snug cursor-pointer"
                >
                  Example {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || text.trim().length < 4}
              className="w-full h-[46px] rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-[13.5px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Scoring...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{mode === 'commute' ? 'Score Best Bus Option' : 'Sort & Prioritize Issue'}</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-800 text-[12.5px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          {result && (
            <div className="space-y-3.5">
              {/* Primary Choice Card */}
              {choiceAnswer && choiceAnswer.type === 'choice' && (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700">
                        {mode === 'commute' ? 'Recommended Service' : 'Assigned Desk'}
                      </span>
                      <h4 className="text-[17px] font-extrabold text-slate-900 flex items-center gap-1.5 mt-0.5">
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                        {formatLabel(choiceAnswer.choice)}
                      </h4>
                    </div>
                    <span className="text-[12px] font-bold tabular-nums text-indigo-800 bg-white px-2.5 py-1 rounded-lg border border-indigo-100">
                      {pct(choiceAnswer.confidence)} sure
                    </span>
                  </div>

                  {/* Option probability distribution */}
                  <div className="space-y-1.5 pt-1">
                    {sortedProbs.slice(0, 4).map(([opt, prob]) => (
                      <div key={opt} className="space-y-0.5">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                          <span>{formatLabel(opt)}</span>
                          <span className="tabular-nums">{pct(prob)}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              opt === choiceAnswer.choice ? 'bg-indigo-600' : 'bg-indigo-200'
                            }`}
                            style={{ width: pct(prob) }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Yes/No Calibrated Probability Gates (noul) */}
              <div className="grid grid-cols-1 gap-2.5">
                {noulEntries.map(({ key, label }) => {
                  const ans = result.answers?.[key] as NoulAnswer | undefined;
                  if (!ans || ans.type !== 'noul') return null;
                  const isYes = ans.noul >= 0.5;
                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-slate-800">{label}</span>
                        <span
                          className={`text-[11.5px] font-bold tabular-nums ${
                            isYes ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          {isYes ? 'Yes' : 'No'} · {pct(ans.noul)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isYes ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                          style={{ width: pct(ans.noul) }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ordered Rubric Score */}
              {scoreAnswer && scoreAnswer.type === 'score' && (
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-bold text-slate-900 flex items-center gap-1.5">
                      <Gauge className="w-4 h-4 text-amber-600" />
                      {mode === 'commute' ? 'Comfort Priority Score' : 'Urgency Rubric Score'}
                    </span>
                    <span className="text-[14px] font-extrabold text-slate-900 tabular-nums">
                      {scoreAnswer.score.toFixed(2)} / {maxScoreIdx}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 transition-all"
                      style={{ width: pct(scoreNormalized) }}
                    />
                  </div>
                  {topScoreLevelKey && scoreAnswer.legend?.[topScoreLevelKey] && (
                    <p className="text-[11.5px] text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-800">Level {topScoreLevelKey}: </span>
                      {scoreAnswer.legend[topScoreLevelKey]}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
