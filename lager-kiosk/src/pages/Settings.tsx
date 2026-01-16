import { useEffect, useState } from "react";
import { Button, Stack, TextField, Typography } from "@mui/material";

const Settings = () => {
  const [dbPath, setDbPath] = useState("");
  const [restorePath, setRestorePath] = useState("");

  useEffect(() => {
    window.api.app.dbPath().then(setDbPath);
  }, []);

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Einstellungen</Typography>
      <Typography variant="subtitle1">DB Pfad: {dbPath}</Typography>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.export.csv({ entity: "children" });
          alert(`Kinder-Export gespeichert: ${result.filepath}`);
        }}
      >
        CSV Export (Kinder)
      </Button>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.export.csv({ entity: "products" });
          alert(`Produkte-Export gespeichert: ${result.filepath}`);
        }}
      >
        CSV Export (Produkte)
      </Button>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.export.csv({ entity: "ledger_entries" });
          alert(`Ledger-Export gespeichert: ${result.filepath}`);
        }}
      >
        CSV Export (Ledger)
      </Button>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.export.csv({ entity: "transactions" });
          alert(`Transaktionen-Export gespeichert: ${result.filepath}`);
        }}
      >
        CSV Export (Transaktionen)
      </Button>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.export.csv({ entity: "transaction_items" });
          alert(`Transaktionspositionen-Export gespeichert: ${result.filepath}`);
        }}
      >
        CSV Export (Transaktionspositionen)
      </Button>
      <Button
        variant="outlined"
        onClick={async () => {
          const result = await window.api.backup.create();
          alert(`Backup gespeichert: ${result.filepath}`);
        }}
      >
        Backup erstellen
      </Button>
      <TextField
        label="Restore-Pfad"
        value={restorePath}
        onChange={(e) => setRestorePath(e.target.value)}
        helperText="Pfad zur DB-Datei"
      />
      <Button
        color="warning"
        variant="contained"
        onClick={async () => {
          await window.api.backup.restore({ filePath: restorePath });
        }}
      >
        Backup wiederherstellen
      </Button>
    </Stack>
  );
};

export default Settings;
