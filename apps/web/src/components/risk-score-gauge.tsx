'use client';

import { riskColor } from '@/lib/utils';
import type { RiskFactor } from '@bri/shared';
import { formatFactorName } from '@bri/shared';

interface Props {
  score: number;
  category: string;
  factors: RiskFactor[];
  showHistory?: boolean;
  history?: Array<{ score: number; category: string; computedAt: string }>;
  compact?: boolean;
}

export function RiskScoreGauge({
  score,
  category,
  factors,
  showHistory,
  history,
  compact,
}: Props) {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;
  const stroke =
    score >= 75 ? '#ef4444' : score >= 50 ? '#f59e0b' : score >= 25 ? '#eab308' : '#22c55e';

  return (
    <div className={compact ? 'space-y-4' : 'rounded-2xl border border-border/60 bg-card/50 p-5 space-y-6'}>
      <div className="flex items-center gap-6">
        <div className="relative w-28 h-28 shrink-0">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="var(--ring-track)" strokeWidth="7" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={stroke}
              strokeWidth="7"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums">{score}</span>
            <span className="text-[10px] text-muted">/ 100</span>
          </div>
        </div>
        <div>
          <p className="text-xs text-muted mb-1">Risk category</p>
          <span
            className={`inline-block text-xs uppercase tracking-wide px-2.5 py-1 rounded-md border ${riskColor(category)}`}
          >
            {category}
          </span>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-3">Factors</h4>
        <div className="space-y-3">
          {factors.map((f) => (
            <div key={f.name}>
              <div className="flex justify-between text-sm mb-1">
                <span>{formatFactorName(f.name)}</span>
                <span className="text-muted tabular-nums text-xs">
                  {f.score}/{f.maxScore}
                </span>
              </div>
              <div className="h-1 bg-border/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary/80 rounded-full transition-all"
                  style={{ width: `${(f.score / f.maxScore) * 100}%` }}
                />
              </div>
              <p className="text-[11px] text-muted mt-1">{f.description}</p>
            </div>
          ))}
        </div>
      </div>

      {showHistory && history && history.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-2">History</h4>
          <ul className="space-y-1 text-xs text-muted">
            {history.map((h, i) => (
              <li key={i} className="flex justify-between">
                <span>{new Date(h.computedAt).toLocaleString()}</span>
                <span className="tabular-nums">
                  {h.score} · {h.category}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
