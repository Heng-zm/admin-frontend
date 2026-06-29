import { cn } from '../../lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl bg-slate-200/80 dark:bg-slate-800',
        'after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_1.6s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/50 after:to-transparent dark:after:via-white/10',
        className,
      )}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-soft dark:border-slate-800 dark:bg-slate-950/80">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-5 h-8 w-24" />
      <Skeleton className="mt-4 h-3 w-full" />
    </div>
  );
}
