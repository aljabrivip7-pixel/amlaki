export default function Loading() {
  return (
    <div className="flex items-center justify-center py-24" role="status" aria-live="polite">
      <span className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-ink-200 border-t-bronze-500" />
    </div>
  );
}
