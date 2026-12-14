
import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Receipt,
  Target,
  PieChart,
  Landmark,
  Bell,
  Search,
  ChevronDown,
  Menu,
  X,
  Wallet,
  ChartNoAxesCombined,
} from "lucide-react";

const navigationItems = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "Transactions", path: "/transactions", icon: Receipt },
  { name: "Budgets", path: "/budgets", icon: Target },
  { name: "Reports", path: "/reports", icon: PieChart },
  { name: "Accounts", path: "/accounts", icon: Landmark },
];

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all ${
      isActive
        ? "bg-emerald-50 text-emerald-700"
        : "text-slate-500 hover:bg-slate-50 hover:text-emerald-700"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white">
      <div className="mx-auto flex min-h-[76px] max-w-[1500px] items-center justify-between gap-5 px-[5%]">
        {/* Brand */}
        <NavLink to="/" className="flex shrink-0 items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#14213b] text-[#4de0b2]">
            <Wallet size={23} />
          </div>
          <span className="text-[22px] font-extrabold tracking-tight text-[#14213b]">
            AA<span className="text-emerald-600">Finora</span>
          </span>
        </NavLink>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 xl:flex">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={linkClass}
              >
                <Icon size={17} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Search"
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <Search size={19} />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <Bell size={19} />
            <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full border border-white bg-rose-400" />
          </button>

          <div className="flex items-center gap-2 border-l border-slate-100 pl-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 font-extrabold text-emerald-700">
              A
            </div>
            <div className="hidden flex-col sm:flex">
              <strong className="text-xs text-slate-800">My Account</strong>
              <span className="text-[11px] text-slate-400">Personal</span>
            </div>
            <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 xl:hidden"
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <nav className="flex flex-col gap-1 border-t border-slate-100 bg-white px-[4%] py-3 xl:hidden">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMobileMenuOpen(false)}
                className={linkClass}
              >
                <Icon size={18} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
      )}
    </header>
  );
};

export default Navbar;
