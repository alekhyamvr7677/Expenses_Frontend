import { useEffect, useMemo, useState } from "react";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "../../services/transactionService";
import { getCategories } from "../../services/categoryService";
import { getAccounts } from "../../services/accountService";

import type {
  Transaction,
  CreateTransactionPayload,
} from "../../types/transaction.types";
import type { Category } from "../../types/category.types";
import type { Account } from "../../types/account.types";

/*
  Assumed types (adjust to your backend):

  export type TransactionType = "INCOME" | "EXPENSE";

  export interface Transaction {
    transactionId: number;
    amount: number;
    description: string;
    transactionType: TransactionType;
    category: Category;
    account: Account;
    createdAt: string;
    updatedAt: string;
  }

  // IMPORTANT: change the id fields if your POST body differs
  // (e.g. nested { category: { categoryId }, account: { bankId } }).
  export interface CreateTransactionPayload {
    amount: number;
    description: string;
    transactionType: TransactionType;
    categoryId: number;
    accountId: number;
  }
*/

type TxType = "INCOME" | "EXPENSE";
type Filter = "ALL" | TxType;

type FormState = {
  amount: string;
  description: string;
  transactionType: TxType;
  categoryId: string;
  accountId: string;
};

const emptyForm: FormState = {
  amount: "",
  description: "",
  transactionType: "EXPENSE",
  categoryId: "",
  accountId: "",
};

// ---------- helpers ----------
const formatMoney = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
};

const dayKey = (iso: string) => iso.slice(0, 10); // YYYY-MM-DD

const dayLabel = (key: string) => {
  const date = new Date(`${key}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 " +
  "focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";

// ---------- modal ----------
const Modal = ({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    onClick={onClose}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          ✕
        </button>
      </div>
      {children}
    </div>
  </div>
);

// ---------- page ----------
const Transactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError("");
      const [tx, cats, accs] = await Promise.all([
        getTransactions(),
        getCategories(),
        getAccounts(),
      ]);
      setTransactions(tx);
      setCategories(cats);
      setAccounts(accs);
    } catch (err) {
      console.error(err);
      setError("Unable to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  const refreshTransactions = async () => {
    try {
      setTransactions(await getTransactions());
    } catch (err) {
      console.error(err);
      setError("Unable to refresh transactions.");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Newest first, filtered, grouped by day
  const groups = useMemo(() => {
    const sorted = [...transactions]
      .filter((t) => filter === "ALL" || t.transactionType === filter)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const map = new Map<string, Transaction[]>();
    sorted.forEach((t) => {
      const key = dayKey(t.createdAt);
      map.set(key, [...(map.get(key) ?? []), t]);
    });
    return Array.from(map.entries()); // already in newest-first order
  }, [transactions, filter]);

  // Income / expense totals per currency
  const totals = useMemo(() => {
    const result: Record<string, { income: number; expense: number }> = {};
    transactions.forEach((t) => {
      const cur = t.account.currency;
      result[cur] ??= { income: 0, expense: 0 };
      if (t.transactionType === "INCOME") result[cur].income += t.amount;
      else result[cur].expense += t.amount;
    });
    return result;
  }, [transactions]);

  const categoryOptions = categories.filter(
    (c) => c.categoryType === form.transactionType
  );
  const activeAccounts = accounts.filter((a) => a.isActive);

  // ---------- form handlers ----------
  const openAddForm = () => {
    setEditingId(null);
    setFormError("");
    setForm({
      ...emptyForm,
      accountId: activeAccounts[0] ? String(activeAccounts[0].bankId) : "",
    });
    setShowForm(true);
  };

  const openEditForm = (t: Transaction) => {
    setEditingId(t.transactionId);
    setFormError("");
    setForm({
      amount: String(t.amount),
      description: t.description,
      transactionType: t.transactionType,
      categoryId: String(t.category.categoryId),
      accountId: String(t.account.bankId),
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleTypeChange = (type: TxType) => {
    // categories depend on the type, so clear the selection
    setForm((prev) => ({ ...prev, transactionType: type, categoryId: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.categoryId || !form.accountId) {
      setFormError("Choose a category and an account.");
      return;
    }

    const payload: CreateTransactionPayload = {
      amount: Number(form.amount),
      description: form.description.trim(),
      transactionType: form.transactionType,
      categoryId: Number(form.categoryId),
      accountId: Number(form.accountId),
    };

    try {
      setSaving(true);
      setFormError("");

      if (editingId !== null) {
        await updateTransaction(editingId, payload);
      } else {
        await createTransaction(payload);
      }

      closeForm();
      await refreshTransactions();
    } catch (err) {
      console.error(err);
      setFormError("Unable to save the transaction. Check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this transaction? This can't be undone.")) return;

    try {
      await deleteTransaction(id);
      await refreshTransactions();
    } catch (err) {
      console.error(err);
      setError("Unable to delete the transaction.");
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>
          <p className="text-sm text-slate-500">
            Your income and expenses, newest first.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          <span className="text-lg leading-none">+</span>
          Add transaction
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={loadAll} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Totals */}
      {transactions.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total income</p>
            <div className="mt-1 space-y-0.5">
              {Object.entries(totals).map(([cur, v]) => (
                <p key={cur} className="text-xl font-bold text-emerald-600">
                  {formatMoney(v.income, cur)}
                </p>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total expenses</p>
            <div className="mt-1 space-y-0.5">
              {Object.entries(totals).map(([cur, v]) => (
                <p key={cur} className="text-xl font-bold text-rose-600">
                  {formatMoney(v.expense, cur)}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter */}
      {transactions.length > 0 && (
        <div className="mb-6 inline-flex rounded-lg bg-slate-200/60 p-1">
          {(["ALL", "EXPENSE", "INCOME"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium ${
                filter === f
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {f === "ALL" ? "All" : f === "EXPENSE" ? "Expenses" : "Income"}
            </button>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && transactions.length === 0 && (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {/* List grouped by date */}
      <div className="space-y-8">
        {groups.map(([key, items]) => (
          <section key={key}>
            <h2 className="mb-3 text-sm font-semibold text-slate-600">
              {dayLabel(key)}
            </h2>

            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {items.map((t) => {
                const isIncome = t.transactionType === "INCOME";
                return (
                  <li
                    key={t.transactionId}
                    className="flex flex-wrap items-center gap-4 px-5 py-4"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                        isIncome
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                      aria-hidden="true"
                    >
                      {t.category.categoryName.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">
                        {t.description || t.category.categoryName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {t.category.categoryName} • {t.account.bankName} •{" "}
                        {timeLabel(t.createdAt)}
                      </p>
                    </div>

                    <p
                      className={`text-right font-semibold ${
                        isIncome ? "text-emerald-600" : "text-slate-900"
                      }`}
                    >
                      {isIncome ? "+" : "−"}
                      {formatMoney(t.amount, t.account.currency)}
                    </p>

                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditForm(t)}
                        className="rounded-md bg-blue-50 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(t.transactionId)}
                        className="rounded-md bg-red-50 px-3 py-1.5 text-sm text-red-600 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {/* Empty states */}
      {!loading && !error && transactions.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">No transactions yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first income or expense to see it here.
          </p>
          <button
            onClick={openAddForm}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Add transaction
          </button>
        </div>
      )}

      {transactions.length > 0 && groups.length === 0 && (
        <p className="text-center text-sm text-slate-500">
          No {filter === "INCOME" ? "income" : "expense"} transactions found.
        </p>
      )}

      {/* Add / Edit modal */}
      {showForm && (
        <Modal
          title={editingId !== null ? "Edit transaction" : "Add transaction"}
          onClose={closeForm}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type toggle */}
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
              {(["EXPENSE", "INCOME"] as TxType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTypeChange(type)}
                  className={`rounded-md py-2 text-sm font-medium ${
                    form.transactionType === type
                      ? type === "INCOME"
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                      : "text-slate-600"
                  }`}
                >
                  {type === "EXPENSE" ? "Expense" : "Income"}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="amount"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Amount
              </label>
              <input
                id="amount"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={handleChange}
                className={inputClass}
                placeholder="0.00"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <input
                id="description"
                name="description"
                type="text"
                required
                value={form.description}
                onChange={handleChange}
                className={inputClass}
                placeholder="e.g. Bought vegetables"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="categoryId"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Category
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  required
                  value={form.categoryId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select…</option>
                  {categoryOptions.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="accountId"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Account
                </label>
                <select
                  id="accountId"
                  name="accountId"
                  required
                  value={form.accountId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select…</option>
                  {activeAccounts.map((a) => (
                    <option key={a.bankId} value={a.bankId}>
                      {a.bankName} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {categoryOptions.length === 0 && (
              <p className="text-xs text-slate-500">
                No {form.transactionType.toLowerCase()} categories yet. Create one
                first.
              </p>
            )}

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Save changes"
                  : "Add transaction"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg bg-slate-100 px-5 py-2 text-sm text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Transactions;