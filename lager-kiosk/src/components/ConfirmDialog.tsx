import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";

const ConfirmDialog = ({
  open,
  title,
  message,
  onCancel,
  onConfirm
}: {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  return (
    <Dialog open={open} onClose={onCancel} fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography>{message}</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Abbrechen</Button>
        <Button variant="contained" onClick={onConfirm}>
          Bestätigen
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
