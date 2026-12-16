/**
 * Obsidian Aura loading skeleton displayed while bootstrapping auth & couple workspace.
 */
export function HomeSkeleton() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-6 bg-[var(--bg-canvas)] px-5 pt-12 pb-28">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-7 w-44 animate-pulse rounded-full bg-[var(--bg-surface)]" />
        </div>
        <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--bg-surface)]" />
      </div>

      <div className="h-72 w-full animate-pulse rounded-[26px] bg-[var(--bg-surface)]" />

      <div className="space-y-2">
        <div className="h-3 w-32 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
        <div className="h-6 w-full animate-pulse rounded-full bg-[var(--bg-surface)]" />
      </div>

      <div className="h-20 w-full animate-pulse rounded-[22px] bg-[var(--bg-surface)]" />
    </main>
  );
}
