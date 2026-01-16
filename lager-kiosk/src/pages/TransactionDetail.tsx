import { useEffect, useState } from "react";
import { Button, Stack, TextField, Typography } from "@mui/material";
import TxItemsTable from "../components/TxItemsTable";

const TransactionDetail = ({ transactionId, onBack }: { transactionId: string; onBack: () => void }) => {
  const [detail, setDetail] = useState<any | null>(null);
  const [partial, setPartial] = useState<Record<string, number>>({});

  const load = () => window.api.transactions.get({ transaction_id: transactionId }).then(setDetail);

  useEffect(() => {
    load();
  }, [transactionId]);

  if (!detail) return null;

  return (
    <Stack spacing={2}>
      <Button onClick={onBack}>Zurück</Button>
      <Typography variant="h4">Transaktion</Typography>
      <Typography variant="subtitle1">Status: {detail.transaction.status}</Typography>
      <TxItemsTable rows={detail.items} />
      <Stack spacing={1}>
        <Typography variant="h6">Teilstorno</Typography>
        {detail.items.map((item: any) => (
          <TextField
            key={item.transaction_item_id}
            label={`Menge für ${item.product_name_snapshot}`}
            type="number"
            value={partial[item.transaction_item_id] ?? ""}
            onChange={(event) =>
              setPartial((prev) => ({
                ...prev,
                [item.transaction_item_id]: Number(event.target.value)
              }))
            }
          />
        ))}
        <Button
          variant="outlined"
          onClick={async () => {
            const items = Object.entries(partial)
              .filter(([, qty]) => qty > 0)
              .map(([transaction_item_id, qty]) => ({
                transaction_item_id,
                qty
              }));
            await window.api.transactions.reversePartial({ transaction_id: transactionId, items });
            await load();
          }}
        >
          Teilstorno
        </Button>
      </Stack>
      <Button
        color="error"
        variant="contained"
        onClick={async () => {
          await window.api.transactions.reverseFull({ transaction_id: transactionId });
          await load();
        }}
      >
        Vollstorno
      </Button>
    </Stack>
  );
};

export default TransactionDetail;
