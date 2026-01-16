import { useEffect, useState } from "react";
import { Button, Stack, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import ProductDialog from "../components/ProductDialog";
import PriceChangeDialog from "../components/PriceChangeDialog";
import PriceHistoryDialog from "../components/PriceHistoryDialog";
import { formatEUR } from "../lib/money";

const Products = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [historyRows, setHistoryRows] = useState<any[]>([]);

  const load = () => window.api.products.list().then(setRows);

  useEffect(() => {
    load();
  }, []);

  const columns: GridColDef[] = [
    { field: "name", headerName: "Name", flex: 1 },
    { field: "category", headerName: "Kategorie", flex: 1 },
    { field: "icon", headerName: "Icon", flex: 1 },
    {
      field: "current_price_cents",
      headerName: "Preis",
      flex: 1,
      valueFormatter: (params) => formatEUR(params.value as number)
    },
    { field: "active", headerName: "Aktiv", flex: 1 }
  ];

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Produkte</Typography>
      <Stack direction="row" spacing={2}>
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          Produkt anlegen
        </Button>
        <Button
          variant="outlined"
          disabled={!selectedProduct}
          onClick={() => setPriceOpen(true)}
        >
          Preis ändern
        </Button>
        <Button
          variant="outlined"
          disabled={!selectedProduct}
          onClick={async () => {
            if (!selectedProduct) return;
            const history = await window.api.products.priceHistory({ product_id: selectedProduct });
            setHistoryRows(history);
            setHistoryOpen(true);
          }}
        >
          Preisverlauf
        </Button>
      </Stack>
      <DataGrid
        autoHeight
        rows={rows}
        columns={columns}
        getRowId={(row) => row.product_id}
        pageSizeOptions={[5, 10]}
        onRowClick={(params) => setSelectedProduct(params.row.product_id)}
      />
      <ProductDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={async (input) => {
          await window.api.products.create(input);
          setCreateOpen(false);
          load();
        }}
      />
      <PriceChangeDialog
        open={priceOpen}
        onClose={() => setPriceOpen(false)}
        onSave={async (price_cents) => {
          if (!selectedProduct) return;
          await window.api.products.changePrice({ product_id: selectedProduct, new_price_cents: price_cents });
          setPriceOpen(false);
          load();
        }}
      />
      <PriceHistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        rows={historyRows}
      />
    </Stack>
  );
};

export default Products;
