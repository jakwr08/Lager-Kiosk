import { useEffect, useState } from "react";
import { Button, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { formatEUR } from "../lib/money";

const Children = ({ onSelectChild }: { onSelectChild: (childId: string) => void }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const load = () => window.api.children.list().then(setRows);

  useEffect(() => {
    load();
  }, []);

  const columns: GridColDef[] = [
    { field: "first_name", headerName: "Vorname", flex: 1 },
    { field: "last_name", headerName: "Nachname", flex: 1 },
    { field: "group_name", headerName: "Gruppe", flex: 1 },
    {
      field: "balance_cents",
      headerName: "Guthaben",
      flex: 1,
      valueFormatter: (params) => formatEUR(params.value as number)
    }
  ];

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Kinder</Typography>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <TextField label="Vorname" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <TextField label="Nachname" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        <Button
          variant="contained"
          onClick={async () => {
            await window.api.children.create({ first_name: firstName, last_name: lastName });
            setFirstName("");
            setLastName("");
            load();
          }}
        >
          Kind anlegen
        </Button>
      </Stack>
      <DataGrid
        autoHeight
        rows={rows}
        columns={columns}
        getRowId={(row) => row.child_id}
        pageSizeOptions={[5, 10]}
        onRowDoubleClick={(params) => onSelectChild(params.row.child_id)}
      />
    </Stack>
  );
};

export default Children;
