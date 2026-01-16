import { describe, expect, it } from "vitest";
import { formatEUR, parseEURToCents } from "../src/lib/money";

describe("money helpers", () => {
  it("formats euros from cents", () => {
    expect(formatEUR(0)).toBe("0.00 €");
    expect(formatEUR(199)).toBe("1.99 €");
  });

  it("parses comma and dot decimals", () => {
    expect(parseEURToCents("1,50")).toBe(150);
    expect(parseEURToCents("2.75")).toBe(275);
  });
});
