import { ReactNode } from 'react';

export function Card({
  children,
  className = '',
  title,
  description,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border/60 bg-card/50 ${className}`}>
      {(title || description) && (
        <div className="px-5 pt-5 pb-3 border-b border-border/40">
          {title && <h2 className="text-sm font-medium">{title}</h2>}
          {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
