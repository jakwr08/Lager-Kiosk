import LocalDrinkIcon from "@mui/icons-material/LocalDrink";
import LunchDiningIcon from "@mui/icons-material/LunchDining";
import CookieIcon from "@mui/icons-material/Cookie";
import IcecreamIcon from "@mui/icons-material/Icecream";
import FastfoodIcon from "@mui/icons-material/Fastfood";
import ShoppingBasketIcon from "@mui/icons-material/ShoppingBasket";

export const iconMap: Record<string, typeof LocalDrinkIcon> = {
  LocalDrink: LocalDrinkIcon,
  LunchDining: LunchDiningIcon,
  Cookie: CookieIcon,
  Icecream: IcecreamIcon,
  Fastfood: FastfoodIcon,
  ShoppingBasket: ShoppingBasketIcon
};

export const getIconComponent = (key?: string) => {
  if (!key || !iconMap[key]) {
    return ShoppingBasketIcon;
  }
  return iconMap[key];
};
