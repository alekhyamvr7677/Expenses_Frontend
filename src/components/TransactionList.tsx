import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownLeft, ArrowUpRight, Receipt, RefreshCw, Loader2,
  Pencil, Trash2, X, Save,
} from "lucide-react";
import {
  getTransactions,
  updateTransaction,
  deleteTransaction,
} from "../services/transactionService";
import type { Transaction } from "../types/transaction.types";
import api from "../services/api";

interface CategoryOption {
  categoryId: number;
  categoryName: string;
  categoryType: "INCOME" | "EXPENSE" | string;
}

interface AccountOption {
  bankId: number;
  bankName: string;
  accountType?: string;
  currentBalance?: number;
}

interface TransactionListProps { refreshKey?: number }

interface EditForm {
  amount: string;
  description: string;
  transactionType: "INCOME" | "EXPENSE";
  transactionDate: string;
  categoryId: string;
  bankId: string;
}

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const dateLabel = (value?: string) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const toLocalDateTime = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
};

const errorText = (err: unknown) => {
  const e = err as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || "Please try again.";
};

function TransactionList({ refreshKey = 0 }: TransactionListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<EditForm>({
    amount: "", description: "", transactionType: "EXPENSE",
    transactionDate: "", categoryId: "", bankId: "",
  });

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getTransactions();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Transaction loading error:", err);
      setError("Unable to load transactions. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions, refreshKey]);

  // Load lookup data so users can select readable category/account names.
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [categoryResponse, accountResponse] = await Promise.all([
          api.get<CategoryOption[]>("/categories"),
          api.get<AccountOption[]>("/accounts"),
        ]);
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
        setAccounts(Array.isArray(accountResponse.data) ? accountResponse.data : []);
      } catch (err) {
        console.error("Category/account lookup loading error:", err);
      }
    };

    void loadLookups();
  }, []);

  const openEdit = (item: Transaction) => {
    const extended = item as Transaction & {
      categoryId?: number; bankId?: number;
    };
    setFormError("");
    setEditing(item);
    setForm({
      amount: String(item.amount ?? ""),
      description: item.description ?? "",
      transactionType: item.transactionType === "INCOME" ? "INCOME" : "EXPENSE",
      transactionDate: toLocalDateTime(item.transactionDate || item.createdAt),
      categoryId: String(extended.categoryId ?? item.category?.categoryId ?? ""),
      bankId: String(extended.bankId ?? item.account?.bankId ?? ""),
    });
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;

    const id = Number(editing.transactionId);
    const amount = Number(form.amount);
    const categoryId = Number(form.categoryId);
    const bankId = Number(form.bankId);

    if (!Number.isInteger(id) || id <= 0) {
      setFormError("Transaction ID is missing. Refresh the list and try again.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter an amount greater than zero.");
      return;
    }
    if (!form.description.trim() || !form.transactionDate) {
      setFormError("Description and transaction date are required.");
      return;
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0 ||
        !Number.isInteger(bankId) || bankId <= 0) {
      setFormError("Enter valid Category ID and Bank Account ID.");
      return;
    }

    try {
      setSaving(true);
      setFormError("");
      await updateTransaction(id, {
        amount,
        description: form.description.trim(),
        transactionType: form.transactionType,
        transactionDate: form.transactionDate,
        categoryId,
        bankId,
      });
      setEditing(null);
      await fetchTransactions();
    } catch (err) {
      console.error("Transaction update error:", err);
      setFormError(`Update failed: ${errorText(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const removeTransaction = async (item: Transaction) => {
    const id = Number(item.transactionId);
    if (!Number.isInteger(id) || id <= 0) {
      window.alert("Transaction ID is missing. Refresh the list and try again.");
      return;
    }
    if (!window.confirm(`Delete "${item.description || "this transaction"}"?`)) return;

    try {
      setDeletingId(id);
      await deleteTransaction(id);
      setTransactions((current) =>
        current.filter((transaction) => Number(transaction.transactionId) !== id)
      );
    } catch (err) {
      console.error("Transaction delete error:", err);
      window.alert(`Delete failed: ${errorText(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <style>{`
        .transaction-section{margin-top:38px}
        .transaction-heading{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:18px}
        .transaction-heading h2{margin:0 0 5px;font-size:19px;font-weight:800;color:#1a2941;font-family:Manrope,sans-serif}
        .transaction-heading p{margin:0;color:#929caf;font-size:12px}
        .transaction-refresh{display:flex;align-items:center;gap:7px;border:1px solid #e5eaf0;background:#fff;color:#526078;border-radius:9px;padding:9px 12px;font-size:11px;font-weight:700;cursor:pointer}
        .transaction-list{background:#fff;border:1px solid #edf0f5;border-radius:16px;overflow:hidden;box-shadow:0 5px 20px #1b31520a}
        .transaction-item{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:17px 20px;border-bottom:1px solid #f0f2f6}
        .transaction-item:last-child{border-bottom:0}
        .transaction-left{display:flex;align-items:center;gap:13px;min-width:0}
        .transaction-icon{width:42px;height:42px;flex-shrink:0;display:grid;place-items:center;border-radius:13px}
        .transaction-icon.income{background:#e5f7ef;color:#159c78}
        .transaction-icon.expense{background:#fff1e9;color:#d87d57}
        .transaction-info{min-width:0}
        .transaction-info h3{margin:0 0 5px;color:#25344b;font-size:13px;font-weight:700;overflow-wrap:anywhere}
        .transaction-meta{display:flex;flex-wrap:wrap;gap:7px;color:#929caf;font-size:10px}
        .transaction-right{text-align:right;flex-shrink:0}
        .transaction-amount{font-size:14px;font-weight:800;white-space:nowrap}
        .transaction-amount.income{color:#159c78}.transaction-amount.expense{color:#d66f55}
        .transaction-type-label{display:inline-block;margin-top:5px;font-size:9px;font-weight:800;letter-spacing:.7px;color:#929caf}
        .transaction-actions{display:flex;justify-content:flex-end;gap:7px;margin-top:8px}
        .transaction-action{display:inline-flex;align-items:center;gap:5px;border:1px solid #e7ebf1;background:#fff;color:#526078;border-radius:7px;padding:6px 8px;font-size:10px;font-weight:700;cursor:pointer}
        .transaction-action.edit:hover{color:#159c78;border-color:#159c78}
        .transaction-action.delete{color:#c75b51}.transaction-action.delete:hover{background:#fff3f1;border-color:#e8b7b1}
        .transaction-action:disabled{opacity:.5;cursor:not-allowed}
        .transaction-state{min-height:150px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;padding:25px;color:#929caf;text-align:center;font-size:12px}
        .transaction-state strong{color:#29374d;font-size:14px}
        .transaction-state button{border:0;background:#eaf8f3;color:#159c78;padding:9px 14px;border-radius:8px;font-weight:700;cursor:pointer}
        .transaction-spin{animation:transaction-spin 1s linear infinite}@keyframes transaction-spin{to{transform:rotate(360deg)}}
        .tx-backdrop{position:fixed;inset:0;z-index:1000;background:#0d182a99;display:flex;align-items:center;justify-content:center;padding:18px}
        .tx-modal{width:min(100%,520px);max-height:90vh;overflow:auto;background:#fff;border-radius:18px;padding:24px;box-shadow:0 20px 60px #07142640}
        .tx-modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
        .tx-modal-head h3{margin:0;color:#17243b;font-size:18px}
        .tx-close{border:0;background:#f2f5f8;border-radius:8px;width:34px;height:34px;display:grid;place-items:center;cursor:pointer}
        .tx-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        .tx-field{display:flex;flex-direction:column;gap:6px;min-width:0}
        .tx-field.full{grid-column:1/-1}
        .tx-field label{color:#59677d;font-size:11px;font-weight:700}
        .tx-field input,.tx-field select{box-sizing:border-box;width:100%;border:1px solid #e1e7ef;border-radius:9px;padding:11px 12px;color:#24334a;background:#fff;font:inherit;font-size:12px}
        .tx-error{color:#c44942;font-size:11px;margin:12px 0 0}
        .tx-note{color:#8995a7;font-size:10px;line-height:1.5;margin:12px 0 0}
        .tx-footer{display:flex;justify-content:flex-end;gap:9px;margin-top:20px}
        .tx-footer button{border:0;border-radius:9px;padding:10px 15px;font-size:11px;font-weight:700;cursor:pointer}
        .tx-cancel{background:#f0f3f7;color:#526078}.tx-save{display:inline-flex;align-items:center;gap:7px;background:#159c78;color:#fff}
        .tx-save:disabled{opacity:.6;cursor:not-allowed}
        @media(max-width:600px){.transaction-item{flex-wrap:wrap;padding:14px 12px}.transaction-right{width:100%;display:flex;align-items:center;justify-content:space-between;text-align:left;padding-left:55px}.transaction-actions{margin-top:0}.tx-grid{grid-template-columns:1fr}.tx-field.full{grid-column:auto}}
      `}</style>

      <section className="transaction-section">
        <div className="transaction-heading">
          <div>
            <h2>Recent Transactions</h2>
            <p>Your saved income and expense records</p>
          </div>
          <button className="transaction-refresh" type="button"
            onClick={() => void fetchTransactions()} disabled={loading}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        <div className="transaction-list">
          {loading ? (
            <div className="transaction-state"><Loader2 size={26} className="transaction-spin" />Loading transactions...</div>
          ) : error ? (
            <div className="transaction-state"><Receipt size={28} /><strong>Unable to load transactions</strong>{error}
              <button type="button" onClick={() => void fetchTransactions()}>Try Again</button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="transaction-state"><Receipt size={30} /><strong>No transactions yet</strong>Your saved income and expenses will appear here.</div>
          ) : transactions.map((item) => {
            const income = item.transactionType === "INCOME";
            const id = Number(item.transactionId);
            return (
              <div className="transaction-item" key={id}>
                <div className="transaction-left">
                  <div className={`transaction-icon ${income ? "income" : "expense"}`}>
                    {income ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                  </div>
                  <div className="transaction-info">
                    <h3>{item.description || "No description"}</h3>
                    <div className="transaction-meta">
                      <span>
                        {item.category?.categoryName || "Uncategorized"}
                        {item.category?.categoryId != null && ` (ID: ${item.category.categoryId})`}
                      </span>
                      <span>
                        {item.account?.bankName || "Unknown account"}
                        {item.account?.bankId != null && ` (ID: ${item.account.bankId})`}
                      </span>
                      <span>{dateLabel(item.transactionDate || item.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="transaction-right">
                  <div>
                    <div className={`transaction-amount ${income ? "income" : "expense"}`}>
                      {income ? "+" : "-"}{money(Number(item.amount) || 0)}
                    </div>
                    <span className="transaction-type-label">{item.transactionType}</span>
                  </div>
                  <div className="transaction-actions">
                    <button type="button" className="transaction-action edit" onClick={() => openEdit(item)}>
                      <Pencil size={12} /> Edit
                    </button>
                    <button type="button" className="transaction-action delete"
                      disabled={deletingId === id} onClick={() => void removeTransaction(item)}>
                      {deletingId === id ? <Loader2 size={12} className="transaction-spin" /> : <Trash2 size={12} />} Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {editing && (
        <div className="tx-backdrop">
          <div className="tx-modal" role="dialog" aria-modal="true" aria-labelledby="tx-edit-title">
            <div className="tx-modal-head">
              <h3 id="tx-edit-title">Edit Transaction</h3>
              <button type="button" className="tx-close" onClick={() => !saving && setEditing(null)} disabled={saving}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={saveEdit}>
              <div className="tx-grid">
                <div className="tx-field">
                  <label htmlFor="tx-amount">Amount (₹)</label>
                  <input id="tx-amount" type="number" min="0.01" step="0.01" required
                    value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div className="tx-field">
                  <label htmlFor="tx-type">Transaction Type</label>
                  <select id="tx-type" value={form.transactionType}
                    onChange={(e) => setForm({
                      ...form,
                      transactionType: e.target.value as EditForm["transactionType"],
                      categoryId: "",
                    })}>
                    <option value="INCOME">Income</option><option value="EXPENSE">Expense</option>
                  </select>
                </div>
                <div className="tx-field full">
                  <label htmlFor="tx-description">Description</label>
                  <input id="tx-description" type="text" maxLength={250} required
                    value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="tx-field full">
                  <label htmlFor="tx-date">Transaction Date & Time</label>
                  <input id="tx-date" type="datetime-local" required
                    value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} />
                </div>
                <div className="tx-field">
                  <label htmlFor="tx-category">Category</label>
                  <select id="tx-category" required value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                    <option value="">Select category</option>
                    {categories
                      .filter((category) => category.categoryType === form.transactionType)
                      .map((category) => (
                        <option key={category.categoryId} value={category.categoryId}>
                          {category.categoryName} — {category.categoryType} (ID: {category.categoryId})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="tx-field">
                  <label htmlFor="tx-bank">Bank Account</label>
                  <select id="tx-bank" required value={form.bankId}
                    onChange={(e) => setForm({ ...form, bankId: e.target.value })}>
                    <option value="">Select bank account</option>
                    {accounts.map((account) => (
                      <option key={account.bankId} value={account.bankId}>
                        {account.bankName} — {account.accountType || "Account"} (ID: {account.bankId})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="tx-note">
                Choose the category and bank by name. Their corresponding IDs are sent automatically to the update API.
              </p>
              {formError && <p className="tx-error">{formError}</p>}
              <div className="tx-footer">
                <button type="button" className="tx-cancel" disabled={saving} onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="tx-save" disabled={saving}>
                  {saving ? <Loader2 size={14} className="transaction-spin" /> : <Save size={14} />}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default TransactionList;
