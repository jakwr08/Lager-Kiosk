import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField
} from "@mui/material";
import { parseEURToCents } from "../lib/money";

const ProductDialog = ({
  open,
  onClose,
  onSave
}: {
  open: boolean;
  onClose: () => void;
  onSave: (input: { name: string; category?: string; icon?: string; price_cents: number }) => void;
}) => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [icon, setIcon] = useState("LocalDrink");
  const [price, setPrice] = useState("");

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Produkt anlegen</DialogTitle>
      <DialogContent>
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth margin="normal" />
        <TextField
          label="Kategorie"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          fullWidth
          margin="normal"
        />
        <TextField label="Icon-Key" value={icon} onChange={(e) => setIcon(e.target.value)} fullWidth margin="normal" />
        <TextField label="Preis" value={price} onChange={(e) => setPrice(e.target.value)} fullWidth margin="normal" />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button
          variant="contained"
          onClick={() => {
            onSave({ name, category: category || undefined, icon, price_cents: parseEURToCents(price) });
            setName("");
            setCategory("");
            setPrice("");
          }}
        >
          Speichern
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProductDialog;
