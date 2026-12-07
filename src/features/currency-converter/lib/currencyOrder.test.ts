import { describe, expect, it } from "vitest";
import { moveItem, normalizeOrder } from "./currencyOrder";
import { CURRENCIES } from "./currencies";

describe("moveItem", () => {
  it("moves an item down", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("moves an item up", () => {
    expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
  });

  it("returns an unchanged copy for out-of-range indexes", () => {
    const items = ["a", "b"];
    const moved = moveItem(items, 0, 5);
    expect(moved).toEqual(items);
    expect(moved).not.toBe(items);
  });
});

describe("normalizeOrder", () => {
  it("defaults to every currency in the default order", () => {
    expect(normalizeOrder(undefined)).toEqual(CURRENCIES);
  });

  it("keeps the saved order and appends currencies missing from it", () => {
    const order = normalizeOrder(["PLN", "USD"]);
    expect(order.slice(0, 2)).toEqual(["PLN", "USD"]);
    expect([...order].sort()).toEqual([...CURRENCIES].sort());
  });

  it("drops unknown codes and duplicates", () => {
    const order = normalizeOrder(["BTC", "EUR", "EUR", 42]);
    expect(order[0]).toBe("EUR");
    expect(order).toHaveLength(CURRENCIES.length);
  });
});
