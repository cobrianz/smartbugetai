import { useEffect, useState } from "react";
import {
  fetchBudgets,
  fetchCategories,
  createBudget,
  deleteBudget,
  getErrorMessage,
} from "../services/api";
import MonthPicker, { currentMonth } from "../components/MonthPicker.jsx";
import { Loading, EmptyState } from "../components/States.jsx";
import Alert from "../components/Alert.jsx";

function currency(n) {
  return `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const emptyForm = { category: "", limit_amount: "" };

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  function load() {
    setLoading(true);
    setError("");
    fetchBudgets(month)
      .then(setBudgets)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  function validate() {
    const errs = {};
    if (!form.category) errs.category = "Select a category.";
    if (!form.limit_amount || Number(form.limit_amount) <= 0)
      errs.limit_amount = "Enter a limit greater than zero.";
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSuccess("");
    setError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await createBudget({
        category: form.category,
        month,
        limit_amount: Number(form.limit_amount),
      });
      setForm(emptyForm);
      setSuccess("Budget created.");
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError("");
    try {
      await deleteBudget(id);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const usedCategories = new Set(budgets.map((b) => b.category));
  const availableCategories = categories.filter((c) => !usedCategories.has(c));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Budgets</h1>
          <p className="text-sm text-ink/55">Set monthly limits and track them by category.</p>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-2">
          <p className="text-xs font-medium uppercase tracking-wide text-ink/50">
            Create a budget
          </p>

          <Alert type="error">{error}</Alert>
          <Alert type="success">{success}</Alert>

          <div>
            <label className="field-label">Category</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              disabled={availableCategories.length === 0}
            >
              <option value="">Select a category</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {formErrors.category && <p className="mt-1 text-xs text-coral">{formErrors.category}</p>}
            {availableCategories.length === 0 && categories.length > 0 && (
              <p className="mt-1 text-xs text-ink/45">
                Every category already has a budget this month.
              </p>
            )}
          </div>

          <div>
            <label className="field-label">Monthly limit</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input-field"
              value={form.limit_amount}
              onChange={(e) => setForm((f) => ({ ...f, limit_amount: e.target.value }))}
              placeholder="0.00"
            />
            {formErrors.limit_amount && (
              <p className="mt-1 text-xs text-coral">{formErrors.limit_amount}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || availableCategories.length === 0}
            className="btn-primary w-full"
          >
            {submitting ? "Creating…" : "Create budget"}
          </button>
        </form>

        <div className="lg:col-span-3">
          {loading ? (
            <Loading />
          ) : budgets.length === 0 ? (
            <EmptyState
              title="No budgets set for this month"
              description="Create a category budget to start tracking spending against it."
            />
          ) : (
            <div className="space-y-3">
              {budgets.map((b) => (
                <div key={b.id} className="card p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-ink">{b.category}</p>
                      <p className="figure text-xs text-ink/50">
                        {currency(b.spent)} of {currency(b.limit_amount)}
                        {b.over_budget && (
                          <span className="ml-2 font-medium text-coral">Over budget</span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(b.id)}
                      className="text-xs font-medium text-ink/40 hover:text-coral"
                      aria-label={`Delete ${b.category} budget`}
                    >
                      Delete
                    </button>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full ${
                        b.over_budget ? "bg-coral" : b.percent_used > 80 ? "bg-amber" : "bg-teal"
                      }`}
                      style={{ width: `${Math.min(b.percent_used, 100)}%` }}
                    />
                  </div>
                  <p className="figure mt-1.5 text-right text-xs text-ink/45">
                    {b.percent_used}% used · {currency(b.remaining)} remaining
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
