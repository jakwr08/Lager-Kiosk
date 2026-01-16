import { AppBar, Toolbar, Typography } from "@mui/material";

const TopBar = () => {
  return (
    <AppBar position="fixed">
      <Toolbar>
        <Typography variant="h6" component="div">
          LagerKiosk
        </Typography>
      </Toolbar>
    </AppBar>
  );
};

export default TopBar;
