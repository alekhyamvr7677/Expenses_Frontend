import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Overview from "./components/pages/Overview";
import Transactions from './components/pages/Transactions'
import Budgets from "./components/pages/Budgets";
import Reports from "./components/pages/Reports";
import Accounts from "./components/pages/Accounts";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Overview />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/budgets" element={<Budgets />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/accounts" element={<Accounts />} />
      </Route>
    </Routes>
  );
}

export default App;