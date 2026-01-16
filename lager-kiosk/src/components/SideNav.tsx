import {
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Toolbar
} from "@mui/material";
import { PageKey } from "../App";

const drawerWidth = 220;

const navItems: Array<{ key: PageKey; label: string }> = [
  { key: "cashier", label: "Kasse" },
  { key: "children", label: "Kinder" },
  { key: "products", label: "Produkte" },
  { key: "transactions", label: "Transaktionen" },
  { key: "settings", label: "Einstellungen" }
];

const SideNav = ({ current, onNavigate }: { current: PageKey; onNavigate: (key: PageKey) => void }) => {
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: "border-box" }
      }}
    >
      <Toolbar />
      <List>
        {navItems.map((item) => (
          <ListItemButton
            key={item.key}
            selected={current === item.key}
            onClick={() => onNavigate(item.key)}
          >
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Drawer>
  );
};

export default SideNav;
