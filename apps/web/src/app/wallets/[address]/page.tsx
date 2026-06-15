'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiFetch, riskColor, truncateAddress } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';
import { Card } from '@/components/ui/card';
import { RiskScoreGauge } from '@/components/risk-score-gauge';
import { TransactionTable } from '@/components/transaction-table';
import { WalletGraph } from '@/components/wallet-graph';
import type { RiskFactor } from '@bri/shared';

interface Wallet {
  address: string;
  balance: string;
  firstSeen: string | null;
  lastSeen: string | null;
  totalTxCount: number;
  totalReceived: string;
  totalSent: string;
  counterpartyCount: number;
  currentRiskScore: number;
  currentRiskCategory: string;
}

type Tab = 'summary' | 'transactions' | 'risk' | 'graph';

const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'risk', label: 'Risk' },
  { id: 'graph', label: 'Graph' },
];

export default function WalletPage() {
  const { address } = useParams<{ address: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [risk, setRisk] = useState<{ factors: RiskFactor[]; history: unknown[] } | null>(null);
  const [tab, setTab] = useState<Tab>('summary');
  const [loading, setLoading] = useState(true);
  const [reingesting, setReingesting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [w, r] = await Promise.all([
        apiFetch<Wallet>(`/wallets/${address}`),
        apiFetch<{ factors: RiskFactor[]; history: unknown[] }>(`/wallets/${address}/risk`),
      ]);
      setWallet(w);
      setRisk(r);
    } catch {
      setWallet(null);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && address) load();
  }, [user, address, load]);

  const handleReingest = async () => {
    setReingesting(true);
    try {
      await apiFetch(`/wallets/${address}/ingest`, { method: 'POST' });
      setTimeout(load, 4000);
    } finally {
      setReingesting(false);
    }
  };

  if (authLoading || !user) return null;

  return (
    <AppShell
      title={truncateAddress(address)}
      subtitle={address}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="text-xs text-muted hover:text-foreground px-2 py-1 rounded-md hover:bg-card transition-colors"
          >
            ← Dashboard
          </Link>
          <button
            onClick={handleReingest}
            disabled={reingesting}
            className="text-xs px-3 py-1.5 rounded-lg border border-border/80 hover:bg-card disabled:opacity-50 transition-colors"
          >
            {reingesting ? 'Refreshing…' : 'Refresh data'}
          </button>
        </div>
      }
    >
      {wallet && (
        <div className="flex items-center gap-2 mb-6">
          <span
            className={`text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-md border ${riskColor(wallet.currentRiskCategory)}`}
          >
            {wallet.currentRiskCategory}
          </span>
          <span className="text-xs text-muted">
            Score {wallet.currentRiskScore} · {wallet.totalTxCount.toLocaleString()} transactions saved
          </span>
        </div>
      )}

      <div className="flex gap-1 mb-6 p-1 rounded-xl bg-card/50 border border-border/40 w-fit">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 text-sm rounded-lg transition-colors ${
              tab === t.id
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted animate-pulse">Loading saved wallet data…</p>
      ) : !wallet ? (
        <Card>
          <p className="text-sm text-muted mb-3">No saved data for this address yet.</p>
          <Link href="/dashboard" className="text-sm text-primary hover:underline">
            Go to dashboard to analyze →
          </Link>
        </Card>
      ) : (
        <>
          {tab === 'summary' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Stat label="Balance" value={`${parseFloat(wallet.balance).toFixed(4)} ETH`} />
                <Stat label="Transactions" value={wallet.totalTxCount.toLocaleString()} />
                <Stat label="Counterparties" value={String(wallet.counterpartyCount)} />
                <Stat label="Received" value={`${parseFloat(wallet.totalReceived).toFixed(2)} ETH`} />
                <Stat label="Sent" value={`${parseFloat(wallet.totalSent).toFixed(2)} ETH`} />
                <Stat
                  label="Active"
                  value={
                    wallet.firstSeen
                      ? `${new Date(wallet.firstSeen).toLocaleDateString()} – ${wallet.lastSeen ? new Date(wallet.lastSeen).toLocaleDateString() : '—'}`
                      : '—'
                  }
                  small
                />
              </div>
              <RiskScoreGauge
                score={wallet.currentRiskScore}
                category={wallet.currentRiskCategory}
                factors={risk?.factors ?? []}
              />
            </div>
          )}
          {tab === 'transactions' && <TransactionTable address={address} />}
          {tab === 'risk' && (
            <RiskScoreGauge
              score={wallet.currentRiskScore}
              category={wallet.currentRiskCategory}
              factors={risk?.factors ?? []}
              showHistory
              history={risk?.history as Array<{ score: number; category: string; computedAt: string }>}
            />
          )}
          {tab === 'graph' && <WalletGraph address={address} />}
        </>
      )}
    </AppShell>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/30 px-4 py-3">
      <p className="text-[10px] uppercase tracking-wide text-muted mb-1">{label}</p>
      <p className={`font-medium tabular-nums ${small ? 'text-xs' : 'text-lg'}`}>{value}</p>
    </div>
  );
}
