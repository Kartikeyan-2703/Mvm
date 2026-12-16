export function VehicleCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full max-w-[420px] mx-auto bg-surface rounded-2xl border border-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full animate-pulse"
    >
      <div className="aspect-[16/10] bg-surface-container relative overflow-hidden">
        <div className="absolute top-3 left-3 h-6 w-20 rounded-full bg-surface-high" />
        <div className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-surface-high" />
      </div>
      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 flex-1 justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="h-3.5 w-28 rounded bg-surface-container" />
          <div className="h-5 w-3/4 rounded bg-surface-high" />
          <div className="h-3.5 w-full rounded bg-surface-container" />
          <div className="h-3.5 w-5/6 rounded bg-surface-container" />
        </div>
        <div className="pt-2.5 border-t border-outline-variant flex items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <div className="h-5 w-24 rounded bg-surface-high" />
            <div className="h-3 w-20 rounded bg-surface-container" />
          </div>
          <div className="h-7 w-24 rounded-full bg-surface-high" />
        </div>
      </div>
    </div>
  );
}
