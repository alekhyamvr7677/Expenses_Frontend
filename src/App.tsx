import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import TransactionModal from "./components/TransactionModal";
import DashboardAnalytics from "./pages/DashboardAnalytics";
import Overview from "./pages/Overview";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import Login from "./components/Login";
import Register from "./components/Register";

import {
  createTransaction,
  getTransactions,
} from "./services/transactionService";

import type { Account } from "./types/account.types";
import type {
  CreateTransactionPayload,
  Transaction,
} from "./types/transaction.types";

const pagePaths: Record<string, string> = {
  Overview: "/",
  Analytics: "/analytics",
  Transactions: "/transactions",
  Budgets: "/budgets",
  Reports: "/reports",
  Accounts: "/accounts",
};

function ProtectedRoute() {
  const token = localStorage.getItem("token");

  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  const activePage =
    Object.keys(pagePaths).find(
      (page) => pagePaths[page] === location.pathname
    ) ?? "Overview";

  const isKnownPath = Object.values(pagePaths).includes(
    location.pathname
  );

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [transactionSaving, setTransactionSaving] = useState(false);
  const [transactionRefreshKey, setTransactionRefreshKey] = useState(0);

  const handleNavigate = (page: string) => {
    navigate(pagePaths[page] ?? "/");
  };
const handleLogout = () => {
  localStorage.removeItem("token");
  navigate("/login", { replace: true });
};
  const fetchTransactions = async () => {
    try {
      const response = await getTransactions();

      setTransactions(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Transaction loading error:", error);
    }
  };

  useEffect(() => {
    void fetchTransactions();
  }, []);

  const handleAddTransaction = (account: Account) => {
    setSelectedAccount(account);
    setShowTransactionModal(true);
  };

  const closeTransactionModal = () => {
    if (transactionSaving) return;

    setShowTransactionModal(false);
    setSelectedAccount(null);
  };

  const handleSaveTransaction = async (
    payload: CreateTransactionPayload
  ) => {
    try {
      setTransactionSaving(true);

      await createTransaction(payload);
      await fetchTransactions();

      setTransactionRefreshKey((previous) => previous + 1);

      setShowTransactionModal(false);
      setSelectedAccount(null);

      window.alert("Transaction added successfully!");
    } catch (error) {
      console.error("Transaction save error:", error);
      window.alert("Unable to save transaction. Please try again.");
    } finally {
      setTransactionSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] font-sans text-slate-800">
      <div className="sticky top-0 z-50 relative">
  <Navbar />

  <button
    type="button"
    onClick={handleLogout}
    className="absolute right-6 top-4 z-60 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
  >
    Logout
  </button>
</div>

      <main className="mx-auto min-h-[calc(100vh-150px)] w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        {!isKnownPath ? (
          <Navigate to="/" replace />
        ) : activePage === "Overview" ? (
          <Overview
            onNavigate={handleNavigate}
            onAddTransaction={handleAddTransaction}
            transactions={transactions}
            transactionRefreshKey={transactionRefreshKey}
          />
        ) : activePage === "Accounts" ? (
          <Accounts
            onAddTransaction={handleAddTransaction}
            transactions={transactions}
          />
        ) : activePage === "Transactions" ? (
          <Transactions refreshKey={transactionRefreshKey} />
        ) : activePage === "Analytics" ? (
          <DashboardAnalytics />
        ) : (
          <section className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
              <span className="text-2xl font-bold">
                {activePage.charAt(0)}
              </span>
            </div>

            <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
              {activePage}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              This page will be connected next.
            </p>

            <button
              type="button"
              onClick={() => handleNavigate("Overview")}
              className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Back to Overview
            </button>
          </section>
        )}
      </main>

      <footer className="mx-auto flex w-full max-w-[1500px] flex-col justify-between gap-2 px-4 pb-6 text-[11px] text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <span>© 2026 AAFinora. Your money, your control.</span>
        <span>Made for smarter financial habits.</span>
      </footer>

      <TransactionModal
        isOpen={showTransactionModal}
        selectedAccount={selectedAccount}
        onClose={closeTransactionModal}
        onSubmit={handleSaveTransaction}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/*" element={<AppContent />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
