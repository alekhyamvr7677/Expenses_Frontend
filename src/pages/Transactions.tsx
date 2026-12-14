import TransactionList from "../components/TransactionList";

interface TransactionsProps {
  refreshKey?: number;
}

export default function Transactions({ refreshKey = 0 }: TransactionsProps) {
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-600">
          Activity
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
          Transactions
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          View, edit, and manage all your income and expense transactions.
        </p>
      </div>

      <TransactionList refreshKey={refreshKey} />
    </div>
  );
}
