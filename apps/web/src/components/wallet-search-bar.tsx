'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/utils';

interface WalletStub {
  address: string;
  totalTxCount: number;
}

export function WalletSearchBar() {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const router = useRouter();

  const normalized = address.toLowerCase();

  const openWallet = () => router.push(`/wallets/${normalized}`);

  const pollJob = (jobId: string) => {
    let attempts = 0;
    const poll = async () => {
      const job = await apiFetch<{
        status: string;
        progress: number;
        error?: string;
        warning?: string;
      }>(`/ingestion-jobs/${jobId}`);

      const pct = job.status === 'COMPLETED' ? 100 : Math.min(99, job.progress);
      setStatus(`Ingesting… ${pct}%`);

      if (job.status === 'COMPLETED') {
        setStatus(job.warning || 'Done — opening wallet');
        openWallet();
        return;
      }
      if (job.status === 'FAILED') {
        setStatus(`Failed: ${job.error}`);
        setLoading(false);
        return;
      }
      attempts++;
      if (attempts < 180) setTimeout(poll, 2000);
      else {
        setStatus('Still running — opening wallet with available data');
        openWallet();
      }
    };
    setTimeout(poll, 1000);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setStatus('Enter a valid Ethereum address (0x…)');
      return;
    }
    setLoading(true);
    setStatus('Starting ingestion…');
    try {
      const res = await apiFetch<{ jobId: string }>('/wallets/search', {
        method: 'POST',
        body: JSON.stringify({ address: normalized }),
      });
      pollJob(res.jobId);
    } catch (err) {
      setStatus((err as Error).message);
      setLoading(false);
    }
  };

  const handleViewExisting = async () => {
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setStatus('Enter a valid Ethereum address (0x…)');
      return;
    }
    setLoading(true);
    try {
      const wallet = await apiFetch<WalletStub>(`/wallets/${normalized}`);
      if (wallet.totalTxCount > 0) {
        openWallet();
      } else {
        setStatus('No data yet — use Analyze to ingest transactions');
      }
    } catch {
      setStatus('Wallet not found — use Analyze first');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="0x… Sepolia wallet address"
          className="flex-1 bg-background border border-border/80 rounded-xl px-4 py-2.5 font-mono text-sm placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleViewExisting}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl text-sm border border-border/80 hover:bg-background transition-colors disabled:opacity-50"
          >
            Open
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl text-sm bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Working…' : 'Analyze'}
          </button>
        </div>
      </form>
      {status && <p className="text-xs text-muted">{status}</p>}
      <p className="text-xs text-muted">
        <strong className="text-foreground/80">Open</strong> loads saved data instantly.{' '}
        <strong className="text-foreground/80">Analyze</strong> fetches fresh transactions from Etherscan.
      </p>
    </div>
  );
}
