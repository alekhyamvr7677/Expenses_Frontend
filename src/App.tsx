
import { useEffect, useState } from "react";
import {
  Wallet,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Landmark,
  RefreshCw,
  AlertCircle,
  Loader2,
  TrendingUp,
  Receipt,
} from "lucide-react";

import Navbar from "./components/Navbar";
import AccountCard from "./components/AccountCard";
import AddAccountModal from "./components/AddAccountModal";
import TransactionModal from "./components/TransactionModal";
import DashboardAnalytics from "./pages/DashboardAnalytics";
import TransactionList from "./components/TransactionList";
import {
  createTransaction,
  getTransactions,
} from "./services/transactionService";

import type {
  CreateTransactionPayload,
  Transaction,
} from "./types/transaction.types";
import type {
  Account,
  CreateAccountPayload,
} from "./types/account.types";

import {
  getAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
} from "./services/accountService";

const formatCurrency = (amount: number, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

function App() {
  const [activePage, setActivePage] = useState("Overview");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [saving, setSaving] = useState(false);
const [showTransactionModal, setShowTransactionModal] = useState(false);
const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
const [transactionSaving, setTransactionSaving] = useState(false);
const [transactionRefreshKey, setTransactionRefreshKey] = useState(0);
  // Fetch accounts from backend
  const fetchAccounts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAccounts();
      setAccounts(Array.isArray(response) ? response : []);
    } catch (err) {
      console.error("Account loading error:", err);
      setError("Unable to load your accounts. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };
const fetchTransactions = async () => {
  try {
    const response = await getTransactions();

    setTransactions(
      Array.isArray(response) ? response : []
    );
  } catch (error) {
    console.error("Transaction loading error:", error);
  }
};
useEffect(() => {
  fetchAccounts();
  fetchTransactions();
}, []);

  // Display all accounts returned by the API
  const allAccounts = accounts;

  // Calculate total opening balance from active accounts
  const totalBalance = accounts
    .filter((account) => account.isActive)
    .reduce(
      (total, account) => total + Number(account.openingBalance || 0),
      0
    );

  // Create or update account
  const handleSaveAccount = async (payload: CreateAccountPayload) => {
    try {
      setSaving(true);

      if (editingAccount) {
        await updateAccount(editingAccount.bankId, payload);
      } else {
        await createAccount(payload);
      }

      await fetchAccounts();

      setShowAccountModal(false);
      setEditingAccount(null);
    } catch (err) {
      console.error("Account save error:", err);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Open Add Account modal
  const handleAddAccount = () => {
    setEditingAccount(null);
    setShowAccountModal(true);
  };

  // Open Edit Account modal
  const handleEditAccount = (account: Account) => {
    setEditingAccount(account);
    setShowAccountModal(true);
  };

  // Delete Account
  const handleDeleteAccount = async (account: Account) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${account.bankName}?`
    );

    if (!confirmed) return;

    try {
      await deleteAccount(account.bankId);
      await fetchAccounts();
    } catch (err) {
      console.error("Account deletion error:", err);
      alert("Unable to delete account. Please try again.");
    }
  };

  const closeAccountModal = () => {
    if (saving) return;

    setShowAccountModal(false);
    setEditingAccount(null);
  };

  // Navigate to Transactions page with the selected type
const handleAddTransaction = (account: Account) => {
  setSelectedAccount(account);
  setShowTransactionModal(true);
};

const handleSaveTransaction = async (
  payload: CreateTransactionPayload
) => {
  try {
    setTransactionSaving(true);

    await createTransaction(payload);

    // Refresh transactions for Account Cards
    await fetchTransactions();

    // Refresh Recent Transactions list
    setTransactionRefreshKey((prev) => prev + 1);

    setShowTransactionModal(false);
    setSelectedAccount(null);

    alert("Transaction added successfully!");
  } catch (error) {
    console.error("Transaction save error:", error);
    alert("Unable to save transaction. Please try again.");
  } finally {
    setTransactionSaving(false);
  }
};

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

        * {
          box-sizing: border-box;
        }

        .dashboard-app {
          min-height: 100vh;
          background: #f5f7fb;
          font-family: 'DM Sans', sans-serif;
          color: #17243b;
        }

        .dashboard-main {
          max-width: 1500px;
          margin: auto;
          padding: 38px 5% 35px;
        }

        /* Welcome section */

        .dashboard-welcome {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 25px;
          margin-bottom: 30px;
        }

        .welcome-eyebrow {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #159c78;
          font-size: 10px;
          letter-spacing: 1.5px;
          font-weight: 800;
          margin-bottom: 13px;
        }

        .welcome-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #28c69a;
          box-shadow: 0 0 0 4px #dff7ee;
        }

        .dashboard-welcome h1 {
          font-family: 'Manrope', sans-serif;
          font-size: clamp(25px, 3vw, 35px);
          letter-spacing: -1.2px;
          margin: 0 0 9px;
          color: #17243b;
          font-weight: 800;
        }

        .dashboard-welcome p {
          margin: 0;
          color: #7d899d;
          font-size: 13px;
          line-height: 1.8;
          max-width: 600px;
        }

        .welcome-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 10px;
        }

        .dashboard-primary-btn,
        .dashboard-income-btn,
        .dashboard-expense-btn {
          border: none;
          padding: 13px 17px;
          border-radius: 11px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: .2s ease;
          white-space: nowrap;
        }

        .dashboard-primary-btn {
          background: #159c78;
          color: #fff;
          box-shadow: 0 6px 15px #159c782b;
        }

        .dashboard-primary-btn:hover {
          background: #108364;
          transform: translateY(-2px);
        }

        .dashboard-income-btn {
          background: #e5f7ef;
          color: #159c78;
          border: 1px solid #ccefe0;
        }

        .dashboard-income-btn:hover {
          background: #d7f2e5;
          transform: translateY(-2px);
        }

        .dashboard-expense-btn {
          background: #fff1e9;
          color: #d87d57;
          border: 1px solid #ffe0d0;
        }

        .dashboard-expense-btn:hover {
          background: #ffe8dc;
          transform: translateY(-2px);
        }

        /* Summary cards */

        .dashboard-summary-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 38px;
        }

        .dashboard-summary-card {
          background: #fff;
          border: 1px solid #edf0f5;
          border-radius: 17px;
          padding: 23px;
          min-width: 0;
          box-shadow: 0 5px 20px #1b31520a;
        }

        .dashboard-summary-card.balance {
          background: #14213b;
          border-color: #14213b;
          color: #fff;
        }

        .summary-card-heading {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .summary-card-icon {
          width: 41px;
          height: 41px;
          border-radius: 12px;
          display: grid;
          place-items: center;
        }

        .summary-card-icon svg {
          width: 20px;
        }

        .summary-card-icon.balance-icon {
          color: #4de0b2;
          background: #263d58;
        }

        .summary-card-icon.income-icon {
          color: #159c78;
          background: #e5f7ef;
        }

        .summary-card-icon.expense-icon {
          color: #dd8955;
          background: #fff1e8;
        }

        .summary-card-label {
          color: #8c97a9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .balance .summary-card-label {
          color: #aab6c9;
        }

        .summary-card-value {
          font-family: 'Manrope', sans-serif;
          font-size: clamp(23px, 2.5vw, 30px);
          letter-spacing: -1px;
          margin: 22px 0 14px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .summary-card-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 7px;
          color: #9ba6b6;
          font-size: 10px;
        }

        .balance .summary-card-footer {
          color: #4de0b2;
        }

        .summary-card-footer .summary-muted {
          color: #a0aaba;
        }

        /* Accounts section */

        .dashboard-section {
          margin-bottom: 25px;
        }

        .dashboard-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 19px;
        }

        .dashboard-section-heading h2 {
          font-family: 'Manrope', sans-serif;
          font-size: 19px;
          letter-spacing: -.4px;
          margin: 0 0 5px;
          color: #1a2941;
          font-weight: 800;
        }

        .dashboard-section-heading p {
          color: #929caf;
          font-size: 12px;
          margin: 0;
        }

        .dashboard-text-btn {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #159c78;
          background: transparent;
          border: none;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .dashboard-text-btn:hover {
          color: #087c5b;
        }

        .dashboard-accounts-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        /* Loading and empty states */

        .dashboard-message {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: #fff;
          border: 1px solid #edf0f5;
          border-radius: 16px;
          color: #8793a5;
          text-align: center;
          padding: 30px;
        }

        .dashboard-message h3 {
          margin: 0;
          font-size: 15px;
          color: #29374d;
        }

        .dashboard-message p {
          margin: 0;
          font-size: 12px;
          line-height: 1.7;
        }

        .dashboard-retry {
          border: none;
          border-radius: 9px;
          background: #eaf8f3;
          color: #159c78;
          padding: 10px 15px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .dashboard-loading-icon {
          animation: dashboard-spin 1s linear infinite;
        }

        @keyframes dashboard-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .dashboard-footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding-top: 25px;
          color: #a0aaba;
          font-size: 10px;
        }

        /* Other navigation pages */

        .dashboard-placeholder {
          min-height: 300px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          text-align: center;
          background: #fff;
          border: 1px solid #edf0f5;
          border-radius: 17px;
          padding: 30px;
        }

        .dashboard-placeholder-icon {
          width: 58px;
          height: 58px;
          display: grid;
          place-items: center;
          border-radius: 17px;
          background: #e5f7ef;
          color: #159c78;
        }

        .dashboard-placeholder h2 {
          margin: 0;
          font-size: 20px;
          color: #17243b;
        }

        .dashboard-placeholder p {
          margin: 0;
          font-size: 13px;
          color: #929caf;
        }

        @media(max-width: 1050px) {
          .dashboard-accounts-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .welcome-actions {
            max-width: 390px;
          }
        }

        @media(max-width: 700px) {
          .dashboard-main {
            padding: 27px 4% 22px;
          }

          .dashboard-welcome {
            align-items: flex-start;
            flex-direction: column;
          }

          .welcome-actions {
            width: 100%;
            max-width: none;
            justify-content: flex-start;
          }

          .welcome-actions button {
            flex: 1;
          }

          .dashboard-summary-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .dashboard-accounts-grid {
            grid-template-columns: 1fr;
          }

          .dashboard-section-heading h2 {
            font-size: 17px;
          }

          .dashboard-footer {
            flex-direction: column;
          }
        }

        @media(max-width: 420px) {
          .welcome-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }

          .dashboard-primary-btn {
            grid-column: 1 / -1;
          }
        }
          .account-transaction-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.account-add-transaction-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 12px 15px;
  border: 1px dashed #159c78;
  border-radius: 12px;
  background: #edfaf5;
  color: #118565;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.account-add-transaction-btn:hover {
  background: #159c78;
  color: #ffffff;
  border-style: solid;
  transform: translateY(-2px);
  box-shadow: 0 5px 14px #159c7825;
}
      `}</style>

      <div className="dashboard-app">
        <Navbar
          activePage={activePage}
          onNavigate={setActivePage}
        />

        <main className="dashboard-main">
          {activePage === "Overview" ? (
            <>
              {/* Welcome section */}
              <section className="dashboard-welcome">
                <div>
                  <div className="welcome-eyebrow">
                    <span className="welcome-dot" />
                    YOUR PERSONAL FINANCE SPACE
                  </div>

                  <h1>Welcome back! 👋</h1>

                  <p>
                    Take control of your finances. Manage your accounts,
                    track every transaction, and make smarter financial
                    decisions every day.
                  </p>
                </div>

                <div className="welcome-actions">
                

                  <button
                    className="dashboard-primary-btn"
                    onClick={handleAddAccount}
                  >
                    <Plus size={19} />
                    Add Account
                  </button>
                </div>
              </section>

              {/* Summary cards */}
              <section className="dashboard-summary-grid">
                <div className="dashboard-summary-card balance">
                  <div className="summary-card-heading">
                    <div className="summary-card-icon balance-icon">
                      <Wallet />
                    </div>

                    <span className="summary-card-label">
                      TOTAL OPENING BALANCE
                    </span>
                  </div>

                  <h2 className="summary-card-value">
                    {formatCurrency(totalBalance)}
                  </h2>

                  <div className="summary-card-footer">
                    <span>Across active accounts</span>
                    <span className="summary-muted">
                      {accounts.filter((account) => account.isActive).length}{" "}
                      active accounts
                    </span>
                  </div>
                </div>

                <div className="dashboard-summary-card">
                  <div className="summary-card-heading">
                    <div className="summary-card-icon income-icon">
                      <ArrowDownRight />
                    </div>

                    <span className="summary-card-label">
                      TOTAL INCOME
                    </span>
                  </div>

                  <h2 className="summary-card-value">₹0.00</h2>

                  <div className="summary-card-footer">
                    <span>Income received</span>
                    <span className="summary-muted">This month</span>
                  </div>
                </div>

                <div className="dashboard-summary-card">
                  <div className="summary-card-heading">
                    <div className="summary-card-icon expense-icon">
                      <ArrowUpRight />
                    </div>

                    <span className="summary-card-label">
                      TOTAL EXPENSES
                    </span>
                  </div>

                  <h2 className="summary-card-value">₹0.00</h2>

                  <div className="summary-card-footer">
                    <span>Money spent</span>
                    <span className="summary-muted">This month</span>
                  </div>
                </div>
              </section>

              {/* My Accounts */}
              <section className="dashboard-section">
                <div className="dashboard-section-heading">
                  <div>
                    <h2>My Accounts</h2>
                    <p>
                      All your accounts in one place. Manage your money easily.
                    </p>
                  </div>

                  <button
                    className="dashboard-text-btn"
                    onClick={() => setActivePage("Accounts")}
                  >
                    View all
                    <ArrowUpRight size={16} />
                  </button>
                </div>

                {loading ? (
                  <div className="dashboard-message">
                    <Loader2
                      className="dashboard-loading-icon"
                      size={28}
                    />
                    <p>Loading your accounts...</p>
                  </div>
                ) : error ? (
                  <div className="dashboard-message">
                    <AlertCircle size={29} color="#d9534f" />
                    <h3>Unable to load accounts</h3>
                    <p>{error}</p>

                    <button
                      className="dashboard-retry"
                      onClick={fetchAccounts}
                    >
                      <RefreshCw size={15} />
                      Try Again
                    </button>
                  </div>
                ) : allAccounts.length === 0 ? (
                  <div className="dashboard-message">
                    <Landmark size={38} color="#159c78" />

                    <h3>No accounts available</h3>

                    <p>
                      Your added bank accounts will appear here.
                      Use the Add Account button above to create an account.
                    </p>
                  </div>
                ) : (
<div className="dashboard-accounts-grid">
  {allAccounts.map((account) => {
    // Get transactions belonging to this bank account
    const accountTransactions = transactions.filter(
      (transaction) =>
        Number(transaction.account?.bankId) ===
        Number(account.bankId)
    );

    // Calculate total income
    const totalIncome = accountTransactions
      .filter(
        (transaction) =>
          transaction.transactionType === "INCOME"
      )
      .reduce(
        (total, transaction) =>
          total + Number(transaction.amount || 0),
        0
      );

    // Calculate total expense
    const totalExpense = accountTransactions
      .filter(
        (transaction) =>
          transaction.transactionType === "EXPENSE"
      )
      .reduce(
        (total, transaction) =>
          total + Number(transaction.amount || 0),
        0
      );

    return (
      <div
        className="account-transaction-wrapper"
        key={account.bankId}
      >
        <AccountCard
          account={account}
          onEdit={handleEditAccount}
          onDelete={handleDeleteAccount}
          totalIncome={totalIncome}
          totalExpense={totalExpense}
        />

        <button
          className="account-add-transaction-btn"
          onClick={() => handleAddTransaction(account)}
        >
          <Plus size={16} />
          Add Transaction
        </button>
      </div>
    );
  })}
</div>
                )}
              </section>
              <TransactionList refreshKey={transactionRefreshKey} />
            </>
          ) : activePage === "Analytics" ? (
            <DashboardAnalytics />
          ) : (
            <div className="dashboard-placeholder">
              <div className="dashboard-placeholder-icon">
                <Receipt size={28} />
              </div>

              <h2>{activePage}</h2>

              <p>
                The {activePage} page will be connected next.
              </p>

              {activePage === "Transactions" && (
                <p>
                  Selected transaction type:{" "}
                  <strong>
                    {sessionStorage.getItem("selectedTransactionType") ||
                      "Not selected"}
                  </strong>
                </p>
              )}

              <button
                className="dashboard-primary-btn"
                onClick={() => setActivePage("Overview")}
              >
                Back to Overview
              </button>
            </div>
          )}

          <footer className="dashboard-footer">
            <span>© 2026 AAFinora. Your money, your control.</span>
            <span>Made for smarter financial habits.</span>
          </footer>
        </main>

        {/* Add / Edit Account Modal */}
        <AddAccountModal
          isOpen={showAccountModal}
          onClose={closeAccountModal}
          onSubmit={handleSaveAccount}
          editingAccount={editingAccount}
        />
        <TransactionModal
  isOpen={showTransactionModal}
  selectedAccount={selectedAccount}
  onClose={() => {
    if (!transactionSaving) {
      setShowTransactionModal(false);
      setSelectedAccount(null);
    }
  }}
  onSubmit={handleSaveTransaction}
/>
      </div>
    </>
  );
}

export default App;
