'use client';

import { useEffect, useState } from 'react';
import { apiFetch, truncateAddress } from '@/lib/utils';

interface Transaction {
  id: string;
  hash: string;
  fromAddress: string;
  toAddress: string;
  value: string;
  timestamp: string;
  blockNumber: string;
}

export function TransactionTable({ address }: { address: string }) {
  const [data, setData] = useState<{ items: Transaction[]; total: number } | null>(null);
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    apiFetch<{ items: Transaction[]; total: number }>(
      `/wallets/${address}/transactions?page=${page}&limit=${limit}`,
    ).then(setData).catch(console.error);
  }, [address, page]);

  if (!data) return <div className="text-muted animate-pulse">Loading transactions...</div>;

  return (
    <div className="rounded-2xl border border-border/60 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/40 text-left text-xs text-muted uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Hash</th>
              <th className="px-4 py-3 font-medium">From</th>
              <th className="px-4 py-3 font-medium">To</th>
              <th className="px-4 py-3 font-medium">ETH</th>
              <th className="px-4 py-3 font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No transactions found
                </td>
              </tr>
            ) : (
              data.items.map((tx) => (
                <tr key={tx.id} className="border-b border-border/50 hover:bg-background/50">
                  <td className="px-4 py-3 font-mono text-xs">{truncateAddress(tx.hash)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{truncateAddress(tx.fromAddress)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{truncateAddress(tx.toAddress)}</td>
                  <td className="px-4 py-3">{parseFloat(tx.value).toFixed(6)}</td>
                  <td className="px-4 py-3 text-muted">{new Date(tx.timestamp).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-4 py-3 border-t border-border">
        <span className="text-sm text-muted">{data.total} total</span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 text-sm border border-border rounded disabled:opacity-40"
          >
            Prev
          </button>
          <span className="px-3 py-1 text-sm">Page {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * limit >= data.total}
            className="px-3 py-1 text-sm border border-border rounded disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
