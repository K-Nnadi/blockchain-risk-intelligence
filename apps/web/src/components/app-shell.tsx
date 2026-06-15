'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { ThemeToggle } from '@/components/theme-toggle';

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/dashboard" className="font-semibold text-sm tracking-tight shrink-0">
              BRI<span className="text-primary">.</span>
            </Link>
            {title && (
              <div className="min-w-0 border-l border-border pl-6 hidden sm:block">
                <p className="text-sm font-medium truncate">{title}</p>
                {subtitle && <p className="text-xs text-muted truncate">{subtitle}</p>}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {actions}
            <ThemeToggle />
            <span className="text-xs text-muted hidden md:inline">{user?.email}</span>
            <button
              onClick={logout}
              className="text-xs text-muted hover:text-foreground px-2 py-1 rounded-md hover:bg-card transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
