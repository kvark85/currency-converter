import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type Currency, isCurrency } from "../lib/currencies";
import { moveItem, normalizeOrder } from "../lib/currencyOrder";

const MAX_RECENT = 4;

function touch(recent: Currency[], code: Currency): Currency[] {
  return [code, ...recent.filter((c) => c !== code)].slice(0, MAX_RECENT);
}

/** A row of the two-row converter screen. */
export type Side = "from" | "to";

/** 0: the two-row converter, 1: the list of all currencies. */
export type Screen = 0 | 1;

interface ConverterState {
  /** Text the user typed, exactly as typed. */
  amount: string;
  /** Currency `amount` is in; every other value on screen is computed from it. */
  base: Currency;
  /**
   * Converter row the user last typed into. That row shows the typed text
   * while its currency is `base`; once the user types into another currency
   * on the list screen, both converter rows show computed values.
   */
  side: Side;
  from: Currency;
  to: Currency;
  /**
   * Currencies the user has actually picked, most-recent first, shared
   * between both fields. Starts empty — the initial `from`/`to` defaults
   * are not "usage" and must never get stuck in here permanently.
   */
  recent: Currency[];
  /** Order of the rows on the list screen; always holds every currency. */
  order: Currency[];
  screen: Screen;
  /** Set once the "there is another screen" hint has played or the user found it. */
  swipeHintSeen: boolean;
  /** Typing on the converter screen. */
  setAmount: (amount: string, side: Side) => void;
  /** Typing on the list screen. */
  setAmountIn: (amount: string, currency: Currency) => void;
  setFrom: (currency: Currency) => void;
  setTo: (currency: Currency) => void;
  swap: () => void;
  moveCurrency: (fromIndex: number, toIndex: number) => void;
  setScreen: (screen: Screen) => void;
  markSwipeHintSeen: () => void;
}

type PersistedState = Pick<
  ConverterState,
  "amount" | "base" | "side" | "from" | "to" | "recent" | "order" | "screen" | "swipeHintSeen"
>;

/** Converter row showing the typed text, or null when both rows are computed. */
export function getTypedSide(state: Pick<ConverterState, "base" | "side" | "from" | "to">) {
  return state[state.side] === state.base ? state.side : null;
}

/**
 * Client-side UI state only (amount, selected currencies). Server data
 * (exchange rates) lives in TanStack Query, not here — the two are kept
 * separate on purpose so each can be cached/persisted independently.
 */
export const useConverterStore = create<ConverterState>()(
  persist(
    (set) => ({
      amount: "100",
      base: "USD",
      side: "from",
      from: "USD",
      to: "EUR",
      recent: [],
      order: normalizeOrder([]),
      screen: 0,
      swipeHintSeen: false,
      setAmount: (amount, side) => set((state) => ({ amount, side, base: state[side] })),
      setAmountIn: (amount, currency) =>
        set((state) => ({
          amount,
          base: currency,
          // Keep the converter screen showing this text if one of its rows has the currency.
          side:
            state[state.side] === currency
              ? state.side
              : state.from === currency
                ? "from"
                : state.to === currency
                  ? "to"
                  : state.side,
        })),
      // Changing the currency of the typed row keeps the typed number.
      setFrom: (from) =>
        set((state) => ({
          from,
          base: getTypedSide(state) === "from" ? from : state.base,
          recent: touch(state.recent, from),
        })),
      setTo: (to) =>
        set((state) => ({
          to,
          base: getTypedSide(state) === "to" ? to : state.base,
          recent: touch(state.recent, to),
        })),
      // The typed number stays in the same row; its currency changes with the swap.
      swap: () =>
        set((state) => {
          const typedSide = getTypedSide(state);
          return {
            from: state.to,
            to: state.from,
            base: typedSide === "from" ? state.to : typedSide === "to" ? state.from : state.base,
          };
        }),
      moveCurrency: (fromIndex, toIndex) =>
        set((state) => ({ order: moveItem(state.order, fromIndex, toIndex) })),
      setScreen: (screen) =>
        set((state) => ({ screen, swipeHintSeen: state.swipeHintSeen || screen !== 0 })),
      markSwipeHintSeen: () => set({ swipeHintSeen: true }),
    }),
    {
      name: "currency-converter:selection",
      partialize: (state): PersistedState => ({
        amount: state.amount,
        base: state.base,
        side: state.side,
        from: state.from,
        to: state.to,
        recent: state.recent,
        order: state.order,
        screen: state.screen,
        swipeHintSeen: state.swipeHintSeen,
      }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<PersistedState> | undefined;
        const recent = Array.isArray(saved?.recent)
          ? saved.recent.filter(isCurrency).slice(0, MAX_RECENT)
          : current.recent;
        const side: Side = saved?.side === "to" ? "to" : "from";
        const from = saved?.from && isCurrency(saved.from) ? saved.from : current.from;
        const to = saved?.to && isCurrency(saved.to) ? saved.to : current.to;
        return {
          ...current,
          ...saved,
          side,
          from,
          to,
          // Saved before the list screen existed: the amount was in the typed row's currency.
          base: saved?.base && isCurrency(saved.base) ? saved.base : side === "to" ? to : from,
          recent,
          order: normalizeOrder(saved?.order),
          screen: saved?.screen === 1 ? 1 : 0,
          swipeHintSeen: saved?.swipeHintSeen === true,
        };
      },
    },
  ),
);
