import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/transactions", label: "Transactions" },
  { to: "/budgets", label: "Budgets" },
  { to: "/insights", label: "AI Insights" },
];

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-60 flex-col border-r border-line bg-white px-5 py-6 md:flex">
          <div className="mb-8 flex items-baseline gap-1.5">
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
              SmartBudget
            </span>
            <span className="text-xs font-medium text-teal">AI</span>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-teal-light text-teal-dark"
                      : "text-ink/70 hover:bg-surface hover:text-ink"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto border-t border-line pt-4">
            <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs text-ink/50">{user?.email}</p>
            <button
              onClick={logout}
              className="mt-3 text-xs font-medium text-ink/60 underline decoration-line underline-offset-2 hover:text-coral"
            >
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile top bar */}
        <div className="fixed inset-x-0 top-0 z-20 flex items-center justify-between border-b border-line bg-white px-4 py-3 md:hidden">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-semibold text-ink">SmartBudget</span>
            <span className="text-xs font-medium text-teal">AI</span>
          </div>
          <button onClick={logout} className="text-xs font-medium text-ink/60">
            Sign out
          </button>
        </div>

        {/* Main content */}
        <main className="min-h-screen w-full flex-1 px-4 pb-24 pt-20 md:px-8 md:pb-10 md:pt-8">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-white md:hidden">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2.5 text-[11px] font-medium ${
                  isActive ? "text-teal-dark" : "text-ink/50"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
