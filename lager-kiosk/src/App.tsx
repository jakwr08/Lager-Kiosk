import { useState } from "react";
import { Box } from "@mui/material";
import TopBar from "./components/TopBar";
import SideNav from "./components/SideNav";
import Cashier from "./pages/Cashier";
import Children from "./pages/Children";
import ChildDetail from "./pages/ChildDetail";
import Products from "./pages/Products";
import Transactions from "./pages/Transactions";
import TransactionDetail from "./pages/TransactionDetail";
import Settings from "./pages/Settings";

export type PageKey =
  | "cashier"
  | "children"
  | "child-detail"
  | "products"
  | "transactions"
  | "transaction-detail"
  | "settings";

const App = () => {
  const [page, setPage] = useState<PageKey>("cashier");
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);

  return (
    <Box sx={{ display: "flex", height: "100vh" }}>
      <TopBar />
      <SideNav current={page} onNavigate={setPage} />
      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8, overflow: "auto" }}>
        {page === "cashier" && <Cashier />}
        {page === "children" && (
          <Children
            onSelectChild={(childId) => {
              setSelectedChildId(childId);
              setPage("child-detail");
            }}
          />
        )}
        {page === "child-detail" && selectedChildId && (
          <ChildDetail childId={selectedChildId} onBack={() => setPage("children")} />
        )}
        {page === "products" && <Products />}
        {page === "transactions" && (
          <Transactions
            onSelectTransaction={(transactionId) => {
              setSelectedTransactionId(transactionId);
              setPage("transaction-detail");
            }}
          />
        )}
        {page === "transaction-detail" && selectedTransactionId && (
          <TransactionDetail
            transactionId={selectedTransactionId}
            onBack={() => setPage("transactions")}
          />
        )}
        {page === "settings" && <Settings />}
      </Box>
    </Box>
  );
};

export default App;
