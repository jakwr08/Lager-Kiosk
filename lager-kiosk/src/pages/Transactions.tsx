import { useEffect, useState } from "react";
import { Stack, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { formatEUR } from "../lib/money";

const Transactions = ({ onSelectTransaction }: { onSelectTransaction: (id: string) => void }) => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    window.api.transactions.list({ limit: 100 }).then(setRows);
  }, []);

  const columns: GridColDef[] = [
    {
      field: "child",
      headerName: "Kind",
      flex: 1,
      valueGetter: (params) => `${params.row.first_name} ${params.row.last_name}`
    },
    { field: "transaction_type", headerName: "Typ", flex: 1 },
    { field: "status", headerName: "Status", flex: 1 },
    {
      field: "total_cents",
      headerName: "Summe",
      flex: 1,
      valueFormatter: (params) => formatEUR(params.value as number)
    },
    { field: "created_at", headerName: "Zeit", flex: 1 }
  ];

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Transaktionen</Typography>
      <DataGrid
        autoHeight
        rows={rows}
        columns={columns}
        getRowId={(row) => row.transaction_id}
        onRowDoubleClick={(params) => onSelectTransaction(params.row.transaction_id)}
      />
    </Stack>
  );
};

export default Transactions;
