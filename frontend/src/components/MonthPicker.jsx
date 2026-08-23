export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(month) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function MonthPicker({ month, onChange }) {
  function shift(delta) {
    const [year, m] = month.split("-").map(Number);
    const date = new Date(year, m - 1 + delta, 1);
    onChange(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => shift(-1)}
        aria-label="Previous month"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white text-ink/60 hover:bg-surface"
      >
        ‹
      </button>
      <span className="min-w-[9rem] text-center text-sm font-medium text-ink">
        {formatMonthLabel(month)}
      </span>
      <button
        onClick={() => shift(1)}
        aria-label="Next month"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white text-ink/60 hover:bg-surface"
      >
        ›
      </button>
    </div>
  );
}
