'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, riskColor, truncateAddress } from '@/lib/utils';

interface WalletSummary {
  address: string;
  totalTxCount: number;
  currentRiskScore: number;
  currentRiskCategory: string;
  updatedAt: string;
}

export function RecentWallets() {
  const [wallets, setWallets] = useState<WalletSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<WalletSummary[]>('/wallets/recent')
      .then((data) => setWallets(data.filter((w) => w.totalTxCount > 0)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm text-muted animate-pulse">Loading recent wallets...</p>;
  }

  if (wallets.length === 0) {
    return (
      <p className="text-sm text-muted">
        No analyzed wallets yet. Search an address above — it will appear here so you can return anytime.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/40">
      {wallets.map((w) => (
        <li key={w.address}>
          <Link
            href={`/wallets/${w.address}`}
            className="flex items-center justify-between gap-4 py-3.5 hover:bg-background/40 -mx-2 px-2 rounded-lg transition-colors group"
          >
            <div className="min-w-0">
              <p className="font-mono text-sm group-hover:text-primary transition-colors">
                {truncateAddress(w.address)}
              </p>
              <p className="text-xs text-muted mt-0.5">
                {w.totalTxCount.toLocaleString()} txs · updated{' '}
                {new Date(w.updatedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-medium tabular-nums">{w.currentRiskScore}</span>
              <span
                className={`text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-md border ${riskColor(w.currentRiskCategory)}`}
              >
                {w.currentRiskCategory}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
