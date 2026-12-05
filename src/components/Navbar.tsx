
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Receipt,
  Target,
  PieChart,
  Landmark,
  Wallet,
} from "lucide-react";

const navigationItems = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Transactions", path: "/transactions", icon: Receipt },
  { name: "Budgets", path: "/budgets", icon: Target },
  { name: "Reports", path: "/reports", icon: PieChart },
  { name: "Accounts", path: "/accounts", icon: Landmark },
];

const Navbar = () => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between px-6">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-slate-900 p-2.5 text-emerald-400">
            <Wallet size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            AA<span className="text-emerald-600">Finora</span>
          </h2>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

      </div>
    </header>
  );
};

export default Navbar;
