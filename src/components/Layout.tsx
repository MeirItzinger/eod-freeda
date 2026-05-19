import { NavLink, Outlet } from 'react-router-dom';

const navItemBase =
  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors';
const navItemInactive = 'text-slate-600 hover:bg-slate-200 hover:text-slate-900';
const navItemActive = 'bg-slate-900 text-white';

export function Layout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600 text-sm font-bold text-white"
            >
              EOD
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                End of Day Reports
              </h1>
              <p className="text-xs text-slate-500">
                A simple daily standup record
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `${navItemBase} ${isActive ? navItemActive : navItemInactive}`
              }
            >
              Today
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) =>
                `${navItemBase} ${isActive ? navItemActive : navItemInactive}`
              }
            >
              History
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 text-xs text-slate-500 sm:px-6">
          Built with Vite, React, and Neon Postgres.
        </div>
      </footer>
    </div>
  );
}
