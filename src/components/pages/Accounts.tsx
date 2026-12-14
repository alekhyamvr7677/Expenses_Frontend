import { useEffect, useMemo, useState } from "react";
import {
  getAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
} from "../../services/accountService";

import type { Account, CreateAccountPayload } from "../../types/account.types";

/*
  Make sure your types match the API JSON:

  export interface Account {
    bankId: number;
    bankName: string;
    accountType: string;      // "SAVINGS" | "CURRENT" | ...
    openingBalance: number;
    currency: string;         // "INR" | "USD" | ...
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  }

  export type CreateAccountPayload = Omit<Account, "bankId" | "createdAt" | "updatedAt">;
*/

const ACCOUNT_TYPES = ["SAVINGS", "CURRENT", "SALARY", "FIXED_DEPOSIT"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

const emptyForm: CreateAccountPayload = {
  bankName: "",
  accountType: "SAVINGS",
  openingBalance: 0,
  currency: "INR",
  isActive: true,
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

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const prettyType = (type: string | null | undefined) => {
  if (!type) return "Other";

  return type
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};
// ---------- small UI pieces ----------
const StatusBadge = ({ active }: { active: boolean }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
    }`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${
        active ? "bg-emerald-500" : "bg-slate-400"
      }`}
    />
    {active ? "Active" : "Inactive"}
  </span>
);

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

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <dt className="text-sm text-slate-500">{label}</dt>
    <dd className="text-right text-sm font-medium text-slate-900">{value}</dd>
  </div>
);

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 " +
  "focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";

// ---------- page ----------
const Accounts = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<CreateAccountPayload>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState<Account | null>(null);

  // GET: all accounts
  const fetchAccounts = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAccounts();
      setAccounts(data);
    } catch (err) {
      setError("Unable to fetch accounts. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  // Summary: total balance per currency (never mix currencies)
  const summary = useMemo(() => {
    const totals: Record<string, number> = {};
    accounts.forEach((a) => {
      totals[a.currency] = (totals[a.currency] ?? 0) + a.openingBalance;
    });
    return {
      total: accounts.length,
      active: accounts.filter((a) => a.isActive).length,
      totals,
    };
  }, [accounts]);

  // GET: single account (for the details modal)
  const handleGetAccount = async (bankId: number) => {
    try {
      const data = await getAccountById(bankId);
      setSelected(data);
    } catch (err) {
      console.error("Unable to fetch account:", err);
      setError("Unable to load account details.");
    }
  };

  // Handles inputs, selects and the checkbox
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const target = e.target;
    const { name } = target;

    let value: string | number | boolean = target.value;
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      value = target.checked;
    } else if (name === "openingBalance") {
      value = Number(target.value);
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const handleEdit = (account: Account) => {
    setEditingId(account.bankId);
    setFormData({
      bankName: account.bankName,
      accountType: account.accountType,
      openingBalance: account.openingBalance,
      currency: account.currency,
      isActive: account.isActive,
    });
    setFormError("");
    setSelected(null);
    setShowForm(true);
  };

  // POST / PUT
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      if (editingId !== null) {
        await updateAccount(editingId, formData);
      } else {
        await createAccount(formData);
      }

      closeForm();
      await fetchAccounts();
    } catch (err) {
      console.error("Unable to save account:", err);
      setFormError("Unable to save the account. Check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  // DELETE
  const handleDeleteAccount = async (bankId: number) => {
    const confirmed = window.confirm(
      "Delete this account? This can't be undone."
    );
    if (!confirmed) return;

    try {
      await deleteAccount(bankId);
      setSelected(null);
      await fetchAccounts();
    } catch (err) {
      console.error("Unable to delete account:", err);
      setError("Unable to delete the account.");
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My accounts</h1>
          <p className="text-sm text-slate-500">
            Manage your bank accounts and balances.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          Add account
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={fetchAccounts} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      {accounts.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Accounts</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Active</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.active}
              <span className="text-base font-normal text-slate-400">
                {" "}
                of {summary.total}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total opening balance</p>
            <div className="mt-1 space-y-0.5">
              {Object.entries(summary.totals).map(([cur, amt]) => (
                <p key={cur} className="text-xl font-bold text-emerald-600">
                  {formatMoney(amt, cur)}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && accounts.length === 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {/* Account cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((account) => (
          <div
            key={account.bankId}
            className={`flex flex-col rounded-xl border border-slate-200 bg-white p-5 ${
              account.isActive ? "" : "opacity-75"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white">
                  {account.bankName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-slate-900">
                    {account.bankName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {prettyType(account.accountType)}
                  </p>
                </div>
              </div>
              <StatusBadge active={account.isActive} />
            </div>

            <div className="mt-6">
              <p className="text-sm text-slate-500">Opening balance</p>
              <p className="text-2xl font-bold text-emerald-600">
                {formatMoney(account.openingBalance, account.currency)}
              </p>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Updated {formatDate(account.updatedAt)}
            </p>

            <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
              <button
                onClick={() => handleGetAccount(account.bankId)}
                className="rounded-md bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200"
              >
                View
              </button>
              <button
                onClick={() => handleEdit(account)}
                className="rounded-md bg-blue-50 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-100"
              >
                Edit
              </button>
              <button
                onClick={() => handleDeleteAccount(account.bankId)}
                className="ml-auto rounded-md bg-red-50 px-3 py-1.5 text-sm text-red-600 hover:bg-red-100"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {!loading && !error && accounts.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">No accounts yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first bank account to start tracking balances.
          </p>
          <button
            onClick={openAddForm}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Add account
          </button>
        </div>
      )}

      {/* Details modal */}
      {selected && (
        <Modal title={selected.bankName} onClose={() => setSelected(null)}>
          <dl className="divide-y divide-slate-100">
            <DetailRow label="Account ID" value={`#${selected.bankId}`} />
            <DetailRow
              label="Account type"
              value={prettyType(selected.accountType)}
            />
            <DetailRow label="Currency" value={selected.currency} />
            <DetailRow
              label="Opening balance"
              value={formatMoney(selected.openingBalance, selected.currency)}
            />
            <DetailRow
              label="Status"
              value={<StatusBadge active={selected.isActive} />}
            />
            <DetailRow
              label="Created"
              value={formatDateTime(selected.createdAt)}
            />
            <DetailRow
              label="Last updated"
              value={formatDateTime(selected.updatedAt)}
            />
          </dl>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => handleEdit(selected)}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Edit
            </button>
            <button
              onClick={() => setSelected(null)}
              className="rounded-lg bg-slate-100 px-5 py-2 text-sm text-slate-700 hover:bg-slate-200"
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* Add / Edit modal */}
      {showForm && (
        <Modal
          title={editingId !== null ? "Edit account" : "Add account"}
          onClose={closeForm}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="bankName"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Bank name
              </label>
              <input
                id="bankName"
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="e.g. HSBC"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="accountType"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Account type
                </label>
                <select
                  id="accountType"
                  name="accountType"
                  value={formData.accountType}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {prettyType(t)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="currency"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Currency
                </label>
                <select
                  id="currency"
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="openingBalance"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Opening balance
              </label>
              <input
                id="openingBalance"
                type="number"
                name="openingBalance"
                value={formData.openingBalance}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                className={inputClass}
                placeholder="0.00"
              />
            </div>

            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              This account is active
            </label>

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
                  : "Add account"}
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

export default Accounts;