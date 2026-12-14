import { useState } from "react";
import { AlertCircle, Landmark, Loader2, Plus, RefreshCw } from "lucide-react";

import AccountCard from "../components/AccountCard";
import AddAccountModal from "../components/AddAccountModal";
import { useAccounts } from "../hooks/useAccounts";

import type { Account, CreateAccountPayload } from "../types/account.types";
import type { Transaction } from "../types/transaction.types";

interface AccountSectionProps {
  accounts: Account[];
  loading: boolean;
  error: string;
  fetchAccounts: () => Promise<void> | void;
  addAccount: (payload: CreateAccountPayload) => Promise<unknown>;
  editAccount: (bankId: number, payload: CreateAccountPayload) => Promise<unknown>;
  removeAccount: (bankId: number) => Promise<unknown>;
  onAddTransaction: (account: Account) => void;
  transactions?: Transaction[];
}

export function AccountSection({
  accounts,
  loading,
  error,
  fetchAccounts,
  addAccount,
  editAccount,
  removeAccount,
  onAddTransaction,
  transactions = [],
}: AccountSectionProps) {
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditingAccount(null);
    setShowModal(true);
  };

  const openEdit = (account: Account) => {
    setEditingAccount(account);
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingAccount(null);
  };

  const saveAccount = async (payload: CreateAccountPayload) => {
    try {
      setSaving(true);
      if (editingAccount) {
        await editAccount(editingAccount.bankId, payload);
      } else {
        await addAccount(payload);
      }
      await fetchAccounts();
      setShowModal(false);
      setEditingAccount(null);
    } catch (err) {
      console.error("Account save error:", err);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async (account: Account) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${account.bankName}?`
    );
    if (!confirmed) return;

    try {
      await removeAccount(account.bankId);
    } catch (err) {
      console.error("Account deletion error:", err);
      window.alert("Unable to delete account. Please try again.");
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-800">
            My Accounts
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            All your accounts in one place. Manage your money easily.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700"
        >
          <Plus size={17} />
          Add Account
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <Loader2 className="animate-spin text-emerald-600" size={28} />
          Loading your accounts...
        </div>
      ) : error ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-red-100 bg-white p-8 text-center">
          <AlertCircle className="text-red-500" size={30} />
          <h3 className="font-bold text-slate-800">Unable to load accounts</h3>
          <p className="text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void fetchAccounts()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Landmark className="text-emerald-600" size={38} />
          <h3 className="font-bold text-slate-800">No accounts available</h3>
          <p className="max-w-md text-sm text-slate-500">
            Your added bank accounts will appear here. Use Add Account to create
            your first account.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => {
            const accountTransactions = transactions.filter(
              (transaction) =>
                Number(transaction.account?.bankId) === Number(account.bankId)
            );

            const income = accountTransactions
              .filter((item) => item.transactionType === "INCOME")
              .reduce((sum, item) => sum + Number(item.amount || 0), 0);

            const expense = accountTransactions
              .filter((item) => item.transactionType === "EXPENSE")
              .reduce((sum, item) => sum + Number(item.amount || 0), 0);

            return (
              <div key={account.bankId} className="flex min-w-0 flex-col gap-3">
                <AccountCard
                  account={account}
                  onEdit={openEdit}
                  onDelete={deleteAccount}
                  totalIncome={income}
                  totalExpense={expense}
                />
                <button
                  type="button"
                  disabled={!account.isActive}
                  onClick={() => onAddTransaction(account)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={16} />
                  Add Transaction
                </button>
              </div>
            );
          })}
        </div>
      )}

      <AddAccountModal
        isOpen={showModal}
        onClose={closeModal}
        onSubmit={saveAccount}
        editingAccount={editingAccount}
      />
    </section>
  );
}

export default function Accounts({
  onAddTransaction,
  transactions = [],
}: {
  onAddTransaction: (account: Account) => void;
  transactions?: Transaction[];
}) {
  const {
    accounts,
    loading,
    error,
    fetchAccounts,
    addAccount,
    editAccount,
    removeAccount,
  } = useAccounts();

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-600">
          Account management
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
          Your Accounts
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage your bank accounts, balances, and transactions.
        </p>
      </div>

      <AccountSection
        accounts={accounts}
        loading={loading}
        error={error}
        fetchAccounts={fetchAccounts}
        addAccount={addAccount}
        editAccount={editAccount}
        removeAccount={removeAccount}
        onAddTransaction={onAddTransaction}
        transactions={transactions}
      />
    </div>
  );
}
