import { useEffect, useState } from "react";
import { fetchInsights, getErrorMessage } from "../services/api";
import MonthPicker, { currentMonth } from "../components/MonthPicker.jsx";
import { Loading } from "../components/States.jsx";
import Alert from "../components/Alert.jsx";

export default function Insights() {
  const [month, setMonth] = useState(currentMonth());
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchInsights(month)
      .then((data) => active && setInsights(data))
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
          <h1 className="font-display text-2xl font-medium text-ink">AI Insights</h1>
          <p className="text-sm text-ink/55">
            A plain-language read on your spending, generated from your monthly summary.
          </p>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      <Alert type="error">{error}</Alert>

      {loading ? (
        <Loading label="Generating insights…" />
      ) : !insights ? null : (
        <div className="space-y-4">
          {!insights.ai_available && (
            <Alert type="success">
              Showing rule-based insights — connect an OpenAI API key in your backend .env file
              for AI-generated commentary.
            </Alert>
          )}

          <div className="card p-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink/50">
              Spending summary
            </p>
            <p className="text-sm leading-relaxed text-ink/85">{insights.summary}</p>
          </div>

          <div className="card p-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink/50">
              Main pattern
            </p>
            <p className="text-sm leading-relaxed text-ink/85">{insights.main_pattern}</p>
          </div>

          <div className="card p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/50">
              Savings suggestions
            </p>
            <ul className="space-y-2">
              {insights.savings_suggestions.map((s, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-ink/85">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {insights.categories_needing_attention.length > 0 && (
            <div className="card p-5">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/50">
                Categories needing attention
              </p>
              <div className="flex flex-wrap gap-2">
                {insights.categories_needing_attention.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-coral/30 bg-coral-light px-3 py-1 text-xs font-medium text-coral"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-ink/40">
            AI Insights are for general informational purposes only and are not investment,
            loan, or tax advice.
          </p>
        </div>
      )}
    </div>
  );
}
