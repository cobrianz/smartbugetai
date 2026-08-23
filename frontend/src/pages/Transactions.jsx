import { useEffect, useState } from "react";
import {
  fetchTransactions,
  fetchCategories,
  createTransaction,
  deleteTransaction,
  getErrorMessage,
} from "../services/api";
import MonthPicker, { currentMonth } from "../components/MonthPicker.jsx";
import { Loading, EmptyState } from "../components/States.jsx";
import Alert from "../components/Alert.jsx";

function currency(n) {
  return `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

const emptyForm = {
  type: "expense",
  description: "",
  amount: "",
  category: "",
  date: todayISO(),
};

export default function Transactions() {
  const [month, setMonth] = useState(currentMonth());
  const [transactions, setTransactions] = useState([]);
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
    fetchTransactions(month)
      .then(setTransactions)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  function validate() {
    const errs = {};
    if (!form.description.trim()) errs.description = "Description is required.";
    if (!form.amount || Number(form.amount) <= 0) errs.amount = "Enter an amount greater than zero.";
    if (!form.category) errs.category = "Select a category.";
    if (!form.date) errs.date = "Select a date.";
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
      await createTransaction({ ...form, amount: Number(form.amount) });
      setForm(emptyForm);
      setSuccess("Transaction added.");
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
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Transactions</h1>
          <p className="text-sm text-ink/55">Log income and expenses to keep your picture current.</p>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-2">
          <p className="text-xs font-medium uppercase tracking-wide text-ink/50">
            Add a transaction
          </p>

          <Alert type="error">{error}</Alert>
          <Alert type="success">{success}</Alert>

          <div className="grid grid-cols-2 gap-2">
            {["expense", "income"].map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={`rounded-md border py-2 text-sm font-medium capitalize transition-colors ${
                  form.type === t
                    ? "border-teal bg-teal-light text-teal-dark"
                    : "border-line bg-white text-ink/60 hover:bg-surface"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="field-label">Description</label>
            <input
              className="input-field"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="e.g. Grocery run"
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-coral">{formErrors.description}</p>
            )}
          </div>

          <div>
            <label className="field-label">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input-field"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
            />
            {formErrors.amount && <p className="mt-1 text-xs text-coral">{formErrors.amount}</p>}
          </div>

          <div>
            <label className="field-label">Category</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {formErrors.category && <p className="mt-1 text-xs text-coral">{formErrors.category}</p>}
          </div>

          <div>
            <label className="field-label">Date</label>
            <input
              type="date"
              className="input-field"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
            {formErrors.date && <p className="mt-1 text-xs text-coral">{formErrors.date}</p>}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Adding…" : "Add transaction"}
          </button>
        </form>

        <div className="card p-5 lg:col-span-3">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/50">
            History
          </p>
          {loading ? (
            <Loading />
          ) : transactions.length === 0 ? (
            <EmptyState
              title="No transactions this month"
              description="Use the form to add your first income or expense entry."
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
                    <th className="pb-2 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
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
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="text-xs font-medium text-ink/40 hover:text-coral"
                          aria-label={`Delete ${t.description}`}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
