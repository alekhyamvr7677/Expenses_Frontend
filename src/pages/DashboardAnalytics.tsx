
import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  RefreshCw,
  Loader2,
  ChartNoAxesCombined,
} from "lucide-react";

import { getTransactions } from "../services/transactionService";
import { getAccounts } from "../services/accountService";
import type { Transaction } from "../types/transaction.types";
import type { Account } from "../types/account.types";

type DateRange = "month" | "3months" | "6months" | "year";

const COLORS = [
  "#159c78",
  "#e5a05b",
  "#6687d9",
  "#a78bdb",
  "#e17b83",
  "#54a9bd",
  "#9ba6b6",
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const getTransactionDate = (transaction: Transaction) => {
  const value = transaction.transactionDate || transaction.createdAt;
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getStartDate = (range: DateRange) => {
  const now = new Date();

  switch (range) {
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "3months":
      return new Date(now.getFullYear(), now.getMonth() - 2, 1);
    case "6months":
      return new Date(now.getFullYear(), now.getMonth() - 5, 1);
    case "year":
      return new Date(now.getFullYear(), 0, 1);
  }
};

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const DashboardAnalytics = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [range, setRange] = useState<DateRange>("month");
  // "all" shows combined analytics; a bankId shows analytics for one account.
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [transactionData, accountData] = await Promise.all([
        getTransactions(),
        getAccounts(),
      ]);

      setTransactions(
        Array.isArray(transactionData) ? transactionData : []
      );
      setAccounts(Array.isArray(accountData) ? accountData : []);
    } catch (err) {
      console.error("Analytics loading error:", err);
      setError("Unable to load analytics. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const startDate = useMemo(() => getStartDate(range), [range]);

  const selectedAccounts = useMemo(
    () =>
      selectedAccountId === "all"
        ? accounts
        : accounts.filter(
            (account) => String(account.bankId) === selectedAccountId
          ),
    [accounts, selectedAccountId]
  );

  const selectedTransactions = useMemo(
    () =>
      selectedAccountId === "all"
        ? transactions
        : transactions.filter(
            (transaction) =>
              String(transaction.account?.bankId ?? "") === selectedAccountId
          ),
    [transactions, selectedAccountId]
  );

  const selectedAccount =
    selectedAccountId === "all"
      ? null
      : accounts.find((account) => String(account.bankId) === selectedAccountId) || null;

  const filteredTransactions = useMemo(
    () =>
      selectedTransactions.filter((transaction) => {
        const date = getTransactionDate(transaction);
        return date && date >= startDate && date <= new Date();
      }),
    [selectedTransactions, startDate]
  );

  const totalIncome = filteredTransactions
    .filter((t) => t.transactionType === "INCOME")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.transactionType === "EXPENSE")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const openingBalance = selectedAccounts
    .filter((account) => account.isActive)
    .reduce(
      (sum, account) => sum + Number(account.openingBalance || 0),
      0
    );

  // Current balance uses all available transactions for the selected account(s),
  // not only the currently selected report period.
  const currentBalance = selectedTransactions.reduce(
    (sum, transaction) =>
      sum +
      (transaction.transactionType === "INCOME"
        ? Number(transaction.amount || 0)
        : -Number(transaction.amount || 0)),
    openingBalance
  );

  // Expense category donut data
  const expenseData = useMemo(() => {
    const categoryTotals = new Map<string, number>();

    filteredTransactions
      .filter((t) => t.transactionType === "EXPENSE")
      .forEach((t) => {
        const category = t.category?.categoryName || "Uncategorized";
        categoryTotals.set(
          category,
          (categoryTotals.get(category) || 0) + Number(t.amount || 0)
        );
      });

    return Array.from(categoryTotals, ([name, value]) => ({
      name,
      value,
    })).sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  // Monthly income and expense data
  const monthlyData = useMemo(() => {
    const months: {
      key: string;
      month: string;
      income: number;
      expense: number;
    }[] = [];

    const now = new Date();
    const cursor = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      1
    );

    while (
      cursor.getFullYear() < now.getFullYear() ||
      (cursor.getFullYear() === now.getFullYear() &&
        cursor.getMonth() <= now.getMonth())
    ) {
      const key = `${cursor.getFullYear()}-${String(
        cursor.getMonth() + 1
      ).padStart(2, "0")}`;

      months.push({
        key,
        month: cursor.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        income: 0,
        expense: 0,
      });

      cursor.setMonth(cursor.getMonth() + 1);
    }

    filteredTransactions.forEach((t) => {
      const date = getTransactionDate(t);
      if (!date) return;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = months.find((m) => m.key === key);
      if (!month) return;

      if (t.transactionType === "INCOME") {
        month.income += Number(t.amount || 0);
      } else {
        month.expense += Number(t.amount || 0);
      }
    });

    return months;
  }, [filteredTransactions, startDate]);

  // Running combined balance trend.
  // Assumes the API returns the complete transaction history.
  const balanceData = useMemo(() => {
    const sorted = selectedTransactions
      .map((transaction) => ({
        transaction,
        date: getTransactionDate(transaction),
      }))
      .filter(
        (item): item is { transaction: Transaction; date: Date } =>
          item.date !== null
      )
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    let runningBalance = openingBalance;

    // Apply transactions before the selected range to get its starting balance.
    sorted.forEach(({ transaction, date }) => {
      if (date >= startDate) return;

      const amount = Number(transaction.amount || 0);
      runningBalance +=
        transaction.transactionType === "INCOME" ? amount : -amount;
    });

    const dailyChanges = new Map<string, number>();

    sorted.forEach(({ transaction, date }) => {
      if (date < startDate || date > new Date()) return;

      const key = dateKey(date);
      const amount = Number(transaction.amount || 0);
      const change =
        transaction.transactionType === "INCOME" ? amount : -amount;

      dailyChanges.set(key, (dailyChanges.get(key) || 0) + change);
    });

    const points = [
      {
        date: startDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        }),
        balance: runningBalance,
      },
    ];

    Array.from(dailyChanges.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([key, change]) => {
        runningBalance += change;

        const [, month, day] = key.split("-");

        points.push({
          date: new Date(
            Number(key.slice(0, 4)),
            Number(month) - 1,
            Number(day)
          ).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
          }),
          balance: runningBalance,
        });
      });

    return points;
  }, [selectedTransactions, openingBalance, startDate]);

  const rangeOptions: { label: string; value: DateRange }[] = [
    { label: "This Month", value: "month" },
    { label: "3 Months", value: "3months" },
    { label: "6 Months", value: "6months" },
    { label: "This Year", value: "year" },
  ];

  if (loading) {
    return (
      <div className="analytics-state">
        <Loader2 className="analytics-spinner" size={30} />
        <p>Preparing your financial analytics...</p>
        <style>{analyticsStyles}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-state">
        <p>{error}</p>
        <button className="analytics-retry" onClick={fetchData}>
          <RefreshCw size={15} /> Try Again
        </button>
        <style>{analyticsStyles}</style>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <style>{analyticsStyles}</style>

      <div className="analytics-header">
        <div>
          <div className="analytics-eyebrow">
            <ChartNoAxesCombined size={15} />
            YOUR FINANCIAL INSIGHTS
          </div>
          <h1>Financial Analytics</h1>
          <p>Understand your spending, income and balance trends.</p>
        </div>

        <button className="analytics-refresh" onClick={fetchData}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="analytics-filter-row">
        <div>
          <span className="analytics-filter-label">REPORT PERIOD</span>
          <div className="analytics-range-options">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                className={
                  range === option.value ? "analytics-range active" : "analytics-range"
                }
                onClick={() => setRange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="analytics-account-filter">
          <span className="analytics-filter-label">ACCOUNT VIEW</span>
          <div className="analytics-account-options" role="group" aria-label="Filter analytics by account">
            <button
              type="button"
              className={selectedAccountId === "all" ? "analytics-account-option active" : "analytics-account-option"}
              aria-pressed={selectedAccountId === "all"}
              onClick={() => setSelectedAccountId("all")}
            >
              All Accounts
            </button>
            {accounts.map((account) => (
              <button
                type="button"
                key={account.bankId}
                className={selectedAccountId === String(account.bankId) ? "analytics-account-option active" : "analytics-account-option"}
                aria-pressed={selectedAccountId === String(account.bankId)}
                onClick={() => setSelectedAccountId(String(account.bankId))}
              >
                {account.bankName}
              </button>
            ))}
          </div>
        </div>

        <span className="analytics-period-note">
          {startDate.toLocaleDateString("en-IN")} –{" "}
          {new Date().toLocaleDateString("en-IN")}
        </span>
      </div>

      <div className="analytics-kpi-grid">
        <div className="analytics-kpi">
          <div className="analytics-kpi-icon income">
            <TrendingUp size={20} />
          </div>
          <span>Total Income</span>
          <strong className="income-text">{formatCurrency(totalIncome)}</strong>
          <small>Selected period</small>
        </div>

        <div className="analytics-kpi">
          <div className="analytics-kpi-icon expense">
            <TrendingDown size={20} />
          </div>
          <span>Total Expenses</span>
          <strong className="expense-text">{formatCurrency(totalExpense)}</strong>
          <small>Selected period</small>
        </div>

        <div className="analytics-kpi">
          <div className="analytics-kpi-icon balance">
            <Wallet size={20} />
          </div>
          <span>{selectedAccount ? `${selectedAccount.bankName} Balance` : "Current Combined Balance"}</span>
          <strong>{formatCurrency(currentBalance)}</strong>
          <small>
            {selectedAccount
              ? `Opening balance + all ${selectedAccount.bankName} transactions`
              : `Opening balances + all transactions across ${selectedAccounts.length} accounts`}
          </small>
        </div>
      </div>

      <div className="analytics-main-grid">
        <section className="analytics-panel expense-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Expense Breakdown</h2>
              <p>Where your money is going</p>
            </div>
            <span className="analytics-panel-tag">BY CATEGORY</span>
          </div>

          {expenseData.length === 0 ? (
            <div className="analytics-empty">
              No expense transactions in this period.
            </div>
          ) : (
            <div className="analytics-donut-layout">
              <div className="analytics-donut">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="65%"
                      outerRadius="88%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {expenseData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="analytics-donut-center">
                  <small>TOTAL SPENT</small>
                  <strong>{formatCurrency(totalExpense)}</strong>
                </div>
              </div>

              <div className="analytics-legend">
                {expenseData.map((item, index) => (
                  <div className="analytics-legend-item" key={item.name}>
                    <span
                      className="analytics-legend-dot"
                      style={{
                        background: COLORS[index % COLORS.length],
                      }}
                    />
                    <span className="analytics-legend-name">{item.name}</span>
                    <strong>{formatCurrency(item.value)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Income vs Expenses</h2>
              <p>Compare your monthly cash flow</p>
            </div>
            <span className="analytics-panel-tag">MONTHLY</span>
          </div>

          {monthlyData.length === 0 ? (
            <div className="analytics-empty">No monthly data available.</div>
          ) : (
            <div className="analytics-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 12, right: 8, left: 0, bottom: 2 }}
                  barGap={5}
                >
                  <CartesianGrid stroke="#edf0f5" vertical={false} />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8995a7", fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8995a7", fontSize: 10 }}
                    tickFormatter={(value) =>
                      value >= 1000 ? `₹${value / 1000}k` : `₹${value}`
                    }
                    width={48}
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #edf0f5",
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#159c78"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expense"
                    fill="#e58b68"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="analytics-panel analytics-balance-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Balance Trend</h2>
            <p>
              {selectedAccount
                ? `How your ${selectedAccount.bankName} balance has changed`
                : "How your combined account balance has changed"}
            </p>
          </div>
          <span className="analytics-panel-tag">BALANCE HISTORY</span>
        </div>

        {selectedTransactions.length === 0 ? (
          <div className="analytics-empty">
            Add transactions to see your balance trend.
          </div>
        ) : (
          <div className="analytics-chart analytics-line-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={balanceData}
                margin={{ top: 15, right: 18, left: 5, bottom: 5 }}
              >
                <CartesianGrid stroke="#edf0f5" vertical={false} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#8995a7", fontSize: 11 }}
                  minTickGap={25}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#8995a7", fontSize: 10 }}
                  tickFormatter={(value) =>
                    value >= 1000 ? `₹${value / 1000}k` : `₹${value}`
                  }
                  width={52}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #edf0f5",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="balance"
                  name="Account Balance"
                  stroke="#159c78"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6, fill: "#159c78" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="analytics-chart-note">
          Balance trend assumes the API returns complete transaction history
          and that opening balances are the starting balances before those transactions.
        </p>
      </section>
    </div>
  );
};

const analyticsStyles = `
.analytics-page {
  font-family: 'DM Sans', sans-serif;
  color: #17243b;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.analytics-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}
.analytics-eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #159c78;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.3px;
  margin-bottom: 10px;
}
.analytics-header h1 {
  font-family: 'Manrope', sans-serif;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -1px;
  margin: 0 0 7px;
  font-weight: 800;
}
.analytics-header p {
  color: #8995a7;
  font-size: 13px;
  margin: 0;
}
.analytics-refresh, .analytics-retry {
  border: 1px solid #dceee7;
  border-radius: 10px;
  background: #effaf5;
  color: #159c78;
  padding: 11px 14px;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.analytics-filter-row {
  display: flex;
  justify-content: space-between;
  align-items: end;
  flex-wrap: wrap;
  gap: 15px;
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 15px;
  padding: 16px 18px;
}
.analytics-filter-label {
  display: block;
  color: #9ba5b4;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
  margin-bottom: 9px;
}
.analytics-range-options {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.analytics-range {
  border: 1px solid #e9edf2;
  background: #fff;
  color: #778397;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.analytics-range.active {
  background: #159c78;
  border-color: #159c78;
  color: #fff;
}
.analytics-period-note {
  color: #8995a7;
  font-size: 11px;
  align-self: flex-end;
}
.analytics-account-filter {
  flex: 1 1 100%;
  min-width: 0;
  padding-top: 3px;
}
.analytics-account-options {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.analytics-account-option {
  border: 1px solid #e3e9f0;
  background: #f8fafc;
  color: #718096;
  border-radius: 999px;
  padding: 8px 13px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: .18s ease;
}
.analytics-account-option:hover {
  border-color: #159c78;
  color: #159c78;
  transform: translateY(-1px);
}
.analytics-account-option.active {
  background: #159c78;
  border-color: #159c78;
  color: #fff;
  box-shadow: 0 4px 10px #159c7825;
}
.analytics-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}
.analytics-kpi {
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 15px;
  padding: 19px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.analytics-kpi-icon {
  width: 39px;
  height: 39px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  margin-bottom: 3px;
}
.analytics-kpi-icon.income {
  color: #159c78;
  background: #eaf8f1;
}
.analytics-kpi-icon.expense {
  color: #d98260;
  background: #fff1e9;
}
.analytics-kpi-icon.balance {
  color: #607fd0;
  background: #edf1ff;
}
.analytics-kpi > span {
  color: #8995a7;
  font-size: 11px;
  font-weight: 600;
}
.analytics-kpi strong {
  font-family: 'Manrope', sans-serif;
  font-size: clamp(19px, 2vw, 25px);
  font-weight: 800;
  overflow-wrap: anywhere;
}
.analytics-kpi strong.income-text { color: #159c78; }
.analytics-kpi strong.expense-text { color: #d98260; }
.analytics-kpi small {
  color: #a0aaba;
  font-size: 10px;
}
.analytics-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 17px;
}
.analytics-panel {
  min-width: 0;
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 16px;
  padding: 21px;
  box-shadow: 0 5px 20px #1b315208;
}
.analytics-panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
}
.analytics-panel-heading h2 {
  margin: 0 0 5px;
  color: #26354c;
  font-family: 'Manrope', sans-serif;
  font-size: 15px;
  font-weight: 800;
}
.analytics-panel-heading p {
  color: #9ba5b4;
  font-size: 11px;
  margin: 0;
}
.analytics-panel-tag {
  flex-shrink: 0;
  color: #159c78;
  background: #effaf5;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: .6px;
}
.analytics-donut-layout {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 240px;
}
.analytics-donut {
  position: relative;
  width: 52%;
  height: 235px;
  min-width: 150px;
}
.analytics-donut-center {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.analytics-donut-center small {
  color: #9ba5b4;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .7px;
}
.analytics-donut-center strong {
  color: #26354c;
  font-size: 15px;
  margin-top: 5px;
}
.analytics-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.analytics-legend-item {
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr);
  align-items: center;
  gap: 6px 8px;
}
.analytics-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.analytics-legend-name {
  color: #8995a7;
  font-size: 10px;
  overflow-wrap: anywhere;
}
.analytics-legend-item strong {
  grid-column: 2;
  color: #26354c;
  font-size: 11px;
}
.analytics-chart {
  width: 100%;
  height: 265px;
}
.analytics-line-chart {
  height: 290px;
}
.analytics-empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  color: #9ba5b4;
  font-size: 12px;
  text-align: center;
}
.analytics-chart-note {
  color: #a0aaba;
  font-size: 10px;
  line-height: 1.6;
  margin: 10px 0 0;
}
.analytics-state {
  min-height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  color: #8995a7;
  font-size: 13px;
}
.analytics-spinner {
  animation: analytics-spin 1s linear infinite;
  color: #159c78;
}
@keyframes analytics-spin {
  to { transform: rotate(360deg); }
}
@media (max-width: 1000px) {
  .analytics-main-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 700px) {
  .analytics-kpi-grid {
    grid-template-columns: 1fr;
  }
  .analytics-header {
    align-items: flex-start;
  }
  .analytics-filter-row {
    align-items: flex-start;
  }
  .analytics-donut-layout {
    flex-direction: column;
  }
  .analytics-donut {
    width: 100%;
    max-width: 260px;
  }
  .analytics-legend {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .analytics-panel {
    padding: 16px;
  }
}
`;

export default DashboardAnalytics;
