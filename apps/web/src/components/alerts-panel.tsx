'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, API_URL, getToken, riskColor, truncateAddress } from '@/lib/utils';
import { Card } from '@/components/ui/card';

interface Alert {
  id: string;
  walletAddress: string;
  severity: string;
  reason: string;
  createdAt: string;
}

export function AlertsPanel({ initialAlerts = [] }: { initialAlerts?: Alert[] }) {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);

  useEffect(() => {
    setAlerts(initialAlerts);
  }, [initialAlerts]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const es = new EventSource(`${API_URL}/alerts/stream?token=${encodeURIComponent(token)}`);
    es.onmessage = (event) => {
      try {
        const alert = JSON.parse(event.data) as Alert;
        setAlerts((prev) => [alert, ...prev].slice(0, 30));
      } catch {
        /* ignore */
      }
    };
    return () => es.close();
  }, []);

  return (
    <Card title="Alerts" description="Live risk notifications">
      {alerts.length === 0 ? (
        <p className="text-sm text-muted">No alerts yet.</p>
      ) : (
        <ul className="space-y-2 max-h-[420px] overflow-y-auto">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="rounded-xl border border-border/40 bg-background/30 px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <Link
                  href={`/wallets/${alert.walletAddress}`}
                  className="font-mono text-xs text-primary hover:underline"
                >
                  {truncateAddress(alert.walletAddress)}
                </Link>
                <span
                  className={`text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded border ${riskColor(alert.severity)}`}
                >
                  {alert.severity}
                </span>
              </div>
              <p className="text-xs text-muted leading-relaxed">{alert.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
