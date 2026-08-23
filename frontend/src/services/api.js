import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("smartbudget_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("smartbudget_token");
      localStorage.removeItem("smartbudget_user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg).join(" ");
  }
  return "Something went wrong. Please try again.";
}

// ---------- Auth ----------

export async function registerUser({ name, email, password }) {
  const { data } = await api.post("/api/auth/register", { name, email, password });
  return data;
}

export async function loginUser({ email, password }) {
  const form = new URLSearchParams();
  form.append("username", email);
  form.append("password", password);
  const { data } = await api.post("/api/auth/login", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
}

// ---------- Transactions ----------

export async function fetchTransactions(month) {
  const { data } = await api.get("/api/transactions", { params: { month } });
  return data;
}

export async function fetchCategories() {
  const { data } = await api.get("/api/transactions/categories");
  return data.categories;
}

export async function createTransaction(payload) {
  const { data } = await api.post("/api/transactions", payload);
  return data;
}

export async function deleteTransaction(id) {
  await api.delete(`/api/transactions/${id}`);
}

// ---------- Budgets ----------

export async function fetchBudgets(month) {
  const { data } = await api.get("/api/budgets", { params: { month } });
  return data;
}

export async function createBudget(payload) {
  const { data } = await api.post("/api/budgets", payload);
  return data;
}

export async function deleteBudget(id) {
  await api.delete(`/api/budgets/${id}`);
}

// ---------- Dashboard ----------

export async function fetchDashboardStats(month) {
  const { data } = await api.get("/api/dashboard/stats", { params: { month } });
  return data;
}

// ---------- Insights ----------

export async function fetchInsights(month) {
  const { data } = await api.get("/api/insights", { params: { month } });
  return data;
}

export default api;
