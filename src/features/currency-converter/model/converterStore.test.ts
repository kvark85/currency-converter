// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { getTypedSide, useConverterStore } from "./converterStore";

const STORAGE_KEY = "currency-converter:selection";
const initialState = useConverterStore.getState();

beforeEach(() => {
  localStorage.clear();
  useConverterStore.setState(initialState, true);
});

describe("converterStore", () => {
  it("swaps the 'from' and 'to' currencies", () => {
    useConverterStore.getState().swap();

    const { from, to } = useConverterStore.getState();
    expect([from, to]).toEqual(["EUR", "USD"]);
  });

  it("does not count the default currencies as recently used", () => {
    expect(useConverterStore.getState().recent).toEqual([]);
  });

  it("tracks recently used currencies, most recent first, without duplicates", () => {
    const { setFrom, setTo } = useConverterStore.getState();
    setFrom("PLN");
    setTo("JPY");
    setFrom("PLN");

    expect(useConverterStore.getState().recent).toEqual(["PLN", "JPY"]);
  });

  it("keeps at most 4 recent currencies", () => {
    const { setFrom } = useConverterStore.getState();
    (["PLN", "JPY", "GBP", "CHF", "UAH"] as const).forEach(setFrom);

    expect(useConverterStore.getState().recent).toEqual(["UAH", "CHF", "GBP", "JPY"]);
  });

  it("persists the selection to localStorage", () => {
    useConverterStore.getState().setAmount("250", "to");

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved.state).toMatchObject({ amount: "250", side: "to", from: "USD", to: "EUR" });
  });

  it("ignores unknown currencies when restoring saved state", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { amount: "5", from: "XXX", to: "PLN", recent: ["BTC", "PLN"] }, version: 0 }),
    );

    await useConverterStore.persist.rehydrate();

    const { amount, from, to, recent } = useConverterStore.getState();
    expect({ amount, from, to, recent }).toEqual({ amount: "5", from: "USD", to: "PLN", recent: ["PLN"] });
  });

  it("migrates state saved before the list screen: the amount is in the typed row's currency", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { amount: "7", side: "to", from: "USD", to: "PLN" }, version: 0 }),
    );

    await useConverterStore.persist.rehydrate();

    const { base, order, screen, swipeHintSeen } = useConverterStore.getState();
    expect(base).toBe("PLN");
    expect(order).toHaveLength(13);
    expect({ screen, swipeHintSeen }).toEqual({ screen: 0, swipeHintSeen: false });
  });

  describe("typed amount", () => {
    it("is in the currency of the converter row it was typed into", () => {
      useConverterStore.getState().setAmount("5", "to");

      const state = useConverterStore.getState();
      expect(state.base).toBe("EUR");
      expect(getTypedSide(state)).toBe("to");
    });

    it("stays in its row when the currencies are swapped", () => {
      useConverterStore.getState().swap();

      const state = useConverterStore.getState();
      expect(state.base).toBe("EUR");
      expect(getTypedSide(state)).toBe("from");
    });

    it("follows a currency change of its row", () => {
      useConverterStore.getState().setFrom("JPY");

      expect(useConverterStore.getState().base).toBe("JPY");
    });

    it("typed on the list in a converter currency shows in that converter row", () => {
      useConverterStore.getState().setAmountIn("3", "EUR");

      const state = useConverterStore.getState();
      expect(getTypedSide(state)).toBe("to");
    });

    it("typed on the list in another currency leaves both converter rows computed", () => {
      const { setAmountIn, setFrom, swap } = useConverterStore.getState();
      setAmountIn("3", "GBP");
      setFrom("PLN");
      swap();

      const state = useConverterStore.getState();
      expect(state.base).toBe("GBP");
      expect(getTypedSide(state)).toBeNull();
    });
  });

  it("reorders the currency list and persists the order", () => {
    useConverterStore.getState().moveCurrency(0, 2);

    const { order } = useConverterStore.getState();
    expect(order.slice(0, 3)).toEqual(["EUR", "RUB", "USD"]);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved.state.order.slice(0, 3)).toEqual(["EUR", "RUB", "USD"]);
  });

  it("persists the open screen and counts reaching the list as having seen the hint", () => {
    useConverterStore.getState().setScreen(1);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved.state).toMatchObject({ screen: 1, swipeHintSeen: true });
  });
});
