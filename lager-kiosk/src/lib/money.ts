export const formatEUR = (cents: number) => {
  return `${(cents / 100).toFixed(2)} €`;
};

export const parseEURToCents = (input: string) => {
  const normalized = input.replace(",", ".").replace(/[^0-9.]/g, "");
  const value = Number.parseFloat(normalized);
  if (Number.isNaN(value)) return 0;
  return Math.round(value * 100);
};
