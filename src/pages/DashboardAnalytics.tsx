
import { useCallback, useEffect, useState } from "react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  RefreshCw,
  Loader2,
  ChartNoAxesCombined,
  ReceiptText,
  CalendarDays,
  Building2,
  Tags,
} from "lucide-react";

import { getAccounts } from "../services/accountService";
import { getCategories } from "../services/categoryService";

import {
  getDashboardSummary,
  type DashboardSummaryResponse,
} from "../services/dashboardService";

import type { Account } from "../types/account.types";
import type { Category } from "../types/category.types";

/* ================= TYPES ================= */

type ReportMode = "DAILY" | "MONTHLY" | "YEARLY";

/* ================= CONSTANTS ================= */

const COLORS = [
  "#159c78",
  "#e5a05b",
  "#6687d9",
  "#a78bdb",
  "#e17b83",
  "#54a9bd",
  "#9ba6b6",
  "#d4a72c",
];

/* ================= HELPERS ================= */

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value: string) => {
  if (!value) return "-";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTodayDate = () => {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

const getMonthRange = (value: string) => {
  const [year, month] = value.split("-").map(Number);

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

  const lastDay = new Date(year, month, 0).getDate();

  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(
    lastDay
  ).padStart(2, "0")}`;

  return { startDate, endDate };
};

const getYearRange = (year: number) => ({
  startDate: `${year}-01-01`,
  endDate: `${year}-12-31`,
});

const getCategoryId = (category: Category) => {
  const item = category as Category & {
    categoryId?: number;
    id?: number;
  };

  return item.categoryId ?? item.id ?? 0;
};

const getCategoryName = (category: Category) => {
  const item = category as Category & {
    categoryName?: string;
    name?: string;
  };

  return item.categoryName ?? item.name ?? "Unnamed Category";
};

/* ================= COMPONENT ================= */

const DashboardAnalytics = () => {
  /* ================= FILTER STATES ================= */

  const today = getTodayDate();

  const currentMonth = today.slice(0, 7);
  const currentYear = Number(today.slice(0, 4));

  const [reportMode, setReportMode] = useState<ReportMode>("DAILY");

  const [selectedDate, setSelectedDate] = useState(today);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const initialMonthRange = getMonthRange(currentMonth);

  const [startDate, setStartDate] = useState(
    initialMonthRange.startDate
  );

  const [endDate, setEndDate] = useState(
    initialMonthRange.endDate
  );

  const [selectedBankId, setSelectedBankId] = useState("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");

  /* ================= DATA STATES ================= */

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [dashboardData, setDashboardData] =
    useState<DashboardSummaryResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* ================= LOAD BANKS AND CATEGORIES ================= */

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [accountData, categoryData] = await Promise.all([
          getAccounts(),
          getCategories(),
        ]);

        setAccounts(
          Array.isArray(accountData) ? accountData : []
        );

        setCategories(
          Array.isArray(categoryData) ? categoryData : []
        );
      } catch (err) {
        console.error("Filter loading error:", err);
      }
    };

    loadFilters();
  }, []);

  /* ================= HANDLE REPORT MODE ================= */

  const handleReportModeChange = (mode: ReportMode) => {
    setReportMode(mode);

    if (mode === "MONTHLY") {
      const range = getMonthRange(selectedMonth);

      setStartDate(range.startDate);
      setEndDate(range.endDate);
    }

    if (mode === "YEARLY") {
      const range = getYearRange(selectedYear);

      setStartDate(range.startDate);
      setEndDate(range.endDate);
    }
  };

  /* ================= MONTH CHANGE ================= */

  const handleMonthChange = (value: string) => {
    setSelectedMonth(value);

    if (!value) return;

    const range = getMonthRange(value);

    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  /* ================= YEAR CHANGE ================= */

  const handleYearChange = (value: number) => {
    setSelectedYear(value);

    if (!value || value < 1900 || value > 9999) return;

    const range = getYearRange(value);

    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  /* ================= FETCH DASHBOARD API ================= */

  const fetchData = useCallback(async () => {
    if (reportMode !== "DAILY") {
      if (!startDate || !endDate) {
        setError("Please select both From Date and To Date.");
        return;
      }

      if (startDate > endDate) {
        setError("From Date cannot be later than To Date.");
        return;
      }
    }

    try {
      setLoading(true);
      setError("");

      const response = await getDashboardSummary({
        period: reportMode === "DAILY" ? "DAILY" : "CUSTOM",

        ...(reportMode === "DAILY"
          ? { date: selectedDate }
          : {
              startDate,
              endDate,
            }),

        ...(selectedBankId !== "all" && {
          bankId: Number(selectedBankId),
        }),

        ...(selectedCategoryId !== "all" && {
          categoryId: Number(selectedCategoryId),
        }),
      });

      setDashboardData(response);
    } catch (err) {
      console.error("Dashboard analytics API error:", err);

      setError("Unable to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [
    reportMode,
    selectedDate,
    startDate,
    endDate,
    selectedBankId,
    selectedCategoryId,
  ]);

  /* ================= AUTO FETCH ================= */

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ================= API RESPONSE ================= */

  const summary = dashboardData?.summary;

  const totalIncome = Number(summary?.totalIncome ?? 0);
  const totalExpense = Number(summary?.totalExpenses ?? 0);
  const currentBalance = Number(summary?.currentBalance ?? 0);

  const totalTransactions = Number(
    summary?.totalTransactions ?? 0
  );

  const categoryBreakdown = dashboardData?.categoryBreakdown ?? [];
  const dailyExpenses = dashboardData?.dailyExpenses ?? [];

  const expenseData = categoryBreakdown.map((item) => ({
    name: item.categoryName,
    value: Number(item.totalAmount) || 0,
  }));

  const selectedAccount = accounts.find(
    (account) => String(account.bankId) === selectedBankId
  );

  const selectedCategory = categories.find(
    (category) =>
      String(getCategoryId(category)) === selectedCategoryId
  );

  const filterClass =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  /* ================= INITIAL LOADING ================= */

  if (loading && !dashboardData) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2
          className="animate-spin text-emerald-600"
          size={34}
        />

        <p className="text-sm font-medium text-gray-500">
          Preparing your financial analytics...
        </p>
      </div>
    );
  }

  /* ================= INITIAL ERROR ================= */

  if (error && !dashboardData) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm">
        <TrendingDown className="text-red-500" size={30} />

        <div>
          <h2 className="font-semibold text-gray-800">
            Unable to load analytics
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {error}
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  /* ================= MAIN UI ================= */

  return (
    <div className="space-y-6 text-gray-800">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.15em] text-emerald-600">
            <ChartNoAxesCombined size={16} />
            YOUR FINANCIAL INSIGHTS
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Financial Analytics
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Understand your income, expenses and account balance.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="flex items-center justify-center gap-2 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* FILTERS */}

      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">

        <div className="mb-5 flex items-center gap-2">
          <div className="rounded-lg bg-emerald-50 p-2">
            <CalendarDays size={18} className="text-emerald-600" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-gray-800">
              Analytics Filters
            </h2>

            <p className="text-xs text-gray-400">
              Choose your reporting period and account filters.
            </p>
          </div>
        </div>

        {/* DAILY / MONTHLY / YEARLY TOGGLE */}

        <div className="mb-5">
          <label className="mb-2 block text-xs font-semibold text-gray-500">
            REPORT PERIOD
          </label>

          <div className="inline-flex flex-wrap rounded-xl bg-gray-100 p-1">
            {(["DAILY", "MONTHLY", "YEARLY"] as ReportMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleReportModeChange(mode)}
                  className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                    reportMode === mode
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {mode.charAt(0) + mode.slice(1).toLowerCase()}
                </button>
              )
            )}
          </div>
        </div>

        {/* DYNAMIC DATE FILTERS */}

        {reportMode === "DAILY" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                SELECT DATE
              </label>

              <input
                type="date"
                value={selectedDate}
                max={getTodayDate()}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={filterClass}
              />
            </div>

          </div>
        )}

        {reportMode === "MONTHLY" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                SELECT MONTH
              </label>

              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => handleMonthChange(e.target.value)}
                className={filterClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                FROM DATE
              </label>

              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={filterClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                TO DATE
              </label>

              <input
                type="date"
                value={endDate}
                min={startDate}
                max={getTodayDate()}
                onChange={(e) => setEndDate(e.target.value)}
                className={filterClass}
              />
            </div>

          </div>
        )}

        {reportMode === "YEARLY" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                SELECT YEAR
              </label>

              <input
                type="number"
                min="1900"
                max="9999"
                value={selectedYear}
                onChange={(e) =>
                  handleYearChange(Number(e.target.value))
                }
                className={filterClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                FROM DATE
              </label>

              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={filterClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-500">
                TO DATE
              </label>

              <input
                type="date"
                value={endDate}
                min={startDate}
                max={getTodayDate()}
                onChange={(e) => setEndDate(e.target.value)}
                className={filterClass}
              />
            </div>

          </div>
        )}

        {/* BANK AND CATEGORY */}

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2">

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500">
              <Building2 size={14} />
              BANK / ACCOUNT
            </label>

            <select
              value={selectedBankId}
              onChange={(e) => setSelectedBankId(e.target.value)}
              className={filterClass}
            >
              <option value="all">All Accounts</option>

              {accounts.map((account) => (
                <option
                  key={account.bankId}
                  value={account.bankId}
                >
                  {account.bankName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500">
              <Tags size={14} />
              CATEGORY
            </label>

            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className={filterClass}
            >
              <option value="all">All Categories</option>

              {categories.map((category) => {
                const id = getCategoryId(category);

                return (
                  <option key={id} value={id}>
                    {getCategoryName(category)}
                  </option>
                );
              })}
            </select>
          </div>

        </div>

        {/* SELECTED DATE RANGE */}

        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {reportMode === "DAILY" ? (
            <span>
              Daily report: {formatDate(selectedDate)}
            </span>
          ) : (
            <span>
              Custom report range: {formatDate(startDate)} –{" "}
              {formatDate(endDate)}
            </span>
          )}
        </div>
      </section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>

          <button
            type="button"
            onClick={fetchData}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* LOADING INDICATOR */}

      {loading && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <Loader2 size={17} className="animate-spin" />
          Updating analytics...
        </div>
      )}

      {/* KPI CARDS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* INCOME */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-emerald-50 p-3">
              <TrendingUp className="text-emerald-600" size={22} />
            </div>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
              INCOME
            </span>
          </div>

          <p className="mt-4 text-sm font-medium text-gray-500">
            Total Income
          </p>

          <h2 className="mt-1 break-words text-2xl font-bold text-emerald-600">
            {formatCurrency(totalIncome)}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Selected reporting period
          </p>
        </div>

        {/* EXPENSE */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-orange-50 p-3">
              <TrendingDown className="text-orange-600" size={22} />
            </div>

            <span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold text-orange-700">
              EXPENSE
            </span>
          </div>

          <p className="mt-4 text-sm font-medium text-gray-500">
            Total Expenses
          </p>

          <h2 className="mt-1 break-words text-2xl font-bold text-orange-600">
            {formatCurrency(totalExpense)}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Selected reporting period
          </p>
        </div>

        {/* BALANCE */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-blue-50 p-3">
              <Wallet className="text-blue-600" size={22} />
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-blue-700">
              BALANCE
            </span>
          </div>

          <p className="mt-4 text-sm font-medium text-gray-500">
            Current Balance
          </p>

          <h2 className="mt-1 break-words text-2xl font-bold text-blue-600">
            {formatCurrency(currentBalance)}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            {selectedAccount?.bankName ?? "All accounts combined"}
          </p>
        </div>

        {/* TRANSACTIONS */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-purple-50 p-3">
              <ReceiptText className="text-purple-600" size={22} />
            </div>

            <span className="rounded-full bg-purple-50 px-3 py-1 text-[10px] font-bold text-purple-700">
              ACTIVITY
            </span>
          </div>

          <p className="mt-4 text-sm font-medium text-gray-500">
            Total Transactions
          </p>

          <h2 className="mt-1 text-2xl font-bold text-purple-600">
            {totalTransactions.toLocaleString("en-IN")}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Selected reporting period
          </p>
        </div>
      </section>

      {/* CHART AND SUMMARY */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* CATEGORY CHART */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-base font-bold text-gray-800">
              Expense Breakdown
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              Expense distribution by category
            </p>
          </div>

          {expenseData.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <Tags size={30} className="text-gray-300" />

              <p className="mt-3 text-sm font-semibold text-gray-500">
                No expense data available
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Try changing your filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">

              <div className="relative mx-auto h-[270px] w-full max-w-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="62%"
                      outerRadius="88%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {expenseData.map((entry, index) => (
                        <Cell
                          key={`${entry.name}-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        formatCurrency(Number(value))
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-bold tracking-wider text-gray-400">
                    TOTAL SPENT
                  </span>

                  <strong className="mt-1 max-w-[90%] break-words text-center text-lg font-bold text-gray-800">
                    {formatCurrency(totalExpense)}
                  </strong>
                </div>
              </div>

              <div className="space-y-4">
                {categoryBreakdown.map((item, index) => (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length],
                        }}
                      />

                      <span className="truncate text-xs font-medium text-gray-600">
                        {item.categoryName}
                      </span>
                    </div>

                    <strong className="shrink-0 text-xs font-bold text-gray-800">
                      {formatCurrency(Number(item.totalAmount))}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* REPORT SUMMARY */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-gray-800">
            Report Summary
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Current filter selection
          </p>

          <div className="mt-5 space-y-4">

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-600">
                Report Period
              </span>

              <strong className="text-sm text-gray-800">
                {reportMode}
              </strong>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-600">
                Date Selection
              </span>

              <strong className="text-right text-sm text-gray-800">
                {reportMode === "DAILY"
                  ? formatDate(selectedDate)
                  : `${formatDate(startDate)} - ${formatDate(endDate)}`}
              </strong>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-600">
                Account
              </span>

              <strong className="text-sm text-gray-800">
                {selectedAccount?.bankName ?? "All Accounts"}
              </strong>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
              <span className="text-sm text-gray-600">
                Category
              </span>

              <strong className="text-sm text-gray-800">
                {selectedCategoryId === "all"
                  ? "All Categories"
                  : selectedCategory
                    ? getCategoryName(selectedCategory)
                    : "Selected Category"}
              </strong>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-700">
              Total Transactions
            </p>

            <p className="mt-1 text-2xl font-bold text-emerald-800">
              {totalTransactions.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </section>

      {/* EXPENSE TABLE */}

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-gray-800">
              Expense Transactions
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              Expense entries returned by the dashboard API
            </p>
          </div>

          <span className="w-fit rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700">
            {dailyExpenses.length.toLocaleString("en-IN")} Records
          </span>
        </div>

        {dailyExpenses.length === 0 ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center px-4 text-center">
            <ReceiptText size={30} className="text-gray-300" />

            <p className="mt-3 text-sm font-semibold text-gray-500">
              No expense transactions found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead>
                <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-4">#</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4 text-right">Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {dailyExpenses.map((expense, index) => (
                  <tr
                    key={expense.transactionId}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 text-xs text-gray-400">
                      {(index + 1).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                      {formatDate(expense.date)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold capitalize text-purple-700">
                        {expense.category || "Uncategorized"}
                      </span>
                    </td>

                    <td className="max-w-[260px] px-5 py-4 text-sm text-gray-600">
                      <span className="block truncate">
                        {expense.description || "-"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-bold text-orange-600">
                      {formatCurrency(Number(expense.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-3 sm:flex-row sm:items-center">
          <p className="text-xs text-gray-500">
            Showing {dailyExpenses.length.toLocaleString("en-IN")} expense records
          </p>

          <p className="text-xs font-semibold text-gray-700">
            Total Expenses: {formatCurrency(totalExpense)}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-xs text-gray-400">
        <span>Financial Analytics · {reportMode} Report</span>
        <span>Data provided by Dashboard Summary API</span>
      </div>
    </div>
  );
};

export default DashboardAnalytics;
