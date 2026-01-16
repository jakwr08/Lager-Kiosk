import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { formatEUR } from "../lib/money";

const TxItemsTable = ({ rows }: { rows: any[] }) => {
  const columns: GridColDef[] = [
    { field: "product_name_snapshot", headerName: "Produkt", flex: 1 },
    {
      field: "unit_price_cents_snapshot",
      headerName: "Preis",
      valueFormatter: (params) => formatEUR(params.value as number)
    },
    { field: "quantity", headerName: "Menge", width: 120 },
    {
      field: "line_total_cents",
      headerName: "Summe",
      valueFormatter: (params) => formatEUR(params.value as number)
    }
  ];

  return (
    <DataGrid
      autoHeight
      rows={rows}
      columns={columns}
      getRowId={(row) => row.transaction_item_id}
      pageSizeOptions={[5, 10]}
      disableRowSelectionOnClick
    />
  );
};

export default TxItemsTable;
