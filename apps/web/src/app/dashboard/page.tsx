'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';
import { Card } from '@/components/ui/card';
import { WalletSearchBar } from '@/components/wallet-search-bar';
import { RecentWallets } from '@/components/recent-wallets';
import { AlertsPanel } from '@/components/alerts-panel';

interface Alert {
  id: string;
  walletAddress: string;
  severity: string;
  reason: string;
  createdAt: string;
}

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ items: Alert[] }>('/alerts?limit=10')
      .then((res) => setAlerts(res.items))
      .catch(console.error);
  }, [user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-muted animate-pulse">Loading…</div>
      </div>
    );
  }

  return (
    <AppShell title="Dashboard" subtitle="Sepolia testnet wallet risk analysis">
      <div className="space-y-6">
        <Card
          title="Search wallet"
          description="Ingested wallets are saved — return anytime via Recent Wallets below"
        >
          <WalletSearchBar />
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <Card
            className="lg:col-span-3"
            title="Recent wallets"
            description="Click any wallet to view saved profile, transactions, risk & graph"
          >
            <RecentWallets />
          </Card>

          <div className="lg:col-span-2">
            <AlertsPanel initialAlerts={alerts} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
