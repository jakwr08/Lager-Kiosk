import { Card, CardActionArea, CardContent, Grid, Typography } from "@mui/material";
import { getIconComponent } from "../lib/icons";
import { formatEUR } from "../lib/money";

export type Product = {
  product_id: string;
  name: string;
  category?: string;
  icon?: string;
  current_price_cents: number;
};

const ProductTiles = ({
  products,
  onSelect
}: {
  products: Product[];
  onSelect: (product: Product) => void;
}) => {
  return (
    <Grid container spacing={2}>
      {products.map((product) => {
        const Icon = getIconComponent(product.icon);
        return (
          <Grid item xs={6} md={4} lg={3} key={product.product_id}>
            <Card>
              <CardActionArea onClick={() => onSelect(product)}>
                <CardContent>
                  <Icon />
                  <Typography variant="subtitle1">{product.name}</Typography>
                  <Typography variant="caption">
                    {formatEUR(product.current_price_cents)}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
};

export default ProductTiles;
