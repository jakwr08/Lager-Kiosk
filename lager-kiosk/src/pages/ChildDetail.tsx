import { useEffect, useState } from "react";
import { Button, Stack, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import DepositDialog from "../components/DepositDialog";
import { formatEUR } from "../lib/money";

const ChildDetail = ({ childId, onBack }: { childId: string; onBack: () => void }) => {
  const [detail, setDetail] = useState<any | null>(null);
  const [depositOpen, setDepositOpen] = useState(false);

  const load = () => window.api.children.getDetail({ child_id: childId }).then(setDetail);

  useEffect(() => {
    load();
  }, [childId]);

  if (!detail) return null;

  const ledgerCols: GridColDef[] = [
    { field: "entry_type", headerName: "Typ", flex: 1 },
    { field: "amount_cents", headerName: "Betrag", flex: 1, valueFormatter: (p) => formatEUR(p.value as number) },
    { field: "created_at", headerName: "Zeit", flex: 1 }
  ];

  const txCols: GridColDef[] = [
    { field: "transaction_type", headerName: "Typ", flex: 1 },
    { field: "status", headerName: "Status", flex: 1 },
    { field: "total_cents", headerName: "Summe", flex: 1, valueFormatter: (p) => formatEUR(p.value as number) },
    { field: "created_at", headerName: "Zeit", flex: 1 }
  ];

  return (
    <Stack spacing={2}>
      <Button onClick={onBack}>Zurück</Button>
      <Typography variant="h4">
        {detail.child.first_name} {detail.child.last_name}
      </Typography>
      <Typography variant="subtitle1">Guthaben: {formatEUR(detail.balance_cents)}</Typography>
      <Button variant="outlined" onClick={() => setDepositOpen(true)}>
        Einzahlung buchen
      </Button>
      <Typography variant="h6">Ledger</Typography>
      <DataGrid autoHeight rows={detail.ledger} columns={ledgerCols} getRowId={(row) => row.entry_id} />
      <Typography variant="h6">Transaktionen</Typography>
      <DataGrid
        autoHeight
        rows={detail.transactions}
        columns={txCols}
        getRowId={(row) => row.transaction_id}
      />
      <DepositDialog
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        onSave={async (amount) => {
          await window.api.children.addDeposit({ child_id: childId, amount_cents: amount });
          await load();
          setDepositOpen(false);
        }}
      />
    </Stack>
  );
};

export default ChildDetail;
