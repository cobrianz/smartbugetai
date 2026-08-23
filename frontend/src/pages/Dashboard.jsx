import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { fetchDashboardStats, getErrorMessage } from "../services/api";
import MonthPicker, { currentMonth } from "../components/MonthPicker.jsx";
import { Loading, EmptyState } from "../components/States.jsx";
import Alert from "../components/Alert.jsx";

const CATEGORY_COLORS = [
  "#0E7C7B", "#C77B27", "#C1443B", "#3A5A9B", "#7C5CBF",
  "#3F8F5C", "#B8860B", "#5C6B7A", "#946B4D", "#4A7A8C",
];

function currency(n) {
  return `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function StatCard({ label, value, tone = "ink" }) {
  const toneClass = {
    ink: "text-ink",
    teal: "text-teal-dark",
    coral: "text-coral",
  }[tone];

  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-ink/50">{label}</p>
      <p className={`figure mt-2 text-2xl font-medium ${toneClass}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonth());
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchDashboardStats(month)
      .then((data) => active && setStats(data))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Dashboard</h1>
          <p className="text-sm text-ink/55">Your financial overview at a glance.</p>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      <Alert type="error">{error}</Alert>

      {loading ? (
        <Loading label="Loading dashboard…" />
      ) : !stats ? null : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Income" value={currency(stats.total_income)} tone="teal" />
            <StatCard label="Expenses" value={currency(stats.total_expenses)} tone="coral" />
            <StatCard label="Remaining budget" value={currency(stats.remaining_budget)} />
            <StatCard
              label="Savings"
              value={currency(stats.savings)}
              tone={stats.savings >= 0 ? "teal" : "coral"}
            />
          </div>

          <div className="card p-5">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-ink/50">
                Budget utilization
              </p>
              <p className="figure text-sm font-medium text-ink">
                {stats.budget_utilization_percent}%
              </p>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-line">
              <div
                className={`h-full rounded-full ${
                  stats.budget_utilization_percent > 100 ? "bg-coral" : "bg-teal"
                }`}
                style={{ width: `${Math.min(stats.budget_utilization_percent, 100)}%` }}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="card p-5 lg:col-span-2">
              <p className="mb-4 text-xs font-medium uppercase tracking-wide text-ink/50">
                Spending by category
              </p>
              {stats.spending_by_category.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink/45">No expenses recorded yet.</p>
              ) : (
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <ResponsiveContainer width={160} height={160}>
                    <PieChart>
                      <Pie
                        data={stats.spending_by_category}
                        dataKey="amount"
                        nameKey="category"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={2}
                      >
                        {stats.spending_by_category.map((_, i) => (
                          <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => currency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="flex-1 space-y-1.5 text-sm">
                    {stats.spending_by_category.map((c, i) => (
                      <li key={c.category} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-ink/70">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                          />
                          {c.category}
                        </span>
                        <span className="figure text-ink/80">{currency(c.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="card p-5 lg:col-span-3">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/50">
                Recent transactions
              </p>
              {stats.recent_transactions.length === 0 ? (
                <EmptyState
                  title="No transactions yet"
                  description="Add your first transaction to see it appear here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink/45">
                        <th className="pb-2 font-medium">Description</th>
                        <th className="pb-2 font-medium">Category</th>
                        <th className="pb-2 font-medium">Date</th>
                        <th className="pb-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_transactions.map((t) => (
                        <tr key={t.id} className="border-b border-line/60 last:border-0">
                          <td className="py-2.5 text-ink/85">{t.description}</td>
                          <td className="py-2.5 text-ink/60">{t.category}</td>
                          <td className="py-2.5 text-ink/60">{t.date}</td>
                          <td
                            className={`figure py-2.5 text-right font-medium ${
                              t.type === "income" ? "text-teal-dark" : "text-ink/85"
                            }`}
                          >
                            {t.type === "income" ? "+" : "−"}
                            {currency(t.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
