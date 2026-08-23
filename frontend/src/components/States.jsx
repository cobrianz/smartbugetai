export function Loading({ label = "Loading…" }) {
  return (
    <div className="flex items-center gap-2.5 py-10 text-sm text-ink/50">
      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/20 border-t-teal" />
      {label}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <p className="font-display text-lg font-medium text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm text-ink/55">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
